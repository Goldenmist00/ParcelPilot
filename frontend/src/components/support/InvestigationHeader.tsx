'use client';

import React from 'react';
import { Building2, Package, Ticket, Maximize2, Minimize2, PanelLeft, PanelRight } from 'lucide-react';
import { useWorkspace } from '@/lib/context/WorkspaceContext';
import { StatusBadge } from '../common/StatusBadge';
import { Tooltip } from '../common/Tooltip';
import { clsx } from 'clsx';

interface InvestigationHeaderProps {
  title: string;
  customerName?: string;
  orderId?: string;
  ticketId?: string;
  status?: string;
}

export const InvestigationHeader: React.FC<InvestigationHeaderProps> = ({
  title,
  customerName,
  orderId,
  ticketId,
  status = 'Active'
}) => {
  const {
    sidebarOpen,
    toggleSidebar,
    evidencePanelOpen,
    toggleEvidencePanel,
    focusMode,
    toggleFocusMode
  } = useWorkspace();

  return (
    <div className="h-12 px-3 bg-zinc-950 border-b border-zinc-800/80 flex items-center justify-between shrink-0 font-sans text-xs select-none z-10">
      {/* Title & Status */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Investigation</span>
            <span className="text-zinc-700">•</span>
            <StatusBadge status={status} size="sm" />
          </div>
          <h1 className="text-xs font-semibold text-zinc-100 truncate tracking-tight">
            {title}
          </h1>
        </div>
      </div>

      {/* Center Context Pills */}
      <div className="hidden lg:flex items-center gap-2 shrink-0">
        {customerName && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-medium text-[11px]">
            <Building2 className="w-3 h-3 text-zinc-400" />
            <span className="truncate max-w-[140px]">{customerName}</span>
          </div>
        )}
        {orderId && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[11px]">
            <Package className="w-3 h-3 text-sky-400" />
            <span>{orderId}</span>
          </div>
        )}
        {ticketId && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[11px]">
            <Ticket className="w-3 h-3 text-amber-400" />
            <span>{ticketId}</span>
          </div>
        )}
      </div>

      {/* Right Layout Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <Tooltip content="Toggle Unified Sidebar" shortcut="⌘B" side="bottom">
          <button
            onClick={toggleSidebar}
            className={clsx(
              'p-1.5 rounded transition-all flex items-center gap-1 text-[11px] font-medium border',
              sidebarOpen
                ? 'bg-zinc-900 text-emerald-400 border-zinc-700/80 shadow-sm'
                : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
            )}
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sidebar</span>
          </button>
        </Tooltip>

        <Tooltip content="Toggle Evidence Panel" shortcut="⌘." side="bottom">
          <button
            onClick={toggleEvidencePanel}
            className={clsx(
              'p-1.5 rounded transition-all flex items-center gap-1 text-[11px] font-medium border',
              evidencePanelOpen
                ? 'bg-zinc-900 text-emerald-400 border-zinc-700/80 shadow-sm'
                : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
            )}
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Evidence</span>
          </button>
        </Tooltip>

        <div className="w-px h-4 bg-zinc-800 mx-1" />

        <Tooltip content={focusMode ? 'Exit Focus Mode' : 'Enter Focus Mode'} shortcut="⌘Shift+F" side="bottom">
          <button
            onClick={toggleFocusMode}
            className={clsx(
              'py-1 px-2 rounded transition-all flex items-center gap-1.5 text-[11px] font-semibold border',
              focusMode
                ? 'bg-emerald-950 text-emerald-300 border-emerald-800 shadow-sm animate-pulse'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
            )}
          >
            {focusMode ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Exit Focus</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-zinc-400" />
                <span className="hidden sm:inline">Focus</span>
              </>
            )}
          </button>
        </Tooltip>
      </div>
    </div>
  );
};
