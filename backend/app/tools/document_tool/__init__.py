"""
ParcelPilot AI — Document Tool (RAG Pipeline) Package
"""

from .retriever import search_documents
from .ingest import run_ingestion
from .schemas import DocumentSearchResult, RetrievedChunk
from .source_registry import SourceMeta, SourceType, SourceStatus, source_registry

__all__ = [
    "search_documents",
    "run_ingestion",
    "DocumentSearchResult",
    "RetrievedChunk",
    "SourceMeta",
    "SourceType",
    "SourceStatus",
    "source_registry"
]
