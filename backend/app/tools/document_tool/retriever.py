"""
ParcelPilot AI Document Tool — Supabase pgvector Retriever & Authority Re-ranker

Performs two-stage retrieval:
1. SQL-level vector similarity search via Supabase pgvector with tenant scope filtering.
2. Minimum similarity threshold (0.60 calibrated for Gemini embeddings) cutoff, deduplication, document diversity capping, and authority re-ranking.
"""

import sys
import os
import site
import re
from typing import Optional, List, Dict
from sqlalchemy import or_, func

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from tools.data_tool.db import get_db
from tools.document_tool.models import DocumentChunk
from tools.document_tool.schemas import RetrievedChunk, DocumentSearchResult
from tools.document_tool.source_registry import SourceType, SourceStatus
from tools.document_tool.ingest import get_raw_embeddings_model, run_ingestion

# Calibrated threshold for Gemini text-embedding-004 (relevant matches >= 0.60; noise < 0.58)
MIN_SIMILARITY_THRESHOLD = 0.60
MAX_CHUNKS_PER_DOC = 2

def compute_text_similarity(t1: str, t2: str) -> float:
    """Calculates word overlap ratio between two chunk strings for deduplication."""
    words1 = set(re.findall(r"\w+", t1.lower()))
    words2 = set(re.findall(r"\w+", t2.lower()))
    if not words1 or not words2:
        return 0.0
    intersection = words1.intersection(words2)
    smaller = min(len(words1), len(words2))
    return len(intersection) / float(smaller)

def deduplicate_chunks(chunks: List[RetrievedChunk], overlap_threshold: float = 0.75) -> List[RetrievedChunk]:
    """Removes near-duplicate chunks from the same document."""
    unique_chunks: List[RetrievedChunk] = []
    for chunk in chunks:
        is_dup = False
        for kept in unique_chunks:
            if kept.doc_id == chunk.doc_id:
                if compute_text_similarity(kept.text, chunk.text) >= overlap_threshold:
                    is_dup = True
                    break
        if not is_dup:
            unique_chunks.append(chunk)
    return unique_chunks

def apply_document_diversity(chunks: List[RetrievedChunk], max_per_doc: int = MAX_CHUNKS_PER_DOC, top_k: int = 4) -> List[RetrievedChunk]:
    """Caps max chunks per doc_id to ensure source diversity across results."""
    doc_counts: Dict[str, int] = {}
    diverse_chunks: List[RetrievedChunk] = []
    overflow_chunks: List[RetrievedChunk] = []

    for c in chunks:
        current_count = doc_counts.get(c.doc_id, 0)
        if current_count < max_per_doc:
            doc_counts[c.doc_id] = current_count + 1
            diverse_chunks.append(c)
        else:
            overflow_chunks.append(c)

    if len(diverse_chunks) < top_k and overflow_chunks:
        needed = top_k - len(diverse_chunks)
        diverse_chunks.extend(overflow_chunks[:needed])

    return diverse_chunks[:top_k]

def search_documents(
    query: str,
    customer_scope: Optional[str] = None,
    top_k: int = 4
) -> DocumentSearchResult:
    """
    RAG Retrieval Pipeline with Supabase pgvector SQL metadata filtering,
    calibrated similarity cutoff (0.60), chunk deduplication, diversity capping, and authority re-ranking.
    """
    embed_model = get_raw_embeddings_model()
    if not embed_model:
        return DocumentSearchResult(
            query=query,
            customer_scope=customer_scope,
            chunks=[],
            warnings=["Gemini embedding model unavailable. Please check GOOGLE_API_KEY in .env."]
        )

    # 1. Generate query embedding vector
    query_vector = embed_model.embed_query(query)
    scope_clean = customer_scope.strip().lower() if customer_scope else None

    # 2. Vector query with SQL-level tenant scope filtering
    parsed_chunks: List[RetrievedChunk] = []

    with get_db() as db:
        distance_expr = DocumentChunk.embedding.cosine_distance(query_vector)

        # SQL Filter: Universal chunks OR matching customer scope
        filter_conditions = [
            DocumentChunk.customer_scope == None,
            DocumentChunk.customer_scope == "universal"
        ]
        if scope_clean:
            filter_conditions.append(func.lower(DocumentChunk.customer_scope) == scope_clean)

        query_builder = db.query(
            DocumentChunk,
            distance_expr.label("distance")
        ).filter(or_(*filter_conditions))

        raw_chunks = query_builder.order_by(distance_expr).limit(15).all()

        if not raw_chunks:
            # Auto-ingest if table empty
            run_ingestion()
            raw_chunks = query_builder.order_by(distance_expr).limit(15).all()

        # Parse and compute similarity scores
        for chunk_obj, dist in raw_chunks:
            sim_score = max(0.0, round(1.0 - float(dist or 0.0), 4))

            chunk = RetrievedChunk(
                chunk_id=chunk_obj.id,
                doc_id=chunk_obj.doc_id,
                title=chunk_obj.title,
                source_type=SourceType(chunk_obj.source_type),
                status=SourceStatus(chunk_obj.status),
                version=chunk_obj.version,
                customer_scope=chunk_obj.customer_scope,
                authority_rank=int(chunk_obj.authority_rank),
                text=chunk_obj.text,
                similarity_score=sim_score,
                deprecated=bool(chunk_obj.deprecated)
            )
            parsed_chunks.append(chunk)

    # 3. Minimum Similarity Threshold Cutoff (0.60)
    above_threshold = [c for c in parsed_chunks if c.similarity_score >= MIN_SIMILARITY_THRESHOLD]

    if not above_threshold:
        return DocumentSearchResult(
            query=query,
            customer_scope=customer_scope,
            chunks=[],
            warnings=[f"No policy documents meeting the minimum relevance threshold ({MIN_SIMILARITY_THRESHOLD}) were found for this query."]
        )

    # 4. Near-Duplicate Chunk Deduplication
    deduped = deduplicate_chunks(above_threshold, overlap_threshold=0.75)

    # 5. Semantic Similarity & Authority Re-Ranking
    # Precedence Rule: Customer Agreement (Rank 0 if sim >= 0.60) takes top tier, followed by highest semantic similarity
    deduped.sort(key=lambda c: (
        0 if (c.authority_rank == 0 and c.similarity_score >= 0.60) else (
            1 if not c.deprecated else 2
        ),
        -c.similarity_score,
        c.authority_rank
    ))

    # 6. Document Diversity Cap (Max 2 chunks per doc_id)
    diverse_chunks = apply_document_diversity(deduped, max_per_doc=MAX_CHUNKS_PER_DOC, top_k=top_k)

    # 7. Deprecated Source Warnings
    warnings = []
    current_chunks = [c for c in diverse_chunks if not c.deprecated]
    if not current_chunks and diverse_chunks:
        warnings.append("Note: Only deprecated document sources address this query.")

    return DocumentSearchResult(
        query=query,
        customer_scope=customer_scope,
        chunks=diverse_chunks,
        warnings=warnings
    )
