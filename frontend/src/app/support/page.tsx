'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Send, Compass, Loader2, Maximize2, X } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Investigation, Customer, Order, Ticket, ActionPreview } from '@/lib/types';
import { useWorkspace } from '@/lib/context/WorkspaceContext';
import { InvestigationHeader } from '@/components/support/InvestigationHeader';
import { QuickPromptCards } from '@/components/support/QuickPromptCards';
import { ChatMessageItem } from '@/components/support/ChatMessageItem';
import { EvidencePanel } from '@/components/support/EvidencePanel';
import { ActionConfirmationModal } from '@/components/support/ActionConfirmationModal';

function SupportWorkspaceContent() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [currentInv, setCurrentInv] = useState<Investigation | null>(null);
  const [customerCtx, setCustomerCtx] = useState<Customer | undefined>(undefined);
  const [orderCtx, setOrderCtx] = useState<Order | undefined>(undefined);
  const [ticketCtx, setTicketCtx] = useState<Ticket | undefined>(undefined);
  
  const [inputQuery, setInputQuery] = useState('');
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [activeActionModal, setActiveActionModal] = useState<ActionPreview | null>(null);
  
  const searchParams = useSearchParams();
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { focusMode, toggleFocusMode } = useWorkspace();

  // Load target investigation & context from URL or defaults
  useEffect(() => {
    const init = async () => {
      const invs = await apiService.getInvestigations();
      const queryInvId = searchParams.get('id');
      const isNew = searchParams.get('new') === 'true';

      if (isNew) {
        setSelectedId(null);
        setCurrentInv(null);
      } else if (queryInvId) {
        const found = invs.find((i) => i.id === queryInvId);
        if (found) {
          setSelectedId(found.id);
          setCurrentInv(found);
        }
      } else if (invs.length > 0) {
        setSelectedId(invs[0].id);
        setCurrentInv(invs[0]);
      }
    };
    init();
  }, [searchParams]);

  // Update contextual evidence panel when current investigation changes
  useEffect(() => {
    const loadContext = async () => {
      if (!currentInv) {
        // Fallback default context if starting empty
        const defaultCust = await apiService.getCustomerById('CUST-101');
        const defaultOrder = await apiService.getOrderById('ORD-1001');
        const defaultTicket = await apiService.getTicketById('T-1042');
        setCustomerCtx(defaultCust);
        setOrderCtx(defaultOrder);
        setTicketCtx(defaultTicket);
        return;
      }

      if (currentInv.customerId) {
        const c = await apiService.getCustomerById(currentInv.customerId);
        setCustomerCtx(c);
      }
      if (currentInv.orderId) {
        const o = await apiService.getOrderById(currentInv.orderId);
        setOrderCtx(o);
      }
      if (currentInv.ticketId) {
        const t = await apiService.getTicketById(currentInv.ticketId);
        setTicketCtx(t);
      }
    };
    loadContext();
  }, [currentInv]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentInv?.messages, isInvestigating]);

  const handleRunQuery = async (queryText: string) => {
    if (!queryText.trim() || isInvestigating) return;

    setIsInvestigating(true);
    setInputQuery('');

    try {
      const result = await apiService.runInvestigation(
        queryText,
        selectedId || undefined,
        currentInv?.customerId,
        currentInv?.orderId,
        currentInv?.ticketId
      );

      setSelectedId(result.investigation.id);
      setCurrentInv({ ...result.investigation });
    } catch (err) {
      console.error('Investigation error', err);
    } finally {
      setIsInvestigating(false);
    }
  };

  const handleConfirmAction = async (actionId: string) => {
    if (!currentInv) return;
    await apiService.executeAction(actionId, currentInv.id);
    
    const refreshed = await apiService.getInvestigationById(currentInv.id);
    if (refreshed) {
      setCurrentInv({ ...refreshed });
    }
    setActiveActionModal(null);
  };

  const latestMessage = currentInv?.messages[currentInv.messages.length - 1];

  return (
    <div className="flex h-full w-full overflow-hidden bg-zinc-950">
      {/* CENTER PANEL — AI INVESTIGATION WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0 h-full bg-zinc-950 relative">
        {/* Contextual Header */}
        <InvestigationHeader
          title={currentInv ? currentInv.title : 'New Investigation Workspace'}
          customerName={currentInv?.customerName || customerCtx?.name}
          orderId={currentInv?.orderId || orderCtx?.id}
          ticketId={currentInv?.ticketId || ticketCtx?.id}
          status={currentInv?.status || 'Active'}
        />

        {/* Focus Mode Banner Callout */}
        {focusMode && (
          <div className="bg-emerald-950/60 border-b border-emerald-800/80 px-4 py-1.5 flex items-center justify-between text-emerald-200 text-xs font-mono select-none animate-in slide-in-from-top-2 duration-150">
            <div className="flex items-center gap-2">
              <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Focus Mode Active — Side panels collapsed for maximum chat workspace</span>
            </div>
            <button
              onClick={toggleFocusMode}
              className="px-2 py-0.5 rounded bg-emerald-900/80 hover:bg-emerald-800 text-emerald-100 flex items-center gap-1 transition-colors text-[10px]"
            >
              <span>Exit (Esc)</span>
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Conversation Stream or Empty State */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-4xl mx-auto w-full">
          {!currentInv || currentInv.messages.length === 0 ? (
            <QuickPromptCards onSelectPrompt={(p) => handleRunQuery(p)} />
          ) : (
            <>
              {currentInv.messages.map((msg) => (
                <ChatMessageItem
                  key={msg.id}
                  message={msg}
                  onOpenActionModal={(act) => setActiveActionModal(act)}
                />
              ))}
              {isInvestigating && (
                <div className="flex items-center gap-2 p-3 rounded bg-zinc-900/60 border border-zinc-800 text-zinc-400 text-xs font-mono animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  <span>Agent executing tools (Document search, Data lookup, SLA calculation)...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Bottom Query Input Box */}
        <div className="p-3 bg-zinc-950 border-t border-zinc-800/80">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunQuery(inputQuery);
            }}
            className="max-w-4xl mx-auto flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 focus-within:border-zinc-700 transition-all shadow-sm"
          >
            <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask agent to investigate customer agreements, order delays, SLA risks..."
              disabled={isInvestigating}
              className="flex-1 bg-transparent text-zinc-100 placeholder-zinc-500 focus:outline-none text-xs"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim() || isInvestigating}
              className="py-1 px-2.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:hover:bg-emerald-600 text-zinc-950 font-semibold text-xs flex items-center gap-1 transition-all"
            >
              {isInvestigating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <>
                  <span>Investigate</span>
                  <Send className="w-3 h-3" />
                </>
              )}
            </button>
          </form>
          <div className="max-w-4xl mx-auto flex items-center justify-between text-[10px] text-zinc-500 font-mono mt-1 px-1">
            <span>ParcelPilot Multi-Tool Support Copilot</span>
            <span>Document Tool • Data Tool • Action Tool</span>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL — EVIDENCE & CONTEXT */}
      <EvidencePanel
        customer={customerCtx}
        order={orderCtx}
        ticket={ticketCtx}
        sources={latestMessage?.evidence || []}
      />

      {/* Human-in-the-Loop Action Confirmation Modal */}
      {activeActionModal && (
        <ActionConfirmationModal
          action={activeActionModal}
          onConfirm={handleConfirmAction}
          onCancel={() => setActiveActionModal(null)}
        />
      )}
    </div>
  );
}

export default function SupportWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full w-full items-center justify-center bg-zinc-950 text-zinc-500 font-mono text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400 mr-2" />
          <span>Loading Support Workspace...</span>
        </div>
      }
    >
      <SupportWorkspaceContent />
    </Suspense>
  );
}
