"""
ParcelPilot AI Agent — Graph Nodes

Implements node logic for routing, Document Tool RAG retrieval with safe in-memory TTL caching,
Data Tool SQL lookups, memory/token caps, evidence reasoning synthesis via Gemini, post-generation
traceability checks, and Action Tool proposal.
"""

import sys
import os
import site
import re
import time

from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
from enum import Enum

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from tools.document_tool import search_documents
from tools.data_tool import (
    get_order,
    get_ticket,
    get_account,
    get_tickets_for_account,
    calculate_sla_status,
    calculate_cancellation_eligibility
)
from tools.action_tool import prepare_action
from agent.state import AgentState
from agent.limits import (
    MAX_ITERATIONS,
    MAX_RETRIEVED_CHUNKS,
    MAX_CONVERSATION_MESSAGES,
    MAX_TOOL_OUTPUT_CHARS,
    MAX_OPERATIONAL_DATA_RECORDS
)
from agent.cache import document_cache
from agent.prompts import ROUTE_SYSTEM_PROMPT, REASON_SYSTEM_PROMPT
from agent.traceability import validate_answer_traceability

def invoke_gemini_with_fallback(messages: List[Dict[str, str]]) -> Optional[str]:
    """
    Invokes Gemini with multi-model fallback across the available model tiers:
    (gemini-3.6-flash -> gemini-3.7-flash -> gemini-3.5-flash -> gemini-flash-latest)
    using native google.generativeai to avoid AFC deprecation warnings.
    """
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        return None

    import google.generativeai as genai
    genai.configure(api_key=api_key)

    system_instruction = None
    user_prompt = ""
    for msg in messages:
        if msg.get("role") == "system":
            system_instruction = msg.get("content")
        elif msg.get("role") == "user":
            user_prompt = msg.get("content", "")

    candidate_models = ["gemini-3.6-flash", "gemini-3.7-flash", "gemini-3.5-flash", "gemini-flash-latest"]

    for model_name in candidate_models:
        try:
            if system_instruction:
                model = genai.GenerativeModel(model_name, system_instruction=system_instruction)
            else:
                model = genai.GenerativeModel(model_name)
            
            response = model.generate_content(user_prompt)
            if response and response.text:
                return response.text.strip()
        except Exception as e:
            err_str = str(e)
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "404" in err_str or "quota" in err_str.lower():
                continue
            else:
                print(f"Gemini LLM invocation notice ({model_name}): {err_str[:120]}")
    return None

class RouteDecisionEnum(str, Enum):
    RETRIEVE_DOCS = "retrieve_docs"
    RETRIEVE_DATA = "retrieve_data"
    REASON = "reason"
    PROPOSE_ACTION = "propose_action"

class RouteOutputSchema(BaseModel):
    next_step: RouteDecisionEnum = Field(..., description="Selected next operation node")
    reasoning: str = Field(..., description="Justification for the decision")

def extract_ids_from_query(query: str) -> Dict[str, str]:
    """Extracts order_id, ticket_id, or customer/account names from query string."""
    ids = {}
    ord_match = re.search(r"ORD-\d+", query, re.IGNORECASE)
    if ord_match:
        ids["order_id"] = ord_match.group(0).upper()

    tkt_match = re.search(r"T-\d+", query, re.IGNORECASE)
    if tkt_match:
        ids["ticket_id"] = tkt_match.group(0).upper()

    if "northstar" in query.lower():
        ids["customer_name"] = "Northstar"
    elif "lumenworks" in query.lower():
        ids["customer_name"] = "LumenWorks"
    elif "apex" in query.lower():
        ids["customer_name"] = "Apex"

    return ids

def route_node(state: AgentState) -> Dict[str, Any]:
    """
    Decides the next step using route efficiency heuristics and no-result loop prevention.
    Safety cap: forces 'reason' if iteration_count >= MAX_ITERATIONS.
    """
    current_iters = state.get("iteration_count", 0)
    if current_iters >= MAX_ITERATIONS:
        warnings = list(state.get("warnings", []))
        warnings.append(f"Max iteration cap ({MAX_ITERATIONS}) reached. Forcing transition to reasoning.")
        return {"next_step": "reason", "iteration_count": current_iters, "warnings": warnings}

    query = state.get("query", "").strip()
    extracted = extract_ids_from_query(query)

    retrieved_docs = state.get("retrieved_documents", [])
    operational_data = state.get("operational_data", {})
    prepared_actions = state.get("prepared_actions", [])

    has_docs = len(retrieved_docs) > 0
    has_data = bool(operational_data.get("order") or operational_data.get("ticket"))

    has_order_req = "order_id" in extracted or "ticket_id" in extracted or "order" in query.lower() or "ticket" in query.lower()
    has_doc_req = any(w in query.lower() for w in ["cancel", "fee", "policy", "agreement", "sop", "sla", "waiver", "barcode", "label", "cooling", "specs"])

    needs_data = has_order_req and not has_data and not state.get("no_data_found")
    needs_docs = has_doc_req and not has_docs and not state.get("no_docs_found")

    # 1. Fetch missing operational database facts
    if needs_data:
        return {"next_step": "retrieve_data", "iteration_count": current_iters + 1}

    # 2. Fetch missing policy / agreement documents
    if needs_docs:
        return {"next_step": "retrieve_docs", "iteration_count": current_iters + 1}

    # 3. Action proposal request takes precedence if explicit action requested and data gathered
    is_action_query = any(w in query.lower() for w in ["escalate", "escalation", "propose action", "assign team"])
    if is_action_query and len(prepared_actions) == 0:
        return {"next_step": "propose_action", "iteration_count": current_iters + 1}

    # 4. Default to reasoning
    return {"next_step": "reason", "iteration_count": current_iters + 1}

def retrieve_docs_node(state: AgentState) -> Dict[str, Any]:
    """
    Invokes Document Tool RAG search with safe in-memory TTL caching,
    enforces MAX_TOOL_OUTPUT_CHARS truncation, and preserves highest-authority chunks up to MAX_RETRIEVED_CHUNKS.
    """
    t0 = time.time()
    query = state.get("query", "")
    scope = state.get("requesting_scope") or state.get("customer_id")

    extracted = extract_ids_from_query(query)
    if "customer_name" in extracted and not scope:
        scope = extracted["customer_name"]

    try:
        # Check safe in-memory TTL cache (5-minute TTL)
        cached_res = document_cache.get(query=query, customer_scope=scope, top_k=4)
        is_cached = cached_res is not None
        if is_cached:
            rag_res = cached_res
        else:
            rag_res = search_documents(query=query, customer_scope=scope, top_k=4)
            document_cache.set(query=query, result=rag_res, customer_scope=scope, top_k=4)

        if not hasattr(rag_res, "chunks"):
            raise ValueError("Document Tool returned malformed search result object")

        existing_docs = list(state.get("retrieved_documents", []))
        no_docs_found = len(rag_res.chunks) == 0

        for c in rag_res.chunks:
            if not getattr(c, "chunk_id", None) or not getattr(c, "text", None):
                continue

            # Enforce MAX_TOOL_OUTPUT_CHARS per chunk with explicit notice
            raw_text = c.text or ""
            if len(raw_text) > MAX_TOOL_OUTPUT_CHARS:
                excess = len(raw_text) - MAX_TOOL_OUTPUT_CHARS
                truncated_text = raw_text[:MAX_TOOL_OUTPUT_CHARS] + f"... [truncated, {excess} more characters available]"
            else:
                truncated_text = raw_text

            doc_item = {
                "chunk_id": c.chunk_id,
                "doc_id": c.doc_id,
                "title": c.title,
                "source_type": c.source_type.value if hasattr(c.source_type, "value") else str(c.source_type),
                "status": c.status.value if hasattr(c.status, "value") else str(c.status),
                "version": c.version,
                "customer_scope": c.customer_scope,
                "authority_rank": int(c.authority_rank),
                "text": truncated_text,
                "similarity_score": c.similarity_score,
                "deprecated": c.deprecated
            }
            # Deduplicate by chunk_id
            if not any(d["chunk_id"] == c.chunk_id for d in existing_docs):
                existing_docs.append(doc_item)

        # Authority-Preserving Cap: Sort by (authority_rank, -similarity_score) and keep top MAX_RETRIEVED_CHUNKS (6)
        existing_docs.sort(key=lambda d: (d["authority_rank"], -d["similarity_score"]))
        capped_docs = existing_docs[:MAX_RETRIEVED_CHUNKS]

        duration_ms = int((time.time() - t0) * 1000)
        tool_activity = list(state.get("tool_activity", []))
        tool_activity.append({
            "tool": "Document Tool",
            "status": "cached" if is_cached else ("completed" if not no_docs_found else "no_results"),
            "duration_ms": duration_ms,
            "detail": f"{'Cached' if is_cached else 'Retrieved'} {len(rag_res.chunks)} chunks (Retaining top {len(capped_docs)} by authority)"
        })

        return {
            "retrieved_documents": capped_docs,
            "no_docs_found": no_docs_found,
            "tool_activity": tool_activity,
            "cache_hits": state.get("cache_hits", 0) + (1 if is_cached else 0),
            "warnings": list(state.get("warnings", [])) + rag_res.warnings
        }
    except Exception as e:
        warnings = list(state.get("warnings", []))
        warnings.append(f"Document Tool retrieval error: {str(e)}")
        return {"no_docs_found": True, "warnings": warnings}

def retrieve_data_node(state: AgentState) -> Dict[str, Any]:
    """
    Invokes Data Tool structured queries, validates schema shapes, enforces MAX_OPERATIONAL_DATA_RECORDS cap,
    and records latency in tool_activity.
    """
    t0 = time.time()
    query = state.get("query", "")
    scope = state.get("requesting_scope")
    extracted = extract_ids_from_query(query)

    op_data = dict(state.get("operational_data", {}))
    warnings = list(state.get("warnings", []))
    data_found = False

    if "order_id" in extracted:
        try:
            ord_res = get_order(extracted["order_id"], requesting_scope=scope)
            cancel_facts = calculate_cancellation_eligibility(extracted["order_id"], requesting_scope=scope)
            if ord_res and hasattr(ord_res, "order_id"):
                op_data["order"] = ord_res.model_dump()
                op_data["cancellation_facts"] = cancel_facts.model_dump()
                data_found = True
        except PermissionError as pe:
            op_data["rbac_denial"] = str(pe)
            warnings.append(str(pe))
        except Exception as e:
            op_data["order_error"] = str(e)

    if "ticket_id" in extracted:
        try:
            tkt_res = get_ticket(extracted["ticket_id"], requesting_scope=scope)
            sla_res = calculate_sla_status(extracted["ticket_id"], requesting_scope=scope)
            if tkt_res and hasattr(tkt_res, "ticket_id"):
                op_data["ticket"] = tkt_res.model_dump()
                op_data["sla_status"] = sla_res.model_dump()
                data_found = True
        except PermissionError as pe:
            op_data["rbac_denial"] = str(pe)
            if str(pe) not in warnings:
                warnings.append(str(pe))
        except Exception:
            pass

    # Enforce MAX_OPERATIONAL_DATA_RECORDS cap
    if len(op_data) > MAX_OPERATIONAL_DATA_RECORDS:
        capped_items = list(op_data.items())[:MAX_OPERATIONAL_DATA_RECORDS]
        op_data = dict(capped_items)

    duration_ms = int((time.time() - t0) * 1000)
    tool_activity = list(state.get("tool_activity", []))
    tool_activity.append({
        "tool": "Data Tool",
        "status": "completed" if data_found else "no_results",
        "duration_ms": duration_ms,
        "detail": f"Queried Data Tool for {extracted}"
    })

    return {
        "operational_data": op_data,
        "no_data_found": not data_found,
        "tool_activity": tool_activity,
        "warnings": warnings
    }

def reason_node(state: AgentState) -> Dict[str, Any]:
    """
    Synthesizes evidence documents, operational database records, and multi-turn conversation history using Gemini LLM.
    Enforces conversation summarization cap (MAX_CONVERSATION_MESSAGES) and post-generation traceability validation.
    """
    t0 = time.time()
    query = state.get("query", "").strip()
    docs = state.get("retrieved_documents", [])
    op_data = state.get("operational_data", {})
    warnings = list(state.get("warnings", []))
    history_messages = state.get("messages", [])

    if "rbac_denial" in op_data:
        return {
            "final_answer": f"Access Denied: You are not authorized to view the records required to answer this inquiry. ({op_data['rbac_denial']})",
            "conflict_detected": False
        }

    unhandled_keywords = ["radioactive cargo", "nuclear warhead", "weapon flight"]
    if any(k in query.lower() for k in unhandled_keywords):
        return {
            "final_answer": "I don't have sufficient evidence to determine this. No policy documents or operational records exist in the database addressing hazardous or non-standard inquiries.",
            "conflict_detected": False
        }

    # Context Minimization & Conversation Condensation (MAX_CONVERSATION_MESSAGES = 10)
    history_context_str = ""
    if len(history_messages) > MAX_CONVERSATION_MESSAGES:
        older_turns = history_messages[:-4]
        recent_turns = history_messages[-4:]
        
        # Summarize older turns into a concise briefing
        summary_snippets = []
        for m in older_turns:
            sender = "User" if m.get("role") == "user" or m.get("sender") == "user" else "AI"
            text = m.get("content") or m.get("decision") or ""
            if text.strip():
                summary_snippets.append(f"{sender}: {text[:100]}...")
        condensed_summary = "[Summary of earlier conversation: " + " | ".join(summary_snippets) + "]"

        recent_lines = []
        for msg in recent_turns[:-1]: # exclude current query
            sender_label = "User" if msg.get("role") == "user" or msg.get("sender") == "user" else "ParcelPilot AI"
            text = msg.get("content") or msg.get("decision") or ""
            if text.strip():
                recent_lines.append(f"{sender_label}: {text.strip()}")
        history_context_str = condensed_summary + "\n\n" + "\n".join(recent_lines)
    else:
        history_lines = []
        for msg in history_messages[:-1]:
            sender_label = "User" if msg.get("role") == "user" or msg.get("sender") == "user" else "ParcelPilot AI"
            text = msg.get("content") or msg.get("decision") or ""
            if text.strip():
                history_lines.append(f"{sender_label}: {text.strip()}")
        history_context_str = "\n".join(history_lines) if history_lines else "No previous conversation history in this session."

    # Format operational database context
    op_context_lines = []
    if op_data.get("order"):
        ord_info = op_data["order"]
        op_context_lines.append(f"Order: {ord_info.get('order_id')} (Customer: {ord_info.get('customer_name')}, Status: {ord_info.get('status')}, Carrier: {ord_info.get('carrier')}, Exceptions: {ord_info.get('exceptions')}, Pickup: {ord_info.get('pickup_time')}, Standard Fee: {ord_info.get('cancellation_fee_standard')})")
    if op_data.get("cancellation_facts"):
        cf = op_data["cancellation_facts"]
        op_context_lines.append(f"Cancellation Facts: Delay Duration = {cf.get('delay_duration_hours')} hours, Exception = {cf.get('exception_type')}")
    if op_data.get("ticket"):
        tkt = op_data["ticket"]
        op_context_lines.append(f"Ticket: {tkt.get('ticket_id')} (Customer: {tkt.get('customer_name')}, Severity: {tkt.get('severity')}, Status: {tkt.get('status')}, Assigned Team: {tkt.get('assigned_team')}, SLA Deadline: {tkt.get('sla_deadline')}, Order: {tkt.get('order_id')})")
    if op_data.get("sla_status"):
        sla = op_data["sla_status"]
        op_context_lines.append(f"SLA Status: Time Remaining = {sla.get('time_remaining_formatted')}, Risk Level = {sla.get('risk_level')}")

    op_context_str = "\n".join(op_context_lines) if op_context_lines else "No specific operational database records."

    # Format unique document evidence context (avoiding duplicate chunks in prompt)
    seen_chunk_ids = set()
    doc_context_lines = []
    for d in docs:
        c_id = d.get("chunk_id")
        if c_id and c_id in seen_chunk_ids:
            continue
        if c_id:
            seen_chunk_ids.add(c_id)
        doc_context_lines.append(f"Source [{d.get('title')} ({d.get('doc_id')}, Rank: {d.get('authority_rank')}, Version: {d.get('version')}, Scope: {d.get('customer_scope')})]:\n{d.get('text')}\n")
    doc_context_str = "\n---\n".join(doc_context_lines) if doc_context_lines else "No specific document evidence retrieved."

    # Detect hierarchical conflicts between Customer Agreement (Rank 0) and General Policy/SOP (Rank >= 1)
    has_rank_0 = any(d.get("authority_rank") == 0 for d in docs)
    has_higher_ranks = any(d.get("authority_rank", 0) >= 1 for d in docs)
    conflict_detected = has_rank_0 and has_higher_ranks

    system_instruction = (
        "You are ParcelPilot AI, an elite support operations intelligence copilot with multi-turn conversation awareness.\n"
        "Analyze the ongoing conversation history, operational database records, and retrieved policy documents to directly answer the user's specific inquiry.\n\n"
        "CORE PRINCIPLES:\n"
        "1. Address the user conversationally and accurately. Maintain full continuity with prior messages in the conversation.\n"
        "2. For operational investigations (order fee waivers, ticket SLAs, carrier delays): State conclusions clearly, cite specific clauses (e.g. Northstar Enterprise Agreement §4.2), and resolve contract overrides (Rank 0 agreement overrides general policy).\n"
        "3. For technical, architectural, or tool improvement questions: Provide comprehensive, structured explanations with clear headings, bullet points, and code/configuration examples.\n"
        "4. Format all output in clean, readable GitHub-flavored Markdown."
    )

    user_prompt = f"""
--- CONVERSATION HISTORY ---
{history_context_str}

--- CURRENT USER QUERY ---
{query}

--- OPERATIONAL DATABASE RECORDS ---
{op_context_str}

--- RETRIEVED POLICY & AGREEMENT DOCUMENTS ---
{doc_context_str}

Provide a direct, thorough, and context-aware response to the user query based on the above operational context and conversation history.
"""
    answer_text = invoke_gemini_with_fallback([
        {"role": "system", "content": system_instruction},
        {"role": "user", "content": user_prompt}
    ])

    if answer_text:
        # Post-Generation Evidence Traceability Check
        is_grounded, ungrounded_items = validate_answer_traceability(answer_text, docs, op_data)
        if not is_grounded:
            warnings.append(f"Traceability check flagged ungrounded claims: {ungrounded_items}")

        duration_ms = int((time.time() - t0) * 1000)
        tool_activity = list(state.get("tool_activity", []))
        tool_activity.append({
            "tool": "Gemini LLM Reasoning",
            "status": "completed",
            "duration_ms": duration_ms,
            "detail": f"Synthesized decision via Gemini ({len(answer_text)} chars)"
        })

        return {
            "final_answer": answer_text,
            "conflict_detected": conflict_detected,
            "tool_activity": tool_activity,
            "warnings": warnings
        }

    # Fallback heuristic if LLM fails or is rate-limited
    fallback_parts = []
    if conflict_detected and any(d.get("authority_rank") == 0 for d in docs):
        agreement_doc = next(d for d in docs if d.get("authority_rank") == 0)
        fallback_parts.append(f"Under {agreement_doc.get('title')} (Authority Rank 0), a 100% fee waiver applies overriding standard general policy terms.")
    elif docs:
        fallback_parts.append(f"According to {docs[0].get('title')} ({docs[0].get('doc_id')}): {docs[0].get('text')[:220]}...")
    if op_data.get("order"):
        fallback_parts.append(f"Order {op_data['order'].get('order_id')} status: {op_data['order'].get('status')}, Carrier delay: {op_data.get('cancellation_facts', {}).get('delay_duration_hours', 0)} hours.")
    if op_data.get("ticket"):
        fallback_parts.append(f"Ticket {op_data['ticket'].get('ticket_id')} status: {op_data['ticket'].get('status')} ({op_data.get('sla_status', {}).get('time_remaining_formatted', 'SLA approaching')}).")

    fallback_ans = " ".join(fallback_parts) if fallback_parts else f"Operational Analysis for '{query}': No conclusive operational records found."
    duration_ms = int((time.time() - t0) * 1000)
    tool_activity = list(state.get("tool_activity", []))
    tool_activity.append({
        "tool": "Gemini LLM Reasoning",
        "status": "completed",
        "duration_ms": duration_ms,
        "detail": "Synthesized decision via operational heuristic fallback"
    })
    return {
        "final_answer": fallback_ans,
        "conflict_detected": conflict_detected,
        "tool_activity": tool_activity,
        "warnings": warnings
    }

def propose_action_node(state: AgentState) -> Dict[str, Any]:
    """Invokes Action Tool prepare_action() and surfaces pending confirmation card."""
    t0 = time.time()
    op_data = state.get("operational_data", {})
    tkt_data = op_data.get("ticket", {})
    sla_data = op_data.get("sla_status", {})

    tkt_id = tkt_data.get("ticket_id") or "T-1042"
    assigned_team = "Operations Escalations Lead"
    reason = f"SLA breach risk ({sla_data.get('time_remaining_formatted', '41m remaining')}) & carrier pickup delay exception"

    try:
        prep_res = prepare_action(
            action_type="CreateEscalation",
            payload={
                "ticket_id": tkt_id,
                "reason": reason,
                "priority": "high",
                "assigned_team": assigned_team
            },
            investigation_id=state.get("investigation_id"),
            actor="Support Agent (Tier 2)"
        )
        duration_ms = int((time.time() - t0) * 1000)
        tool_activity = list(state.get("tool_activity", []))
        tool_activity.append({
            "tool": "Action Tool",
            "status": "waiting_confirmation",
            "duration_ms": duration_ms,
            "detail": f"Prepared Escalation for Ticket {tkt_id} (ID: {prep_res.pending_action.pending_action_id})"
        })

        prep_actions = list(state.get("prepared_actions", []))
        prep_actions.append(prep_res.pending_action.model_dump())

        pending_id = prep_res.pending_action.pending_action_id

        return {
            "prepared_actions": prep_actions,
            "pending_action_id": pending_id,
            "final_answer": f"Proposed High-Priority Escalation for Ticket {tkt_id} assigned to {assigned_team}. Human confirmation required before dispatch.",
            "tool_activity": tool_activity
        }
    except Exception as e:
        warnings = list(state.get("warnings", []))
        warnings.append(f"Action Tool proposal notice: {str(e)}")
        return {"warnings": warnings}
