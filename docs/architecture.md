# ParcelPilot AI — System Architecture Specification

```text
User (Support Agent)
         │
         ▼
┌───────────────────────────────────────────────────────────┐
│ Next.js App Router (Frontend)                             │
│ ├── Support Workspace (/support)                          │
│ ├── Tickets, Orders, Customers, Issues Routes             │
│ └── API Service Layer (src/lib/services/api.ts)           │
└────────────────────────────┬──────────────────────────────┘
                             │ REST / SSE Stream
                             ▼
┌───────────────────────────────────────────────────────────┐
│ FastAPI Backend (Server)                                  │
│ ├── Router / Endpoint Handlers                            │
│ └── LangGraph AI Agent State Machine                      │
└────────────┬───────────────┼───────────────┬──────────────┘
             │               │               │
             ▼               ▼               ▼
     ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
     │ Document     │ │ Data         │ │ Action       │
     │ Tool         │ │ Tool         │ │ Tool         │
     └──────┬───────┘ └──────┬───────┘ └──────┬───────┘
            │                │                │
            ▼                ▼                ▼
     ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
     │ Vector DB    │ │ PostgreSQL   │ │ External     │
     │ (Chroma)     │ │ Operational  │ │ Logistics    │
     │ Policies &   │ │ Data Store   │ │ Services API │
     │ Agreements   │ │              │ │              │
     └──────────────┘ └──────────────┘ └──────────────┘
```

## Backend Agent Tool Breakdown

1. **Document Tool (`backend/app/tools/document_tool/`)**:
   - Performs vector retrieval against customer contracts and support SOPs.
   - Evaluates source hierarchy: Customer-specific contracts > Special SOPs > General Policy v3.

2. **Data Tool (`backend/app/tools/data_tool/`)**:
   - Queries SQL databases for Customer, Order, Ticket, and Carrier telemetry.
   - Computes SLA remaining time and carrier delay fault percentage.

3. **Action Tool (`backend/app/tools/action_tool/`)**:
   - Generates action payloads (`ActionPreview`).
   - Requires explicit frontend user approval before performing mutations (`executeAction`).
