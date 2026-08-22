"""
ParcelPilot AI — Interactive Data Tool Query Inspector

Run structured lookups, SLA breach calculations, and cancellation exception fact checks
from the command line.

Usage:
  python query_data.py order ORD-1001 --scope Northstar
  python query_data.py sla T-1042 --scope Northstar
  python query_data.py cancel ORD-1001 --scope Northstar
"""

import sys
import os
import site
import argparse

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
    get_account,
    get_order,
    get_ticket,
    get_tickets_for_account,
    calculate_sla_status,
    calculate_cancellation_eligibility
)

def run_inspector():
    parser = argparse.ArgumentParser(description="ParcelPilot AI Data Tool Query Inspector")
    parser.add_argument("type", choices=["order", "ticket", "account", "sla", "cancel"], help="Query type to execute")
    parser.add_argument("id", type=str, help="Record ID (e.g. ORD-1001, T-1042, ACC-NORTHSTAR-001)")
    parser.add_argument("--scope", type=str, default="Northstar", help="Requesting customer scope (e.g. Northstar, LumenWorks)")

    args = parser.parse_args()

    print("\n" + "="*70)
    print(" 📊 PARCELPILOT AI DATA TOOL INSPECTOR")
    print("="*70)
    print(f" Query Type: {args.type.upper()} | Target ID: {args.id} | Scope: {args.scope}")
    print("="*70 + "\n")

    try:
        if args.type == "order":
            res = get_order(args.id, requesting_scope=args.scope)
            print(f"✅ Order Details Found:")
            print(f"  Order ID    : {res.order_id}")
            print(f"  Account     : {res.customer_name} ({res.account_id})")
            print(f"  Status      : {res.status}")
            print(f"  Carrier     : {res.carrier}")
            print(f"  Pickup      : {res.pickup_time}")
            print(f"  Delivery    : {res.delivery_time}")
            print(f"  Exception   : {res.exceptions or 'None'}")
            print(f"  Standard Fee: ${res.cancellation_fee_standard:.2f}")

        elif args.type == "ticket":
            res = get_ticket(args.id, requesting_scope=args.scope)
            print(f"✅ Ticket Details Found:")
            print(f"  Ticket ID    : {res.ticket_id}")
            print(f"  Account      : {res.customer_name} ({res.account_id})")
            print(f"  Order ID     : {res.order_id or 'N/A'}")
            print(f"  Severity     : {res.severity}")
            print(f"  SLA Deadline : {res.sla_deadline}")
            print(f"  Status       : {res.status}")
            print(f"  Assigned Team: {res.assigned_team}")

        elif args.type == "account":
            res = get_account(args.id, requesting_scope=args.scope)
            print(f"✅ Account Details Found:")
            print(f"  Account ID      : {res.account_id}")
            print(f"  Customer Name   : {res.customer_name}")
            print(f"  Support Tier    : {res.support_tier}")
            print(f"  Contract Status : {res.contract_status}")

        elif args.type == "sla":
            res = calculate_sla_status(args.id, requesting_scope=args.scope)
            print(f"✅ SLA Calculation Result:")
            print(f"  Ticket ID       : {res.ticket_id}")
            print(f"  SLA Deadline    : {res.sla_deadline}")
            print(f"  Time Remaining  : {res.time_remaining_formatted}")
            print(f"  Remaining Mins  : {res.time_remaining_minutes} mins")
            print(f"  Risk Level      : {res.risk_level.upper()}")

        elif args.type == "cancel":
            res = calculate_cancellation_eligibility(args.id, requesting_scope=args.scope)
            print(f"✅ Operational Cancellation Facts:")
            print(f"  Order ID         : {res.order_id}")
            print(f"  Account ID       : {res.account_id}")
            print(f"  Order Status     : {res.status}")
            print(f"  Exception Type   : {res.exception_type}")
            print(f"  Delay Duration   : {res.delay_duration_hours} hours")
            print(f"  Standard Fee Flag: {res.standard_fee_applies}")

        print("\n" + "="*70 + "\n")
    except PermissionError as pe:
        print(f"❌ RBAC AUTHORIZATION DENIED: {pe}\n")
    except ValueError as ve:
        print(f"⚠️ NOT FOUND: {ve}\n")
    except Exception as e:
        print(f"💥 ERROR: {e}\n")

if __name__ == "__main__":
    run_inspector()
