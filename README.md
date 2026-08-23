# 🧭 ParcelPilot AI — Enterprise Support Copilot & Logistics Intelligence Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110.0-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-16.3.2-black.svg?logo=next.js&logoColor=white)](https://nextjs.org)
[![LangGraph](https://img.shields.io/badge/LangGraph-Agentic%20Workflow-FF6B6B.svg)](https://langchain-ai.github.io/langgraph/)
[![Supabase](https://img.shields.io/badge/Supabase-pgvector%20RAG-3ECF8E.svg?logo=supabase&logoColor=white)](https://supabase.com)
[![Google Gemini](https://img.shields.io/badge/Gemini-2.5%20Flash-4285F4.svg?logo=google&logoColor=white)](https://ai.google.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC.svg?logo=tailwind-css&logoColor=white)](https://tailwindcss.com)

**ParcelPilot AI** is a production-grade, multi-tenant AI operations copilot designed for logistics support specialists and enterprise account managers. It autonomously investigates complex supply chain exceptions, resolves contractual policy conflicts with verified precedence ranking, correlates real-time telemetry from relational operational databases, and safely executes state-changing operational actions through a two-phase Human-in-the-Loop (HITL) lifecycle.

---

## 🌟 Key Capabilities

### 1. 🏢 Multi-Tenant Enterprise Workspace Isolation
- Dynamic tenant switching with full data and investigation isolation across enterprise accounts:
  - **Northstar Operations** (`ACC-NORTHSTAR-001`) — Enterprise Tier
  - **LumenWorks Logistics** (`ACC-LUMEN-002`) — Enterprise Preferred Tier
  - **Apex Global Dynamics** (`ACC-APEX-003`) — Enterprise Tier
- Immediate real-time re-scoping of customer agreements, active tickets, pending orders, and chat investigation history upon tenant selection.

### 2. ⚡ Tri-Tool Dynamic AI Orchestration
ParcelPilot utilizes a custom **LangGraph** reactive state machine powered by **Google Gemini 2.5 Flash** with three specialized tools:
- **📄 Document Tool (`document_tool`)**: Semantic vector search across Supabase `pgvector` knowledge base (signed customer agreements, operational SOPs, and support policies) using 3072-dimensional embeddings.
- **📊 Data Tool (`data_tool`)**: Queries live PostgreSQL operational tables (`orders`, `tickets`, `customers`, `carrier_tracking`) to extract timestamps, delay attributions, and SLA risk factors.
- **🛡️ Action Tool (`action_tool`)**: Prepares, simulates, and executes operational actions (fee waivers, ticket escalations, SLA credit disbursements) with human-in-the-loop safety controls.

### 3. ⚖️ Deterministic Contract Precedence Engine
When policy documents conflict (e.g., standard support policy disallowing fee waivers vs. an enterprise agreement granting automatic fee waivers for carrier delays > 2 hours), ParcelPilot automatically enforces deterministic authority ranking:
$$\text{Signed Customer Agreement (Rank 0)} \gg \text{Operational SOP (Rank 1)} \gg \text{General Support Policy (Rank 2)}$$
The UI highlights resolved conflicts with clear source attribution and precedence tags.

### 4. 🔒 Two-Phase Human-in-the-Loop (HITL) Action Engine
- **Phase 1 (`prepare_action`)**: Agent drafts the proposed operational action, computes estimated financial/SLA impact, and generates a structured confirmation preview card.
- **Phase 2 (`confirm_action` / `execute_action`)**: Explicit operator confirmation triggers atomic database mutations and writes an audit log entry (`ActionAuditLog`) for non-repudiation.

### 5. 🎨 Graphite & Soft Sage / Mint Design System
- Built with a calming matte Graphite background (`#111214`), subtle architectural borders (`#282C34`), and soothing Mint/Emerald accents (`#10B981`).
- Includes collapsible unified sidebar, resizable Context & Evidence inspector, dynamic tool activity strip, global search command palette (`⌘K`), and full-screen Focus Mode (`⌘Shift+F`).

---

## 🏗️ System Architecture

```
                                      ┌──────────────────────────────────────────────┐
                                      │           Next.js 16 App Router              │
                                      │   (Graphite & Mint Enterprise Support UI)    │
                                      └──────────────────────┬───────────────────────┘
                                                             │ HTTPS / JSON REST
                                                             ▼
┌────────────────────────────────────────────────────────────────────────────────────┐
│                             FastAPI Backend Service                                │
│                     (Render: https://parcelpilot-1-pgaa.onrender.com)              │
│                                                                                    │
│   ┌────────────────────────────────────────────────────────────────────────────┐   │
│   │                        LangGraph Agentic State Graph                       │   │
│   │  [User Intent] ──► [Tool Selector] ──► [Gemini 2.5 Flash] ──► [Synthesizer]│   │
│   └───────────────┬───────────────────────────────┬────────────────────────────┘   │
│                   │                               │                                │
│                   ▼                               ▼                                │
│   ┌──────────────────────────────┐ ┌──────────────────────────────┐                │
│   │    Document RAG Tool         │ │     Data Telemetry Tool      │                │
│   │  • Precedence Resolver       │ │  • SLA Risk Calculator       │                │
│   │  • Hierarchy Rank 0/1/2      │ │  • Delay Attribution Filter  │                │
│   └───────────────┬──────────────┘ └──────────────┬───────────────┘                │
│                   │                               │                                │
│                   │                               │   ┌────────────────────────┐   │
│                   │                               └──►│ Action Tool (HITL)     │   │
│                   │                                   │ • prepare_action       │   │
│                   │                                   │ • execute_action       │   │
│                   │                                   └───────────┬────────────┘   │
└───────────────────┼───────────────────────────────────────────────┼────────────────┘
                    │                                               │
                    ▼                                               ▼
┌──────────────────────────────────────┐        ┌────────────────────────────────────┐
│      Supabase pgvector (RAG)         │        │    PostgreSQL Operational DB       │
│  • Customer Contracts (Rank 0)       │        │  • Orders, Tickets, Customers      │
│  • Carrier SOPs (Rank 1)             │        │  • Action Audit Log & Mutations    │
│  • Global Support Policies (Rank 2)  │        │  • Carrier Tracking Telemetry      │
└──────────────────────────────────────┘        └────────────────────────────────────┘
```

---

## 📁 Repository Structure

```text
ParcelPilot/
├── backend/                        # FastAPI Python backend service
│   ├── app/
│   │   ├── core/                   # Configuration, security & database sessions
│   │   ├── models/                 # SQLAlchemy schemas (Customer, Order, Ticket, ActionLog)
│   │   ├── routers/                # API route definitions (investigate, actions, health)
│   │   ├── tools/                  # Agent tool implementations
│   │   │   ├── action_tool/        # HITL two-phase action execution engine
│   │   │   ├── data_tool/          # Operational database telemetry query engine
│   │   │   └── document_tool/      # Semantic pgvector search & rank resolver
│   │   ├── agent.py                # LangGraph agent graph & Gemini 2.5 Flash orchestration
│   │   └── main.py                 # FastAPI application entry point
│   ├── requirements.txt            # Python dependencies (FastAPI, LangGraph, google-genai, etc.)
│   └── run.py                      # Uvicorn execution runner
├── frontend/                       # Next.js 16 App Router frontend application
│   ├── src/
│   │   ├── app/                    # Next.js App Router pages
│   │   │   ├── support/            # AI Investigation Workspace
│   │   │   ├── tickets/            # Support Tickets Directory & Ticket Detail View
│   │   │   ├── orders/             # Orders Operational Telemetry & Order Detail View
│   │   │   ├── customers/          # Customer Accounts Directory & Profile View
│   │   │   ├── issues/             # Proactive SLA & Pattern Detection
│   │   │   ├── settings/           # System & AI Parameter Preferences
│   │   │   └── globals.css         # Graphite & Mint Theme Design System Tokens
│   │   ├── components/             # Reusable UI components
│   │   │   ├── layout/             # Topbar, Unified Sidebar, CommandPalette, AppShell
│   │   │   ├── support/            # ChatMessageItem, EvidencePanel, ActionModal, Indicator
│   │   │   └── common/             # Tooltip, StatusBadge, SeverityBadge
│   │   └── lib/                    # API client services, workspace context, mock data & types
│   ├── package.json                # Frontend dependencies
│   └── tsconfig.json               # TypeScript configuration
├── data/                           # Seed datasets, agreements, and SOPs
├── docs/                           # Architectural blueprints & design specifications
├── .env.example                    # Environment variable template
└── README.md                       # Complete platform documentation
```

---

## ⚙️ Environment Configuration

Create a `.env` file in the root directory (or configure environment variables in your deployment platform):

```env
# Gemini API Key for LLM Invocation
GEMINI_API_KEY=your_gemini_api_key_here

# Supabase Vector Database & PostgreSQL Connection
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_supabase_service_role_key
DATABASE_URL=postgresql://postgres.user:password@aws-0-region.pooler.supabase.com:6543/postgres

# Backend API Configuration
PORT=8000
HOST=0.0.0.0
CORS_ORIGINS=http://localhost:3000,https://parcelpilot.vercel.app

# Frontend Public API URL
NEXT_PUBLIC_API_URL=https://parcelpilot-1-pgaa.onrender.com
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v18.17.0+` or `v20.x`
- **Python**: `3.10` or `3.11`
- **Git**

---

### Backend Setup (FastAPI + LangGraph)

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   # Windows
   python -m venv venv
   .\venv\Scripts\activate

   # macOS / Linux
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

4. Start the FastAPI server locally:
   ```bash
   python run.py
   # Or using uvicorn directly:
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

5. Access the interactive Swagger API documentation at:
   - `http://localhost:8000/docs`

---

### Frontend Setup (Next.js 16 + TypeScript)

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the local development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to:
   - **AI Support Workspace**: [http://localhost:3000/support](http://localhost:3000/support)
   - **Tickets Directory**: [http://localhost:3000/tickets](http://localhost:3000/tickets)
   - **Orders Telemetry**: [http://localhost:3000/orders](http://localhost:3000/orders)
   - **Customer Accounts**: [http://localhost:3000/customers](http://localhost:3000/customers)
   - **Proactive Issues**: [http://localhost:3000/issues](http://localhost:3000/issues)

5. Verify production build:
   ```bash
   npm run build
   ```

---

## 📡 API Reference

### 1. AI Investigation Endpoint
- **URL**: `POST /investigate`
- **Description**: Submits a natural language query with context IDs to invoke the LangGraph reasoning engine.
- **Request Body**:
  ```json
  {
    "query": "Is customer eligible for full fee waiver on ORD-1002 given the 3.5 hour delay?",
    "investigation_id": "INV-1002",
    "customer_id": "ACC-LUMEN-002",
    "order_id": "ORD-1002",
    "ticket_id": "T-1043",
    "requesting_scope": "LumenWorks Logistics"
  }
  ```
- **Response**: Returns the synthesized decision, retrieved policy sources, tool activity traces, conflict resolutions, and any recommended operational action preview cards.

---

### 2. Action Preparation (Phase 1)
- **URL**: `POST /action/prepare`
- **Description**: Generates an action draft for operator review without making state mutations.
- **Request Body**:
  ```json
  {
    "action_type": "fee_waiver",
    "target_entity": "order",
    "target_id": "ORD-1002",
    "customer_id": "ACC-LUMEN-002",
    "priority": "HIGH",
    "reason": "Carrier delay of 3.5h exceeds the 2h contract threshold per Section 4.2 of Customer Agreement.",
    "estimated_impact": "Full $850.00 waiver applied; SLA breach penalty avoided"
  }
  ```

---

### 3. Action Confirmation & Execution (Phase 2)
- **URL**: `POST /action/execute`
- **Description**: Executes the verified operational action, mutates order/ticket status, and writes an immutable audit record.
- **Request Body**:
  ```json
  {
    "action_id": "ACT-8491",
    "investigation_id": "INV-1002",
    "operator_id": "OP-ALEX-RIVERA",
    "confirmed": true
  }
  ```

---

### 4. Health Check
- **URL**: `GET /health`
- **Response**:
  ```json
  {
    "status": "healthy",
    "service": "ParcelPilot AI Backend",
    "version": "1.0.0",
    "database": "connected"
  }
  ```

---

## 🌐 Live Cloud Infrastructure

| Resource | Service / Provider | Status / URL |
| :--- | :--- | :--- |
| **Backend API** | Render Web Service (FastAPI) | `https://parcelpilot-1-pgaa.onrender.com` |
| **Vector DB & Telemetry** | Supabase (PostgreSQL + pgvector) | `Connected & Seeded` |
| **LLM Inference** | Google Cloud / Gemini 2.5 Flash | `Active` |

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `⌘K` / `Ctrl+K` | Open Global Command Palette & Multi-Entity Search |
| `⌘B` / `Ctrl+B` | Toggle Left Navigation Sidebar |
| `⌘.` / `Ctrl+.` | Toggle Right Context & Evidence Panel |
| `⌘Shift+F` | Toggle Focused Investigation Fullscreen Mode |
| `Esc` | Close Active Modal / Exit Focus Mode |

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more information.
