"""
ParcelPilot AI Action Tool — Pydantic Schemas

Defines structured response models for prepared action previews, confirmation requests,
and execution results.
"""

from typing import Dict, Any, Optional
from pydantic import BaseModel, Field

class PendingActionPreview(BaseModel):
    pending_action_id: str
    action_type: str
    payload: Dict[str, Any]
    status: str
    expires_at: str
    preview_card: Dict[str, Any] = Field(
        ...,
        description="Structured confirmation card payload for UI rendering (Escalation ready card)"
    )

class PendingActionResult(BaseModel):
    success: bool = True
    pending_action: PendingActionPreview
    message: str = "Action prepared successfully and awaiting human confirmation."

class ConfirmActionResult(BaseModel):
    success: bool
    pending_action_id: str
    status: str
    execution_result: Optional[Dict[str, Any]] = None
    message: str

class ExecuteActionResult(BaseModel):
    success: bool
    pending_action_id: str
    action_type: str
    mutation_details: Dict[str, Any]
    executed_at: str
