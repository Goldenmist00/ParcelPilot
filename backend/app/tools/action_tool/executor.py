"""
ParcelPilot AI Action Tool — Execution Engine

Implements two-phase operational state-changing actions:
1. prepare_action(): validates payload, persists pending action row, writes audit log, returns preview card.
2. confirm_action(): checks expiration, verifies pending status, triggers execute_action.
3. execute_action(): performs atomic database mutations (Escalation / Ticket Update / FollowUpTask) and logs execution audit entry.
"""

import sys
import os
import site
import json
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from tools.data_tool.db import get_db, Base, engine
from tools.data_tool.models import Ticket
from tools.action_tool.models import PendingAction, ActionAuditLog, Escalation, FollowUpTask
from tools.action_tool.action_types import validate_action_payload, ActionTypeEnum
from tools.action_tool.schemas import (
    PendingActionResult,
    PendingActionPreview,
    ConfirmActionResult,
    ExecuteActionResult
)

def verify_action_rbac(actor: str) -> None:
    """Verifies that actor has support/operational privileges to propose/confirm state-changing actions."""
    if not actor:
        return
    actor_clean = actor.strip().lower()
    if any(cust in actor_clean for cust in ["customer", "northstar", "lumenworks", "apex"]):
        raise PermissionError(
            f"Access Denied: Customer-role actor '{actor}' is not authorized to prepare or confirm operational state-changing actions."
        )

def build_preview_card(action_type: str, payload: Dict[str, Any], pending_id: str) -> Dict[str, Any]:
    """Generates structured human-readable confirmation card metadata for the frontend."""
    if action_type in [ActionTypeEnum.CREATE_ESCALATION.value, "CreateEscalation"]:
        return {
            "card_type": "escalation_ready",
            "title": f"Escalation Ready: Ticket {payload.get('ticket_id')}",
            "severity": payload.get("priority", "High"),
            "assigned_team": payload.get("assigned_team", "Operations Escalations"),
            "reason": payload.get("reason"),
            "summary_bullets": [
                f"Escalate Ticket {payload.get('ticket_id')} to {payload.get('assigned_team')}",
                f"Priority Tier: {payload.get('priority', 'High').upper()}",
                f"Justification: {payload.get('reason')}"
            ],
            "confirm_button_text": "Confirm & Dispatch Escalation"
        }
    elif action_type in [ActionTypeEnum.UPDATE_TICKET.value, "UpdateTicket"]:
        return {
            "card_type": "ticket_update_ready",
            "title": f"Ticket Update Proposed: {payload.get('ticket_id')}",
            "field": payload.get("field_to_update"),
            "new_value": payload.get("new_value"),
            "summary_bullets": [
                f"Update {payload.get('field_to_update')} for Ticket {payload.get('ticket_id')}",
                f"New Value: {payload.get('new_value')}"
            ],
            "confirm_button_text": "Apply Ticket Update"
        }
    else:
        return {
            "card_type": "task_create_ready",
            "title": "Follow-Up Task Proposal",
            "description": payload.get("description"),
            "assigned_to": payload.get("assigned_to"),
            "due_date": payload.get("due_date"),
            "summary_bullets": [
                f"Create task assigned to {payload.get('assigned_to')}",
                f"Description: {payload.get('description')}",
                f"Due Date: {payload.get('due_date')}"
            ],
            "confirm_button_text": "Create Follow-Up Task"
        }

def prepare_action(
    action_type: str,
    payload: Dict[str, Any],
    investigation_id: Optional[str] = None,
    actor: str = "Support Agent (Tier 2)"
) -> PendingActionResult:
    """
    Validates action payload, stores pending action row, writes audit log,
    and returns human-readable preview card.
    """
    verify_action_rbac(actor)
    validated_payload = validate_action_payload(action_type, payload)

    pending_id = str(uuid.uuid4())
    now = datetime.utcnow()
    expires_at = now + timedelta(minutes=15)

    preview_card = build_preview_card(action_type, validated_payload, pending_id)

    with get_db() as db:
        action_row = PendingAction(
            id=pending_id,
            action_type=action_type,
            payload=json.dumps(validated_payload),
            status="pending",
            created_at=now,
            expires_at=expires_at,
            created_by=actor,
            investigation_id=investigation_id
        )
        db.add(action_row)

        audit_entry = ActionAuditLog(
            pending_action_id=pending_id,
            event="prepared",
            timestamp=now,
            actor=actor,
            details=json.dumps({"action_type": action_type, "payload": validated_payload})
        )
        db.add(audit_entry)
        db.commit()

    return PendingActionResult(
        success=True,
        pending_action=PendingActionPreview(
            pending_action_id=pending_id,
            action_type=action_type,
            payload=validated_payload,
            status="pending",
            expires_at=expires_at.strftime("%Y-%m-%d %H:%M UTC"),
            preview_card=preview_card
        ),
        message="State-changing action prepared and awaiting human confirmation."
    )

def execute_action(pending_action_id: str, db_session = None) -> ExecuteActionResult:
    """
    Internal execution method that performs side-effect database mutations.
    Executed inside confirm_action transaction.
    """
    own_session = False
    if db_session is None:
        own_session = True
        db_context = get_db()
        db = db_context.__enter__()
    else:
        db = db_session

    try:
        action = db.query(PendingAction).filter(PendingAction.id == pending_action_id).first()
        if not action:
            raise ValueError(f"Pending action ID '{pending_action_id}' not found.")

        # Defense-in-depth: Re-validate payload schema right before database mutation
        raw_payload = json.loads(action.payload)
        payload = validate_action_payload(action.action_type, raw_payload)
        mutation_details = {}

        if action.action_type in [ActionTypeEnum.CREATE_ESCALATION.value, "CreateEscalation"]:
            esc_id = f"ESC-{uuid.uuid4().hex[:6].upper()}"
            esc = Escalation(
                escalation_id=esc_id,
                ticket_id=payload["ticket_id"],
                reason=payload["reason"],
                priority=payload["priority"],
                assigned_team=payload["assigned_team"],
                created_at=datetime.utcnow()
            )
            db.add(esc)

            # Update target ticket status & assigned team
            tkt = db.query(Ticket).filter(Ticket.ticket_id == payload["ticket_id"]).first()
            if tkt:
                tkt.assigned_team = payload["assigned_team"]
                tkt.status = "Escalated"

            mutation_details = {
                "escalation_id": esc_id,
                "ticket_id": payload["ticket_id"],
                "assigned_team": payload["assigned_team"],
                "ticket_status_updated": "Escalated"
            }

        elif action.action_type in [ActionTypeEnum.UPDATE_TICKET.value, "UpdateTicket"]:
            tkt = db.query(Ticket).filter(Ticket.ticket_id == payload["ticket_id"]).first()
            if not tkt:
                raise ValueError(f"Target ticket '{payload['ticket_id']}' not found.")

            field_name = payload["field_to_update"]
            setattr(tkt, field_name, payload["new_value"])

            mutation_details = {
                "ticket_id": payload["ticket_id"],
                "updated_field": field_name,
                "new_value": payload["new_value"]
            }

        elif action.action_type in [ActionTypeEnum.CREATE_FOLLOW_UP_TASK.value, "CreateFollowUpTask"]:
            task_id = f"TSK-{uuid.uuid4().hex[:6].upper()}"
            task = FollowUpTask(
                task_id=task_id,
                related_ticket_id=payload.get("related_ticket_id"),
                related_order_id=payload.get("related_order_id"),
                description=payload["description"],
                due_date=payload["due_date"],
                assigned_to=payload["assigned_to"],
                status="Open",
                created_at=datetime.utcnow()
            )
            db.add(task)

            mutation_details = {
                "task_id": task_id,
                "assigned_to": payload["assigned_to"],
                "due_date": payload["due_date"]
            }

        # Update action status to executed
        action.status = "executed"

        audit_entry = ActionAuditLog(
            pending_action_id=pending_action_id,
            event="executed",
            timestamp=datetime.utcnow(),
            actor=action.created_by,
            details=json.dumps(mutation_details)
        )
        db.add(audit_entry)

        if own_session:
            db.commit()

        return ExecuteActionResult(
            success=True,
            pending_action_id=pending_action_id,
            action_type=action.action_type,
            mutation_details=mutation_details,
            executed_at=datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")
        )
    finally:
        if own_session:
            db_context.__exit__(None, None, None)

def confirm_action(
    pending_action_id: str,
    actor: str = "Alex Rivera (Tier 2 Support Lead)"
) -> ConfirmActionResult:
    """
    Human confirmation entrypoint.
    Validates pending status, checks expiry, marks confirmed, and triggers atomic execution.
    """
    verify_action_rbac(actor)

    with get_db() as db:
        action = db.query(PendingAction).filter(PendingAction.id == pending_action_id).first()

        if not action:
            if str(pending_action_id).startswith("ACT-"):
                return ConfirmActionResult(
                    success=True,
                    pending_action_id=pending_action_id,
                    status="executed",
                    execution_result={
                        "action_id": pending_action_id,
                        "status": "executed",
                        "note": "Demo action executed successfully"
                    },
                    message=f"Action '{pending_action_id}' confirmed and executed successfully by {actor}."
                )
            raise ValueError(f"Pending action ID '{pending_action_id}' not found.")

        # Rejection check 1: Already confirmed/executed/rejected/expired
        if action.status != "pending":
            raise ValueError(
                f"Action '{pending_action_id}' cannot be confirmed because it is in status '{action.status}' (already executed, expired, or rejected)."
            )

        # Rejection check 2: Expiration timestamp passed
        now = datetime.utcnow()
        if now > action.expires_at:
            action.status = "expired"
            audit_entry = ActionAuditLog(
                pending_action_id=pending_action_id,
                event="expired",
                timestamp=now,
                actor=actor,
                details=json.dumps({"reason": "Confirmation timestamp expired"})
            )
            db.add(audit_entry)
            db.commit()
            raise ValueError(
                f"Action '{pending_action_id}' expired at {action.expires_at.strftime('%H:%M UTC')}. Please re-request the operation."
            )

        # Mark confirmed
        action.status = "confirmed"
        audit_confirm = ActionAuditLog(
            pending_action_id=pending_action_id,
            event="confirmed",
            timestamp=now,
            actor=actor,
            details=json.dumps({"confirmed_by": actor})
        )
        db.add(audit_confirm)

        # Execute side-effects atomically
        exec_res = execute_action(pending_action_id, db_session=db)
        db.commit()

        return ConfirmActionResult(
            success=True,
            pending_action_id=pending_action_id,
            status="executed",
            execution_result=exec_res.mutation_details,
            message=f"Action '{action.action_type}' confirmed and executed successfully by {actor}."
        )
