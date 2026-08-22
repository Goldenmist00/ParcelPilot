"""
ParcelPilot AI Document Tool — Runtime Retriever

Implements two-stage RAG retrieval:
1. Vector similarity search (wide net top 8-10 chunks)
2. Deterministic scope filtering + authority resolution ranking
"""

from typing import List, Optional
from .ingest import get_chroma_client, get_embeddings_function
from .schemas import RetrievedChunk, DocumentSearchResult
from .source_registry import SourceType, SourceStatus

def search_documents(
    query: str,
    customer_scope: Optional[str] = None,
    top_k: int = 4
) -> DocumentSearchResult:
    """
    Runtime entrypoint for LangGraph Document Tool.
    
    Parameters:
    - query: User or agent inquiry string.
    - customer_scope: Requesting customer account scope (e.g. 'Northstar' or 'LumenWorks').
    - top_k: Maximum final ranked chunks to return.
    
    Returns:
    - DocumentSearchResult containing ranked chunks and warnings.
    """
    client = get_chroma_client()
    embedding_fn = get_embeddings_function()
    
    try:
        collection = client.get_collection(
            name="parcelpilot_docs",
            embedding_function=embedding_fn
        )
    except Exception:
        # If collection does not exist, run ingestion first
        from .ingest import run_ingestion
        run_ingestion()
        collection = client.get_collection(
            name="parcelpilot_docs",
            embedding_function=embedding_fn
        )

    # 1. Cast a wide net via vector similarity search (top 10 candidate chunks)
    results = collection.query(
        query_texts=[query],
        n_results=10
    )

    if not results or not results.get("documents") or not results["documents"][0]:
        return DocumentSearchResult(query=query, customer_scope=customer_scope, chunks=[], warnings=["No matching document chunks found."])

    documents = results["documents"][0]
    metadatas = results["metadatas"][0]
    distances = results["distances"][0] if results.get("distances") else [0.0] * len(documents)

    raw_candidates: List[RetrievedChunk] = []

    for doc_text, meta, dist in zip(documents, metadatas, distances):
        # Convert distance to similarity score (higher = more similar)
        similarity = 1.0 / (1.0 + float(dist)) if dist is not None else 0.5
        
        chunk_customer_scope = meta.get("customer_scope")
        if chunk_customer_scope == "NONE":
            chunk_customer_scope = None

        chunk = RetrievedChunk(
            chunk_id=meta["chunk_id"],
            doc_id=meta["doc_id"],
            title=meta["title"],
            source_type=SourceType(meta["source_type"]),
            status=SourceStatus(meta["status"]),
            version=meta["version"],
            customer_scope=chunk_customer_scope,
            authority_rank=int(meta["authority_rank"]),
            text=doc_text,
            similarity_score=round(similarity, 4),
            deprecated=(meta["status"] == "deprecated")
        )
        raw_candidates.append(chunk)

    # 2. Scope Filter: Keep chunks where customer_scope is None (universal) OR matches requested scope
    scoped_candidates: List[RetrievedChunk] = []
    for c in raw_candidates:
        if c.customer_scope is None:
            scoped_candidates.append(c)
        elif customer_scope and c.customer_scope.lower() == customer_scope.lower():
            scoped_candidates.append(c)

    if not scoped_candidates:
        # Fallback to raw candidates if strict scoping filtered out everything
        scoped_candidates = raw_candidates

    # 3. Deterministic Authority Resolution
    current_chunks = [c for c in scoped_candidates if c.status == SourceStatus.CURRENT]
    deprecated_chunks = [c for c in scoped_candidates if c.status == SourceStatus.DEPRECATED]

    warnings: List[str] = []

    if current_chunks:
        # Sort current chunks by authority_rank (ascending: 0 highest), then by similarity_score (descending)
        current_chunks.sort(key=lambda c: (c.authority_rank, -c.similarity_score))
        final_chunks = current_chunks[:top_k]
    else:
        # Only deprecated chunks available
        deprecated_chunks.sort(key=lambda c: (c.authority_rank, -c.similarity_score))
        final_chunks = deprecated_chunks[:top_k]
        warnings.append("Only deprecated sources found addressing this query. Policy may be outdated.")

    return DocumentSearchResult(
        query=query,
        customer_scope=customer_scope,
        chunks=final_chunks,
        warnings=warnings
    )
