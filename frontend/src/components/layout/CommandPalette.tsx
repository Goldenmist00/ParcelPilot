'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Ticket, Package, Users, Compass, X } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Ticket as TicketType, Order as OrderType, Customer as CustomerType, Investigation } from '@/lib/types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{
    tickets: TicketType[];
    orders: OrderType[];
    customers: CustomerType[];
    investigations: Investigation[];
  }>({ tickets: [], orders: [], customers: [], investigations: [] });
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        isOpen ? onClose() : null;
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ tickets: [], orders: [], customers: [], investigations: [] });
      return;
    }
    const search = async () => {
      const res = await apiService.searchAll(query);
      setResults(res);
    };
    search();
  }, [query]);

  if (!isOpen) return null;

  const navigateTo = (path: string) => {
    router.push(path);
    onClose();
    setQuery('');
  };

  const hasResults =
    results.tickets.length > 0 ||
    results.orders.length > 0 ||
    results.customers.length > 0 ||
    results.investigations.length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-20 p-4 font-sans text-xs">
      <div className="w-full max-w-xl bg-[#17191c] border border-[#282c34] rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Search Input Box */}
        <div className="p-3 border-b border-[#282c34] bg-[#111214] flex items-center gap-3">
          <Search className="w-4 h-4 text-emerald-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type to search tickets, orders, customers, or investigations..."
            className="flex-1 bg-transparent text-zinc-100 placeholder-zinc-500 focus:outline-none text-sm"
            autoFocus
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-zinc-500 hover:text-zinc-300">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Results Container */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {!query && (
            <div className="py-8 text-center text-zinc-500 font-mono text-xs">
              Search by Ticket ID (e.g. T-1042), Order ID (ORD-1001), or Customer Name
            </div>
          )}

          {query && !hasResults && (
            <div className="py-8 text-center text-zinc-500 font-mono text-xs">
              No matching records found for "{query}"
            </div>
          )}

          {/* Investigations */}
          {results.investigations.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-emerald-400/80">
                Investigations
              </div>
              {results.investigations.map((inv) => (
                <button
                  key={inv.id}
                  onClick={() => navigateTo(`/support?id=${inv.id}`)}
                  className="w-full flex items-center justify-between p-2 rounded hover:bg-[#1e2126] text-left text-zinc-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Compass className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="font-medium text-xs truncate">{inv.title}</span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500">{inv.customerName}</span>
                </button>
              ))}
            </div>
          )}

          {/* Tickets */}
          {results.tickets.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-emerald-400/80">
                Tickets
              </div>
              {results.tickets.map((t) => (
                <button
                  key={t.id}
                  onClick={() => navigateTo(`/tickets/${t.id}`)}
                  className="w-full flex items-center justify-between p-2 rounded hover:bg-[#1e2126] text-left text-zinc-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Ticket className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <div className="flex flex-col">
                      <span className="font-medium text-xs">{t.id} — {t.subject}</span>
                      <span className="text-[10px] text-zinc-500">{t.customerName}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-amber-400">{t.severity}</span>
                </button>
              ))}
            </div>
          )}

          {/* Orders */}
          {results.orders.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-emerald-400/80">
                Orders
              </div>
              {results.orders.map((o) => (
                <button
                  key={o.id}
                  onClick={() => navigateTo(`/orders/${o.id}`)}
                  className="w-full flex items-center justify-between p-2 rounded hover:bg-[#1e2126] text-left text-zinc-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Package className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <div className="flex flex-col">
                      <span className="font-medium text-xs">{o.id} — {o.carrier}</span>
                      <span className="text-[10px] text-zinc-500">{o.customerName}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400">{o.status}</span>
                </button>
              ))}
            </div>
          )}

          {/* Customers */}
          {results.customers.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-emerald-400/80">
                Customers
              </div>
              {results.customers.map((c) => (
                <button
                  key={c.id}
                  onClick={() => navigateTo(`/customers/${c.id}`)}
                  className="w-full flex items-center justify-between p-2 rounded hover:bg-[#1e2126] text-left text-zinc-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <div className="flex flex-col">
                      <span className="font-medium text-xs">{c.name}</span>
                      <span className="text-[10px] font-mono text-zinc-500">{c.accountId}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400">{c.tier}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-2.5 border-t border-[#282c34] bg-[#111214] flex items-center justify-between text-[11px] text-zinc-500">
          <span>Press <kbd className="px-1 py-0.5 bg-[#1e2126] border border-[#282c34] rounded font-mono text-[10px] text-emerald-400">Esc</kbd> to close</span>
          <span>ParcelPilot AI Global Search</span>
        </div>
      </div>
    </div>
  );
};
