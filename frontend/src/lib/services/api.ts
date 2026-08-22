import {
  Customer,
  Order,
  Ticket,
  Issue,
  Investigation,
  ChatMessage,
  ActionPreview,
  ToolCall
} from '../types';
import {
  mockCustomers,
  mockOrders,
  mockTickets,
  mockIssues,
  mockInvestigations,
  mockSources
} from '../mock/data';

// Latency simulation helper
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

class ParcelPilotApiService {
  private investigations: Investigation[] = [...mockInvestigations];
  private tickets: Ticket[] = [...mockTickets];
  private orders: Order[] = [...mockOrders];
  private customers: Customer[] = [...mockCustomers];
  private issues: Issue[] = [...mockIssues];

  // Customers
  async getCustomers(): Promise<Customer[]> {
    await delay(150);
    return this.customers;
  }

  async getCustomerById(id: string): Promise<Customer | undefined> {
    await delay(120);
    return this.customers.find((c) => c.id === id || c.accountId === id);
  }

  // Orders
  async getOrders(): Promise<Order[]> {
    await delay(150);
    return this.orders;
  }

  async getOrderById(id: string): Promise<Order | undefined> {
    await delay(120);
    return this.orders.find((o) => o.id === id);
  }

  // Tickets
  async getTickets(): Promise<Ticket[]> {
    await delay(150);
    return this.tickets;
  }

  async getTicketById(id: string): Promise<Ticket | undefined> {
    await delay(120);
    return this.tickets.find((t) => t.id === id);
  }

  // Issues
  async getIssues(): Promise<Issue[]> {
    await delay(150);
    return this.issues;
  }

  async getIssueById(id: string): Promise<Issue | undefined> {
    await delay(120);
    return this.issues.find((i) => i.id === id);
  }

  // Investigations
  async getInvestigations(): Promise<Investigation[]> {
    await delay(150);
    return this.investigations;
  }

  async getInvestigationById(id: string): Promise<Investigation | undefined> {
    await delay(120);
    return this.investigations.find((inv) => inv.id === id);
  }

  // Create or stream new investigation response
  async runInvestigation(
    query: string,
    existingId?: string,
    customerId?: string,
    orderId?: string,
    ticketId?: string,
    onToolUpdate?: (tool: ToolCall) => void
  ): Promise<{ investigation: Investigation; newMessage: ChatMessage }> {
    let targetInv = this.investigations.find((i) => i.id === existingId);

    const relatedCustomer = customerId
      ? this.customers.find((c) => c.id === customerId)
      : this.customers[0];
    const relatedOrder = orderId
      ? this.orders.find((o) => o.id === orderId)
      : this.orders.find((o) => o.customerId === relatedCustomer?.id);
    const relatedTicket = ticketId
      ? this.tickets.find((t) => t.id === ticketId)
      : this.tickets.find((t) => t.customerId === relatedCustomer?.id);

    if (!targetInv) {
      targetInv = {
        id: `INV-${Math.floor(1000 + Math.random() * 9000)}`,
        title: query.length > 36 ? query.substring(0, 36) + '...' : query,
        customerId: relatedCustomer?.id || 'CUST-101',
        customerName: relatedCustomer?.name || 'Northstar Logistics',
        orderId: relatedOrder?.id,
        ticketId: relatedTicket?.id,
        lastActivity: 'Just now',
        unread: false,
        status: 'Active',
        messages: []
      };
      this.investigations.unshift(targetInv);
    }

    // Append user message
    const userMsg: ChatMessage = {
      id: `MSG-${Date.now()}-U`,
      investigationId: targetInv.id,
      sender: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    targetInv.messages.push(userMsg);

    // Simulate Step 1: Account Lookup
    const tool1: ToolCall = {
      id: `TC-${Date.now()}-1`,
      toolName: 'Account Lookup',
      status: 'running',
      description: `Inspecting ${targetInv.customerName} contract status & tier`,
      durationMs: 140,
      timestamp: new Date().toLocaleTimeString()
    };
    onToolUpdate?.(tool1);
    await delay(350);
    tool1.status = 'completed';
    tool1.description = `Retrieved ${targetInv.customerName} (${relatedCustomer?.tier || 'Enterprise Preferred'})`;
    onToolUpdate?.(tool1);

    // Simulate Step 2: Order & Data Lookup
    const tool2: ToolCall = {
      id: `TC-${Date.now()}-2`,
      toolName: 'Data Tool (Order & Telemetry)',
      status: 'running',
      description: `Querying order ${relatedOrder?.id || 'ORD-1001'} telemetry and carrier logs`,
      durationMs: 280,
      timestamp: new Date().toLocaleTimeString()
    };
    onToolUpdate?.(tool2);
    await delay(450);
    tool2.status = 'completed';
    tool2.description = `Retrieved telemetry: ${relatedOrder?.carrier || 'Carrier'} delay 3.25h past pickup window`;
    onToolUpdate?.(tool2);

    // Simulate Step 3: Document Search
    const tool3: ToolCall = {
      id: `TC-${Date.now()}-3`,
      toolName: 'Document Tool (Vector RAG)',
      status: 'running',
      description: `Searching policy v3 & ${targetInv.customerName} agreement terms`,
      durationMs: 420,
      timestamp: new Date().toLocaleTimeString()
    };
    onToolUpdate?.(tool3);
    await delay(500);
    tool3.status = 'completed';
    tool3.description = `Retrieved 3 sections: §4.2 Fee Waiver Clause & Support Policy v3 §8.1`;
    onToolUpdate?.(tool3);

    // Build agent message
    const isFeeWaiver = query.toLowerCase().includes('fee') || query.toLowerCase().includes('cancel') || query.toLowerCase().includes('northstar');
    
    const agentMsg: ChatMessage = {
      id: `MSG-${Date.now()}-A`,
      investigationId: targetInv.id,
      sender: 'agent',
      content: `I have analyzed the customer agreement, order telemetry, and support policies for ${targetInv.customerName}.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      decision: isFeeWaiver
        ? `${targetInv.customerName} can cancel ${relatedOrder?.id || 'ORD-1001'} without a cancellation fee.`
        : `Investigation complete for ${targetInv.customerName}. SLA threshold is within acceptable parameters.`,
      why: isFeeWaiver
        ? `Their agreement provides an explicit fee waiver exception (§4.2) when carrier pickup delay exceeds 2 hours. Order telemetry confirms carrier delay was 3 hours and 15 minutes.`
        : `Operational data indicates carrier pickup occurred within the specified contract SLA window.`,
      confidence: 'High',
      evidence: mockSources,
      sourceConflict: isFeeWaiver
        ? {
            detected: true,
            description: `${targetInv.customerName} Enterprise Agreement §4.2 overrides General Support Policy v3 §8.1 standard fee requirement.`,
            overrideSource: `${targetInv.customerName} Enterprise Agreement v2.4 (§4.2)`,
            overriddenSource: 'Support Policy v3 (§8.1)',
            resolution: 'Customer-specific agreement takes precedent over global policy.'
          }
        : undefined,
      recommendedAction: {
        id: `ACT-${Math.floor(1000 + Math.random() * 9000)}`,
        title: isFeeWaiver ? 'Execute Fee Waiver & Cancel Order' : 'Update Ticket SLA Notes',
        actionType: isFeeWaiver ? 'Waive Cancellation Fee' : 'Update Ticket Status',
        targetEntity: 'Order',
        targetId: relatedOrder?.id || 'ORD-1001',
        reason: isFeeWaiver ? 'Carrier pickup delayed by 3.25h (Exceeds §4.2 threshold)' : 'Routine SLA audit completed',
        priority: isFeeWaiver ? 'High' : 'Low',
        assignedTeam: 'Operations Escalations',
        estimatedImpact: isFeeWaiver ? 'Waive $45 fee · Cancel Order · Update Ticket' : 'Log audit note in ticket timeline',
        status: 'prepared'
      },
      toolCalls: [tool1, tool2, tool3]
    };

    targetInv.messages.push(agentMsg);
    targetInv.lastActivity = 'Just now';

    return { investigation: targetInv, newMessage: agentMsg };
  }

  // Execute Action
  async executeAction(actionId: string, investigationId: string): Promise<ActionPreview> {
    await delay(600);
    const targetInv = this.investigations.find((i) => i.id === investigationId);
    let updatedAction: ActionPreview | undefined;

    if (targetInv) {
      for (const msg of targetInv.messages) {
        if (msg.recommendedAction && msg.recommendedAction.id === actionId) {
          msg.recommendedAction.status = 'executed';
          msg.recommendedAction.executedAt = new Date().toISOString();
          updatedAction = msg.recommendedAction;
          break;
        }
      }
    }

    if (!updatedAction) {
      updatedAction = {
        id: actionId,
        title: 'Action Executed',
        actionType: 'Execute Operational Action',
        targetEntity: 'Order',
        targetId: 'ORD-1001',
        reason: 'Action confirmed by operator',
        priority: 'High',
        assignedTeam: 'Operations Escalations',
        estimatedImpact: 'Operation completed successfully',
        status: 'executed',
        executedAt: new Date().toISOString()
      };
    }

    return updatedAction;
  }

  // Quick Search for Command Palette
  async searchAll(query: string): Promise<{
    tickets: Ticket[];
    orders: Order[];
    customers: Customer[];
    investigations: Investigation[];
  }> {
    await delay(100);
    const q = query.toLowerCase().trim();
    if (!q) {
      return { tickets: [], orders: [], customers: [], investigations: [] };
    }

    return {
      tickets: this.tickets.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q)
      ),
      orders: this.orders.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.carrier.toLowerCase().includes(q) ||
          o.status.toLowerCase().includes(q)
      ),
      customers: this.customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.accountId.toLowerCase().includes(q) ||
          c.tier.toLowerCase().includes(q)
      ),
      investigations: this.investigations.filter(
        (inv) =>
          inv.title.toLowerCase().includes(q) ||
          inv.customerName.toLowerCase().includes(q) ||
          inv.id.toLowerCase().includes(q)
      )
    };
  }
}

export const apiService = new ParcelPilotApiService();
