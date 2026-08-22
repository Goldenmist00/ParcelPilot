# ParcelPilot AI — Support Operations Platform

ParcelPilot AI is an enterprise-grade AI support operations platform designed for support agents to investigate complex logistics customer issues, order exceptions, SLA breach risks, and customer agreements.

## System Architecture

```text
parcelpilot-ai/
├── frontend/             # Next.js (App Router), TypeScript, Tailwind CSS, Lucide React
├── backend/              # FastAPI, LangGraph AI Agent, Tools & RAG Engine
├── data/                 # Sample policy documents, agreements & seed data
├── docs/                 # Product & Architecture specifications
├── .env.example          # Environment variables template
├── README.md             # Project documentation
└── docker-compose.yml    # Multi-container orchestration
```

## AI Agent Capabilities

The AI support copilot leverages three specialized backend tools:
1. **Document Tool**: Vector search & semantic retrieval across customer enterprise agreements, support policy v3, and cancellation SOPs. Resolves source authority rules (e.g. account-specific agreements overriding general policy).
2. **Data Tool**: Live query interface for Customer, Order, Ticket, and Carrier telemetry data. Calculates SLA thresholds, delay attribution, and fee eligibility.
3. **Action Tool**: Prepares state-changing operational workflows (e.g., fee waivers, SLA escalation, service credit issuance) with explicit human-in-the-loop confirmation.

## Quick Start (Frontend)

```bash
cd frontend
npm install
npm run dev
```

Navigate to [http://localhost:3000/support](http://localhost:3000/support) to access the 3-panel Support Investigation workspace.

## Quick Start (Docker Compose)

```bash
docker-compose up --build
```
