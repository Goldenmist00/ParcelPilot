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
from tools.data_tool.models import Account, Order, Ticket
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

class InvestigationRequest(BaseModel):
    query: str
    investigation_id: Optional[str] = None
    requesting_scope: Optional[str] = None
    customer_id: Optional[str] = None
    order_id: Optional[str] = None
    ticket_id: Optional[str] = None

class PrepareActionRequest(BaseModel):
    action_type: str
    payload: Dict[str, Any]
    investigation_id: Optional[str] = None
    actor: Optional[str] = "Support Agent (Tier 2)"

class ConfirmActionRequest(BaseModel):
    actor: Optional[str] = "Alex Rivera (Tier 2 Support Lead)"

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "ParcelPilot AI Backend", "version": "1.0.0"}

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
