'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Users, Compass, Building2, ArrowRight, ShieldCheck } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Customer } from '@/lib/types';
import { StatusBadge } from '@/components/common/StatusBadge';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<string>('ALL');

  const router = useRouter();

  useEffect(() => {
    const fetch = async () => {
      const data = await apiService.getCustomers();
      setCustomers(data);
    };
    fetch();
  }, []);

  const filtered = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.accountId.toLowerCase().includes(search.toLowerCase()) ||
      c.tier.toLowerCase().includes(search.toLowerCase());

    const matchesTier = tierFilter === 'ALL' || c.tier === tierFilter;
    return matchesSearch && matchesTier;
  });

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-zinc-950 overflow-hidden font-sans text-xs select-none">
      {/* Header */}
      <div className="p-4 border-b border-zinc-800/80 bg-zinc-950 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <h1 className="text-base font-semibold text-zinc-100 tracking-tight">Customer Accounts Directory</h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
              {filtered.length} Accounts
            </span>
          </div>
          <Link
            href="/support"
            className="py-1.5 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-semibold flex items-center gap-1.5 transition-all text-xs"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>AI Support Workspace</span>
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 w-80">
            <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name, account ID, tier..."
              className="w-full bg-transparent text-zinc-200 placeholder-zinc-500 focus:outline-none text-xs"
            />
          </div>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 text-zinc-300 rounded px-2.5 py-1.5 focus:outline-none text-xs"
          >
            <option value="ALL">All Support Tiers</option>
            <option value="Enterprise Preferred">Enterprise Preferred</option>
            <option value="Premier">Premier</option>
            <option value="Standard">Standard</option>
          </select>
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left border-collapse font-sans text-xs">
          <thead className="sticky top-0 bg-zinc-950 border-b border-zinc-800 text-zinc-500 font-mono text-[10px] uppercase tracking-wider select-none z-10">
            <tr>
              <th className="py-2.5 px-4 font-medium">Customer Name</th>
              <th className="py-2.5 px-4 font-medium">Account ID</th>
              <th className="py-2.5 px-4 font-medium">Support Tier</th>
              <th className="py-2.5 px-4 font-medium">Contract Status</th>
              <th className="py-2.5 px-4 font-medium">Open Tickets</th>
              <th className="py-2.5 px-4 font-medium">Recent Orders</th>
              <th className="py-2.5 px-4 font-medium">Attention State</th>
              <th className="py-2.5 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-zinc-500 font-mono text-xs">
                  No customer accounts match criteria
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => router.push(`/customers/${c.id}`)}
                  className="hover:bg-zinc-900/60 transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-4 font-semibold text-zinc-100 flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{c.name}</span>
                  </td>
                  <td className="py-3 px-4 font-mono text-zinc-300 text-[11px]">{c.accountId}</td>
                  <td className="py-3 px-4 font-medium text-zinc-300">{c.tier}</td>
                  <td className="py-3 px-4">
                    <span className="text-emerald-400 font-mono text-[11px]">{c.contractStatus}</span>
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-amber-400">{c.openTicketsCount}</td>
                  <td className="py-3 px-4 font-mono text-zinc-300">{c.recentOrdersCount}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={c.attentionState} />
                  </td>
                  <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => router.push(`/support?id=INV-1001`)}
                      className="py-1 px-2.5 rounded bg-zinc-900 border border-zinc-800 hover:border-emerald-500/50 hover:bg-zinc-800 text-zinc-300 hover:text-emerald-400 font-medium transition-all text-[11px] inline-flex items-center gap-1"
                    >
                      <span>Investigate</span>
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
