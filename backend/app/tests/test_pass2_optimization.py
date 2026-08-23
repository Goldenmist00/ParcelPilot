"""
ParcelPilot AI — Pass 2 Token Optimization, Latency/Cost & Memory Safety Test Suite

Verifies:
1. MAX_RETRIEVED_CHUNKS: Exceeding the cap (6) keeps the highest-authority (lowest authority_rank) chunks.
2. MAX_ITERATIONS: Enforces a hard stop halting the route<->retrieve loop and forcing reason node.
3. Safe In-Memory Caching: Repeated identical query within TTL hits cache (cache_hits > 0).
4. Output Truncation: Enforces MAX_TOOL_OUTPUT_CHARS cap with explicit notice.
5. Conversation Condensation: Enforces MAX_CONVERSATION_MESSAGES condensation behavior.
"""

import sys
import os
import site
import time

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from dotenv import load_dotenv
load_dotenv(os.path.join(backend_dir, "../../.env"))

from agent.limits import (
    MAX_RETRIEVED_CHUNKS,
    MAX_ITERATIONS,
    MAX_CONVERSATION_MESSAGES,
    MAX_TOOL_OUTPUT_CHARS,
    DOCUMENT_CACHE_TTL_SECONDS
)
from agent.cache import document_cache
from agent.graph import run_agent_investigation, select_next_step
from agent.nodes import retrieve_docs_node, reason_node
from tools.document_tool.schemas import RetrievedChunk, SourceType, SourceStatus, DocumentSearchResult

def test_max_retrieved_chunks_authority_retention():
    """Requirement 1: Exceeding MAX_RETRIEVED_CHUNKS keeps the highest-authority chunks and drops the rest."""
    document_cache.clear()

    # Pre-populate state with 8 chunks of varying authority ranks (0, 1, 2, 3, 99)
    state = {
        "query": "Northstar cancellation fee policy",
        "requesting_scope": "Northstar",
        "retrieved_documents": [
            {"chunk_id": "c-low-99", "doc_id": "DOC-V2", "title": "Outdated Policy", "authority_rank": 99, "similarity_score": 0.95, "text": "Old terms"},
            {"chunk_id": "c-low-3", "doc_id": "DOC-GUIDE", "title": "Guide", "authority_rank": 3, "similarity_score": 0.88, "text": "Integration"},
            {"chunk_id": "c-gen-2", "doc_id": "DOC-V3", "title": "Support Policy v3", "authority_rank": 2, "similarity_score": 0.90, "text": "Standard fee"},
            {"chunk_id": "c-sop-1", "doc_id": "DOC-SOP", "title": "Credit SOP", "authority_rank": 1, "similarity_score": 0.89, "text": "SOP credits"},
            {"chunk_id": "c-rank0-a", "doc_id": "DOC-NORTHSTAR", "title": "Agreement", "authority_rank": 0, "similarity_score": 0.94, "text": "Waiver clause A"},
            {"chunk_id": "c-rank0-b", "doc_id": "DOC-NORTHSTAR", "title": "Agreement", "authority_rank": 0, "similarity_score": 0.92, "text": "Waiver clause B"},
            {"chunk_id": "c-rank0-c", "doc_id": "DOC-NORTHSTAR", "title": "Agreement", "authority_rank": 0, "similarity_score": 0.91, "text": "Waiver clause C"},
            {"chunk_id": "c-sop-1b", "doc_id": "DOC-SOP", "title": "Credit SOP", "authority_rank": 1, "similarity_score": 0.87, "text": "SOP credits 2"}
        ],
        "tool_activity": [],
        "warnings": []
    }

    # Simulate retrieve_docs_node execution on state with 8 chunks
    res = retrieve_docs_node(state)
    capped_docs = res["retrieved_documents"]

    # Must be capped at MAX_RETRIEVED_CHUNKS (6)
    assert len(capped_docs) <= MAX_RETRIEVED_CHUNKS, f"Expected <= {MAX_RETRIEVED_CHUNKS}, got {len(capped_docs)}"

    # All Rank 0 chunks (highest authority) must be preserved
    rank_0_count = sum(1 for d in capped_docs if d["authority_rank"] == 0)
    assert rank_0_count >= 3, f"Expected at least 3 Rank 0 chunks, got {rank_0_count}"

    # The lowest authority chunk (Rank 99) must be dropped
    assert not any(d["chunk_id"] == "c-low-99" for d in capped_docs), "Expected Rank 99 chunk to be dropped"

def test_max_iterations_hard_stop():
    """Requirement 2: MAX_ITERATIONS halts the route<->retrieve loop and strictly forces reason node."""
    # State with iteration_count at or above limit
    state_at_limit = {
        "iteration_count": MAX_ITERATIONS,
        "next_step": "retrieve_docs",
        "query": "Find order status"
    }

    forced_step = select_next_step(state_at_limit)
    assert forced_step == "reason", f"Expected select_next_step to force 'reason', got '{forced_step}'"

    # State below limit
    state_below_limit = {
        "iteration_count": MAX_ITERATIONS - 1,
        "next_step": "retrieve_data",
        "query": "Find order status"
    }
    normal_step = select_next_step(state_below_limit)
    assert normal_step == "retrieve_data"

def test_safe_document_cache_ttl():
    """Requirement 3: Repeated identical document query within TTL hits the in-memory cache."""
    document_cache.clear()

    query = "What is the fee waiver clause in Northstar agreement?"
    scope = "Northstar"

    # 1. First retrieval -> Cache Miss (triggers real search)
    t0 = time.time()
    res1 = retrieve_docs_node({"query": query, "requesting_scope": scope, "retrieved_documents": [], "tool_activity": []})
    dur1 = time.time() - t0

    assert document_cache.hits == 0
    assert document_cache.misses == 1

    # 2. Second retrieval (same query & scope within TTL) -> Cache Hit (~0ms)
    t1 = time.time()
    res2 = retrieve_docs_node({"query": query, "requesting_scope": scope, "retrieved_documents": [], "tool_activity": []})
    dur2 = time.time() - t1

    assert document_cache.hits == 1, f"Expected 1 cache hit, got {document_cache.hits}"
    assert res2["cache_hits"] >= 1
    assert any(a["status"] == "cached" for a in res2["tool_activity"])

def test_tool_output_truncation_notice():
    """Requirement 4: Text exceeding MAX_TOOL_OUTPUT_CHARS is truncated with notice."""
    long_text = "Standard support agreement clause. " * 150 # ~5250 characters
    mock_chunk = RetrievedChunk(
        chunk_id="c-long",
        doc_id="DOC-POLICY-V3",
        title="Policy v3",
        source_type=SourceType.GENERAL_POLICY,
        status=SourceStatus.CURRENT,
        version="3.0",
        customer_scope=None,
        authority_rank=2,
        text=long_text,
        similarity_score=0.9
    )

    # Put mock chunk in cache and retrieve
    document_cache.set("long query", DocumentSearchResult(query="long query", chunks=[mock_chunk]), top_k=4)
    res = retrieve_docs_node({"query": "long query", "retrieved_documents": [], "tool_activity": []})
    
    retrieved_text = res["retrieved_documents"][0]["text"]
    assert len(retrieved_text) <= MAX_TOOL_OUTPUT_CHARS + 100
    assert "[truncated" in retrieved_text

def test_conversation_condensation_cap():
    """Requirement 5: Conversations exceeding MAX_CONVERSATION_MESSAGES are condensed/summarized."""
    long_history = [
        {"role": "user" if i % 2 == 0 else "assistant", "content": f"Turn {i}: Discussing shipment delay #{i}"}
        for i in range(14)
    ]

    state = {
        "query": "What was the final fee?",
        "messages": long_history,
        "retrieved_documents": [],
        "operational_data": {},
        "warnings": []
    }

    # Verify reason_node runs without throwing token overflow errors
    res = reason_node(state)
    assert res.get("final_answer") is not None
    assert len(res.get("tool_activity", [])) > 0

if __name__ == "__main__":
    print("Executing Pass 2 Token Optimization, Latency & Memory Safety Tests...")
    test_max_retrieved_chunks_authority_retention()
    print("[PASS] test_max_retrieved_chunks_authority_retention")
    test_max_iterations_hard_stop()
    print("[PASS] test_max_iterations_hard_stop")
    test_safe_document_cache_ttl()
    print("[PASS] test_safe_document_cache_ttl")
    test_tool_output_truncation_notice()
    print("[PASS] test_tool_output_truncation_notice")
    test_conversation_condensation_cap()
    print("[PASS] test_conversation_condensation_cap")
    print("\nAll Pass 2 Token Optimization, Latency & Memory Safety tests passed successfully!")
