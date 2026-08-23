"""
ParcelPilot AI — Agent Observability & Structured Audit Trail

Captures end-to-end telemetry for every support investigation:
- Tool executions with durations and parameters
- Gemini synthesis latency & estimated token metrics
- Document retrieval & authority ranking decisions
- RBAC authorization checks (allowed / denied)
- Action lifecycle events (prepared -> confirmed -> executed)
- Evidence traceability validation results
"""

import time
from datetime import datetime
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field

class ToolExecutionEvent(BaseModel):
    tool_name: str
    status: str
    duration_ms: int
    detail: str
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"))

class AuthDecisionEvent(BaseModel):
    decision: str # "allowed" | "denied"
    actor: str
    resource: str
    reason: Optional[str] = None
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"))

class InvestigationAuditRecord(BaseModel):
    investigation_id: str
    query: str
    customer_scope: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"))
    total_duration_ms: int = 0
    estimated_input_tokens: int = 0
    estimated_output_tokens: int = 0
    total_estimated_tokens: int = 0
    tool_calls: List[ToolExecutionEvent] = []
    auth_decisions: List[AuthDecisionEvent] = []
    retrieved_chunk_ids: List[str] = []
    retrieved_chunk_ranks: List[int] = []
    conflict_detected: bool = False
    action_prepared_id: Optional[str] = None
    traceability_passed: bool = True
    warnings: List[str] = []

class AgentObservabilityService:
    def __init__(self, max_records: int = 200):
        self.max_records = max_records
        self._records: Dict[str, InvestigationAuditRecord] = {}

    def log_investigation(
        self,
        investigation_id: str,
        query: str,
        customer_scope: Optional[str],
        tool_activity: List[Dict[str, Any]],
        retrieved_docs: List[Dict[str, Any]],
        conflict_detected: bool,
        action_preview: Optional[Dict[str, Any]],
        pending_action_id: Optional[str],
        warnings: List[str],
        final_answer: Optional[str]
    ) -> InvestigationAuditRecord:
        """Constructs and stores structured audit record for an investigation run."""
        tool_events = []
        total_ms = 0
        for t in tool_activity:
            dur = t.get("duration_ms", 0)
            total_ms += dur
            tool_events.append(ToolExecutionEvent(
                tool_name=t.get("tool", "Unknown Tool"),
                status=t.get("status", "completed"),
                duration_ms=dur,
                detail=t.get("detail", "")
            ))

        # Check authorization decisions
        auth_events = []
        for w in warnings:
            if "Access Denied" in w or "RBAC" in w:
                auth_events.append(AuthDecisionEvent(
                    decision="denied",
                    actor=customer_scope or "Unknown Actor",
                    resource="Order/Ticket Telemetry",
                    reason=w
                ))

        if not auth_events:
            auth_events.append(AuthDecisionEvent(
                decision="allowed",
                actor=customer_scope or "Support Agent",
                resource="Investigation Operations",
                reason="Authorized workspace scope"
            ))

        # Token estimations
        query_tokens = len(query.split()) * 2
        doc_tokens = sum(len(d.get("text", "").split()) for d in retrieved_docs)
        input_tokens = 220 + query_tokens + doc_tokens + 200 # System prompt + query + docs + DB facts
        output_tokens = len((final_answer or "").split()) * 2
        total_tokens = input_tokens + output_tokens

        record = InvestigationAuditRecord(
            investigation_id=investigation_id,
            query=query,
            customer_scope=customer_scope,
            total_duration_ms=total_ms,
            estimated_input_tokens=input_tokens,
            estimated_output_tokens=output_tokens,
            total_estimated_tokens=total_tokens,
            tool_calls=tool_events,
            auth_decisions=auth_events,
            retrieved_chunk_ids=[d.get("chunk_id", "") for d in retrieved_docs],
            retrieved_chunk_ranks=[int(d.get("authority_rank", 0)) for d in retrieved_docs],
            conflict_detected=conflict_detected,
            action_prepared_id=pending_action_id or (action_preview.get("pending_action_id") if action_preview else None),
            traceability_passed=not any("Traceability check flagged" in w for w in warnings),
            warnings=warnings
        )

        self._records[investigation_id] = record
        return record

    def get_audit_record(self, investigation_id: str) -> Optional[Dict[str, Any]]:
        """Retrieves structured audit trail for a specific investigation."""
        rec = self._records.get(investigation_id)
        return rec.model_dump() if rec else None

    def get_all_records(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Retrieves recent audit logs."""
        all_recs = list(self._records.values())
        return [r.model_dump() for r in all_recs[-limit:]]

# Global singleton observability service
observability_service = AgentObservabilityService()
