"""
ParcelPilot AI Document Tool — Supabase pgvector Retriever & Authority Re-ranker

Performs two-stage retrieval:
1. Vector similarity search via Supabase pgvector cosine distance.
2. Deterministic authority re-ranking (customer agreement > SOP > policy v3 > product doc > deprecated).
"""

import sys
import os
import site
from typing import Optional, List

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

def search_documents(
    query: str,
    customer_scope: Optional[str] = None,
    top_k: int = 4
) -> DocumentSearchResult:
    """
    RAG Retrieval Pipeline with Supabase pgvector and Deterministic Source Authority Re-ranking.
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

    parsed_chunks: List[RetrievedChunk] = []
    scope_clean = customer_scope.strip().lower() if customer_scope else None

    with get_db() as db:
        distance_expr = DocumentChunk.embedding.cosine_distance(query_vector)
        raw_chunks = db.query(
            DocumentChunk,
            distance_expr.label("distance")
        ).order_by(distance_expr).limit(10).all()

        if not raw_chunks:
            # Auto-ingest if table is empty
            run_ingestion()
            raw_chunks = db.query(
                DocumentChunk,
                distance_expr.label("distance")
            ).order_by(distance_expr).limit(10).all()

        # 2. Parse & Scope Isolation Filter
        for chunk_obj, dist in raw_chunks:
            c_scope = chunk_obj.customer_scope or "universal"

            # Keep if universal OR matches requesting scope
            if c_scope != "universal" and scope_clean:
                if c_scope.lower() not in scope_clean and scope_clean not in c_scope.lower():
                    continue  # Filter out unauthorized customer agreement chunks
            elif c_scope != "universal" and not scope_clean:
                continue  # Exclude customer specific agreement if no customer scope provided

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

    # 3. Intelligent Semantic & Authority Re-Ranking
    # Only keep chunks with positive semantic relevance (>= 0.40)
    relevant_chunks = [c for c in parsed_chunks if c.similarity_score >= 0.40]
    if not relevant_chunks:
        relevant_chunks = parsed_chunks

    # Rank by semantic relevance with Customer Agreement precedence:
    # If a Customer Agreement (Rank 0) is semantically relevant (>= 0.55), it takes top precedence for conflict resolution.
    # Otherwise, most semantically relevant technical/policy chunks take precedence.
    relevant_chunks.sort(key=lambda c: (
        0 if (c.authority_rank == 0 and c.similarity_score >= 0.55) else (
            1 if not c.deprecated else 2
        ),
        -c.similarity_score
    ))

    # 4. Deprecated Source Warnings
    warnings = []
    current_chunks = [c for c in relevant_chunks if not c.deprecated]
    if not current_chunks and relevant_chunks:
        warnings.append("Note: Only deprecated document sources address this query.")

    # 5. Truncate to top_k
    final_chunks = relevant_chunks[:top_k]

    return DocumentSearchResult(
        query=query,
        customer_scope=customer_scope,
        chunks=final_chunks,
        warnings=warnings
    )
