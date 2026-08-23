'use client';

import React from 'react';
import { AlertCircle, Scale, ShieldAlert, ArrowRight } from 'lucide-react';
import { SourceConflict } from '@/lib/types';

interface SourceConflictAlertProps {
  conflict: SourceConflict;
}

export const SourceConflictAlert: React.FC<SourceConflictAlertProps> = ({ conflict }) => {
  if (!conflict || !conflict.detected) return null;

  return (
    <div className="my-3 p-3.5 rounded-xl border border-emerald-800/80 bg-emerald-950/30 text-emerald-200 font-sans text-xs space-y-2.5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-semibold text-emerald-300 text-xs">Contract Policy Hierarchy Conflict Resolved</span>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-900/60 border border-emerald-700/80 text-emerald-300 uppercase tracking-wider font-semibold">
          Precedence Applied
        </span>
      </div>

      <p className="text-xs text-emerald-200/90 leading-relaxed">
        {conflict.description}
      </p>

      <div className="p-2 rounded-lg bg-[#111214] border border-emerald-900/60 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 font-mono text-emerald-400 font-medium">
          <span>{conflict.overrideSource}</span>
          <span className="text-zinc-400 font-sans">(Overrides)</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <div className="font-mono text-zinc-500 line-through">
          {conflict.overriddenSource}
        </div>
      </div>
    </div>
  );
};
