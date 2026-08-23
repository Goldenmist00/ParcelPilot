"""
ParcelPilot AI Agent — State & Memory Caps

Defines concrete safety limits to prevent unbounded context growth, high latency,
and infinite tool iteration loops.
"""

# Maximum allowed route <-> retrieve_* loop iterations before forcing reason node
MAX_ITERATIONS = 6

# Maximum cumulative RAG document chunks retained in state
MAX_RETRIEVED_CHUNKS = 6

# Maximum recent conversation messages kept in context before memory condensation
MAX_CONVERSATION_MESSAGES = 10

# Maximum character count allowed for a single tool result string
MAX_TOOL_OUTPUT_CHARS = 2000
