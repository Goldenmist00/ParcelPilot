"""
ParcelPilot AI Document Tool — Test Suite & Inspector Script
"""

import sys
import os
import site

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

from tools.document_tool import run_ingestion, search_documents

def test_document_tool():
    print("=== Step 1: Running PDF Ingestion with Gemini Embeddings ===")
    run_ingestion()
    print("[OK] Document Ingestion Finished.\n")

    print("=== Step 2: Testing Search & Deterministic Authority Ranking (Northstar Scope) ===")
    query = "Can Northstar cancel ORD-1001 without a fee?"
    res = search_documents(query=query, customer_scope="Northstar", top_k=4)

    print(f"Query         : '{res.query}'")
    print(f"Scope         : {res.customer_scope}")
    print(f"Chunks Returned: {len(res.chunks)}\n")

    for idx, c in enumerate(res.chunks, start=1):
        print(f" Rank #{idx} | Authority Rank: {c.authority_rank} (Lower = Higher Authority)")
        print(f" Title     : {c.title}")
        print(f" Doc ID    : {c.doc_id} (v{c.version}) | Status: {c.status.value.upper()}")
        print(f" Type      : {c.source_type.value} | Scope: {c.customer_scope or 'Universal'}")
        print(f" Similarity: {c.similarity_score:.4f}")
        print(f" Snippet   : {c.text[:150]}...")
        print("-" * 60)

    assert len(res.chunks) > 0
    top_chunk = res.chunks[0]
    assert top_chunk.authority_rank == 0, f"Expected Rank 0 chunk, got Rank {top_chunk.authority_rank}"
    assert "Northstar" in top_chunk.title
    print("[OK] Test 1 Passed: Customer agreement (Rank 0) correctly ranked as #1!\n")

    print("=== ALL DOCUMENT TOOL TESTS PASSED CLEANLY! ===")

if __name__ == "__main__":
    test_document_tool()
