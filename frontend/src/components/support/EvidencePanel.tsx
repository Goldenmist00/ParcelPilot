'use client';

import React, { useState } from 'react';
import {
  Building2,
  Package,
  Ticket,
  FileText,
  Shield,
  Clock,
  ChevronDown,
  ChevronRight,
  PanelRightClose,
  PanelRightOpen
} from 'lucide-react';
import { Customer, Order, Ticket as TicketType, Source } from '@/lib/types';
import { useWorkspace } from '@/lib/context/WorkspaceContext';
import { StatusBadge } from '../common/StatusBadge';
import { SeverityBadge } from '../common/SeverityBadge';
import { Tooltip } from '../common/Tooltip';
import { clsx } from 'clsx';

interface EvidencePanelProps {
  customer?: Customer;
  order?: Order;
  ticket?: TicketType;
  sources?: Source[];
  onSelectEvidence?: (evidence: any) => void;
}

export const EvidencePanel: React.FC<EvidencePanelProps> = ({
  customer,
  order,
  ticket,
  sources = [],
  onSelectEvidence
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const {
    evidencePanelOpen,
    evidencePanelWidth,
    toggleEvidencePanel,
    setEvidencePanelWidth,
    evidenceSections,
    toggleEvidenceSection
  } = useWorkspace();

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);

    const startX = e.clientX;
    const startWidth = evidencePanelWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      // Moving left increases width
      const deltaX = startX - moveEvent.clientX;
      setEvidencePanelWidth(startWidth + deltaX);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleDoubleClickReset = () => {
    setEvidencePanelWidth(320);
  };

  return (
    <div
      style={{ width: evidencePanelOpen ? `${evidencePanelWidth}px` : '56px' }}
      className={clsx(
        'shrink-0 bg-zinc-950 border-l border-zinc-800/80 flex flex-col h-full font-sans text-xs select-none relative transition-all duration-150 ease-out z-10',
        isDragging && 'transition-none select-none'
      )}
    >
      {/* Drag Handle (Left edge) */}
      {evidencePanelOpen && (
        <div
          onMouseDown={handleMouseDown}
          onDoubleClick={handleDoubleClickReset}
          className={clsx(
            'absolute top-0 left-0 w-1.5 h-full cursor-col-resize hover:bg-emerald-500/50 transition-colors z-20',
            isDragging && 'bg-emerald-500'
          )}
          title="Drag to resize evidence panel (Double click to reset)"
        />
      )}

      {/* Header */}
      <div className="h-12 px-3 border-b border-zinc-800/80 flex items-center justify-between shrink-0">
        {evidencePanelOpen ? (
          <>
            <span className="font-semibold text-zinc-200 text-xs flex items-center gap-1.5 truncate">
              <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Evidence & Context</span>
            </span>
            <Tooltip content="Collapse Evidence" shortcut="⌘." side="left">
              <button
                onClick={toggleEvidencePanel}
                className="p-1 rounded hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            </Tooltip>
          </>
        ) : (
          <Tooltip content="Expand Evidence" shortcut="⌘." side="left" className="mx-auto">
            <button
              onClick={toggleEvidencePanel}
              className="p-1.5 rounded hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              <PanelRightOpen className="w-4 h-4 text-emerald-400" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Body Content */}
      {evidencePanelOpen ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* CUSTOMER ACCORDION */}
          <div className="rounded-lg bg-zinc-900/80 border border-zinc-800 overflow-hidden">
            <button
              onClick={() => toggleEvidenceSection('customer')}
              className="w-full px-3 py-2 bg-zinc-900/90 flex items-center justify-between hover:bg-zinc-900 transition-colors text-left"
            >
              <div className="flex items-center gap-1.5 font-semibold text-zinc-200 text-xs">
                <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>CUSTOMER</span>
              </div>
              {evidenceSections.customer ? <ChevronDown className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />}
            </button>

            {evidenceSections.customer && (
              <div className="p-3 border-t border-zinc-800/80 space-y-2.5">
                {customer ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-200 text-xs truncate">{customer.name}</span>
                      <StatusBadge status={customer.attentionState} />
                    </div>
                    <div className="space-y-1.5 text-[10px] font-mono bg-zinc-950/60 p-2.5 rounded-lg border border-zinc-800/80">
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">Account ID</span>
                        <span className="text-zinc-200 font-semibold">{customer.accountId}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">Support Tier</span>
                        <span className="text-zinc-200">{customer.tier}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">Contract Status</span>
                        <span className="text-emerald-400 font-medium">{customer.contractStatus}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">Open Tickets</span>
                        <span className="text-amber-400 font-medium">{customer.openTicketsCount}</span>
                      </div>
                    </div>
                    <div className="pt-1 text-[11px] space-y-1">
                      <span className="text-[10px] font-mono text-zinc-500 uppercase block">Fee Waiver & SLA Clause</span>
                      <p className="text-zinc-300 font-mono text-[10px] bg-zinc-950 p-2 rounded-lg border border-zinc-800 leading-relaxed select-text">
                        {customer.feeWaiverClause}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="text-zinc-500 font-mono text-[10px]">No customer context attached</div>
                )}
              </div>
            )}
          </div>

          {/* ORDER ACCORDION */}
          <div className="rounded-lg bg-zinc-900/80 border border-zinc-800 overflow-hidden">
            <button
              onClick={() => toggleEvidenceSection('order')}
              className="w-full px-3 py-2 bg-zinc-900/90 flex items-center justify-between hover:bg-zinc-900 transition-colors text-left"
            >
              <div className="flex items-center gap-1.5 font-semibold text-zinc-200 text-xs">
                <Package className="w-3.5 h-3.5 text-sky-400" />
                <span>ORDER</span>
              </div>
              {evidenceSections.order ? <ChevronDown className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />}
            </button>

            {evidenceSections.order && (
              <div className="p-3 border-t border-zinc-800/80 space-y-2.5">
                {order ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-200 text-xs font-mono">{order.id}</span>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="space-y-1.5 text-[10px] font-mono bg-zinc-950/60 p-2.5 rounded-lg border border-zinc-800/80">
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">Carrier</span>
                        <span className="text-zinc-200 font-medium">{order.carrier}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">Pickup</span>
                        <span className="text-zinc-200">{order.scheduledPickup}</span>
                      </div>
                    </div>
                    {order.exception && (
                      <div className="p-2 rounded-lg bg-amber-950/40 border border-amber-900/60 text-[10px] text-amber-200 space-y-0.5">
                        <span className="font-semibold font-mono uppercase text-amber-400 block">Exception</span>
                        <p>{order.exception}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-zinc-500 font-mono text-[10px]">No order context attached</div>
                )}
              </div>
            )}
          </div>

          {/* TICKET ACCORDION */}
          <div className="rounded-lg bg-zinc-900/80 border border-zinc-800 overflow-hidden">
            <button
              onClick={() => toggleEvidenceSection('ticket')}
              className="w-full px-3 py-2 bg-zinc-900/90 flex items-center justify-between hover:bg-zinc-900 transition-colors text-left"
            >
              <div className="flex items-center gap-1.5 font-semibold text-zinc-200 text-xs">
                <Ticket className="w-3.5 h-3.5 text-amber-400" />
                <span>TICKET</span>
              </div>
              {evidenceSections.ticket ? <ChevronDown className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />}
            </button>

            {evidenceSections.ticket && (
              <div className="p-3 border-t border-zinc-800/80 space-y-2.5">
                {ticket ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-200 text-xs font-mono">{ticket.id}</span>
                      <SeverityBadge severity={ticket.severity} />
                    </div>
                    <p className="text-xs text-zinc-300 font-medium leading-snug">{ticket.subject}</p>
                    <div className="space-y-1.5 text-[10px] font-mono bg-zinc-950/60 p-2.5 rounded-lg border border-zinc-800/80">
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">SLA Status</span>
                        <span className="text-rose-400 font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {ticket.slaRemaining}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">Assigned Team</span>
                        <span className="text-zinc-300">{ticket.assignedTeam}</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-zinc-500 font-mono text-[10px]">No ticket context attached</div>
                )}
              </div>
            )}
          </div>

          {/* SOURCES ACCORDION */}
          <div className="rounded-lg bg-zinc-900/80 border border-zinc-800 overflow-hidden">
            <button
              onClick={() => toggleEvidenceSection('sources')}
              className="w-full px-3 py-2 bg-zinc-900/90 flex items-center justify-between hover:bg-zinc-900 transition-colors text-left"
            >
              <div className="flex items-center gap-1.5 font-semibold text-zinc-200 text-xs">
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>RETRIEVED SOURCES ({sources.length})</span>
              </div>
              {evidenceSections.sources ? <ChevronDown className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />}
            </button>

            {evidenceSections.sources && (
              <div className="p-3 border-t border-zinc-800/80 space-y-2">
                {sources.length === 0 ? (
                  <div className="text-zinc-500 font-mono text-[10px]">No documents retrieved yet</div>
                ) : (
                  sources.map((src) => (
                    <div
                      key={src.id}
                      onClick={() => onSelectEvidence?.(src)}
                      className="p-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-900/80 border border-zinc-800 hover:border-emerald-500/50 space-y-1.5 cursor-pointer transition-all group"
                      title="Click to view full retrieved vector chunk"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-200 text-[11px] truncate flex items-center gap-1.5 group-hover:text-emerald-300">
                          <FileText className="w-3 h-3 text-emerald-400 shrink-0" />
                          {src.title}
                        </span>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                          {src.authority}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-400 italic bg-zinc-900 group-hover:bg-zinc-900/80 p-2 rounded border border-zinc-800/60 leading-relaxed select-text line-clamp-3">
                        "{src.excerpt}"
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Collapsed Slim Inspector Rail */
        <div className="flex-1 py-3 flex flex-col items-center gap-3 overflow-y-auto">
          {customer && (
            <Tooltip content={`Customer: ${customer.name}`} side="left">
              <button
                onClick={toggleEvidencePanel}
                className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 hover:border-emerald-500/50 flex items-center justify-center text-emerald-400 transition-colors"
              >
                <Building2 className="w-4 h-4" />
              </button>
            </Tooltip>
          )}

          {order && (
            <Tooltip content={`Order: ${order.id} (${order.status})`} side="left">
              <button
                onClick={toggleEvidencePanel}
                className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 hover:border-sky-500/50 flex items-center justify-center text-sky-400 transition-colors"
              >
                <Package className="w-4 h-4" />
              </button>
            </Tooltip>
          )}

          {ticket && (
            <Tooltip content={`Ticket: ${ticket.id} (${ticket.severity})`} side="left">
              <button
                onClick={toggleEvidencePanel}
                className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 hover:border-amber-500/50 flex items-center justify-center text-amber-400 transition-colors"
              >
                <Ticket className="w-4 h-4" />
              </button>
            </Tooltip>
          )}

          <Tooltip content={`Sources: ${sources.length} retrieved`} side="left">
            <button
              onClick={toggleEvidencePanel}
              className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 hover:border-emerald-500/50 flex items-center justify-center text-emerald-400 transition-colors"
            >
              <FileText className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      )}
    </div>
  );
};
