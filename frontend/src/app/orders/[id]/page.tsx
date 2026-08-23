'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Package, ArrowLeft, Compass, Truck, MapPin, AlertTriangle, Clock, Building2 } from 'lucide-react';
import { apiService } from '@/lib/services/api';
import { Order, Customer } from '@/lib/types';
import { StatusBadge } from '@/components/common/StatusBadge';

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    const fetch = async () => {
      const o = await apiService.getOrderById(orderId);
      if (o) {
        setOrder(o);
        const c = await apiService.getCustomerById(o.customerId);
        if (c) setCustomer(c);
      }
    };
    fetch();
  }, [orderId]);

  if (!order) {
    return (
      <div className="p-8 text-center text-zinc-500 font-mono text-xs">
        Loading order telemetry for {orderId}...
      </div>
    );
  }

  const handleLaunchAI = () => {
    if (order.customerId?.includes('LUMEN') || order.customerName?.includes('Lumen')) {
      router.push(`/support?id=INV-1002`);
    } else if (order.customerId?.includes('APEX') || order.customerName?.includes('Apex')) {
      router.push(`/support?id=INV-1004`);
    } else {
      router.push(`/support?id=INV-1001`);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-[#111214] overflow-y-auto font-sans text-xs select-none p-6 space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-[#282c34] pb-4">
        <div className="flex items-center gap-3">
          <Link href="/orders" className="p-1.5 rounded bg-[#17191c] border border-[#282c34] hover:text-emerald-400 text-zinc-400">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold text-zinc-100">{order.id}</span>
              <StatusBadge status={order.status} />
            </div>
            <h1 className="text-xs text-zinc-400 font-medium mt-0.5">{order.customerName} • Carrier: {order.carrier}</h1>
          </div>
        </div>

        <button
          onClick={handleLaunchAI}
          className="py-2 px-4 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-semibold flex items-center gap-2 transition-all text-xs shadow-sm shadow-emerald-500/20"
        >
          <Compass className="w-4 h-4" />
          <span>Investigate Order with AI</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-3.5 rounded-lg bg-[#17191c] border border-[#282c34] space-y-1">
          <span className="text-[10px] font-mono text-zinc-500 uppercase">Declared Value</span>
          <div className="text-sm font-bold font-mono text-zinc-100">{order.value}</div>
        </div>
        <div className="p-3.5 rounded-lg bg-[#17191c] border border-[#282c34] space-y-1">
          <span className="text-[10px] font-mono text-zinc-500 uppercase">Items Count</span>
          <div className="text-sm font-bold font-mono text-zinc-100">{order.itemsCount} Units</div>
        </div>
        <div className="p-3.5 rounded-lg bg-[#17191c] border border-[#282c34] space-y-1">
          <span className="text-[10px] font-mono text-zinc-500 uppercase">Origin Hub</span>
          <div className="text-xs font-semibold text-zinc-200 truncate">{order.origin}</div>
        </div>
        <div className="p-3.5 rounded-lg bg-[#17191c] border border-[#282c34] space-y-1">
          <span className="text-[10px] font-mono text-zinc-500 uppercase">Destination Terminal</span>
          <div className="text-xs font-semibold text-zinc-200 truncate">{order.destination}</div>
        </div>
      </div>

      {/* Carrier Exception Callout */}
      {order.exception && (
        <div className="p-4 rounded-lg bg-amber-950/30 border border-amber-800/60 space-y-2 text-amber-200">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Carrier Dispatch Exception Logged</span>
          </div>
          <p className="text-xs leading-relaxed text-amber-200/90">{order.exception}</p>
        </div>
      )}

      {/* Shipment Timestamps Grid */}
      <div className="p-4 rounded-lg bg-[#17191c] border border-[#282c34] space-y-3">
        <h2 className="text-xs font-semibold text-zinc-200 uppercase font-mono tracking-wider">
          Shipment Execution Timestamps
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3 rounded bg-[#111214] border border-[#282c34] space-y-1">
            <span className="text-[10px] font-mono text-zinc-500 uppercase">Scheduled Pickup Window</span>
            <div className="font-mono font-medium text-zinc-200">{order.pickupWindow}</div>
          </div>
          <div className="p-3 rounded bg-[#111214] border border-[#282c34] space-y-1">
            <span className="text-[10px] font-mono text-zinc-500 uppercase">Actual Pickup Telemetry</span>
            <div className="font-mono font-semibold text-amber-400">{order.actualPickup}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
