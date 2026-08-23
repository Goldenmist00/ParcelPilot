'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Building2, ArrowLeft, Compass, FileText, Phone, Mail, Ticket, Package, ShieldCheck } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Customer, Order, Ticket as TicketType } from '@/lib/types';
import { StatusBadge } from '@/components/common/StatusBadge';

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const customerId = params.id as string;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<TicketType[]>([]);

  useEffect(() => {
    const fetch = async () => {
      const c = await apiService.getCustomerById(customerId);
      if (c) {
        setCustomer(c);
        const allOrders = await apiService.getOrders();
        setOrders(allOrders.filter((o) => o.customerId === c.id || o.customerName === c.name));
        const allTickets = await apiService.getTickets();
        setTickets(allTickets.filter((t) => t.customerId === c.id || t.customerName === c.name));
      }
    };
    fetch();
  }, [customerId]);

  if (!customer) {
    return (
      <div className="p-8 text-center text-zinc-500 font-mono text-xs">
        Loading customer account profile for {customerId}...
      </div>
    );
  }

  const handleLaunchAI = () => {
    if (customer.id?.includes('LUMEN') || customer.name?.includes('Lumen')) {
      router.push(`/support?id=INV-1002`);
    } else if (customer.id?.includes('APEX') || customer.name?.includes('Apex')) {
      router.push(`/support?id=INV-1004`);
    } else {
      router.push(`/support?id=INV-1001`);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-[#111214] overflow-y-auto font-sans text-xs select-none p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#282c34] pb-4">
        <div className="flex items-center gap-3">
          <Link href="/customers" className="p-1.5 rounded bg-[#17191c] border border-[#282c34] hover:text-emerald-400 text-zinc-400">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-base text-zinc-100">{customer.name}</span>
              <StatusBadge status={customer.attentionState} />
            </div>
            <h1 className="text-xs font-mono text-zinc-400 mt-0.5">{customer.accountId} • {customer.tier}</h1>
          </div>
        </div>

        <button
          onClick={handleLaunchAI}
          className="py-2 px-4 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-semibold flex items-center gap-2 transition-all text-xs shadow-sm shadow-emerald-500/20"
        >
          <Compass className="w-4 h-4" />
          <span>Investigate Account with AI</span>
        </button>
      </div>

      {/* Grid: Agreement & Active Contract Terms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Agreement Section */}
          <div className="p-4 rounded-lg bg-[#17191c] border border-[#282c34] space-y-3">
            <div className="flex items-center justify-between border-b border-[#282c34] pb-2">
              <span className="font-semibold text-zinc-200 text-xs flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Customer Agreement Terms & Provisions</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-semibold">{customer.contractStatus}</span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-mono">
              <div>Agreement Name: <span className="text-zinc-200 font-semibold">{customer.agreementName}</span></div>
              <div>Version: <span className="text-zinc-200">{customer.agreementVersion}</span></div>
              <div>Effective Date: <span className="text-zinc-200">{customer.agreementEffectiveDate}</span></div>
              <div>Support Tier: <span className="text-zinc-200">{customer.tier}</span></div>
            </div>

            <div className="pt-3 border-t border-[#282c34] space-y-1">
              <span className="text-[10px] font-mono text-zinc-500 uppercase block">Fee Waiver & SLA Clause</span>
              <p className="text-xs text-emerald-300 font-mono bg-[#111214] p-3 rounded border border-[#282c34] leading-relaxed">
                {customer.feeWaiverClause}
              </p>
            </div>
          </div>

          {/* Orders Section */}
          <div className="p-4 rounded-lg bg-[#17191c] border border-[#282c34] space-y-3">
            <h2 className="text-xs font-semibold text-zinc-200 uppercase font-mono tracking-wider flex items-center gap-1.5">
              <Package className="w-4 h-4 text-teal-400" />
              <span>Recent Orders ({orders.length})</span>
            </h2>
            <div className="space-y-2">
              {orders.map((o) => (
                <div
                  key={o.id}
                  onClick={() => router.push(`/orders/${o.id}`)}
                  className="p-3 rounded bg-[#111214] border border-[#282c34] hover:border-emerald-500/40 cursor-pointer flex items-center justify-between transition-colors"
                >
                  <div>
                    <span className="font-mono font-bold text-zinc-100">{o.id}</span>
                    <span className="text-zinc-400 ml-3">{o.carrier}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-zinc-300">{o.value}</span>
                    <StatusBadge status={o.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Info Column */}
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-[#17191c] border border-[#282c34] space-y-3">
            <h2 className="text-xs font-semibold text-zinc-200 uppercase font-mono tracking-wider">
              Account Contact & Notes
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 text-zinc-300">
                <Mail className="w-3.5 h-3.5 text-zinc-500" />
                <span>{customer.contactEmail}</span>
              </div>
              <div className="flex items-center gap-2 text-zinc-300">
                <Phone className="w-3.5 h-3.5 text-zinc-500" />
                <span>{customer.contactPhone}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-[#282c34] text-[11px] text-zinc-400 space-y-1">
              <span className="text-[10px] font-mono text-zinc-500 uppercase block">Account Notes</span>
              <p className="italic bg-[#111214] p-2 rounded border border-[#282c34]">{customer.notes}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
