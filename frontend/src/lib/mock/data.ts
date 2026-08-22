import { Customer, Order, Ticket, Issue, Source, Investigation, ChatMessage } from '../types';

export const mockCustomers: Customer[] = [
  {
    id: 'CUST-101',
    name: 'Northstar Logistics',
    accountId: 'ACC-NORTHSTAR-001',
    tier: 'Enterprise Preferred',
    contractStatus: 'Active',
    agreementName: 'Northstar Enterprise Agreement',
    agreementVersion: 'v2.4',
    agreementEffectiveDate: 'Jan 2026',
    feeWaiverClause: '§4.2 Fee Waiver: Carrier delay >2 hours waives all cancellation & reversal penalties.',
    openTicketsCount: 2,
    recentOrdersCount: 14,
    attentionState: 'At SLA Risk',
    contactEmail: 'ops@northstarlogistics.com',
    contactPhone: '+1 (800) 555-0192',
    notes: 'Key Enterprise Account. High volume freight customer. Prefers automatic fee waiver processing.'
  },
  {
    id: 'CUST-102',
    name: 'LumenWorks Inc.',
    accountId: 'ACC-LUMEN-002',
    tier: 'Premier',
    contractStatus: 'Active',
    agreementName: 'LumenWorks SLA Tier 1',
    agreementVersion: 'v1.8',
    agreementEffectiveDate: 'Mar 2026',
    feeWaiverClause: '§3.1 Standard SLA Credit applies on carrier faults exceeding 4 hours.',
    openTicketsCount: 1,
    recentOrdersCount: 8,
    attentionState: 'Normal',
    contactEmail: 'support@lumenworks.io',
    contactPhone: '+1 (888) 555-0411',
    notes: 'Premier Tier. 15-minute response SLA. Dedicated dispatch representative assigned.'
  },
  {
    id: 'CUST-103',
    name: 'Apex Global Supply',
    accountId: 'ACC-APEX-003',
    tier: 'Standard',
    contractStatus: 'Active',
    agreementName: 'Standard Logistics Terms',
    agreementVersion: 'v3.0',
    agreementEffectiveDate: 'Feb 2026',
    feeWaiverClause: 'Standard terms apply ($45 cancellation fee within 24h).',
    openTicketsCount: 3,
    recentOrdersCount: 22,
    attentionState: 'Requires Attention',
    contactEmail: 'logistics@apexglobal.com',
    contactPhone: '+1 (877) 555-0832',
    notes: 'Multiple recent carrier delay complaints logged across Midwest corridors.'
  },
  {
    id: 'CUST-104',
    name: 'Vanguard Freight Systems',
    accountId: 'ACC-VANGUARD-004',
    tier: 'Enterprise Preferred',
    contractStatus: 'Active',
    agreementName: 'Vanguard Master Services Agreement',
    agreementVersion: 'v2.1',
    agreementEffectiveDate: 'Nov 2025',
    feeWaiverClause: '§5.0 Barcode scanning error auto-credit clause.',
    openTicketsCount: 2,
    recentOrdersCount: 19,
    attentionState: 'At SLA Risk',
    contactEmail: 'dispatch@vanguardfreight.com',
    contactPhone: '+1 (800) 555-9012',
    notes: 'Integration team actively monitoring label generation scanner failures.'
  },
  {
    id: 'CUST-105',
    name: 'Horizon Retail Distribution',
    accountId: 'ACC-HORIZON-005',
    tier: 'Premier',
    contractStatus: 'Pending Renewal',
    agreementName: 'Horizon Retail Terms',
    agreementVersion: 'v1.2',
    agreementEffectiveDate: 'Aug 2025',
    feeWaiverClause: 'Standard terms apply.',
    openTicketsCount: 0,
    recentOrdersCount: 11,
    attentionState: 'Normal',
    contactEmail: 'fulfillment@horizonretail.com',
    contactPhone: '+1 (866) 555-4420',
    notes: 'Account up for annual contract renewal in September 2026.'
  }
];

export const mockOrders: Order[] = [
  {
    id: 'ORD-1001',
    customerId: 'CUST-101',
    customerName: 'Northstar Logistics',
    carrier: 'SwiftTrans Fleet 4',
    status: 'Carrier Delay Exception',
    pickupWindow: '2026-08-22 08:00 - 10:00 EST',
    deliveryWindow: '2026-08-23 14:00 EST',
    scheduledPickup: '2026-08-22 08:30 EST',
    actualPickup: '2026-08-22 11:45 EST (Delayed 3.25h)',
    exception: 'Carrier truck delayed by 3h 15m due to dispatch failure. Customer requested cancellation without fee.',
    value: '$1,450.00',
    itemsCount: 42,
    origin: 'Chicago Distribution Hub #2 (ORD-CH)',
    destination: 'Detroit Regional Fulfillment Center'
  },
  {
    id: 'ORD-1002',
    customerId: 'CUST-102',
    customerName: 'LumenWorks Inc.',
    carrier: 'Apex Logistics Express',
    status: 'In Transit',
    pickupWindow: '2026-08-22 09:00 - 11:00 EST',
    deliveryWindow: '2026-08-23 11:00 EST',
    scheduledPickup: '2026-08-22 09:15 EST',
    actualPickup: '2026-08-22 09:20 EST',
    exception: null,
    value: '$890.00',
    itemsCount: 18,
    origin: 'Columbus Logistics Hub',
    destination: 'Cleveland Metro Store #4'
  },
  {
    id: 'ORD-1003',
    customerId: 'CUST-103',
    customerName: 'Apex Global Supply',
    carrier: 'National Dispatch Line',
    status: 'Weather Delay',
    pickupWindow: '2026-08-21 14:00 - 16:00 EST',
    deliveryWindow: '2026-08-23 18:00 EST',
    scheduledPickup: '2026-08-21 14:30 EST',
    actualPickup: '2026-08-21 17:00 EST',
    exception: 'Severe thunderstorm delay at Kansas City rail yard. ETA updated.',
    value: '$3,120.00',
    itemsCount: 120,
    origin: 'Kansas City Rail Depot',
    destination: 'St. Louis Cargo Terminal'
  },
  {
    id: 'ORD-1004',
    customerId: 'CUST-101',
    customerName: 'Northstar Logistics',
    carrier: 'SwiftTrans Fleet 2',
    status: 'Delivered',
    pickupWindow: '2026-08-20 07:00 - 09:00 EST',
    deliveryWindow: '2026-08-21 12:00 EST',
    scheduledPickup: '2026-08-20 07:30 EST',
    actualPickup: '2026-08-20 07:35 EST',
    exception: null,
    value: '$920.00',
    itemsCount: 24,
    origin: 'Indianapolis Freight Yard',
    destination: 'Chicago Logistics Center'
  },
  {
    id: 'ORD-1005',
    customerId: 'CUST-104',
    customerName: 'Vanguard Freight Systems',
    carrier: 'Metro Express Lines',
    status: 'Label Generation Error',
    pickupWindow: '2026-08-22 10:00 - 12:00 EST',
    deliveryWindow: '2026-08-23 16:00 EST',
    scheduledPickup: '2026-08-22 10:30 EST',
    actualPickup: 'Pending Scan',
    exception: 'Barcode label unreadable at regional hub scanner. Relabeling required.',
    value: '$2,400.00',
    itemsCount: 85,
    origin: 'Atlanta Distribution Center',
    destination: 'Charlotte Distribution Depot'
  }
];

export const mockTickets: Ticket[] = [
  {
    id: 'T-1042',
    customerId: 'CUST-101',
    customerName: 'Northstar Logistics',
    subject: 'Northstar cancellation — ORD-1001 fee waiver request',
    severity: 'High',
    status: 'In Progress',
    slaRemaining: '0h 42m',
    slaIsAtRisk: true,
    assignedTeam: 'Operations Escalations',
    orderId: 'ORD-1001',
    issueId: 'ISSUE-01',
    createdAt: '2026-08-22 13:15 EST',
    lastActivity: '2026-08-22 15:40 EST',
    timeline: [
      { time: '13:15 EST', event: 'Ticket created by Northstar portal user.', author: 'System' },
      { time: '13:30 EST', event: 'Assigned to Operations Escalations.', author: 'Auto-Routing' },
      { time: '15:40 EST', event: 'AI Support Copilot started investigation.', author: 'ParcelPilot AI' }
    ]
  },
  {
    id: 'T-1043',
    customerId: 'CUST-102',
    customerName: 'LumenWorks Inc.',
    subject: 'LumenWorks SLA investigation & delay status query',
    severity: 'Medium',
    status: 'Open',
    slaRemaining: '4h 15m',
    slaIsAtRisk: false,
    assignedTeam: 'Tier 2 Support',
    orderId: 'ORD-1002',
    createdAt: '2026-08-22 14:00 EST',
    lastActivity: '2026-08-22 14:05 EST',
    timeline: [
      { time: '14:00 EST', event: 'Inquiry submitted regarding ORD-1002 timeline.', author: 'Customer Rep' }
    ]
  },
  {
    id: 'T-1044',
    customerId: 'CUST-104',
    customerName: 'Vanguard Freight Systems',
    subject: 'Label generation error on ORD-1005 barcode scan',
    severity: 'High',
    status: 'Escalated',
    slaRemaining: '1h 10m',
    slaIsAtRisk: true,
    assignedTeam: 'Integration Support',
    orderId: 'ORD-1005',
    issueId: 'ISSUE-02',
    createdAt: '2026-08-22 11:20 EST',
    lastActivity: '2026-08-22 15:10 EST',
    timeline: [
      { time: '11:20 EST', event: 'Automated exception trigger: Barcode scan failure.', author: 'Hub Scanner #4' },
      { time: '15:10 EST', event: 'Escalated to Integration Support team.', author: 'Ops Lead' }
    ]
  },
  {
    id: 'T-1045',
    customerId: 'CUST-103',
    customerName: 'Apex Global Supply',
    subject: 'Carrier weather delay billing adjustment inquiry',
    severity: 'Low',
    status: 'Resolved',
    slaRemaining: 'Met',
    slaIsAtRisk: false,
    assignedTeam: 'Billing Operations',
    orderId: 'ORD-1003',
    issueId: 'ISSUE-03',
    createdAt: '2026-08-21 18:00 EST',
    lastActivity: '2026-08-22 09:30 EST',
    timeline: [
      { time: '18:00 EST', event: 'Billing query logged.', author: 'Customer' },
      { time: '09:30 EST', event: 'Billing credit voucher processed.', author: 'Billing Agent' }
    ]
  }
];

export const mockIssues: Issue[] = [
  {
    id: 'ISSUE-01',
    title: 'Carrier pickup delays exceeding window',
    affectedCustomersCount: 8,
    ticketsCount: 19,
    severity: 'High',
    trend: 'increasing',
    firstDetected: '2026-08-20',
    category: 'Carrier Performance',
    description: 'Multiple regional carriers (SwiftTrans, National Dispatch) failing scheduled pickup windows by >3 hours in Midwest corridor.',
    affectedCustomerNames: ['Northstar Logistics', 'Apex Global Supply', 'Vanguard Freight Systems']
  },
  {
    id: 'ISSUE-02',
    title: 'Label generation errors on hub scanner',
    affectedCustomersCount: 5,
    ticketsCount: 11,
    severity: 'Medium',
    trend: 'stable',
    firstDetected: '2026-08-21',
    category: 'Systems & Printing',
    description: 'High-density ZPL barcode labels misprinting on regional hub sorter lines causing manual relabeling bottlenecks.',
    affectedCustomerNames: ['Vanguard Freight Systems', 'Horizon Retail Distribution']
  },
  {
    id: 'ISSUE-03',
    title: 'Billing mismatch on carrier weather delays',
    affectedCustomersCount: 3,
    ticketsCount: 7,
    severity: 'Medium',
    trend: 'increasing',
    firstDetected: '2026-08-22',
    category: 'Billing & Audit',
    description: 'Automated billing engine applying standard late-delivery surcharges despite weather exception override codes.',
    affectedCustomerNames: ['Apex Global Supply', 'LumenWorks Inc.']
  }
];

export const mockSources: Source[] = [
  {
    id: 'SRC-01',
    title: 'Northstar Logistics Enterprise Agreement',
    type: 'Customer Agreement',
    authority: 'High Authority',
    effectiveDate: 'Jan 2026',
    section: '§4.2 Fee Waiver Clause',
    excerpt: 'If an order cancellation is requested due to carrier pickup delay exceeding 2 hours past scheduled window, Northstar Logistics is entitled to a full fee waiver regardless of general policy restrictions.',
    relevanceScore: 0.98,
    conflictNote: 'Overrides General Support Policy v3 §8.1 standard $45 cancellation fee.'
  },
  {
    id: 'SRC-02',
    title: 'Support Policy v3',
    type: 'General Policy',
    authority: 'General Policy',
    effectiveDate: 'Aug 2026',
    section: '§8.1 Cancellation Fees',
    excerpt: 'Standard cancellations requested within 24 hours of pickup window incur a $45.00 carrier reversal fee unless overridden by customer-specific agreement terms.',
    relevanceScore: 0.85
  },
  {
    id: 'SRC-03',
    title: 'Cancellation & Service Credit SOP',
    type: 'SOP',
    authority: 'General Policy',
    effectiveDate: 'Aug 2026',
    section: '§3.1 Delay Compensation Thresholds',
    excerpt: 'Carrier pickup delays >2 hours qualify for 100% cancellation penalty waiver. Carrier delays >4 hours qualify for an additional 20% service credit.',
    relevanceScore: 0.91
  }
];

export const mockInvestigations: Investigation[] = [
  {
    id: 'INV-1001',
    title: 'Northstar cancellation — ORD-1001',
    customerId: 'CUST-101',
    customerName: 'Northstar Logistics',
    orderId: 'ORD-1001',
    ticketId: 'T-1042',
    lastActivity: '2 mins ago',
    unread: true,
    status: 'Active',
    messages: [
      {
        id: 'MSG-01',
        investigationId: 'INV-1001',
        sender: 'user',
        content: 'Can Northstar cancel ORD-1001 without a fee?',
        timestamp: '15:40 EST'
      },
      {
        id: 'MSG-02',
        investigationId: 'INV-1001',
        sender: 'agent',
        content: 'I have analyzed the customer agreement, order telemetry, and support policies for Northstar Logistics.',
        timestamp: '15:41 EST',
        decision: 'Northstar can cancel ORD-1001 without a cancellation fee.',
        why: 'Their customer-specific agreement provides an explicit fee waiver exception (§4.2) when carrier pickup delay exceeds 2 hours. Order telemetry confirms SwiftTrans Fleet 4 was delayed by 3 hours and 15 minutes past the scheduled window.',
        confidence: 'High',
        evidence: [mockSources[0], mockSources[1], mockSources[2]],
        sourceConflict: {
          detected: true,
          description: 'Northstar Enterprise Agreement §4.2 overrides General Support Policy v3 §8.1 standard fee requirement.',
          overrideSource: 'Northstar Enterprise Agreement v2.4 (§4.2)',
          overriddenSource: 'Support Policy v3 (§8.1)',
          resolution: 'Customer-specific agreement takes precedent over global policy.'
        },
        recommendedAction: {
          id: 'ACT-1001',
          title: 'Execute Fee Waiver & Process Order Cancellation',
          actionType: 'Waive Cancellation Fee',
          targetEntity: 'Order',
          targetId: 'ORD-1001',
          reason: 'Carrier pickup delayed by 3.25 hours (Exceeds §4.2 2h threshold)',
          priority: 'High',
          assignedTeam: 'Operations Escalations',
          estimatedImpact: 'Waive $45.00 fee · Cancel ORD-1001 · Close Ticket T-1042',
          status: 'prepared'
        },
        toolCalls: [
          {
            id: 'TC-01',
            toolName: 'Account Lookup',
            status: 'completed',
            description: 'Retrieved Northstar Logistics account (ACC-NORTHSTAR-001, Enterprise Preferred)',
            durationMs: 140,
            timestamp: '15:40:12 EST'
          },
          {
            id: 'TC-02',
            toolName: 'Order Lookup',
            status: 'completed',
            description: 'Retrieved order ORD-1001 (SwiftTrans delay: 3.25h, Pickup window missed)',
            durationMs: 220,
            timestamp: '15:40:13 EST'
          },
          {
            id: 'TC-03',
            toolName: 'Document Search',
            status: 'completed',
            description: 'Retrieved 3 relevant sections across Northstar Agreement v2.4 and Policy v3',
            durationMs: 420,
            timestamp: '15:40:14 EST'
          },
          {
            id: 'TC-04',
            toolName: 'Eligibility Calculated',
            status: 'completed',
            description: 'Calculated fee waiver eligibility: 100% match under §4.2 agreement override',
            durationMs: 110,
            timestamp: '15:40:15 EST'
          }
        ]
      }
    ]
  },
  {
    id: 'INV-1002',
    title: 'Late pickup service credit',
    customerId: 'CUST-102',
    customerName: 'LumenWorks Inc.',
    orderId: 'ORD-1002',
    ticketId: 'T-1043',
    lastActivity: '1 hour ago',
    unread: false,
    status: 'Active',
    messages: [
      {
        id: 'MSG-03',
        investigationId: 'INV-1002',
        sender: 'user',
        content: 'Does LumenWorks qualify for a service credit on ORD-1002?',
        timestamp: '14:35 EST'
      },
      {
        id: 'MSG-04',
        investigationId: 'INV-1002',
        sender: 'agent',
        content: 'I have checked order ORD-1002 status and LumenWorks SLA terms.',
        timestamp: '14:36 EST',
        decision: 'LumenWorks does not currently qualify for a service credit.',
        why: 'Order ORD-1002 is in transit with actual pickup only 5 minutes after scheduled time. Carrier delay threshold for service credit (4 hours) has not been breached.',
        confidence: 'High',
        evidence: [mockSources[2]],
        recommendedAction: {
          id: 'ACT-1002',
          title: 'Update Ticket T-1043 with Tracking Status',
          actionType: 'Update Ticket Status',
          targetEntity: 'Ticket',
          targetId: 'T-1043',
          reason: 'No SLA breach detected. Send standard delivery update.',
          priority: 'Low',
          assignedTeam: 'Tier 2 Support',
          estimatedImpact: 'Send tracking update email to customer rep',
          status: 'prepared'
        },
        toolCalls: [
          {
            id: 'TC-05',
            toolName: 'Order Lookup',
            status: 'completed',
            description: 'Retrieved ORD-1002 telemetry (On time, 5m variance)',
            durationMs: 190,
            timestamp: '14:35:40 EST'
          }
        ]
      }
    ]
  },
  {
    id: 'INV-1003',
    title: 'LumenWorks SLA investigation',
    customerId: 'CUST-102',
    customerName: 'LumenWorks Inc.',
    lastActivity: '3 hours ago',
    unread: false,
    status: 'Resolved',
    messages: []
  },
  {
    id: 'INV-1004',
    title: 'Carrier delay complaints',
    customerId: 'CUST-103',
    customerName: 'Apex Global Supply',
    lastActivity: 'Yesterday',
    unread: false,
    status: 'Active',
    messages: []
  },
  {
    id: 'INV-1005',
    title: 'Ticket T-1042 investigation',
    customerId: 'CUST-101',
    customerName: 'Northstar Logistics',
    ticketId: 'T-1042',
    lastActivity: 'Yesterday',
    unread: false,
    status: 'Resolved',
    messages: []
  }
];
