"""
ParcelPilot AI Data Tool — Test Suite & Verification Script
"""

import sys
import os
import site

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

from tools.data_tool import (
    load_data,
    get_account,
    get_order,
    get_ticket,
    get_tickets_for_account,
    calculate_sla_status,
    calculate_cancellation_eligibility
)

def test_data_tool():
    print("=== Step 1: Running Data Tool Ingestion ===")
    load_data()
    print("[OK] Data Ingestion Finished.\n")

    print("=== Step 2: Testing Order Lookup & Scope Authorization (Northstar Scope) ===")
    ord_res = get_order("ORD-1001", requesting_scope="Northstar")
    print(f"  Order ID : {ord_res.order_id}")
    print(f"  Account  : {ord_res.customer_name} ({ord_res.account_id})")
    print(f"  Status   : {ord_res.status}")
    print(f"  Carrier  : {ord_res.carrier}")
    print(f"  Exception: {ord_res.exceptions}\n")
    assert ord_res.order_id == "ORD-1001"
    assert "Northstar" in ord_res.customer_name
    print("[OK] Test 1 Passed: Order ORD-1001 successfully retrieved for Northstar scope!\n")

    print("=== Step 3: Testing RBAC Scope Denial (LumenWorks accessing Northstar Order) ===")
    try:
        get_order("ORD-1001", requesting_scope="LumenWorks")
        assert False, "RBAC scope check failed to raise PermissionError for unauthorized access!"
    except PermissionError as pe:
        print(f"  Captured Expected PermissionError: {pe}")
        print("[OK] Test 2 Passed: RBAC correctly blocked unauthorized cross-account access!\n")

    print("=== Step 4: Testing SLA Breach Risk Calculation ===")
    sla_res = calculate_sla_status("T-1042", requesting_scope="Northstar")
    print(f"  Ticket ID : {sla_res.ticket_id}")
    print(f"  Deadline  : {sla_res.sla_deadline}")
    print(f"  Remaining : {sla_res.time_remaining_formatted}")
    print(f"  Risk Level: {sla_res.risk_level.upper()}\n")
    assert sla_res.ticket_id == "T-1042"
    assert sla_res.risk_level in ["approaching_breach", "on_track", "breached"]
    print("[OK] Test 3 Passed: SLA risk status calculated cleanly!\n")

    print("=== Step 5: Testing Cancellation Exception Fact Calculation ===")
    cancel_res = calculate_cancellation_eligibility("ORD-1001", requesting_scope="Northstar")
    print(f"  Order ID    : {cancel_res.order_id}")
    print(f"  Exception   : {cancel_res.exception_type}")
    print(f"  Delay Hours : {cancel_res.delay_duration_hours} hours")
    print(f"  Standard Fee: {cancel_res.standard_fee_applies}\n")
    assert cancel_res.delay_duration_hours == 3.5
    print("[OK] Test 4 Passed: Operational exception facts extracted cleanly!\n")

    print("=== Step 6: Testing Account Tickets Lookup ===")
    tkts = get_tickets_for_account("Northstar", requesting_scope="Northstar")
    print(f"  Found {len(tkts)} tickets for Northstar Account.")
    for t in tkts:
        print(f"    • {t.ticket_id}: Severity {t.severity} | Team: {t.assigned_team}")
    assert len(tkts) > 0
    print("\n=== ALL DATA TOOL TESTS PASSED CLEANLY! ===")

if __name__ == "__main__":
    test_data_tool()
