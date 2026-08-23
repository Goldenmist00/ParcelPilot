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
    <header className="h-12 bg-[#111214]/95 border-b border-[#282c34] px-4 flex items-center justify-between shrink-0 font-sans text-xs select-none backdrop-blur z-20">
      {/* Title & Breadcrumb */}
      <div className="flex items-center gap-2">
        <span className="text-zinc-500 font-mono text-[11px]">parcelpilot</span>
        <span className="text-zinc-600">/</span>
        <span className="text-emerald-400 font-semibold tracking-tight">{getPageTitle()}</span>
      </div>

      {/* Center Command Search Trigger */}
      <button
        onClick={onOpenSearch}
        className="flex items-center gap-3 px-3 py-1.5 rounded-md bg-[#17191c] border border-[#282c34] hover:border-emerald-500/40 text-zinc-400 hover:text-zinc-200 transition-all w-80 text-left shadow-xs"
      >
        <Search className="w-3.5 h-3.5 text-emerald-500/80 shrink-0" />
        <span className="flex-1 text-[11px] truncate">Search tickets, orders, customers, SOPs...</span>
        <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-[#1e2126] text-emerald-400/90 rounded border border-[#282c34]">
          ⌘K
        </kbd>
      </button>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Backend Connectivity Pill */}
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#17191c] border border-[#282c34] text-[10px] font-mono text-zinc-300">
          <Database className="w-3 h-3 text-emerald-400" />
          <span>FastAPI Live</span>
        </div>

        {/* SLA Breach Warning Badge */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-amber-950/40 border border-amber-800/50 text-[11px] font-mono text-amber-300">
          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>2 SLA At Risk</span>
        </div>

        {/* Notification Bell */}
        <Tooltip content="Notifications" side="bottom">
          <button className="p-1.5 rounded hover:bg-[#17191c] text-zinc-400 hover:text-emerald-400 transition-colors relative">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-400 rounded-full shadow-xs shadow-emerald-400/50" />
          </button>
        </Tooltip>
      </div>
    </header>
  );
};
