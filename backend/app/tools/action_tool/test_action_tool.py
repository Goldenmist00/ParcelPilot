"""
ParcelPilot AI Action Tool — Test Suite & Verification Script
"""

import sys
import os
import site
import json
from datetime import datetime, timedelta

# Ensure UTF-8 output encoding for Windows console
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from tools.data_tool import load_data, get_ticket, get_db
from tools.action_tool import (
    prepare_action,
    confirm_action,
    PendingAction,
    ActionAuditLog,
    Escalation
)

def test_action_tool():
    print("=== Step 1: Loading Initial Seed Data ===")
    load_data()
    print("[OK] Initial seed data ready.\n")

    print("=== Step 2: Preparing Escalation Action ===")
    prep_res = prepare_action(
        action_type="CreateEscalation",
        payload={
            "ticket_id": "T-1042",
            "reason": "SLA breach risk (< 45 mins remaining) & carrier pickup delay exception",
            "priority": "high",
            "assigned_team": "Operations Escalations Lead"
        },
        investigation_id="INV-8092",
        actor="Alex Rivera (Tier 2 Specialist)"
    )
    
    pending_id = prep_res.pending_action.pending_action_id
    print(f"  Pending Action ID: {pending_id}")
    print(f"  Action Status    : {prep_res.pending_action.status}")
    print(f"  Card Title       : {prep_res.pending_action.preview_card['title']}\n")
    assert prep_res.pending_action.status == "pending"
    assert prep_res.pending_action.preview_card["card_type"] == "escalation_ready"
    print("[OK] Test 1 Passed: Action prepared successfully with pending status & preview card!\n")

    print("=== Step 3: Human Confirmation & Atomic Execution ===")
    confirm_res = confirm_action(pending_action_id=pending_id, actor="Alex Rivera (Tier 2 Specialist)")
    print(f"  Confirm Result: {confirm_res.message}")
    print(f"  Action Status : {confirm_res.status}")
    print(f"  Mutation Output: {confirm_res.execution_result}\n")
    assert confirm_res.status == "executed"
    
    # Verify DB mutation on Ticket T-1042
    tkt_check = get_ticket("T-1042", requesting_scope="INTERNAL")
    assert tkt_check.assigned_team == "Operations Escalations Lead"
    assert tkt_check.status == "Escalated"
    print("[OK] Test 2 Passed: Confirmation triggered side-effect mutation on Ticket T-1042 in DB!\n")

    print("=== Step 4: Testing Double-Confirmation Rejection (Crucial Guarantee) ===")
    try:
        confirm_action(pending_action_id=pending_id, actor="Alex Rivera (Tier 2 Specialist)")
        assert False, "Double-confirmation check failed to reject already-executed action!"
    except ValueError as ve:
        print(f"  Captured Expected ValueError: {ve}")
        print("[OK] Test 3 Passed: Re-confirming already executed action explicitly rejected!\n")

    print("=== Step 5: Testing Action Expiration Handling ===")
    # Prepare action and artificially expire its timestamp in DB
    prep_exp = prepare_action(
        action_type="UpdateTicket",
        payload={
            "ticket_id": "T-1042",
            "field_to_update": "severity",
            "new_value": "Critical"
        },
        actor="Support Lead"
    )
    exp_id = prep_exp.pending_action.pending_action_id
    
    with get_db() as db:
        action_row = db.query(PendingAction).filter(PendingAction.id == exp_id).first()
        action_row.expires_at = datetime.utcnow() - timedelta(minutes=10)
        db.commit()

    try:
        confirm_action(pending_action_id=exp_id, actor="Support Lead")
        assert False, "Expired action check failed to reject expired confirmation attempt!"
    except ValueError as ve:
        print(f"  Captured Expected Expiry ValueError: {ve}")
        print("[OK] Test 4 Passed: Expired confirmation request explicitly rejected!\n")

    print("=== Step 6: Testing RBAC Role Denial ===")
    try:
        prepare_action(
            action_type="CreateEscalation",
            payload={
                "ticket_id": "T-1042",
                "reason": "Customer attempt",
                "priority": "high",
                "assigned_team": "Exec Team"
            },
            actor="Northstar Customer Representative"
        )
        assert False, "RBAC check failed to block customer role actor!"
    except PermissionError as pe:
        print(f"  Captured Expected RBAC PermissionError: {pe}")
        print("[OK] Test 5 Passed: Customer role blocked from proposing operational actions!\n")

    print("=== ALL ACTION TOOL TESTS PASSED CLEANLY! ===")

if __name__ == "__main__":
    test_action_tool()
