import sys
import os
import site

user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

try:
    import langchain
    if not hasattr(langchain, "debug"):
        setattr(langchain, "debug", False)
    if not hasattr(langchain, "verbose"):
        setattr(langchain, "verbose", False)
except Exception:
    pass

backend_app_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_app_dir not in sys.path:
    sys.path.insert(0, backend_app_dir)

from typing import TypedDict, List, Dict, Any, Optional
from langgraph.graph import StateGraph, END

class SimpleState(TypedDict):
    query: str
    iteration_count: int
    next_step: Optional[str]
    retrieved_documents: List[Dict[str, Any]]
    operational_data: Dict[str, Any]
    prepared_actions: List[Dict[str, Any]]
    tool_activity: List[Dict[str, Any]]
    warnings: List[str]
    final_answer: Optional[str]

def node_route(state: SimpleState):
    return {"next_step": "reason", "iteration_count": state.get("iteration_count", 0) + 1}

def node_reason(state: SimpleState):
    return {"final_answer": "Done reasoning."}

def router_fn(state: SimpleState):
    return state.get("next_step", "reason")

wf = StateGraph(SimpleState)
wf.add_node("route", node_route)
wf.add_node("reason", node_reason)

wf.set_entry_point("route")
wf.add_conditional_edges("route", router_fn, {"reason": "reason"})
wf.add_edge("reason", END)

app = wf.compile()
res = app.invoke({
    "query": "hello",
    "iteration_count": 0,
    "next_step": None,
    "retrieved_documents": [],
    "operational_data": {},
    "prepared_actions": [],
    "tool_activity": [],
    "warnings": [],
    "final_answer": None
})
print("Graph output:", res)
