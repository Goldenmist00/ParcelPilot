"""
ParcelPilot AI — Interactive RAG Query Inspector

Run custom queries against the Document Tool RAG pipeline to test vector search,
scope filtering, and deterministic authority resolution.

Usage:
  python query_rag.py "Can Northstar cancel ORD-1001 without a fee?" --scope Northstar
  python query_rag.py "What is the barcode label remediation SOP?"
"""

import sys
import os
import site
import argparse

# Ensure UTF-8 encoding for Windows console
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

# Add user site packages & backend root
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from tools.document_tool import search_documents

def run_query_inspector(query: str, customer_scope: str = None, top_k: int = 4):
    print("\n" + "="*70)
    print(f" 🔍 PARCELPILOT AI RAG INSPECTOR")
    print("="*70)
    print(f" Query         : \"{query}\"")
    print(f" Customer Scope: {customer_scope or 'None (Universal General Policy)'}")
    print(f" Top-K Requested: {top_k}")
    print("="*70 + "\n")

    result = search_documents(query=query, customer_scope=customer_scope, top_k=top_k)

    if result.warnings:
        print("⚠️ WARNINGS:")
        for w in result.warnings:
            print(f"  • {w}")
        print()

    if not result.chunks:
        print("❌ No matching chunks found in ChromaDB vector store.")
        return

    print(f"✅ RETRIEVED & RANKED CHUNKS ({len(result.chunks)} returned):\n")

    for idx, chunk in enumerate(result.chunks, 1):
        status_flag = "DEPRECATED ⚠️" if chunk.deprecated else "CURRENT ✓"
        scope_str = chunk.customer_scope if chunk.customer_scope else "All Accounts"
        
        print(f"──────────────────────────────────────────────────────────────────────")
        print(f" Rank #{idx} | Authority Tier: {chunk.authority_rank} (Lower = Higher Authority)")
        print(f" Title     : {chunk.title}")
        print(f" Doc ID    : {chunk.doc_id} ({chunk.version}) | Status: {status_flag}")
        print(f" Type      : {chunk.source_type.value} | Scope: {scope_str}")
        print(f" Similarity: {chunk.similarity_score:.4f}")
        print(f"──────────────────────────────────────────────────────────────────────")
        print(" Excerpt:")
        lines = chunk.text.strip().split("\n")
        for line in lines[:8]:
            print(f"   {line}")
        if len(lines) > 8:
            print("   ...")
        print("\n")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="ParcelPilot AI RAG Query Inspector")
    parser.add_argument("query", type=str, nargs="?", default="Can Northstar cancel ORD-1001 without a fee?", help="Search query string")
    parser.add_argument("--scope", type=str, default="Northstar", help="Requesting customer scope (e.g. Northstar, LumenWorks)")
    parser.add_argument("--top_k", type=int, default=4, help="Number of chunks to return")
    
    args = parser.parse_args()
    run_query_inspector(query=args.query, customer_scope=args.scope, top_k=args.top_k)
