'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Search, AlertCircle, Bell, Database } from 'lucide-react';
import { Tooltip } from '../common/Tooltip';

interface TopbarProps {
  onOpenSearch: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenSearch }) => {
  const pathname = usePathname();

  const getPageTitle = () => {
    if (pathname.startsWith('/support')) return 'AI Support Workspace';
    if (pathname.startsWith('/tickets')) return 'Tickets Directory';
    if (pathname.startsWith('/orders')) return 'Orders Operational Telemetry';
    if (pathname.startsWith('/customers')) return 'Customer Accounts Directory';
    if (pathname.startsWith('/issues')) return 'Proactive Issue Detection';
    if (pathname.startsWith('/settings')) return 'System & AI Settings';
    return 'ParcelPilot Operations';
  };

  return (
    <header className="h-12 bg-zinc-950/90 border-b border-zinc-800/80 px-4 flex items-center justify-between shrink-0 font-sans text-xs select-none backdrop-blur z-20">
      {/* Title & Breadcrumb */}
      <div className="flex items-center gap-2">
        <span className="text-zinc-500 font-mono text-[11px]">parcelpilot</span>
        <span className="text-zinc-600">/</span>
        <span className="text-zinc-200 font-semibold tracking-tight">{getPageTitle()}</span>
      </div>

      {/* Center Command Search Trigger */}
      <button
        onClick={onOpenSearch}
        className="flex items-center gap-3 px-3 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 transition-all w-80 text-left"
      >
        <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
        <span className="flex-1 text-[11px] truncate">Search tickets, orders, customers, SOPs...</span>
        <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-zinc-800 text-zinc-400 rounded border border-zinc-700/80">
          ⌘K
        </kbd>
      </button>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Backend Connectivity Pill */}
        <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-900/80 border border-zinc-800 text-[10px] font-mono text-zinc-400">
          <Database className="w-3 h-3 text-emerald-400" />
          <span>FastAPI Ready</span>
        </div>

        {/* SLA Breach Warning Badge */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-rose-950/40 border border-rose-900/60 text-[11px] font-mono text-rose-300">
          <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>2 SLA At Risk</span>
        </div>

        {/* Notification Bell */}
        <Tooltip content="Notifications" side="bottom">
          <button className="p-1.5 rounded hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors relative">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-400 rounded-full" />
          </button>
        </Tooltip>
      </div>
    </header>
  );
};
