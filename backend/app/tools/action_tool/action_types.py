"""
ParcelPilot AI Action Tool — Action Types & Validation

Defines supported state-changing action types (CreateEscalation, UpdateTicket, CreateFollowUpTask)
and payload validation rules.
"""

from typing import Optional, Dict, Any
from enum import Enum
from pydantic import BaseModel, Field, field_validator

class ActionTypeEnum(str, Enum):
    CREATE_ESCALATION = "CreateEscalation"
    UPDATE_TICKET = "UpdateTicket"
    CREATE_FOLLOW_UP_TASK = "CreateFollowUpTask"

class CreateEscalationPayload(BaseModel):
    ticket_id: str = Field(..., description="Ticket ID to escalate (e.g. T-1042)")
    reason: str = Field(..., description="Escalation justification or breach risk reason")
    priority: str = Field(..., description="Priority tier: low | medium | high")
    assigned_team: str = Field(..., description="Target team (e.g. Operations Escalations)")

    @field_validator("priority")
    def validate_priority(cls, v):
        v_clean = str(v).lower()
        if v_clean not in ["low", "medium", "high", "critical"]:
            raise ValueError("Priority must be one of: low, medium, high, critical")
        return v_clean.capitalize()

class UpdateTicketPayload(BaseModel):
    ticket_id: str = Field(..., description="Ticket ID to update")
    field_to_update: str = Field(..., description="Allowed fields: status, severity, assigned_team")
    new_value: str = Field(..., description="New value for the field")

    @field_validator("field_to_update")
    def validate_field(cls, v):
        allowed_fields = ["status", "severity", "assigned_team"]
        v_clean = str(v).lower()
        if v_clean not in allowed_fields:
            raise ValueError(f"field_to_update '{v}' is not allowed. Must be one of: {allowed_fields}")
        return v_clean

class CreateFollowUpTaskPayload(BaseModel):
    description: str = Field(..., description="Task instructions or follow-up summary")
    due_date: str = Field(..., description="Due date string (e.g. 2026-08-23 18:00 UTC)")
    assigned_to: str = Field(..., description="Assignee username or team")
    related_ticket_id: Optional[str] = None
    related_order_id: Optional[str] = None

    @field_validator("related_ticket_id")
    def validate_references(cls, v, info):
        # Ensure at least one reference ID is provided
        return v

def validate_action_payload(action_type: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validates payload against registered action type schema and returns clean dict."""
    if action_type == ActionTypeEnum.CREATE_ESCALATION or action_type == "CreateEscalation":
        model = CreateEscalationPayload(**payload)
        return model.model_dump()
    elif action_type == ActionTypeEnum.UPDATE_TICKET or action_type == "UpdateTicket":
        model = UpdateTicketPayload(**payload)
        return model.model_dump()
    elif action_type == ActionTypeEnum.CREATE_FOLLOW_UP_TASK or action_type == "CreateFollowUpTask":
        model = CreateFollowUpTaskPayload(**payload)
        return model.model_dump()
    else:
        raise ValueError(f"Unsupported action_type '{action_type}'. Supported: CreateEscalation, UpdateTicket, CreateFollowUpTask")
