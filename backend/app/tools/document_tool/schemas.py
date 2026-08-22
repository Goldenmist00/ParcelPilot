"""
ParcelPilot AI Document Tool — Pydantic Schemas

Defines structured data models for retrieved vector chunks and search query results.
"""

from typing import List, Optional
from pydantic import BaseModel, Field
from .source_registry import SourceType, SourceStatus

class RetrievedChunk(BaseModel):
    chunk_id: str
    doc_id: str
    title: str
    source_type: SourceType
    status: SourceStatus
    version: str
    customer_scope: Optional[str] = None
    authority_rank: int
    text: str
    similarity_score: float
    deprecated: bool = False
    section: Optional[str] = None

class DocumentSearchResult(BaseModel):
    query: str
    customer_scope: Optional[str] = None
    chunks: List[RetrievedChunk] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
