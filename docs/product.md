# ParcelPilot AI — Product Requirements & Specifications

## Executive Summary
ParcelPilot AI is an internal AI support operations platform built for support operations teams at ParcelPilot. It empowers support agents to rapidly investigate logistics exceptions, evaluate customer SLA breach risks, parse customer agreements, and execute state-changing actions backed by concrete empirical evidence.

## User Personas & Workflows
1. **Tier 2/3 Support Specialists**: Investigate high-impact escalations, carrier delay claims, and SLA fee waiver requests.
2. **Operations Leads**: Monitor systemic issues (carrier pickup delays, label errors), SLA breach risks, and customer attention states.

## Key Feature Requirements
- **3-Panel Support Workspace (`/support`)**:
  - Investigation history navigation with quick search.
  - Interactive AI investigation thread with structured decision sections (Decision, Why, Evidence, Recommended Action).
  - Expandable tool execution UI showing tool name, status (`Running`, `Completed`, `Failed`, `Waiting Confirmation`), execution latency, and step details.
  - Source Conflict Detection (visualizing when customer agreements override general support policy).
  - Human-in-the-loop Action Confirmation (Prepared -> Awaiting Confirmation -> Executed).
  - Dynamic Evidence Panel with Customer, Order, Ticket context cards and Source authority pills.
- **Operational Data Tables**:
  - `/tickets`: High-density ticket management table with SLA status indicators, severity badges, and AI investigation triggers.
  - `/orders`: Logistics order table with carrier tracking, exception flags, and shipment timelines.
  - `/customers`: Customer account directory with tier status, active contract terms, and fee waiver provisions.
  - `/issues`: Proactive issue detection dashboard grouping affected customers, ticket counts, and severity trends.
