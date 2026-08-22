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
    <div className="my-3 p-3 rounded border border-amber-800/80 bg-amber-950/40 text-amber-200 font-sans text-xs space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-semibold text-amber-300 text-xs">Source Conflict Detected</span>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-900/60 border border-amber-700/80 text-amber-300 uppercase tracking-wider">
          Resolution Applied
        </span>
      </div>

      <p className="text-xs text-amber-200/90 leading-relaxed">
        {conflict.description}
      </p>

      <div className="p-2 rounded bg-zinc-950/80 border border-amber-900/60 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 font-mono text-emerald-400 font-medium">
          <span>{conflict.overrideSource}</span>
          <span className="text-zinc-500 font-sans">(Overrides)</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        <div className="font-mono text-zinc-400 line-through">
          {conflict.overriddenSource}
        </div>
      </div>
    </div>
  );
};
