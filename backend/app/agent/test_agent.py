"""
ParcelPilot AI Agent — End-to-End Test & Evaluation Suite
"""

import sys
import os
import site

# Ensure UTF-8 output encoding for Windows console
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

# Ensure user site packages & backend/app path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_app_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_app_dir not in sys.path:
    sys.path.insert(0, backend_app_dir)

from agent import run_agent_investigation
from tools.data_tool import load_data
from tools.document_tool import run_ingestion

def test_agent_workflow():
    print("=== Step 1: Pre-requisite Ingestions (ChromaDB + Database) ===")
    run_ingestion()
    load_data()
    print("[OK] Document Tool RAG & Data Tool SQL databases initialized.\n")

    print("=== Step 2: Evaluation Scenario 1 — Multi-Step Northstar Fee Waiver Investigation ===")
    res1 = run_agent_investigation(
        query="Can Northstar cancel ORD-1001 without a fee?",
        requesting_scope="Northstar",
        order_id="ORD-1001"
    )
    print(f"Investigation ID: {res1['investigation_id']}")
    print(f"Conflict Flag   : {res1['conflict_detected']}")
    print(f"Tool Activity   : {[t['tool'] for t in res1['tool_activity']]}")
    print(f"Decision Output :\n{res1['decision']}\n")

    # Verification 1 assertions
    assert res1["status"] == "completed"
    assert res1["conflict_detected"] == True, "Expected conflict_detected=True for agreement override"
    assert "Northstar" in res1["decision"]
    assert "100% cancellation fee waiver" in res1["decision"] or "fee waiver" in res1["decision"].lower()
    assert any(t["tool"] == "Document Tool" for t in res1["tool_activity"])
    assert any(t["tool"] == "Data Tool" for t in res1["tool_activity"])
    print("[OK] Test 1 Passed: Multi-step investigation successfully invoked tools, resolved hierarchy, and returned fee waiver!\n")

    print("=== Step 3: Evaluation Scenario 2 — Insufficient Evidence Safeguard ===")
    res2 = run_agent_investigation(
        query="What is the policy for shipping radioactive hazardous cargo?",
        requesting_scope="Northstar"
    )
    print(f"Decision Output:\n{res2['decision']}\n")

    # Verification 2 assertions
    assert "I don't have sufficient evidence" in res2["decision"], "Agent failed to trigger insufficient evidence safeguard!"
    print("[OK] Test 2 Passed: Unanswerable query cleanly returned 'I don't have sufficient evidence' safeguard!\n")

    print("=== Step 4: Evaluation Scenario 3 — Operational Action Proposal (Support Role) ===")
    res3 = run_agent_investigation(
        query="Escalate ticket T-1042 due to high breach risk",
        requesting_scope="SUPPORT",
        ticket_id="T-1042"
    )
    print(f"Pending Action ID: {res3['pending_action_id']}")
    print(f"Action Preview   : {res3['action_preview']['title'] if res3['action_preview'] else 'None'}\n")

    # Verification 3 assertions
    assert res3["pending_action_id"] is not None
    assert res3["action_preview"] is not None
    print("[OK] Test 3 Passed: Operational action successfully prepared preview confirmation card!\n")

    print("=== ALL LANGGRAPH AGENT WORKFLOW EVALUATIONS PASSED CLEANLY! ===")

if __name__ == "__main__":
    test_agent_workflow()
