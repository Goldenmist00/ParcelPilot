'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Package, Compass, AlertTriangle, ArrowRight, Truck } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Order } from '@/lib/types';
import { StatusBadge } from '@/components/common/StatusBadge';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [exceptionOnly, setExceptionOnly] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetch = async () => {
      const data = await apiService.getOrders();
      setOrders(data);
    };
    fetch();
  }, []);

  const filtered = orders.filter((o) => {
    const matchesSearch =
      o.id.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.carrier.toLowerCase().includes(search.toLowerCase()) ||
      o.status.toLowerCase().includes(search.toLowerCase());

    const matchesException = !exceptionOnly || o.exception !== null;
    return matchesSearch && matchesException;
  });

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-zinc-950 overflow-hidden font-sans text-xs select-none">
      {/* Top Header & Filter Controls */}
      <div className="p-4 border-b border-zinc-800/80 bg-zinc-950 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-sky-400" />
            <h1 className="text-base font-semibold text-zinc-100 tracking-tight">Orders Operational Telemetry</h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
              {filtered.length} Orders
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

        {/* Filters */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 w-80">
            <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Order ID, carrier, customer, status..."
              className="w-full bg-transparent text-zinc-200 placeholder-zinc-500 focus:outline-none text-xs"
            />
          </div>

          <button
            onClick={() => setExceptionOnly(!exceptionOnly)}
            className={`py-1.5 px-3 rounded border text-xs font-mono transition-all ${
              exceptionOnly
                ? 'bg-amber-950 text-amber-300 border-amber-800 font-semibold'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
            }`}
          >
            Carrier Exceptions Only
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left border-collapse font-sans text-xs">
          <thead className="sticky top-0 bg-zinc-950 border-b border-zinc-800 text-zinc-500 font-mono text-[10px] uppercase tracking-wider select-none z-10">
            <tr>
              <th className="py-2.5 px-4 font-medium">Order ID</th>
              <th className="py-2.5 px-4 font-medium">Customer</th>
              <th className="py-2.5 px-4 font-medium">Carrier</th>
              <th className="py-2.5 px-4 font-medium">Status</th>
              <th className="py-2.5 px-4 font-medium">Scheduled Pickup</th>
              <th className="py-2.5 px-4 font-medium">Value</th>
              <th className="py-2.5 px-4 font-medium">Exception</th>
              <th className="py-2.5 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-zinc-500 font-mono text-xs">
                  No orders match search parameters
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => router.push(`/orders/${o.id}`)}
                  className="hover:bg-zinc-900/60 transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-4 font-mono font-semibold text-zinc-100">{o.id}</td>
                  <td className="py-3 px-4 font-medium text-zinc-200">{o.customerName}</td>
                  <td className="py-3 px-4 font-medium text-zinc-300 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-zinc-500" />
                    <span>{o.carrier}</span>
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="py-3 px-4 font-mono text-zinc-400 text-[11px]">{o.scheduledPickup}</td>
                  <td className="py-3 px-4 font-mono text-zinc-200">{o.value}</td>
                  <td className="py-3 px-4 max-w-xs truncate text-[11px]">
                    {o.exception ? (
                      <span className="text-amber-400 font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span className="truncate">{o.exception}</span>
                      </span>
                    ) : (
                      <span className="text-zinc-600 font-mono">None</span>
                    )}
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
