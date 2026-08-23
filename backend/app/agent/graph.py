"""
ParcelPilot AI Agent — LangGraph Orchestration Graph

Builds the StateGraph loop connecting route, retrieve_docs, retrieve_data, reason,
and propose_action nodes.
"""

import sys
import os
import site

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

# Patch langchain module debug attribute if missing in environment
try:
    import langchain
    if not hasattr(langchain, "debug"):
        setattr(langchain, "debug", False)
    if not hasattr(langchain, "verbose"):
        setattr(langchain, "verbose", False)
except Exception:
    pass

app_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if app_dir not in sys.path:
    sys.path.insert(0, app_dir)

from typing import Dict, Any, Optional
from langgraph.graph import StateGraph, START, END
from agent.state import AgentState
from agent.nodes import (
    route_node,
    retrieve_docs_node,
    retrieve_data_node,
    reason_node,
    propose_action_node
)

def select_next_step(state: AgentState) -> str:
    """Routing condition for conditional edges."""
    return state.get("next_step", "reason")

def compile_agent_graph():
    """Builds and compiles the LangGraph StateGraph pipeline."""
    workflow = StateGraph(AgentState)

    # Add graph nodes
    workflow.add_node("route", route_node)
    workflow.add_node("retrieve_docs", retrieve_docs_node)
    workflow.add_node("retrieve_data", retrieve_data_node)
    workflow.add_node("reason", reason_node)
    workflow.add_node("propose_action", propose_action_node)

    # Entry point using START
    workflow.add_edge(START, "route")

    # Conditional routing edges from 'route'
    workflow.add_conditional_edges(
        "route",
        select_next_step,
        {
            "retrieve_docs": "retrieve_docs",
            "retrieve_data": "retrieve_data",
            "reason": "reason",
            "propose_action": "propose_action"
        }
    )

    # Loop retrieval nodes back to 'route'
    workflow.add_edge("retrieve_docs", "route")
    workflow.add_edge("retrieve_data", "route")

    # Terminal nodes lead to END
    workflow.add_edge("reason", END)
    workflow.add_edge("propose_action", END)

    return workflow.compile()

# Global compiled application instance
agent_app = compile_agent_graph()

def run_agent_investigation(
    query: str,
    investigation_id: Optional[str] = None,
    requesting_scope: Optional[str] = None,
    customer_id: Optional[str] = None,
    order_id: Optional[str] = None,
    ticket_id: Optional[str] = None
) -> Dict[str, Any]:
    """
    Main runtime entrypoint invoked by POST /api/v1/investigate endpoint.
    Executes LangGraph agent loop and formats response payload for UI.
    """
    initial_state: AgentState = {
        "query": query,
        "messages": [{"role": "user", "content": query}],
        "investigation_id": investigation_id or "INV-8092",
        "requesting_scope": requesting_scope or customer_id or "Northstar",
        "customer_id": customer_id,
        "order_id": order_id,
        "ticket_id": ticket_id,
        "retrieved_documents": [],
        "operational_data": {},
        "prepared_actions": [],
        "conflict_detected": False,
        "iteration_count": 0,
        "next_step": None,
        "final_answer": None,
        "pending_action_id": None,
        "tool_activity": [],
        "warnings": []
    }

    final_state = agent_app.invoke(initial_state)

    # Format response payload matching frontend expectations
    action_preview = None
    if final_state.get("prepared_actions"):
        action_preview = final_state["prepared_actions"][-1].get("preview_card")

    return {
        "investigation_id": final_state.get("investigation_id"),
        "status": "completed",
        "decision": final_state.get("final_answer"),
        "conflict_detected": final_state.get("conflict_detected", False),
        "tool_activity": final_state.get("tool_activity", []),
        "retrieved_documents": final_state.get("retrieved_documents", []),
        "operational_data": final_state.get("operational_data", {}),
        "action_preview": action_preview,
        "pending_action_id": final_state.get("pending_action_id"),
        "warnings": final_state.get("warnings", [])
    }
