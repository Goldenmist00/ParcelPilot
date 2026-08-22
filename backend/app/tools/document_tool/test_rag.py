"""
ParcelPilot AI Document Tool — Test Suite & Verification Script
"""

import sys
import os
import site

# Ensure stdout uses UTF-8 encoding on Windows console
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

# Ensure user site packages are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

# Add backend root to sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from tools.document_tool import search_documents, run_ingestion

def test_document_tool():
    print("=== Step 1: Running Document Ingestion ===")
    run_ingestion()
    print("[OK] Ingestion finished.\n")

    print("=== Step 2: Testing Query 1 — Northstar Order Cancellation (Scope: Northstar) ===")
    res1 = search_documents("Can Northstar cancel ORD-1001 without a fee?", customer_scope="Northstar", top_k=3)
    print(f"Query: '{res1.query}' | Scope: '{res1.customer_scope}' | Warnings: {res1.warnings}")
    for idx, c in enumerate(res1.chunks, 1):
        print(f"  [{idx}] {c.title} (DocID: {c.doc_id}, Authority Rank: {c.authority_rank}, Scope: {c.customer_scope})")
        print(f"      Excerpt: {c.text[:120]}...\n")

    # Verification 1: Top chunk must be Northstar Enterprise Agreement (authority_rank=0)
    assert len(res1.chunks) > 0, "No chunks returned for Northstar query!"
    assert res1.chunks[0].doc_id == "DOC-AGREEMENT-NORTHSTAR", f"Expected Northstar Agreement rank #1, got {res1.chunks[0].doc_id}"
    assert res1.chunks[0].authority_rank == 0, f"Expected authority rank 0, got {res1.chunks[0].authority_rank}"
    print("[OK] Test 1 Passed: Northstar Enterprise Agreement (§4.2 Fee Waiver, Rank 0) correctly overrides general policy!\n")

    print("=== Step 3: Testing Query 2 — LumenWorks Cancellation SLA (Scope: LumenWorks) ===")
    res2 = search_documents("What is LumenWorks fee waiver threshold?", customer_scope="LumenWorks", top_k=3)
    print(f"Query: '{res2.query}' | Scope: '{res2.customer_scope}'")
    for idx, c in enumerate(res2.chunks, 1):
        print(f"  [{idx}] {c.title} (DocID: {c.doc_id}, Authority Rank: {c.authority_rank}, Scope: {c.customer_scope})")
    assert res2.chunks[0].doc_id == "DOC-AGREEMENT-LUMENWORKS", f"Expected LumenWorks Agreement rank #1, got {res2.chunks[0].doc_id}"
    print("[OK] Test 2 Passed: LumenWorks Agreement (Rank 0) correctly selected for LumenWorks scope!\n")

    print("=== Step 4: Testing Query 3 — Deprecated Legacy Policy Query ===")
    res3 = search_documents("What was the flat cancellation penalty under legacy policy v2?", customer_scope=None, top_k=2)
    print(f"Query: '{res3.query}' | Warnings: {res3.warnings}")
    for idx, c in enumerate(res3.chunks, 1):
        print(f"  [{idx}] {c.title} (Status: {c.status}, Deprecated: {c.deprecated}, Rank: {c.authority_rank})")

    print("=== ALL RAG PIPELINE TESTS PASSED CLEANLY! ===")

if __name__ == "__main__":
    test_document_tool()
