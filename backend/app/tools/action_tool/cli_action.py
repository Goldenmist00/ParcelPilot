"""
ParcelPilot AI — Interactive Action Tool CLI Inspector

Prepare and confirm operational state-changing actions from the terminal.

Usage:
  python cli_action.py prepare --type CreateEscalation --ticket T-1042 --reason "Late pickup delay escalation" --team "Operations Escalations"
  python cli_action.py confirm <PENDING_ACTION_ID>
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

from tools.action_tool import prepare_action, confirm_action

def run_action_cli():
    parser = argparse.ArgumentParser(description="ParcelPilot AI Action Tool CLI Inspector")
    subparsers = parser.add_subparsers(dest="command", help="Subcommand (prepare or confirm)")

    # Prepare command parser
    prep_parser = subparsers.add_parser("prepare", help="Prepare a state-changing action proposal")
    prep_parser.add_argument("--type", choices=["CreateEscalation", "UpdateTicket", "CreateFollowUpTask"], default="CreateEscalation")
    prep_parser.add_argument("--ticket", type=str, default="T-1042", help="Target Ticket ID")
    prep_parser.add_argument("--reason", type=str, default="High breach risk & pickup delay exception", help="Reason for escalation")
    prep_parser.add_argument("--priority", type=str, default="high", help="Priority tier (low/medium/high)")
    prep_parser.add_argument("--team", type=str, default="Operations Escalations Lead", help="Assigned team")
    prep_parser.add_argument("--actor", type=str, default="Alex Rivera (Tier 2)", help="Actor username")

    # Confirm command parser
    conf_parser = subparsers.add_parser("confirm", help="Confirm and execute a pending action")
    conf_parser.add_argument("id", type=str, help="Pending Action UUID")
    conf_parser.add_argument("--actor", type=str, default="Alex Rivera (Tier 2)", help="Actor username")

    args = parser.parse_args()

    if args.command == "prepare":
        print("\n" + "="*70)
        print(" ⚡ PARCELPILOT AI ACTION TOOL — PREPARE PROPOSAL")
        print("="*70)
        
        payload = {
            "ticket_id": args.ticket,
            "reason": args.reason,
            "priority": args.priority,
            "assigned_team": args.team
        }
        res = prepare_action(action_type=args.type, payload=payload, actor=args.actor)
        p = res.pending_action

        print(f"✅ Action Proposal Prepared (Status: {p.status.upper()}):")
        print(f"  Pending Action ID: {p.pending_action_id}")
        print(f"  Expires At       : {p.expires_at}")
        print(f"  Action Type      : {p.action_type}")
        print(f"──────────────────────────────────────────────────────────────────────")
        print(f" Preview Confirmation Card:")
        print(f"   Title       : {p.preview_card.get('title')}")
        print(f"   Button Label: [{p.preview_card.get('confirm_button_text')}]")
        print(f"   Summary:")
        for bullet in p.preview_card.get("summary_bullets", []):
            print(f"     • {bullet}")
        print("\n💡 To confirm & execute this action, run:")
        print(f"   python backend/app/tools/action_tool/cli_action.py confirm {p.pending_action_id}")
        print("="*70 + "\n")

    elif args.command == "confirm":
        print("\n" + "="*70)
        print(" 🚀 PARCELPILOT AI ACTION TOOL — HUMAN CONFIRMATION")
        print("="*70)
        try:
            res = confirm_action(pending_action_id=args.id, actor=args.actor)
            print(f"✅ Execution Success (Status: {res.status.upper()}):")
            print(f"  Action ID : {res.pending_action_id}")
            print(f"  Message   : {res.message}")
            print(f"  Mutations : {res.execution_result}")
        except Exception as e:
            print(f"❌ EXECUTION REJECTED: {e}")
        print("="*70 + "\n")
    else:
        parser.print_help()

if __name__ == "__main__":
    run_action_cli()
