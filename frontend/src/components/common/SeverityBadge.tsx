import React from 'react';
import { SeverityLevel } from '@/lib/types';
import { clsx } from 'clsx';

interface SeverityBadgeProps {
  severity: SeverityLevel;
  className?: string;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({ severity, className }) => {
  const getStyle = (sev: SeverityLevel) => {
    switch (sev) {
      case 'High':
        return 'bg-rose-950/80 text-rose-300 border-rose-800/80 font-semibold';
      case 'Medium':
        return 'bg-amber-950/80 text-amber-300 border-amber-800/80 font-medium';
      case 'Low':
        return 'bg-zinc-800/80 text-zinc-300 border-zinc-700/80 font-medium';
      default:
        return 'bg-zinc-800 text-zinc-300 border-zinc-700';
    }
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center text-[11px] font-mono rounded px-2 py-0.5 border tracking-tight',
        getStyle(severity),
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {severity}
    </span>
  );
};
