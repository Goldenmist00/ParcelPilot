"""
ParcelPilot AI — Document Tool (RAG Pipeline with Gemini Embeddings) Package
"""

from .retriever import search_documents
from .ingest import run_ingestion
from .source_registry import SOURCE_REGISTRY, SourceType, SourceStatus
from .schemas import RetrievedChunk, DocumentSearchResult

__all__ = [
    "search_documents",
    "run_ingestion",
    "SOURCE_REGISTRY",
    "SourceType",
    "SourceStatus",
    "RetrievedChunk",
    "DocumentSearchResult"
]
