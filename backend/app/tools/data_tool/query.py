"""
Data Tool — Operational Telemetry & SQL Query Interface
"""
from typing import Dict, Any

class DataTool:
    def get_order_details(self, order_id: str) -> Dict[str, Any]:
        return {
            "order_id": order_id,
            "status": "Carrier Delay Exception",
            "carrier": "SwiftTrans Fleet 4",
            "pickup_delay_hours": 3.5,
            "carrier_fault": True,
            "scheduled_pickup": "2026-08-22 08:00 EST",
            "actual_pickup": "2026-08-22 11:30 EST"
        }

    def get_ticket_sla(self, ticket_id: str) -> Dict[str, Any]:
        return {
            "ticket_id": ticket_id,
            "severity": "High",
            "sla_remaining_minutes": 42,
            "status": "In Progress",
            "assigned_team": "Operations Escalations"
        }
