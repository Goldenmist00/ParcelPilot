"""
ParcelPilot AI Document Tool — Retrieval Evaluation Suite

Evaluates RAG retrieval quality across a standardized benchmark dataset, measuring:
- Precision@K
- Recall@K
- Mean Reciprocal Rank (MRR)
- Irrelevant query rejection (Zero false positives above threshold)
"""

import sys
import os
import site
from typing import List, Dict, Any, Optional

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from tools.document_tool.retriever import search_documents

# Standardized Benchmark Queries & Expected Documents
BENCHMARK_DATASET = [
    {
        "id": "Q1-NORTHSTAR-WAIVER",
        "query": "What is the fee waiver policy for Northstar when carrier is delayed over 2 hours?",
        "customer_scope": "Northstar",
        "expected_doc_ids": ["DOC-AGREEMENT-NORTHSTAR"],
        "min_expected_rank": 0
    },
    {
        "id": "Q2-SUPPORT-CANCELLATION",
        "query": "What is the standard cancellation fee under Support Policy v3?",
        "customer_scope": None,
        "expected_doc_ids": ["DOC-POLICY-V3"],
        "min_expected_rank": 2
    },
    {
        "id": "Q3-CREDIT-SOP",
        "query": "How are service credits calculated for dispatched order cancellations under SOP v4?",
        "customer_scope": None,
        "expected_doc_ids": ["DOC-SOP-CREDIT-V4"],
        "min_expected_rank": 1
    },
    {
        "id": "Q4-IRRELEVANT-REJECTION",
        "query": "What is the regulation for interplanetary rocket fuel transport?",
        "customer_scope": None,
        "expected_doc_ids": [],  # Must return 0 chunks above threshold
        "min_expected_rank": None
    },
    {
        "id": "Q5-LUMEN-MSA",
        "query": "What is the LumenWorks agreement clause for critical service outages?",
        "customer_scope": "LumenWorks",
        "expected_doc_ids": ["DOC-AGREEMENT-LUMENWORKS"],
        "min_expected_rank": 0
    }
]

def evaluate_retrieval(
    benchmark: Optional[List[Dict[str, Any]]] = None,
    top_k: int = 4
) -> Dict[str, Any]:
    """
    Executes RAG retrieval against benchmark dataset and computes quality metrics:
    - Precision@K: % of retrieved chunks belonging to expected documents
    - Recall@K: % of expected documents retrieved in top-k
    - MRR (Mean Reciprocal Rank): 1 / rank of first relevant document
    - Rejection Accuracy: % of irrelevant queries correctly yielding 0 chunks
    """
    dataset = benchmark or BENCHMARK_DATASET
    results = []
    
    total_queries = len(dataset)
    precision_scores = []
    recall_scores = []
    reciprocal_ranks = []
    irrelevant_rejections = 0
    total_irrelevant_queries = 0

    for item in dataset:
        q_id = item["id"]
        query = item["query"]
        scope = item.get("customer_scope")
        expected = set(item.get("expected_doc_ids", []))

        search_res = search_documents(query=query, customer_scope=scope, top_k=top_k)
        retrieved_doc_ids = [c.doc_id for c in search_res.chunks]
        unique_retrieved_docs = list(dict.fromkeys(retrieved_doc_ids))

        # Check for unanswerable/irrelevant query
        if not expected:
            total_irrelevant_queries += 1
            is_rejected = len(retrieved_doc_ids) == 0
            if is_rejected:
                irrelevant_rejections += 1
            results.append({
                "id": q_id,
                "query": query,
                "expected": list(expected),
                "retrieved": unique_retrieved_docs,
                "precision": 1.0 if is_rejected else 0.0,
                "recall": 1.0 if is_rejected else 0.0,
                "mrr": 1.0 if is_rejected else 0.0,
                "passed": is_rejected
            })
            precision_scores.append(1.0 if is_rejected else 0.0)
            recall_scores.append(1.0 if is_rejected else 0.0)
            reciprocal_ranks.append(1.0 if is_rejected else 0.0)
            continue

        # Calculate Precision@K
        relevant_retrieved = [d for d in retrieved_doc_ids if d in expected]
        precision = len(relevant_retrieved) / len(retrieved_doc_ids) if retrieved_doc_ids else 0.0
        precision_scores.append(precision)

        # Calculate Recall@K
        matched_expected = [d for d in expected if d in retrieved_doc_ids]
        recall = len(matched_expected) / len(expected) if expected else 1.0
        recall_scores.append(recall)

        # Calculate MRR
        rr = 0.0
        for rank_idx, doc_id in enumerate(retrieved_doc_ids, start=1):
            if doc_id in expected:
                rr = 1.0 / rank_idx
                break
        reciprocal_ranks.append(rr)

        passed = recall >= 1.0 and rr > 0.0

        results.append({
            "id": q_id,
            "query": query,
            "expected": list(expected),
            "retrieved": unique_retrieved_docs,
            "precision": round(precision, 3),
            "recall": round(recall, 3),
            "mrr": round(rr, 3),
            "passed": passed
        })

    avg_precision = sum(precision_scores) / total_queries if total_queries else 0.0
    avg_recall = sum(recall_scores) / total_queries if total_queries else 0.0
    mean_mrr = sum(reciprocal_ranks) / total_queries if total_queries else 0.0
    rejection_rate = irrelevant_rejections / total_irrelevant_queries if total_irrelevant_queries else 1.0

    summary = {
        "total_queries": total_queries,
        "mean_precision_at_k": round(avg_precision, 4),
        "mean_recall_at_k": round(avg_recall, 4),
        "mean_reciprocal_rank": round(mean_mrr, 4),
        "irrelevant_rejection_accuracy": round(rejection_rate, 4),
        "all_passed": all(r["passed"] for r in results),
        "details": results
    }

    return summary

if __name__ == "__main__":
    print("Running ParcelPilot RAG Retrieval Benchmark...")
    eval_res = evaluate_retrieval()
    print(f"\nBenchmark Summary:")
    print(f"- Total Queries: {eval_res['total_queries']}")
    print(f"- Mean Precision@K: {eval_res['mean_precision_at_k'] * 100:.1f}%")
    print(f"- Mean Recall@K: {eval_res['mean_recall_at_k'] * 100:.1f}%")
    print(f"- Mean Reciprocal Rank (MRR): {eval_res['mean_reciprocal_rank']:.3f}")
    print(f"- Irrelevant Query Rejection Rate: {eval_res['irrelevant_rejection_accuracy'] * 100:.1f}%")
    print(f"- All Tests Passed: {eval_res['all_passed']}\n")
    for d in eval_res["details"]:
        status = "PASSED" if d["passed"] else "FAILED"
        print(f"[{status}] {d['id']}: Precision={d['precision']}, Recall={d['recall']}, MRR={d['mrr']}")
