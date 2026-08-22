import React from 'react';
import { clsx } from 'clsx';

interface StatusBadgeProps {
  status: string;
  className?: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className, size = 'sm' }) => {
  const getVariant = (st: string) => {
    const s = st.toLowerCase();
    if (s.includes('active') || s.includes('delivered') || s.includes('completed') || s.includes('executed') || s.includes('met') || s.includes('normal')) {
      return 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60';
    }
    if (s.includes('risk') || s.includes('delay') || s.includes('attention') || s.includes('in progress') || s.includes('escalated') || s.includes('weather') || s.includes('pending')) {
      return 'bg-amber-950/60 text-amber-400 border-amber-800/60';
    }
    if (s.includes('error') || s.includes('breach') || s.includes('failed') || s.includes('high')) {
      return 'bg-rose-950/60 text-rose-400 border-rose-800/60';
    }
    return 'bg-zinc-800/80 text-zinc-300 border-zinc-700/60';
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center font-mono font-medium rounded-full border px-2 py-0.5 tracking-tight',
        size === 'sm' ? 'text-[11px]' : 'text-xs px-2.5 py-1',
        getVariant(status),
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-80" />
      {status}
    </span>
  );
};
