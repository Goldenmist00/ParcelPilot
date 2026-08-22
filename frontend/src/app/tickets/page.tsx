'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Ticket as TicketIcon, Compass, Filter, ArrowUpDown, Clock, ArrowRight } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Ticket, SeverityLevel, TicketStatus } from '@/lib/types';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SeverityBadge } from '@/components/common/SeverityBadge';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [atRiskOnly, setAtRiskOnly] = useState(false);

  const router = useRouter();

  useEffect(() => {
    const fetch = async () => {
      const data = await apiService.getTickets();
      setTickets(data);
    };
    fetch();
  }, []);

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.id.toLowerCase().includes(search.toLowerCase()) ||
      t.subject.toLowerCase().includes(search.toLowerCase()) ||
      t.customerName.toLowerCase().includes(search.toLowerCase()) ||
      t.assignedTeam.toLowerCase().includes(search.toLowerCase());

    const matchesSeverity = severityFilter === 'ALL' || t.severity === severityFilter;
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchesRisk = !atRiskOnly || t.slaIsAtRisk;

    return matchesSearch && matchesSeverity && matchesStatus && matchesRisk;
  });

  const handleInvestigate = (t: Ticket) => {
    router.push(`/support?id=INV-1001`);
  };

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-zinc-950 overflow-hidden font-sans text-xs select-none">
      {/* Top Header & Filter Bar */}
      <div className="p-4 border-b border-zinc-800/80 bg-zinc-950 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TicketIcon className="w-5 h-5 text-amber-400" />
            <h1 className="text-base font-semibold text-zinc-100 tracking-tight">Support Tickets Directory</h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
              {filteredTickets.length} Tickets
            </span>
          </div>
          <Link
            href="/support"
            className="py-1.5 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-semibold flex items-center gap-1.5 transition-all text-xs"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>AI Investigation Workspace</span>
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {/* Search Box */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 w-80">
            <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by Ticket ID, customer, subject, team..."
              className="w-full bg-transparent text-zinc-200 placeholder-zinc-500 focus:outline-none text-xs"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex items-center gap-2">
            {/* Severity Filter */}
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 text-zinc-300 rounded px-2.5 py-1.5 focus:outline-none text-xs"
            >
              <option value="ALL">All Severities</option>
              <option value="High">High Severity</option>
              <option value="Medium">Medium Severity</option>
              <option value="Low">Low Severity</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 text-zinc-300 rounded px-2.5 py-1.5 focus:outline-none text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="In Progress">In Progress</option>
              <option value="Open">Open</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
            </select>

            {/* At Risk Toggle */}
            <button
              onClick={() => setAtRiskOnly(!atRiskOnly)}
              className={`py-1.5 px-2.5 rounded border text-xs font-mono transition-all ${
                atRiskOnly
                  ? 'bg-rose-950 text-rose-300 border-rose-800 font-semibold'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
              }`}
            >
              At Risk SLA Only
            </button>
          </div>
        </div>
      </div>

      {/* Production-Quality High-Density Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left border-collapse font-sans text-xs">
          <thead className="sticky top-0 bg-zinc-950 border-b border-zinc-800 text-zinc-500 font-mono text-[10px] uppercase tracking-wider select-none z-10">
            <tr>
              <th className="py-2.5 px-4 font-medium">Ticket ID</th>
              <th className="py-2.5 px-4 font-medium">Customer</th>
              <th className="py-2.5 px-4 font-medium">Subject</th>
              <th className="py-2.5 px-4 font-medium">Severity</th>
              <th className="py-2.5 px-4 font-medium">Status</th>
              <th className="py-2.5 px-4 font-medium">SLA Remaining</th>
              <th className="py-2.5 px-4 font-medium">Assigned Team</th>
              <th className="py-2.5 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
            {filteredTickets.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-zinc-500 font-mono text-xs">
                  No tickets match the search criteria
                </td>
              </tr>
            ) : (
              filteredTickets.map((t) => (
                <tr
                  key={t.id}
                  className="hover:bg-zinc-900/60 transition-colors group cursor-pointer"
                  onClick={() => router.push(`/tickets/${t.id}`)}
                >
                  <td className="py-3 px-4 font-mono font-semibold text-zinc-100">{t.id}</td>
                  <td className="py-3 px-4 font-medium text-zinc-200">{t.customerName}</td>
                  <td className="py-3 px-4 max-w-xs truncate text-zinc-300 font-medium">{t.subject}</td>
                  <td className="py-3 px-4">
                    <SeverityBadge severity={t.severity} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px]">
                    <div className={`flex items-center gap-1 ${t.slaIsAtRisk ? 'text-rose-400 font-semibold' : 'text-zinc-400'}`}>
                      <Clock className="w-3 h-3" />
                      <span>{t.slaRemaining}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-zinc-400 text-[11px]">{t.assignedTeam}</td>
                  <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleInvestigate(t)}
                      className="py-1 px-2.5 rounded bg-zinc-900 border border-zinc-800 hover:border-emerald-500/50 hover:bg-zinc-800 text-zinc-300 hover:text-emerald-400 font-medium transition-all text-[11px] inline-flex items-center gap-1"
                    >
                      <span>Investigate with AI</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
