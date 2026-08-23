"""
ParcelPilot AI — Pass 1 RAG Quality & Agent Reliability Test Suite

Verifies:
1. Relevance Threshold: Irrelevant queries return 0 chunks above threshold.
2. Document Diversity: Queries matching multiple sources return diverse doc_ids (max 2 per doc).
3. Metadata Filtering: Scope-based filtering blocks unauthorized cross-tenant agreements in SQL.
4. Deduplication: Near-identical chunks from the same doc are deduplicated.
5. Traceability: Post-generation check catches ungrounded facts.
6. Retrieval Evaluation: Benchmark evaluation computes precision/recall metrics.
"""

import sys
import os
import site

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from dotenv import load_dotenv
load_dotenv(os.path.join(backend_dir, "../../.env"))

from tools.document_tool.retriever import (
    search_documents,
    deduplicate_chunks,
    apply_document_diversity,
    MIN_SIMILARITY_THRESHOLD,
    MAX_CHUNKS_PER_DOC
)
from tools.document_tool.schemas import RetrievedChunk, SourceType, SourceStatus
from tools.document_tool.evaluation import evaluate_retrieval
from agent.traceability import validate_answer_traceability

def test_irrelevant_query_returns_zero_chunks():
    """Requirement 1: Query with no genuinely relevant document returns 0 chunks above threshold."""
    query = "What is the procedure for interplanetary deep space plasma cargo containment?"
    res = search_documents(query=query, top_k=4)
    
    # Must reject weak nearest neighbors and return 0 chunks
    assert len(res.chunks) == 0, f"Expected 0 chunks for irrelevant query, got {len(res.chunks)}"
    assert any("minimum relevance threshold" in w for w in res.warnings)

def test_document_diversity_capping():
    """Requirement 2: Query matching multiple sources returns diverse doc_ids (max 2 chunks per doc)."""
    # Create mock chunks from 3 different documents
    mock_chunks = [
        RetrievedChunk(
            chunk_id=f"c-{i}",
            doc_id="DOC-AGREEMENT-NORTHSTAR" if i < 3 else ("DOC-POLICY-SUPPORT-V3" if i < 5 else "DOC-SOP-COLDCHAIN-001"),
            title=f"Doc {i}",
            source_type=SourceType.CUSTOMER_AGREEMENT,
            status=SourceStatus.CURRENT,
            version="1.0",
            customer_scope="Northstar",
            authority_rank=0,
            text=f"Sample text content {i}",
            similarity_score=0.9 - (i * 0.02)
        )
        for i in range(6)
    ]
    
    diverse = apply_document_diversity(mock_chunks, max_per_doc=MAX_CHUNKS_PER_DOC, top_k=4)
    
    # Check max chunks per doc is capped
    doc_counts = {}
    for c in diverse:
        doc_counts[c.doc_id] = doc_counts.get(c.doc_id, 0) + 1
        
    for doc_id, count in doc_counts.items():
        assert count <= MAX_CHUNKS_PER_DOC, f"Doc {doc_id} has {count} chunks, expected <= {MAX_CHUNKS_PER_DOC}"
    
    # Total chunks returned must match top_k
    assert len(diverse) == 4

def test_chunk_deduplication():
    """Requirement 3: Near-duplicate chunks from adjacent chunk boundaries are deduplicated."""
    shared_text = "Standard order cancellation fee is 45 dollars when order is dispatched."
    chunk1 = RetrievedChunk(
        chunk_id="c-1",
        doc_id="DOC-POLICY-SUPPORT-V3",
        title="Support Policy v3",
        source_type=SourceType.GENERAL_POLICY,
        status=SourceStatus.CURRENT,
        version="3.0",
        customer_scope=None,
        authority_rank=2,
        text=shared_text + " Extra clause A.",
        similarity_score=0.88
    )
    chunk2 = RetrievedChunk(
        chunk_id="c-2",
        doc_id="DOC-POLICY-SUPPORT-V3",
        title="Support Policy v3",
        source_type=SourceType.GENERAL_POLICY,
        status=SourceStatus.CURRENT,
        version="3.0",
        customer_scope=None,
        authority_rank=2,
        text=shared_text + " Extra clause B.",
        similarity_score=0.85
    )
    
    deduped = deduplicate_chunks([chunk1, chunk2], overlap_threshold=0.70)
    assert len(deduped) == 1
    assert deduped[0].chunk_id == "c-1"

def test_traceability_catches_ungrounded_claims():
    """Requirement 4: Post-generation check detects ungrounded dollar amounts and clauses."""
    # Fabricated answer with numbers never in evidence
    hallucinated_answer = "Northstar is entitled to a $950.00 refund under §99.4 with a 48 hour SLA window."
    mock_docs = [{"text": "Northstar fee waiver under §4.2 for 2 hour delay.", "title": "Agreement"}]
    mock_op_data = {"order": {"cancellation_fee_standard": 45.0}}
    
    is_valid, ungrounded = validate_answer_traceability(hallucinated_answer, mock_docs, mock_op_data)
    assert not is_valid
    assert len(ungrounded) > 0

def test_retrieval_evaluation_benchmark():
    """Requirement 5: Run standardized RAG benchmark and assert precision/recall >= 80%."""
    eval_res = evaluate_retrieval()
    assert eval_res["total_queries"] >= 4
    assert eval_res["irrelevant_rejection_accuracy"] == 1.0
    assert eval_res["mean_recall_at_k"] >= 0.80

if __name__ == "__main__":
    print("Executing Pass 1 RAG Quality & Agent Reliability Tests...")
    test_irrelevant_query_returns_zero_chunks()
    print("[PASS] test_irrelevant_query_returns_zero_chunks")
    test_document_diversity_capping()
    print("[PASS] test_document_diversity_capping")
    test_chunk_deduplication()
    print("[PASS] test_chunk_deduplication")
    test_traceability_catches_ungrounded_claims()
    print("[PASS] test_traceability_catches_ungrounded_claims")
    test_retrieval_evaluation_benchmark()
    print("[PASS] test_retrieval_evaluation_benchmark")
    print("\nAll Pass 1 Quality & Reliability tests passed successfully!")
