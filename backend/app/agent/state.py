"""
LangGraph Support Agent State Definition
"""
from typing import TypedDict, List, Dict, Any, Optional

class AgentState(TypedDict):
    messages: List[Dict[str, Any]]
    investigation_id: str
    customer_id: Optional[str]
    order_id: Optional[str]
    ticket_id: Optional[str]
    retrieved_documents: List[Dict[str, Any]]
    operational_data: Dict[str, Any]
    prepared_actions: List[Dict[str, Any]]
    conflict_detected: bool
    final_decision: Optional[Dict[str, Any]]
