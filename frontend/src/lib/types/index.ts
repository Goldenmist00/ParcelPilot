export type SeverityLevel = 'High' | 'Medium' | 'Low';
export type TicketStatus = 'Open' | 'In Progress' | 'Escalated' | 'Resolved' | 'Closed';
export type CustomerTier = 'Enterprise Preferred' | 'Premier' | 'Standard';
export type ContractStatus = 'Active' | 'Pending Renewal' | 'Under Review';
export type AttentionState = 'Requires Attention' | 'At SLA Risk' | 'Normal';
export type ToolStatus = 'running' | 'completed' | 'failed' | 'waiting_confirmation';
export type ActionStatus = 'prepared' | 'awaiting_confirmation' | 'executed' | 'failed';
export type TrendDirection = 'increasing' | 'stable' | 'decreasing';

export interface Customer {
  id: string;
  name: string;
  accountId: string;
  tier: CustomerTier;
  contractStatus: ContractStatus;
  agreementName: string;
  agreementVersion: string;
  agreementEffectiveDate: string;
  feeWaiverClause: string;
  openTicketsCount: number;
  recentOrdersCount: number;
  attentionState: AttentionState;
  contactEmail: string;
  contactPhone: string;
  notes: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  carrier: string;
  status: string;
  pickupWindow: string;
  deliveryWindow: string;
  scheduledPickup: string;
  actualPickup: string;
  exception: string | null;
  value: string;
  itemsCount: number;
  origin: string;
  destination: string;
}

export interface Ticket {
  id: string;
  customerId: string;
  customerName: string;
  subject: string;
  severity: SeverityLevel;
  status: TicketStatus;
  slaRemaining: string;
  slaIsAtRisk: boolean;
  assignedTeam: string;
  orderId?: string;
  issueId?: string;
  createdAt: string;
  lastActivity: string;
  timeline: { time: string; event: string; author: string }[];
}

export interface Issue {
  id: string;
  title: string;
  affectedCustomersCount: number;
  ticketsCount: number;
  severity: SeverityLevel;
  trend: TrendDirection;
  firstDetected: string;
  category: string;
  description: string;
  affectedCustomerNames: string[];
}

export interface Source {
  id: string;
  title: string;
  type: 'Customer Agreement' | 'General Policy' | 'SOP' | 'Product Doc';
  authority: 'High Authority' | 'General Policy' | 'Reference' | string;
  effectiveDate: string;
  section: string;
  excerpt: string;
  relevanceScore: number;
  conflictNote?: string;
  docId?: string;
  authorityRank?: number;
  deprecated?: boolean;
  text?: string;
}

export interface ToolCall {
  id: string;
  toolName: string;
  status: ToolStatus;
  description: string;
  durationMs: number;
  details?: string;
  timestamp: string;
}

export interface ActionPreview {
  id: string;
  title: string;
  actionType: string;
  targetEntity: 'Ticket' | 'Order' | 'Customer';
  targetId: string;
  reason: string;
  priority: SeverityLevel;
  assignedTeam: string;
  estimatedImpact: string;
  status: ActionStatus;
  executedAt?: string;
}

export interface SourceConflict {
  detected: boolean;
  description: string;
  overrideSource: string;
  overriddenSource: string;
  resolution: string;
}

export interface ChatMessage {
  id: string;
  investigationId: string;
  sender: 'user' | 'agent';
  content: string;
  timestamp: string;
  decision?: string;
  why?: string;
  evidence?: Source[];
  confidence?: 'High' | 'Medium' | 'Low';
  recommendedAction?: ActionPreview;
  toolCalls?: ToolCall[];
  sourceConflict?: SourceConflict;
}

export interface Investigation {
  id: string;
  title: string;
  customerId: string;
  customerName: string;
  orderId?: string;
  ticketId?: string;
  lastActivity: string;
  unread: boolean;
  status: 'Active' | 'Resolved' | 'Archived';
  messages: ChatMessage[];
}
