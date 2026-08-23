"""
ParcelPilot AI Document Tool — Supabase pgvector Model
"""

from sqlalchemy import Column, String, Text, Integer, Boolean
from pgvector.sqlalchemy import Vector
from tools.data_tool.db import Base

class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String(100), primary_key=True, index=True)
    doc_id = Column(String(100), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    source_type = Column(String(50), nullable=False)
    status = Column(String(50), nullable=False)
    version = Column(String(50), nullable=False)
    customer_scope = Column(String(100), nullable=False, default="universal", index=True)
    authority_rank = Column(Integer, nullable=False, default=2)
    deprecated = Column(Boolean, default=False)
    text = Column(Text, nullable=False)
    embedding = Column(Vector(3072), nullable=True)
