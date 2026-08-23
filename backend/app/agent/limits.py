"""
ParcelPilot AI Agent — State & Memory Caps

Defines concrete safety limits to prevent unbounded context growth, high latency,
and infinite tool iteration loops.
"""

# Maximum allowed route <-> retrieve_* loop iterations before forcing reason node
MAX_ITERATIONS = 6

# Maximum cumulative RAG document chunks retained in state (kept by highest authority)
MAX_RETRIEVED_CHUNKS = 6

# Maximum recent conversation messages kept in context before memory condensation / summarization
MAX_CONVERSATION_MESSAGES = 10

# Maximum character count allowed for a single tool result string before truncation
MAX_TOOL_OUTPUT_CHARS = 2000

# Maximum distinct operational data entities retained in state (orders, tickets, SLA objects)
MAX_OPERATIONAL_DATA_RECORDS = 8

# In-memory document search cache TTL (5 minutes)
DOCUMENT_CACHE_TTL_SECONDS = 300
