"""
ParcelPilot AI Document Tool — Source Registry Module

Defines source metadata schemas, source authority rankings, and loads the
metadata registry from JSON configuration.
"""

import os
import json
from enum import Enum
from typing import Dict, Optional, List
from pydantic import BaseModel, Field

class SourceType(str, Enum):
    GENERAL_POLICY = "general_policy"
    SOP = "sop"
    PRODUCT_DOC = "product_doc"
    CUSTOMER_AGREEMENT = "customer_agreement"

class SourceStatus(str, Enum):
    CURRENT = "current"
    DEPRECATED = "deprecated"

class SourceMeta(BaseModel):
    doc_id: str
    title: str
    source_type: SourceType
    status: SourceStatus
    version: str
    customer_scope: Optional[str] = None
    authority_rank: int = Field(
        ...,
        description="Deterministic authority rank. Lower integer = higher priority (0 highest)."
    )

class SourceRegistry:
    def __init__(self, config_path: Optional[str] = None):
        if not config_path:
            # Default to data/source_registry.json relative to repository root
            base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
            config_path = os.path.join(base_dir, "data", "source_registry.json")
        
        self.config_path = config_path
        self._registry: Dict[str, SourceMeta] = {}
        self.load_registry()

    def load_registry(self):
        if not os.path.exists(self.config_path):
            raise FileNotFoundError(f"Source registry config file not found at: {self.config_path}")
        
        with open(self.config_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            for doc_id, meta in data.items():
                self._registry[doc_id] = SourceMeta(**meta)

    def get(self, doc_id: str) -> Optional[SourceMeta]:
        return self._registry.get(doc_id)

    def list_all(self) -> List[SourceMeta]:
        return list(self._registry.values())

# Global registry singleton instance
source_registry = SourceRegistry()
