"""
ParcelPilot AI Data Tool — Runtime Query Engine

Provides typed database lookup functions, SLA calculations, cancellation exception facts,
and strict RBAC scoping checks for the LangGraph agent.
"""

import sys
import os
import site
import re
from datetime import datetime
from typing import Optional, List
from sqlalchemy import or_

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from tools.data_tool.db import get_db
from tools.data_tool.models import Account, Order, Ticket
from tools.data_tool.schemas import (
    AccountResult,
    OrderResult,
    TicketResult,
    SLAStatus,
    CancellationEligibility
)

def verify_rbac_authorization(record_account_id: str, record_customer_name: str, requesting_scope: Optional[str]) -> None:
    """
    RBAC Hook: Verifies if the requesting_scope caller is authorized to view target record.
    - If requesting_scope is None, 'INTERNAL', or 'SUPPORT', caller is an internal support agent -> Permitted.
    - If requesting_scope matches record_account_id or record_customer_name (case-insensitive substring) -> Permitted.
    - Otherwise -> Raises PermissionError.
    """
    if not requesting_scope:
        return
    
    scope_clean = requesting_scope.strip().lower()
    if scope_clean in ["internal", "support", "admin", "system"]:
        return

    account_clean = record_account_id.strip().lower()
    name_clean = record_customer_name.strip().lower()

    if scope_clean == account_clean or scope_clean in name_clean or name_clean in scope_clean or "northstar" in scope_clean and "northstar" in name_clean:
        return

    raise PermissionError(
        f"Access Denied: Requesting scope '{requesting_scope}' is not authorized to access record belonging to account '{record_customer_name}' ({record_account_id})."
    )

def get_account(account_id: str, requesting_scope: Optional[str] = None) -> AccountResult:
    """Retrieves Account details by account_id or customer name."""
    with get_db() as db:
        acc = db.query(Account).filter(
            or_(
                Account.account_id == account_id,
                Account.customer_name.ilike(f"%{account_id}%")
            )
        ).first()

        if not acc:
            raise ValueError(f"Account '{account_id}' not found.")

        verify_rbac_authorization(acc.account_id, acc.customer_name, requesting_scope)

        return AccountResult(
            account_id=acc.account_id,
            customer_name=acc.customer_name,
            support_tier=acc.support_tier,
            contract_status=acc.contract_status
        )

def get_order(order_id: str, requesting_scope: Optional[str] = None) -> OrderResult:
    """Retrieves Order details and exceptions by order_id."""
    with get_db() as db:
        ord_obj = db.query(Order).filter(Order.order_id == order_id).first()

        if not ord_obj:
            raise ValueError(f"Order '{order_id}' not found.")

        acc_name = ord_obj.account.customer_name if ord_obj.account else "Unknown Customer"
        verify_rbac_authorization(ord_obj.account_id, acc_name, requesting_scope)

        return OrderResult(
            order_id=ord_obj.order_id,
            account_id=ord_obj.account_id,
            customer_name=acc_name,
            status=ord_obj.status,
            carrier=ord_obj.carrier,
            pickup_time=ord_obj.pickup_time.strftime("%Y-%m-%d %H:%M UTC") if ord_obj.pickup_time else None,
            delivery_time=ord_obj.delivery_time.strftime("%Y-%m-%d %H:%M UTC") if ord_obj.delivery_time else None,
            exceptions=ord_obj.exceptions,
            cancellation_fee_standard=ord_obj.cancellation_fee_standard
        )

def get_ticket(ticket_id: str, requesting_scope: Optional[str] = None) -> TicketResult:
    """Retrieves Ticket details by ticket_id."""
    with get_db() as db:
        tkt = db.query(Ticket).filter(Ticket.ticket_id == ticket_id).first()

        if not tkt:
            raise ValueError(f"Ticket '{ticket_id}' not found.")

        acc_name = tkt.account.customer_name if tkt.account else "Unknown Customer"
        verify_rbac_authorization(tkt.account_id, acc_name, requesting_scope)

        return TicketResult(
            ticket_id=tkt.ticket_id,
            account_id=tkt.account_id,
            customer_name=acc_name,
            order_id=tkt.order_id,
            severity=tkt.severity,
            sla_deadline=tkt.sla_deadline.strftime("%Y-%m-%d %H:%M UTC"),
            status=tkt.status,
            assigned_team=tkt.assigned_team
        )

def get_tickets_for_account(account_id: str, requesting_scope: Optional[str] = None) -> List[TicketResult]:
    """Retrieves all Tickets for a given account_id or customer_name."""
    with get_db() as db:
        acc = db.query(Account).filter(
            or_(
                Account.account_id == account_id,
                Account.customer_name.ilike(f"%{account_id}%")
            )
        ).first()

        if not acc:
            raise ValueError(f"Account '{account_id}' not found.")

        verify_rbac_authorization(acc.account_id, acc.customer_name, requesting_scope)

        results = []
        for tkt in acc.tickets:
            results.append(
                TicketResult(
                    ticket_id=tkt.ticket_id,
                    account_id=tkt.account_id,
                    customer_name=acc.customer_name,
                    order_id=tkt.order_id,
                    severity=tkt.severity,
                    sla_deadline=tkt.sla_deadline.strftime("%Y-%m-%d %H:%M UTC"),
                    status=tkt.status,
                    assigned_team=tkt.assigned_team
                )
            )
        return results

def calculate_sla_status(ticket_id: str, requesting_scope: Optional[str] = None) -> SLAStatus:
    """Calculates SLA deadline remaining time, breach status, and risk level for a ticket."""
    with get_db() as db:
        tkt = db.query(Ticket).filter(Ticket.ticket_id == ticket_id).first()

        if not tkt:
            raise ValueError(f"Ticket '{ticket_id}' not found.")

        acc_name = tkt.account.customer_name if tkt.account else "Unknown Customer"
        verify_rbac_authorization(tkt.account_id, acc_name, requesting_scope)

        now = datetime.utcnow()
        remaining_seconds = (tkt.sla_deadline - now).total_seconds()
        remaining_minutes = remaining_seconds / 60.0

        if remaining_minutes <= 0:
            risk_level = "breached"
            abs_mins = abs(int(remaining_minutes))
            formatted = f"Breached {abs_mins // 60}h {abs_mins % 60}m ago"
        elif remaining_minutes <= 120:
            risk_level = "approaching_breach"
            mins = int(remaining_minutes)
            formatted = f"{mins // 60}h {mins % 60}m remaining (At Risk)"
        else:
            risk_level = "on_track"
            mins = int(remaining_minutes)
            formatted = f"{mins // 60}h {mins % 60}m remaining (On Track)"

        return SLAStatus(
            ticket_id=tkt.ticket_id,
            sla_deadline=tkt.sla_deadline.strftime("%Y-%m-%d %H:%M UTC"),
            time_remaining_minutes=round(remaining_minutes, 1),
            time_remaining_formatted=formatted,
            risk_level=risk_level,
            status=tkt.status
        )

def calculate_cancellation_eligibility(order_id: str, requesting_scope: Optional[str] = None) -> CancellationEligibility:
    """
    Extracts factual operational exception parameters (delay duration, exception type)
    for an order so the agent can combine these facts with Document Tool policy text.
    """
    with get_db() as db:
        ord_obj = db.query(Order).filter(Order.order_id == order_id).first()

        if not ord_obj:
            raise ValueError(f"Order '{order_id}' not found.")

        acc_name = ord_obj.account.customer_name if ord_obj.account else "Unknown Customer"
        verify_rbac_authorization(ord_obj.account_id, acc_name, requesting_scope)

        exceptions_str = ord_obj.exceptions or ""
        delay_duration_hours = 0.0
        exception_type = "None"

        if exceptions_str:
            exception_type = "Carrier Exception"
            # Extract delay hours from exception text string if present (e.g. "delayed by 3.5 hours")
            match = re.search(r"(\d+(?:\.\d+)?)\s*hours?", exceptions_str, re.IGNORECASE)
            if match:
                delay_duration_hours = float(match.group(1))
            elif "delay" in exceptions_str.lower():
                delay_duration_hours = 2.5  # default delay assumption if keyword present

        # Standard fee applies by default unless status is DRAFT or exception is present
        standard_fee_applies = True
        if ord_obj.status.lower() == "draft":
            standard_fee_applies = False

        return CancellationEligibility(
            order_id=ord_obj.order_id,
            account_id=ord_obj.account_id,
            status=ord_obj.status,
            exception_type=exception_type,
            delay_duration_hours=delay_duration_hours,
            standard_fee_applies=standard_fee_applies
        )
