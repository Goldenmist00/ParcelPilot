'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Ticket as TicketIcon, ArrowLeft, Compass, Clock, Building2, Package, ShieldCheck, User } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Ticket, Customer, Order } from '@/lib/types';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SeverityBadge } from '@/components/common/SeverityBadge';

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = params.id as string;

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    const fetch = async () => {
      const t = await apiService.getTicketById(ticketId);
      if (t) {
        setTicket(t);
        const c = await apiService.getCustomerById(t.customerId);
        if (c) setCustomer(c);
        if (t.orderId) {
          const o = await apiService.getOrderById(t.orderId);
          if (o) setOrder(o);
        }
      }
    };
    fetch();
  }, [ticketId]);

  if (!ticket) {
    return (
      <div className="p-8 text-center text-zinc-500 font-mono text-xs">
        Loading ticket details for {ticketId}...
      </div>
    );
  }

  const handleLaunchAI = () => {
    router.push(`/support?id=INV-1001`);
  };

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-zinc-950 overflow-y-auto font-sans text-xs select-none p-6 space-y-6">
      {/* Top Breadcrumb & Action Header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
        <div className="flex items-center gap-3">
          <Link href="/tickets" className="p-1.5 rounded bg-zinc-900 border border-zinc-800 hover:text-zinc-100 text-zinc-400">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-zinc-100">{ticket.id}</span>
              <SeverityBadge severity={ticket.severity} />
              <StatusBadge status={ticket.status} />
            </div>
            <h1 className="text-sm font-semibold text-zinc-300 mt-0.5">{ticket.subject}</h1>
          </div>
        </div>

        <button
          onClick={handleLaunchAI}
          className="py-2 px-4 rounded bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-semibold flex items-center gap-2 transition-all text-xs shadow-sm"
        >
          <Compass className="w-4 h-4" />
          <span>Investigate Ticket with AI</span>
        </button>
      </div>

      {/* Grid Layout: Left Main Timeline / Right Context */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Timeline & Details */}
        <div className="lg:col-span-2 space-y-4">
          {/* SLA Overview Banner */}
          <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">SLA Commitment</span>
              <div className="flex items-center gap-2">
                <Clock className={`w-4 h-4 ${ticket.slaIsAtRisk ? 'text-rose-400' : 'text-emerald-400'}`} />
                <span className={`font-mono text-sm font-bold ${ticket.slaIsAtRisk ? 'text-rose-400' : 'text-zinc-200'}`}>
                  {ticket.slaRemaining}
                </span>
                {ticket.slaIsAtRisk && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800">
                    High Risk of SLA Breach
                  </span>
                )}
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-mono text-zinc-500 block">Assigned Team</span>
              <span className="font-semibold text-zinc-200">{ticket.assignedTeam}</span>
            </div>
          </div>

          {/* Activity & Audit Timeline */}
          <div className="p-4 rounded-lg bg-zinc-900/80 border border-zinc-800 space-y-4">
            <h2 className="text-xs font-semibold text-zinc-200 uppercase font-mono tracking-wider">
              Ticket Timeline & Escalation Log
            </h2>
            <div className="space-y-3">
              {ticket.timeline.map((item, idx) => (
                <div key={idx} className="flex gap-3 text-xs">
                  <div className="w-6 h-6 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0 text-zinc-400 mt-0.5">
                    <User className="w-3 h-3" />
                  </div>
                  <div className="flex-1 bg-zinc-950 p-3 rounded border border-zinc-800 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                      <span className="font-semibold text-zinc-300">{item.author}</span>
                      <span>{item.time}</span>
                    </div>
                    <p className="text-zinc-300">{item.event}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Column: Connected Customer & Order Metadata */}
        <div className="space-y-4">
          {/* Customer Card */}
          {customer && (
            <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <span>Customer Account</span>
                </span>
                <Link href={`/customers/${customer.id}`} className="text-[10px] text-emerald-400 hover:underline font-mono">
                  View Profile
                </Link>
              </div>
              <div className="space-y-1 text-[11px]">
                <h3 className="font-semibold text-zinc-100 text-sm">{customer.name}</h3>
                <div className="text-zinc-400 font-mono text-[10px]">ID: {customer.accountId}</div>
                <div className="text-zinc-400 font-mono text-[10px]">Tier: {customer.tier}</div>
              </div>
            </div>
          )}

          {/* Related Order Card */}
          {order && (
            <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-sky-400" />
                  <span>Related Shipment</span>
                </span>
                <Link href={`/orders/${order.id}`} className="text-[10px] text-sky-400 hover:underline font-mono">
                  View Telemetry
                </Link>
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="font-mono font-bold text-zinc-100">{order.id}</div>
                <div className="text-zinc-300">{order.carrier}</div>
                <div className="text-amber-400 font-mono text-[10px]">{order.status}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
