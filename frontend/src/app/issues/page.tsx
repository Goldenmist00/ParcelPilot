'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, TrendingUp, TrendingDown, Minus, Compass, ArrowRight, X, Building2, Ticket } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Issue } from '@/lib/types';
import { SeverityBadge } from '@/components/common/SeverityBadge';

export default function IssuesPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const router = useRouter();

  useEffect(() => {
    const fetch = async () => {
      const data = await apiService.getIssues();
      setIssues(data);
    };
    fetch();
  }, []);

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return (
          <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
            <TrendingUp className="w-3.5 h-3.5" /> Increasing
          </span>
        );
      case 'decreasing':
        return (
          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
            <TrendingDown className="w-3.5 h-3.5" /> Decreasing
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-zinc-400 font-medium">
            <Minus className="w-3.5 h-3.5" /> Stable
          </span>
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-[#111214] overflow-hidden font-sans text-xs select-none relative">
      {/* Header */}
      <div className="p-4 border-b border-[#282c34] bg-[#111214] space-y-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-emerald-400" />
            <div>
              <h1 className="text-base font-semibold text-zinc-100 tracking-tight">Proactive Issue Detection</h1>
              <span className="text-[10px] text-zinc-400">Automated pattern recognition & SLA risk detection</span>
            </div>
          </div>
          <Link
            href="/support"
            className="py-1.5 px-3 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-semibold flex items-center gap-1.5 transition-all text-xs shadow-xs shadow-emerald-500/20"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>AI Support Workspace</span>
          </Link>
        </div>
      </div>

      {/* Issues Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left border-collapse font-sans text-xs">
          <thead className="sticky top-0 bg-[#111214] border-b border-[#282c34] text-zinc-500 font-mono text-[10px] uppercase tracking-wider select-none z-10">
            <tr>
              <th className="py-2.5 px-4 font-medium">Issue</th>
              <th className="py-2.5 px-4 font-medium">Affected Customers</th>
              <th className="py-2.5 px-4 font-medium">Tickets</th>
              <th className="py-2.5 px-4 font-medium">Severity</th>
              <th className="py-2.5 px-4 font-medium">Trend</th>
              <th className="py-2.5 px-4 font-medium">First Detected</th>
              <th className="py-2.5 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282c34]/80 text-zinc-300">
            {issues.map((i) => (
              <tr
                key={i.id}
                onClick={() => setSelectedIssue(i)}
                className="hover:bg-[#17191c] transition-colors cursor-pointer group"
              >
                <td className="py-3 px-4 font-semibold text-zinc-100 max-w-xs truncate">{i.title}</td>
                <td className="py-3 px-4 font-mono text-zinc-200">{i.affectedCustomersCount} Accounts</td>
                <td className="py-3 px-4 font-mono font-semibold text-emerald-400">{i.ticketsCount}</td>
                <td className="py-3 px-4">
                  <SeverityBadge severity={i.severity} />
                </td>
                <td className="py-3 px-4">{getTrendIcon(i.trend)}</td>
                <td className="py-3 px-4 font-mono text-zinc-400 text-[11px]">{i.firstDetected}</td>
                <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => {
                      const hasLumen = i.affectedCustomerNames?.some((n) => n.includes('Lumen'));
                      router.push(hasLumen ? '/support?id=INV-1002' : '/support?id=INV-1001');
                    }}
                    className="py-1 px-2.5 rounded bg-[#17191c] border border-[#282c34] hover:border-emerald-500/50 hover:bg-[#1e2126] text-zinc-300 hover:text-emerald-400 font-medium transition-all text-[11px] inline-flex items-center gap-1 shadow-xs"
                  >
                    <span>Investigate</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Issue Detail Drawer */}
      {selectedIssue && (
        <div className="fixed inset-y-0 right-0 z-50 w-96 bg-[#17191c] border-l border-[#282c34] shadow-2xl flex flex-col font-sans text-xs animate-in slide-in-from-right duration-200">
          <div className="p-4 bg-[#111214] border-b border-[#282c34] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-emerald-400" />
              <span className="font-semibold text-zinc-100 text-sm">Issue Details</span>
            </div>
            <button onClick={() => setSelectedIssue(null)} className="text-zinc-500 hover:text-zinc-300">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-4 flex-1 overflow-y-auto">
            <div>
              <SeverityBadge severity={selectedIssue.severity} />
              <h2 className="text-sm font-semibold text-zinc-100 mt-2">{selectedIssue.title}</h2>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{selectedIssue.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="p-2.5 rounded bg-[#111214] border border-[#282c34]">
                <span className="text-[10px] text-zinc-500 uppercase block">Affected Accounts</span>
                <span className="font-bold text-zinc-200">{selectedIssue.affectedCustomersCount}</span>
              </div>
              <div className="p-2.5 rounded bg-[#111214] border border-[#282c34]">
                <span className="text-[10px] text-zinc-500 uppercase block">Open Tickets</span>
                <span className="font-bold text-emerald-400">{selectedIssue.ticketsCount}</span>
              </div>
            </div>

            <div className="p-3 rounded bg-[#111214] border border-[#282c34] space-y-2">
              <span className="text-[10px] font-mono uppercase text-zinc-500 block">Affected Accounts Sample</span>
              <div className="space-y-1">
                {selectedIssue.affectedCustomerNames.map((name, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-zinc-300 font-medium">
                    <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 bg-[#111214] border-t border-[#282c34]">
            <button
              onClick={() => {
                const hasLumen = selectedIssue.affectedCustomerNames?.some((n) => n.includes('Lumen'));
                router.push(hasLumen ? '/support?id=INV-1002' : '/support?id=INV-1001');
              }}
              className="w-full py-2 px-3 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-semibold flex items-center justify-center gap-2 transition-all shadow-xs shadow-emerald-500/20"
            >
              <Compass className="w-4 h-4 font-bold" />
              <span>Launch AI Root Cause Investigation</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
