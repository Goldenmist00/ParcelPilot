"""
ParcelPilot AI — Data Tool (Structured Data Lookup) Package
"""

from .query import (
    get_account,
    get_order,
    get_ticket,
    get_tickets_for_account,
    calculate_sla_status,
    calculate_cancellation_eligibility
)
from .load_data import load_data
from .schemas import (
    AccountResult,
    OrderResult,
    TicketResult,
    SLAStatus,
    CancellationEligibility
)
from .models import Account, Order, Ticket
from .db import engine, get_db

__all__ = [
    "get_account",
    "get_order",
    "get_ticket",
    "get_tickets_for_account",
    "calculate_sla_status",
    "calculate_cancellation_eligibility",
    "load_data",
    "AccountResult",
    "OrderResult",
    "TicketResult",
    "SLAStatus",
    "CancellationEligibility",
    "Account",
    "Order",
    "Ticket",
    "engine",
    "get_db"
]
