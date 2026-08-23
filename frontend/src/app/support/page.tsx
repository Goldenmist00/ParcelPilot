'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Send, Compass, Loader2, Maximize2, X } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Investigation, Customer, Order, Ticket, ActionPreview, ChatMessage } from '@/lib/types';
import { useWorkspace } from '@/lib/context/WorkspaceContext';
import { InvestigationHeader } from '@/components/support/InvestigationHeader';
import { QuickPromptCards } from '@/components/support/QuickPromptCards';
import { ChatMessageItem } from '@/components/support/ChatMessageItem';
import { EvidencePanel } from '@/components/support/EvidencePanel';
import { ActionConfirmationModal } from '@/components/support/ActionConfirmationModal';
import { EvidenceViewerModal } from '@/components/support/EvidenceViewerModal';
import { AgentThinkingIndicator } from '@/components/support/AgentThinkingIndicator';

function SupportWorkspaceContent() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [currentInv, setCurrentInv] = useState<Investigation | null>(null);
  const [customerCtx, setCustomerCtx] = useState<Customer | undefined>(undefined);
  const [orderCtx, setOrderCtx] = useState<Order | undefined>(undefined);
  const [ticketCtx, setTicketCtx] = useState<Ticket | undefined>(undefined);
  
  const [inputQuery, setInputQuery] = useState('');
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [activeActionModal, setActiveActionModal] = useState<ActionPreview | null>(null);
  const [activeEvidenceModal, setActiveEvidenceModal] = useState<any | null>(null);
  
  const searchParams = useSearchParams();
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { focusMode, toggleFocusMode, activeWorkspace } = useWorkspace();

  // Load target investigation & context from URL or activeWorkspace
  useEffect(() => {
    const init = async () => {
      const invs = await apiService.getInvestigations();
      const queryInvId = searchParams.get('id');
      const isNew = searchParams.get('new') === 'true';

      if (isNew) {
        setSelectedId(null);
        setCurrentInv(null);
        return;
      }

      if (queryInvId) {
        const found = invs.find((i) => i.id === queryInvId);
        if (found) {
          // If the query investigation belongs to another workspace, check if we should keep it or load active workspace
          const belongsToActiveWs =
            found.customerId === activeWorkspace.accountId ||
            found.customerId === activeWorkspace.customerId ||
            found.customerName?.toLowerCase().includes(activeWorkspace.shortName.toLowerCase());

          if (belongsToActiveWs) {
            setSelectedId(found.id);
            setCurrentInv(found);
            return;
          }
        }
      }

      // Default: Find the top investigation corresponding to current active workspace
      const matchingWorkspaceInv = invs.find((i) =>
        i.customerId === activeWorkspace.accountId ||
        i.customerId === activeWorkspace.customerId ||
        i.customerName?.toLowerCase().includes(activeWorkspace.shortName.toLowerCase())
      );

      if (matchingWorkspaceInv) {
        setSelectedId(matchingWorkspaceInv.id);
        setCurrentInv(matchingWorkspaceInv);
      } else {
        setSelectedId(null);
        setCurrentInv(null);
      }
    };
    init();
  }, [searchParams, activeWorkspace]);

  // Update contextual evidence panel when current investigation or activeWorkspace changes
  useEffect(() => {
    const loadContext = async () => {
      if (!currentInv) {
        // Load default context matching current active workspace
        const cust = (await apiService.getCustomerById(activeWorkspace.accountId)) || (await apiService.getCustomerById(activeWorkspace.customerId));
        const ord = await apiService.getOrderById(activeWorkspace.primaryOrderId);
        const tkt = await apiService.getTicketById(activeWorkspace.primaryTicketId);
        setCustomerCtx(cust);
        setOrderCtx(ord);
        setTicketCtx(tkt);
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
  }, [currentInv, activeWorkspace]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentInv?.messages, isInvestigating]);

  const handleRunQuery = async (queryText: string) => {
    if (!queryText.trim() || isInvestigating) return;

    const cleanQuery = queryText.trim();
    setInputQuery('');
    setIsInvestigating(true);

    // Optimistically render the user query immediately (ChatGPT style)
    const optimisticUserMsg: ChatMessage = {
      id: `MSG-USER-${Date.now()}`,
      investigationId: currentInv?.id || `INV-${Date.now()}`,
      sender: 'user',
      content: cleanQuery,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const optimisticInv: Investigation = currentInv ? {
      ...currentInv,
      messages: [...currentInv.messages, optimisticUserMsg]
    } : {
      id: `INV-${Date.now()}`,
      title: cleanQuery.length > 40 ? cleanQuery.slice(0, 40) + '...' : cleanQuery,
      customerId: activeWorkspace.accountId,
      customerName: activeWorkspace.name,
      orderId: activeWorkspace.primaryOrderId,
      ticketId: activeWorkspace.primaryTicketId,
      status: 'Active',
      unread: false,
      lastActivity: 'Just now',
      messages: [optimisticUserMsg]
    };

    setCurrentInv(optimisticInv);

    try {
      const result = await apiService.runInvestigation(
        cleanQuery,
        selectedId || undefined,
        currentInv?.customerId || activeWorkspace.accountId,
        currentInv?.orderId || activeWorkspace.primaryOrderId,
        currentInv?.ticketId || activeWorkspace.primaryTicketId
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
    <div className="flex h-full w-full overflow-hidden bg-[#111214]">
      {/* CENTER PANEL — AI INVESTIGATION WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0 h-full bg-[#111214] relative">
        {/* Contextual Header */}
        <InvestigationHeader
          title={currentInv ? currentInv.title : `${activeWorkspace.name} Investigation`}
          customerName={currentInv?.customerName || customerCtx?.name || activeWorkspace.name}
          orderId={currentInv?.orderId || orderCtx?.id || activeWorkspace.primaryOrderId}
          ticketId={currentInv?.ticketId || ticketCtx?.id || activeWorkspace.primaryTicketId}
          status={currentInv?.status || 'Active'}
        />

        {/* Focus Mode Banner Callout */}
        {focusMode && (
          <div className="bg-emerald-950/40 border-b border-emerald-800/80 px-4 py-1.5 flex items-center justify-between text-emerald-200 text-xs font-mono select-none animate-in slide-in-from-top-2 duration-150">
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
            <QuickPromptCards workspaceName={activeWorkspace.name} />
          ) : (
            <>
              {currentInv.messages.map((msg) => (
                <ChatMessageItem
                  key={msg.id}
                  message={msg}
                  onOpenActionModal={(act) => setActiveActionModal(act)}
                  onSelectEvidence={(ev) => setActiveEvidenceModal(ev)}
                />
              ))}
              {isInvestigating && <AgentThinkingIndicator />}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Bottom Query Input Box */}
        <div className="p-3 bg-[#111214] border-t border-[#282c34]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunQuery(inputQuery);
            }}
            className="max-w-4xl mx-auto flex items-center gap-2 bg-[#17191c] border border-[#282c34] rounded-xl px-3.5 py-2.5 focus-within:border-emerald-500/60 focus-within:ring-1 focus-within:ring-emerald-500/30 transition-all shadow-lg"
          >
            <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={`Ask ParcelPilot AI anything regarding ${activeWorkspace.name}...`}
              disabled={isInvestigating}
              className="flex-1 bg-transparent text-zinc-100 placeholder-zinc-500 focus:outline-none text-xs"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim() || isInvestigating}
              className="py-1.5 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 text-black font-semibold text-xs flex items-center gap-1.5 transition-all shadow-xs shadow-emerald-500/20"
            >
              {isInvestigating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
              ) : (
                <>
                  <span>Send</span>
                  <Send className="w-3 h-3 font-bold" />
                </>
              )}
            </button>
          </form>
          <div className="max-w-4xl mx-auto flex items-center justify-between text-[10px] text-zinc-500 font-mono mt-1.5 px-1">
            <span>ParcelPilot Multi-Tool Support Copilot</span>
            <span className="text-emerald-400/80">Document Tool • Data Tool • Action Tool</span>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL — EVIDENCE & CONTEXT */}
      <EvidencePanel
        customer={customerCtx}
        order={orderCtx}
        ticket={ticketCtx}
        sources={latestMessage?.evidence || []}
        onSelectEvidence={(ev) => setActiveEvidenceModal(ev)}
      />

      {/* Interactive Evidence Viewer Modal */}
      {activeEvidenceModal && (
        <EvidenceViewerModal
          evidence={activeEvidenceModal}
          onClose={() => setActiveEvidenceModal(null)}
        />
      )}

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
        <div className="flex h-full w-full items-center justify-center bg-[#111214] text-zinc-500 font-mono text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400 mr-2" />
          <span>Loading Support Workspace...</span>
        </div>
      }
    >
      <SupportWorkspaceContent />
    </Suspense>
  );
}
