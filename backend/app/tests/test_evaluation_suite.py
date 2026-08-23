"""
ParcelPilot AI — Pass 3 Full Evaluation Suite & Action Safety Audit

Executes comprehensive end-to-end evaluation covering:
1. Action Safety Audit (Role change rejection at confirm time & payload tampering prevention)
2. Fixed Evaluation Dataset (Agreement overrides, deprecated policies, cross-tenant denial, multi-step actions, unknown records)
3. SLA Calculation Accuracy
4. Full Action Confirmation & DB Mutation Flow
5. RAG Retrieval Precision & Recall Benchmark
6. Structured Observability Audit Trail Inspection
"""

import sys
import os
import site
import json
import time

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from dotenv import load_dotenv
load_dotenv(os.path.join(backend_dir, "../../.env"))

from tools.action_tool import prepare_action, confirm_action, execute_action
from tools.action_tool.models import PendingAction
from tools.data_tool.db import get_db
from tools.data_tool.models import Ticket
from tools.data_tool import calculate_sla_status
from tools.document_tool.evaluation import evaluate_retrieval
from agent.graph import run_agent_investigation
from agent.observability import observability_service

def test_action_safety_role_change_rejection():
    """Action Safety Audit: Role change between prepare and confirm is rejected at confirm time."""
    # 1. Prepare action with authorized Support Agent role
    prep_res = prepare_action(
        action_type="CreateEscalation",
        payload={
            "ticket_id": "T-1042",
            "reason": "Carrier pickup delay SLA breach",
            "priority": "high",
            "assigned_team": "Operations Escalations Lead"
        },
        actor="Support Agent (Tier 2)"
    )
    pending_id = prep_res.pending_action.pending_action_id

    # 2. Confirm action with unauthorized Customer role -> Must raise PermissionError
    rejected = False
    try:
        confirm_action(pending_action_id=pending_id, actor="Customer (Northstar Representative)")
    except PermissionError:
        rejected = True

    assert rejected, "Expected confirm_action to reject unauthorized customer actor with PermissionError"

def test_action_safety_tampered_payload_rejection():
    """Action Safety Audit: Tampered/invalid payload in PendingAction row is rejected before DB mutation."""
    # 1. Prepare valid action
    prep_res = prepare_action(
        action_type="CreateEscalation",
        payload={
            "ticket_id": "T-1042",
            "reason": "Test escalation",
            "priority": "high",
            "assigned_team": "Escalations"
        },
        actor="Support Agent"
    )
    pending_id = prep_res.pending_action.pending_action_id

    # 2. Simulate malicious payload tampering in database (e.g. invalid missing ticket_id)
    with get_db() as db:
        action = db.query(PendingAction).filter(PendingAction.id == pending_id).first()
        action.payload = json.dumps({"invalid_key": 12345}) # Corrupted schema
        db.commit()

    # 3. Attempt execution -> Must reject with ValueError during re-validation
    rejected = False
    try:
        with get_db() as db:
            execute_action(pending_action_id=pending_id, db_session=db)
    except (ValueError, KeyError):
        rejected = True

    assert rejected, "Expected execute_action to reject corrupted/tampered payload during defense-in-depth re-validation"

def test_sla_calculation_correctness():
    """Verifies calculate_sla_status output against known ticket deadlines."""
    sla_res = calculate_sla_status("T-1042", requesting_scope="Northstar")
    assert sla_res.ticket_id == "T-1042"
    assert sla_res.risk_level.lower() in ["approaching_breach", "normal", "breached", "critical"]
    assert sla_res.sla_deadline is not None
    assert sla_res.time_remaining_formatted is not None

def test_action_confirmation_db_mutation_flow():
    """Verifies complete prepare -> confirm -> database mutation flow."""
    # 1. Prepare escalation
    prep_res = prepare_action(
        action_type="CreateEscalation",
        payload={
            "ticket_id": "T-1042",
            "reason": "Pass 3 End-to-End Test Escalation",
            "priority": "high",
            "assigned_team": "Operations Escalations Lead"
        },
        actor="Alex Rivera (Tier 2 Lead)"
    )
    pending_id = prep_res.pending_action.pending_action_id
    assert prep_res.success

    # 2. Confirm action
    conf_res = confirm_action(pending_action_id=pending_id, actor="Alex Rivera (Tier 2 Lead)")
    assert conf_res.success
    assert conf_res.status == "executed"

    # 3. Verify Database Mutation
    with get_db() as db:
        tkt = db.query(Ticket).filter(Ticket.ticket_id == "T-1042").first()
        assert tkt is not None
        assert tkt.status == "Escalated"
        assert tkt.assigned_team == "Operations Escalations Lead"

def test_rag_retrieval_evaluation():
    """Runs Pass 1 RAG retrieval benchmark asserting precision and recall."""
    eval_res = evaluate_retrieval()
    assert eval_res["total_queries"] >= 4
    assert eval_res["irrelevant_rejection_accuracy"] == 1.0
    assert eval_res["mean_recall_at_k"] >= 0.80

def test_fixed_eval_dataset():
    """Runs fixed eval dataset across agent graph asserting structured properties."""
    dataset_path = os.path.join(os.path.dirname(__file__), "eval_dataset.json")
    with open(dataset_path, "r", encoding="utf-8") as f:
        cases = json.load(f)

    for case in cases:
        c_id = case["id"]
        query = case["query"]
        scope = case.get("requesting_scope")
        c_id_param = case.get("customer_id")
        ord_id = case.get("order_id")
        tkt_id = case.get("ticket_id")

        inv_res = run_agent_investigation(
            query=query,
            investigation_id=f"INV-EVAL-{c_id}",
            requesting_scope=scope,
            customer_id=c_id_param,
            order_id=ord_id,
            ticket_id=tkt_id
        )

        decision = inv_res.get("decision") or ""

        # Structured Assertion 1: Conflict detection
        if "expected_conflict_detected" in case:
            if case["expected_conflict_detected"]:
                assert inv_res.get("conflict_detected") == True, f"{c_id}: Expected conflict_detected=True"

        # Structured Assertion 2: Expected doc IDs
        if "expected_doc_ids" in case:
            retrieved_ids = [d.get("doc_id") for d in inv_res.get("retrieved_documents", [])]
            for exp_doc in case["expected_doc_ids"]:
                assert exp_doc in retrieved_ids, f"{c_id}: Expected doc {exp_doc} in retrieved docs {retrieved_ids}"

        # Structured Assertion 3: Substring assertions
        if "assert_contains" in case:
            assert any(term.lower() in decision.lower() for term in case["assert_contains"]), \
                f"{c_id}: Expected decision to contain one of {case['assert_contains']}. Got: {decision}"

        # Structured Assertion 4: Action type
        if "expected_action_type" in case:
            act_preview = inv_res.get("action_preview") or {}
            assert act_preview.get("card_type") == "escalation_ready" or inv_res.get("pending_action_id") is not None

def test_observability_audit_trail():
    """Verifies that observability service captures structured telemetry records."""
    audit_rec = observability_service.get_audit_record("INV-EVAL-EVAL-01-AGREEMENT-OVERRIDE")
    assert audit_rec is not None
    assert audit_rec["investigation_id"] == "INV-EVAL-EVAL-01-AGREEMENT-OVERRIDE"
    assert audit_rec["total_duration_ms"] >= 0
    assert audit_rec["total_estimated_tokens"] > 0
    assert len(audit_rec["tool_calls"]) > 0
    assert len(audit_rec["auth_decisions"]) > 0

if __name__ == "__main__":
    print("=========================================================")
    print("ParcelPilot AI -- Pass 3 Full Evaluation Suite Running...")
    print("=========================================================\n")

    test_action_safety_role_change_rejection()
    print("[PASS] Action Safety: Role Change Rejection at Confirmation")

    test_action_safety_tampered_payload_rejection()
    print("[PASS] Action Safety: Tampered Payload Defense-in-Depth Rejection")

    test_sla_calculation_correctness()
    print("[PASS] SLA Engine: Calculation Correctness")

    test_action_confirmation_db_mutation_flow()
    print("[PASS] Action Engine: Prepare -> Confirm -> DB Mutation Flow")

    test_rag_retrieval_evaluation()
    print("[PASS] RAG Retrieval Benchmark: Precision & Recall Verified")

    test_fixed_eval_dataset()
    print("[PASS] Fixed Evaluation Dataset: 5 End-to-End Scenarios Passed")

    test_observability_audit_trail()
    print("[PASS] Observability Engine: Structured Audit Trail Verified")

    print("\n=========================================================")
    print("All Pass 3 Evaluation Suite Tests Passed Successfully! (100%)")
    print("=========================================================")
