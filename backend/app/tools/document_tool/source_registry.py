"""
ParcelPilot AI Document Tool — Source Registry & Authority Hierarchy

Defines source metadata, authority ranking rules, and registry mapping for all 6 PDF documents.
"""

from typing import Optional, Dict
from enum import Enum
from pydantic import BaseModel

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
    authority_rank: int

# Registry mapping doc_id -> SourceMeta
SOURCE_REGISTRY: Dict[str, SourceMeta] = {
    "DOC-POLICY-V3": SourceMeta(
        doc_id="DOC-POLICY-V3",
        title="ParcelPilot Support Policy v3",
        source_type=SourceType.GENERAL_POLICY,
        status=SourceStatus.CURRENT,
        version="3.0",
        customer_scope=None,
        authority_rank=2
    ),
    "DOC-POLICY-V2": SourceMeta(
        doc_id="DOC-POLICY-V2",
        title="ParcelPilot Support Policy v2 (Outdated)",
        source_type=SourceType.GENERAL_POLICY,
        status=SourceStatus.DEPRECATED,
        version="2.0",
        customer_scope=None,
        authority_rank=99
    ),
    "DOC-SOP-CREDIT-V4": SourceMeta(
        doc_id="DOC-SOP-CREDIT-V4",
        title="Cancellation and Service Credit SOP v4",
        source_type=SourceType.SOP,
        status=SourceStatus.CURRENT,
        version="4.0",
        customer_scope=None,
        authority_rank=1
    ),
    "DOC-PRODUCT-GUIDE": SourceMeta(
        doc_id="DOC-PRODUCT-GUIDE",
        title="Product Operations & Integration Guide",
        source_type=SourceType.PRODUCT_DOC,
        status=SourceStatus.CURRENT,
        version="1.0",
        customer_scope=None,
        authority_rank=3
    ),
    "DOC-AGREEMENT-NORTHSTAR": SourceMeta(
        doc_id="DOC-AGREEMENT-NORTHSTAR",
        title="Northstar Logistics Enterprise Agreement",
        source_type=SourceType.CUSTOMER_AGREEMENT,
        status=SourceStatus.CURRENT,
        version="2.4",
        customer_scope="Northstar",
        authority_rank=0
    ),
    "DOC-AGREEMENT-LUMENWORKS": SourceMeta(
        doc_id="DOC-AGREEMENT-LUMENWORKS",
        title="LumenWorks Master Service Agreement",
        source_type=SourceType.CUSTOMER_AGREEMENT,
        status=SourceStatus.CURRENT,
        version="1.8",
        customer_scope="LumenWorks",
        authority_rank=0
    )
}

def get_source_meta(doc_id: str) -> Optional[SourceMeta]:
    """Retrieves SourceMeta for a given doc_id from registry."""
    return SOURCE_REGISTRY.get(doc_id)
