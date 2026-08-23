"""
ParcelPilot AI — Pass 1 Test Suite (RAG Quality & Agent Reliability)
"""

import sys
import os
import site

# Ensure UTF-8 output encoding for Windows console
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

# Ensure user site packages & backend/app path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_app_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_app_dir not in sys.path:
    sys.path.insert(0, backend_app_dir)

from tools.document_tool import search_documents
from tools.document_tool.eval_retrieval import evaluate_retrieval_quality
from agent.traceability import validate_answer_traceability
from agent import run_agent_investigation

def test_pass1_rag_and_reliability():
    print("=== Step 1: Running Standalone Retrieval Quality Benchmark ===")
    eval_metrics = evaluate_retrieval_quality()
    assert eval_metrics["hit_rate_1"] >= 0.80, f"Expected Hit Rate@1 >= 0.80, got {eval_metrics['hit_rate_1']}"
    assert eval_metrics["mrr"] >= 0.80, f"Expected MRR >= 0.80, got {eval_metrics['mrr']}"
    print("[OK] Retrieval Quality Benchmark Passed!\n")

    print("=== Step 2: Testing 0.60 Minimum Similarity Threshold Cutoff ===")
    # Query with no genuinely relevant documents
    irrelevant_q = "quantum computing server liquid nitrogen cooling specifications"
    res_irrelevant = search_documents(query=irrelevant_q, customer_scope="universal", top_k=4)
    
    print(f"Query           : '{irrelevant_q}'")
    print(f"Chunks Returned : {len(res_irrelevant.chunks)}")
    print(f"Warnings        : {res_irrelevant.warnings}\n")
    assert len(res_irrelevant.chunks) == 0, f"Expected 0 chunks for irrelevant query, got {len(res_irrelevant.chunks)}"
    assert any("0.6" in w for w in res_irrelevant.warnings)
    print("[OK] Test 1 Passed: Irrelevant query returned 0 chunks above 0.60 threshold!\n")

    print("=== Step 3: Testing Document Diversity Capping (Max 2 Chunks per Doc ID) ===")
    broad_q = "cancellation policy, SOP fee waiver, and enterprise agreement terms"
    res_diversity = search_documents(query=broad_q, customer_scope="Northstar", top_k=4)
    
    doc_id_counts = {}
    for c in res_diversity.chunks:
        doc_id_counts[c.doc_id] = doc_id_counts.get(c.doc_id, 0) + 1
        print(f" Chunk ID: {c.chunk_id} | Doc ID: {c.doc_id} | Rank: {c.authority_rank}")

    print(f"\nDoc ID Distribution: {doc_id_counts}")
    for doc_id, count in doc_id_counts.items():
        assert count <= 2, f"Document diversity violation: {doc_id} has {count} chunks (max 2 allowed)"
    assert len(doc_id_counts) >= 2, "Expected diversity across at least 2 distinct documents"
    print("[OK] Test 2 Passed: Document diversity cap (max 2 chunks per doc_id) verified!\n")

    print("=== Step 4: Testing Post-Generation Evidence Traceability Check ===")
    # Test valid grounded answer
    valid_ans = "Under Support Policy v3 §8.1, cancellation fee is $45.00."
    valid_docs = [{"text": "Support Policy v3 §8.1 states cancellation fee is $45.00.", "title": "Support Policy"}]
    is_v, ungrounded_v = validate_answer_traceability(valid_ans, valid_docs, {})
    assert is_v == True
    print("  Grounded Claim Validation: Passed")

    # Test ungrounded / hallucinated dollar amount & clause
    hallucinated_ans = "Under Support Policy v9 §99.4, fee is $999.00."
    is_h, ungrounded_h = validate_answer_traceability(hallucinated_ans, valid_docs, {})
    assert is_h == False
    print(f"  Ungrounded Claim Flagged: {ungrounded_h}")
    print("[OK] Test 3 Passed: Traceability check correctly detected ungrounded claims!\n")

    print("=== Step 5: Testing End-to-End Agent Investigation with Insufficient Evidence Safeguard ===")
    agent_res = run_agent_investigation(
        query="What is the policy for quantum server cooling?",
        requesting_scope="Northstar"
    )
    print(f"Decision Output:\n{agent_res['decision']}\n")
    assert "I don't have sufficient evidence" in agent_res["decision"]
    print("[OK] Test 4 Passed: End-to-end agent triggered insufficient evidence safeguard cleanly!\n")

    print("=== ALL PASS 1 RAG QUALITY & AGENT RELIABILITY TESTS PASSED CLEANLY! ===")

if __name__ == "__main__":
    test_pass1_rag_and_reliability()
