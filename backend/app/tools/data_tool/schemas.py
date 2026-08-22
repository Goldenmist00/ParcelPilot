"""
ParcelPilot AI Data Tool — Pydantic Schemas

Defines structured response models returned to the LangGraph agent tool node.
"""

from typing import Optional, List
from pydantic import BaseModel, Field

class AccountResult(BaseModel):
    account_id: str
    customer_name: str
    support_tier: str
    contract_status: str

class OrderResult(BaseModel):
    order_id: str
    account_id: str
    customer_name: Optional[str] = None
    status: str
    carrier: Optional[str] = None
    pickup_time: Optional[str] = None
    delivery_time: Optional[str] = None
    exceptions: Optional[str] = None
    cancellation_fee_standard: float = 45.0

class TicketResult(BaseModel):
    ticket_id: str
    account_id: str
    customer_name: Optional[str] = None
    order_id: Optional[str] = None
    severity: str
    sla_deadline: str
    status: str
    assigned_team: Optional[str] = None

class SLAStatus(BaseModel):
    ticket_id: str
    sla_deadline: str
    time_remaining_minutes: float
    time_remaining_formatted: str
    risk_level: str = Field(..., description="on_track | approaching_breach | breached")
    status: str

class CancellationEligibility(BaseModel):
    order_id: str
    account_id: str
    status: str
    exception_type: Optional[str] = None
    delay_duration_hours: float = 0.0
    standard_fee_applies: bool = Field(
        ...,
        description="Factual indication if standard cancellation fee applies based on order state & exceptions."
    )
