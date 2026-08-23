"""
LangGraph Support Agent State Definition

Tracks conversation history, evidence documents, operational data, prepared actions,
RBAC scopes, control flow iteration counters, and cache metrics.
"""

from typing import TypedDict, List, Dict, Any, Optional

class AgentState(TypedDict):
    query: str
    messages: List[Dict[str, Any]]
    summarized_history: Optional[str]
    investigation_id: str
    requesting_scope: Optional[str]
    customer_id: Optional[str]
    order_id: Optional[str]
    ticket_id: Optional[str]
    retrieved_documents: List[Dict[str, Any]]
    operational_data: Dict[str, Any]
    prepared_actions: List[Dict[str, Any]]
    conflict_detected: bool
    iteration_count: int
    next_step: Optional[str]
    final_answer: Optional[str]
    pending_action_id: Optional[str]
    tool_activity: List[Dict[str, Any]]
    warnings: List[str]
    cache_hits: int
