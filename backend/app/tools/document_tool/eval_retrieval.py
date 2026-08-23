"""
ParcelPilot AI Document Tool — Retrieval Quality Benchmark

Evaluates retrieval Hit Rate@1, Mean Reciprocal Rank (MRR), and Recall@K against benchmark queries.
"""

import sys
import os
import site
from typing import List, Dict, Any, Tuple

# Ensure UTF-8 output encoding for Windows console
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from tools.document_tool.retriever import search_documents

# Benchmark test dataset
BENCHMARK_SUITE = [
    {
        "query": "Can Northstar cancel ORD-1001 without a fee?",
        "scope": "Northstar",
        "expected_doc_ids": ["DOC-AGREEMENT-NORTHSTAR", "DOC-SOP-CREDIT-V4"]
    },
    {
        "query": "What is the standard cancellation fee under Support Policy v3?",
        "scope": "universal",
        "expected_doc_ids": ["DOC-POLICY-V3", "DOC-SOP-CREDIT-V4"]
    },
    {
        "query": "How do I configure webhook integrations for ParcelPilot API?",
        "scope": "universal",
        "expected_doc_ids": ["DOC-PRODUCT-GUIDE"]
    },
    {
        "query": "LumenWorks service agreement cancellation terms",
        "scope": "LumenWorks",
        "expected_doc_ids": ["DOC-AGREEMENT-LUMENWORKS"]
    },
    {
        "query": "Quantum computer liquid nitrogen cooling server specs",
        "scope": "universal",
        "expected_doc_ids": []  # Irrelevant query, expect 0 chunks
    }
]

def evaluate_retrieval_quality() -> Dict[str, float]:
    """Runs retrieval evaluation and returns Hit Rate@1, Recall@K, and MRR metrics."""
    print("="*70)
    print(" 🎯 PARCELPILOT RAG RETRIEVAL QUALITY BENCHMARK EVALUATION")
    print("="*70 + "\n")

    total_mrr = 0.0
    total_recall = 0.0
    total_hit1 = 0.0
    valid_cases = 0

    for idx, test_case in enumerate(BENCHMARK_SUITE, start=1):
        q = test_case["query"]
        scope = test_case["scope"]
        expected = test_case["expected_doc_ids"]

        res = search_documents(query=q, customer_scope=scope, top_k=2)
        retrieved_doc_ids = list(dict.fromkeys([c.doc_id for c in res.chunks]))

        if not expected:
            # Irrelevant query case: success if 0 chunks returned
            is_clean_rejection = len(retrieved_doc_ids) == 0
            hit1 = 1.0 if is_clean_rejection else 0.0
            rec = 1.0 if is_clean_rejection else 0.0
            mrr = 1.0 if is_clean_rejection else 0.0
            print(f"Test #{idx} (Negative Benchmark): '{q}'")
            print(f"  Result: {'✅ Clean Rejection (0 chunks)' if is_clean_rejection else '❌ False Positive'}\n")
        else:
            hits = [d for d in retrieved_doc_ids if d in expected]
            hit1 = 1.0 if (retrieved_doc_ids and retrieved_doc_ids[0] in expected) else 0.0
            rec = len(hits) / float(len(expected))
            
            mrr = 0.0
            for rank, doc_id in enumerate(retrieved_doc_ids, start=1):
                if doc_id in expected:
                    mrr = 1.0 / float(rank)
                    break

            print(f"Test #{idx}: '{q}' (Scope: {scope})")
            print(f"  Retrieved Top Doc IDs: {retrieved_doc_ids}")
            print(f"  Expected Doc IDs     : {expected}")
            print(f"  Hit@1: {hit1:.2f} | Recall: {rec:.2f} | MRR: {mrr:.2f}\n")

        total_hit1 += hit1
        total_recall += rec
        total_mrr += mrr
        valid_cases += 1

    avg_hit1 = total_hit1 / float(valid_cases)
    avg_recall = total_recall / float(valid_cases)
    avg_mrr = total_mrr / float(valid_cases)

    print("="*70)
    print(f" 📊 FINAL METRICS: Hit Rate@1: {avg_hit1:.4f} | Recall: {avg_recall:.4f} | MRR: {avg_mrr:.4f}")
    print("="*70 + "\n")

    return {"hit_rate_1": avg_hit1, "recall": avg_recall, "mrr": avg_mrr, "precision": avg_hit1}

if __name__ == "__main__":
    evaluate_retrieval_quality()
