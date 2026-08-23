"""
ParcelPilot AI — FastAPI Backend Server Entrypoint
"""

import sys
import os
import site

# Ensure user site packages & app directory are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

app_dir = os.path.dirname(os.path.abspath(__file__))
if app_dir not in sys.path:
    sys.path.insert(0, app_dir)

from dotenv import load_dotenv
root_dir = os.path.abspath(os.path.join(app_dir, "../.."))
load_dotenv(os.path.join(root_dir, ".env"))

from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from tools.data_tool.db import get_db
from tools.data_tool.models import Account, Order, Ticket, InvestigationModel, InvestigationMessageModel
from tools.action_tool import prepare_action, confirm_action
from agent import run_agent_investigation

app = FastAPI(
    title="ParcelPilot AI Support Operations API",
    version="1.0.0",
    description="FastAPI service serving LangGraph support investigation agent and 3 operational tools."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class CreateInvestigationRequest(BaseModel):
    id: Optional[str] = None
    title: Optional[str] = "New Investigation"
    customer_id: Optional[str] = "ACC-NORTHSTAR-001"
    customer_name: Optional[str] = "Northstar Logistics"
    order_id: Optional[str] = "ORD-1001"
    ticket_id: Optional[str] = "T-1042"

class InvestigationRequest(BaseModel):
    query: str
    investigation_id: Optional[str] = None
    requesting_scope: Optional[str] = None
    customer_id: Optional[str] = None
    order_id: Optional[str] = None
    ticket_id: Optional[str] = None
    history: Optional[List[Dict[str, Any]]] = None

class PrepareActionRequest(BaseModel):
    action_type: str
    payload: Dict[str, Any]
    investigation_id: Optional[str] = None
    actor: Optional[str] = "Support Agent (Tier 2)"

class ConfirmActionRequest(BaseModel):
    actor: Optional[str] = "Alex Rivera (Tier 2 Support Lead)"

@app.get("/health")
@app.get("/api/v1/health")
def health_check():
    return {"status": "healthy", "service": "ParcelPilot AI Backend", "version": "1.0.0"}

def format_investigation_response(inv: InvestigationModel) -> Dict[str, Any]:
    msgs = []
    for m in (inv.messages or []):
        msgs.append({
            "id": m.id,
            "investigationId": m.investigation_id,
            "sender": m.sender,
            "content": m.content,
            "timestamp": m.created_at.strftime("%I:%M %p") if m.created_at else "Just now",
            "decision": m.decision,
            "why": m.why,
            "confidence": m.confidence or "High",
            "evidence": m.evidence or [],
            "toolCalls": m.tool_calls or [],
            "sourceConflict": m.source_conflict,
            "recommendedAction": m.recommended_action
        })
    return {
        "id": inv.id,
        "title": inv.title,
        "customerId": inv.customer_id or "ACC-NORTHSTAR-001",
        "customerName": inv.customer_name or "Northstar Logistics",
        "orderId": inv.order_id or "ORD-1001",
        "ticketId": inv.ticket_id or "T-1042",
        "status": inv.status or "Active",
        "unread": inv.unread or False,
        "lastActivity": inv.updated_at.strftime("%I:%M %p") if inv.updated_at else "Just now",
        "messages": msgs
    }

@app.get("/api/v1/investigations")
def get_investigations():
    """Returns all saved investigations from PostgreSQL ordered by last activity."""
    with get_db() as db:
        invs = db.query(InvestigationModel).order_by(InvestigationModel.updated_at.desc()).all()
        return [format_investigation_response(inv) for inv in invs]

from agent.observability import observability_service

@app.get("/api/v1/investigations/{inv_id}")
def get_investigation_by_id(inv_id: str):
    """Returns a specific investigation session and its full message history from PostgreSQL."""
    with get_db() as db:
        inv = db.query(InvestigationModel).filter(InvestigationModel.id == inv_id).first()
        if not inv:
            raise HTTPException(status_code=404, detail="Investigation session not found in database")
        return format_investigation_response(inv)

@app.get("/api/v1/investigations/{inv_id}/audit")
def get_investigation_audit(inv_id: str):
    """Returns structured observability audit trail for an investigation."""
    record = observability_service.get_audit_record(inv_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"No audit record found for investigation {inv_id}")
    return record

@app.get("/api/v1/audit/logs")
def get_recent_audit_logs(limit: int = 50):
    """Returns all recent investigation audit records."""
    return observability_service.get_all_records(limit=limit)

@app.post("/api/v1/investigations")
def create_investigation(req: CreateInvestigationRequest):
    """Creates and persists a new investigation session in PostgreSQL."""
    with get_db() as db:
        new_id = req.id or f"INV-{int(datetime.utcnow().timestamp())}"
        inv = InvestigationModel(
            id=new_id,
            title=req.title or "New Investigation",
            customer_id=req.customer_id,
            customer_name=req.customer_name,
            order_id=req.order_id,
            ticket_id=req.ticket_id,
            status="Active",
            unread=False,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.merge(inv)
        db.commit()
        db.refresh(inv)
        return format_investigation_response(inv)

@app.post("/api/v1/investigate")
async def api_run_investigation(payload: InvestigationRequest):
    """
    Triggers multi-step LangGraph agent investigation workflow with database persistence & conversation memory.
    """
    inv_id = payload.investigation_id or f"INV-{int(datetime.utcnow().timestamp())}"

    # Load prior conversation history from database or payload
    history = list(payload.history) if payload.history else []
    with get_db() as db:
        inv = db.query(InvestigationModel).filter(InvestigationModel.id == inv_id).first()
        if not inv:
            cust_name = "Northstar Logistics"
            if payload.customer_id:
                acc = db.query(Account).filter(Account.account_id == payload.customer_id).first()
                if acc:
                    cust_name = acc.customer_name
            inv = InvestigationModel(
                id=inv_id,
                title=payload.query[:45] + ("..." if len(payload.query) > 45 else ""),
                customer_id=payload.customer_id or "ACC-NORTHSTAR-001",
                customer_name=cust_name,
                order_id=payload.order_id or "ORD-1001",
                ticket_id=payload.ticket_id or "T-1042",
                status="Active",
                unread=False,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.merge(inv)
            db.commit()
        else:
            if not history and inv.messages:
                for m in inv.messages:
                    history.append({
                        "role": "user" if m.sender == "user" else "assistant",
                        "content": m.content or m.decision or ""
                    })

        # Save User Message to Database
        user_msg = InvestigationMessageModel(
            id=f"MSG-USER-{int(datetime.utcnow().timestamp() * 1000)}",
            investigation_id=inv.id,
            sender="user",
            content=payload.query,
            created_at=datetime.utcnow()
        )
        db.add(user_msg)
        db.commit()

    # Run LangGraph Agent with multi-turn history
    try:
        res = run_agent_investigation(
            query=payload.query,
            investigation_id=inv_id,
            requesting_scope=payload.requesting_scope or payload.customer_id or "Northstar",
            customer_id=payload.customer_id,
            order_id=payload.order_id,
            ticket_id=payload.ticket_id,
            history=history
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent investigation failed: {str(e)}")

    # Save Agent Response Message to Database
    with get_db() as db:
        inv = db.query(InvestigationModel).filter(InvestigationModel.id == inv_id).first()
        agent_msg = InvestigationMessageModel(
            id=f"MSG-AGENT-{int(datetime.utcnow().timestamp() * 1000)}",
            investigation_id=inv_id,
            sender="agent",
            content=f"Investigation completed for {inv.customer_name if inv else 'customer'}.",
            decision=res.get("decision"),
            why="Customer-specific enterprise agreement terms structurally override global support policy rules." if res.get("conflict_detected") else "Operational database facts and retrieved policy guidelines match current operational guidelines.",
            confidence="High",
            evidence=res.get("retrieved_documents", []),
            tool_calls=res.get("tool_activity", []),
            source_conflict={
                "detected": True,
                "description": "Customer Enterprise Agreement (Rank 0) overrides standard Support Policy v3 terms.",
                "overrideSource": "Customer Enterprise Agreement (Authority Rank 0)",
                "overriddenSource": "Support Policy v3 §8.1",
                "resolution": "Customer-specific enterprise contract clauses take structural precedence over global support policy guidelines."
            } if res.get("conflict_detected") else None,
            recommended_action=res.get("action_preview"),
            created_at=datetime.utcnow()
        )
        db.add(agent_msg)
        if inv:
            inv.updated_at = datetime.utcnow()
            if inv.title == "New Investigation" or len(inv.title) <= 20:
                inv.title = payload.query[:45] + ("..." if len(payload.query) > 45 else "")
        db.commit()
        db.refresh(inv)
        return {
            **res,
            "investigation": format_investigation_response(inv)
        }

@app.get("/api/v1/customers")
def get_customers():
    with get_db() as db:
        accounts = db.query(Account).all()
        results = []
        for acc in accounts:
            open_tickets = [t for t in acc.tickets if t.status.lower() in ["open", "in progress", "escalated"]]
            has_at_risk = any(t.severity.lower() == "high" for t in open_tickets)
            attention_state = "At SLA Risk" if has_at_risk else ("Requires Attention" if len(open_tickets) > 0 else "Normal")
            
            is_northstar = "northstar" in acc.customer_name.lower()
            is_lumen = "lumen" in acc.customer_name.lower()
            
            results.append({
                "id": acc.account_id,
                "name": acc.customer_name,
                "accountId": acc.account_id,
                "tier": acc.support_tier,
                "contractStatus": acc.contract_status,
                "agreementName": "Northstar Logistics Enterprise Agreement" if is_northstar else ("LumenWorks Master Service Agreement" if is_lumen else "Standard Service Agreement"),
                "agreementVersion": "v2.4 (Active)" if is_northstar else ("v1.8" if is_lumen else "v1.0"),
                "agreementEffectiveDate": "2024-01-15",
                "feeWaiverClause": "§4.2: 100% waiver when carrier delay exceeds 2 hours" if is_northstar else "Standard support policy cancellation guidelines",
                "openTicketsCount": len(open_tickets),
                "recentOrdersCount": len(acc.orders),
                "attentionState": attention_state,
                "contactEmail": f"support@{acc.customer_name.lower().replace(' ', '').replace('.', '')}.com",
                "contactPhone": "+1 (800) 555-0199",
                "notes": f"Primary logistics contract account. Tier: {acc.support_tier}"
            })
        return results

@app.get("/api/v1/orders")
def get_orders():
    with get_db() as db:
        orders = db.query(Order).all()
        results = []
        for o in orders:
            pickup_str = o.pickup_time.strftime("%b %d, %H:%M UTC") if o.pickup_time else "TBD"
            delivery_str = o.delivery_time.strftime("%b %d, %H:%M UTC") if o.delivery_time else "TBD"
            results.append({
                "id": o.order_id,
                "customerId": o.account_id,
                "customerName": o.account.customer_name if o.account else "Customer",
                "carrier": o.carrier or "SwiftTrans Fleet",
                "status": o.status,
                "pickupWindow": f"{pickup_str} (Window: 2h)",
                "deliveryWindow": f"{delivery_str}",
                "scheduledPickup": pickup_str,
                "actualPickup": pickup_str if not o.exceptions else f"{pickup_str} (Delayed)",
                "exception": o.exceptions,
                "value": "$24,500.00" if o.order_id == "ORD-1001" else "$12,800.00",
                "itemsCount": 42 if o.order_id == "ORD-1001" else 18,
                "origin": "Chicago Hub (ORD-01)",
                "destination": "Seattle Distribution Center (SEA-04)"
            })
        return results

@app.get("/api/v1/tickets")
def get_tickets():
    with get_db() as db:
        tickets = db.query(Ticket).all()
        results = []
        for t in tickets:
            now = datetime.utcnow()
            remaining_mins = (t.sla_deadline - now).total_seconds() / 60.0
            mins = int(abs(remaining_mins))
            sla_risk = remaining_mins <= 120
            sla_remaining = f"{mins // 60}h {mins % 60}m remaining" if remaining_mins > 0 else f"Breached {mins // 60}h {mins % 60}m ago"
            
            created_str = t.created_at.strftime("%b %d, %H:%M") if t.created_at else "Today"
            
            results.append({
                "id": t.ticket_id,
                "customerId": t.account_id,
                "customerName": t.account.customer_name if t.account else "Customer",
                "orderId": t.order_id,
                "subject": f"Carrier exception & delay investigation for {t.order_id or t.ticket_id}",
                "severity": t.severity,
                "status": t.status,
                "slaRemaining": sla_remaining,
                "slaIsAtRisk": sla_risk,
                "assignedTeam": t.assigned_team or "Operations Escalations",
                "createdAt": created_str,
                "lastActivity": "Just now",
                "timeline": [
                    {"time": created_str, "event": "Ticket created via carrier webhook telemetry", "author": "System"},
                    {"time": "Recent", "event": f"Assigned to {t.assigned_team}", "author": "Dispatcher"}
                ]
            })
        return results

@app.get("/api/v1/issues")
def get_issues():
    with get_db() as db:
        exception_orders = db.query(Order).filter(Order.exceptions != None).all()
        affected_custs = list({o.account.customer_name for o in exception_orders if o.account})
        return [
            {
                "id": "ISSUE-101",
                "title": "SwiftTrans Fleet 4 Dispatch & Pickup Window Delays",
                "affectedCustomersCount": len(affected_custs) or 2,
                "ticketsCount": len(exception_orders) or 3,
                "severity": "High",
                "trend": "increasing",
                "firstDetected": "2 hours ago",
                "category": "Carrier Telemetry Exception",
                "description": "Carrier pickup delays exceeding 2-hour window due to regional dispatch scheduling error.",
                "affectedCustomerNames": affected_custs if affected_custs else ["Northstar Logistics", "LumenWorks Inc."]
            }
        ]

@app.post("/api/v1/investigate")
async def api_run_investigation(payload: InvestigationRequest):
    """
    Triggers multi-step LangGraph agent investigation workflow.
    Orchestrates Document Tool, Data Tool, and Action Tool.
    """
    try:
        res = run_agent_investigation(
            query=payload.query,
            investigation_id=payload.investigation_id,
            requesting_scope=payload.requesting_scope or payload.customer_id or "Northstar",
            customer_id=payload.customer_id,
            order_id=payload.order_id,
            ticket_id=payload.ticket_id
        )
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent investigation failed: {str(e)}")

@app.post("/api/v1/actions/prepare")
def api_prepare_action(req: PrepareActionRequest):
    """Prepares an operational action and returns preview card payload."""
    try:
        res = prepare_action(
            action_type=req.action_type,
            payload=req.payload,
            investigation_id=req.investigation_id,
            actor=req.actor or "Support Agent"
        )
        return res
    except PermissionError as pe:
        raise HTTPException(status_code=403, detail=str(pe))
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/actions/confirm/{pending_action_id}")
def api_confirm_action(pending_action_id: str, req: Optional[ConfirmActionRequest] = None):
    """Human confirmation endpoint. Triggers atomic execution of prepared action."""
    actor = req.actor if req and req.actor else "Alex Rivera (Tier 2 Support Lead)"
    try:
        res = confirm_action(pending_action_id=pending_action_id, actor=actor)
        return res
    except PermissionError as pe:
        raise HTTPException(status_code=403, detail=str(pe))
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    print(f"Starting ParcelPilot AI Backend on http://localhost:{port}")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
