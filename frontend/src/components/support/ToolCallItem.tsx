'use client';

import React, { useState } from 'react';
import { CheckCircle2, Loader2, AlertCircle, ChevronDown, ChevronRight, Wrench, Clock } from 'lucide-react';
import { ToolCall } from '@/lib/types';
import { clsx } from 'clsx';

interface ToolCallItemProps {
  toolCall: ToolCall;
}

export const ToolCallItem: React.FC<ToolCallItemProps> = ({ toolCall }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      case 'running':
        return <Loader2 className="w-3.5 h-3.5 text-sky-400 animate-spin shrink-0" />;
      case 'waiting_confirmation':
        return <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'failed':
        return <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
      default:
        return <CheckCircle2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />;
    }
  };

  return (
    <div className="border border-zinc-800/80 rounded bg-zinc-950/60 overflow-hidden font-sans text-xs">
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="px-3 py-2 flex items-center justify-between hover:bg-zinc-900/60 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          {getStatusIcon(toolCall.status)}
          <span className="font-semibold text-zinc-200 text-[11px] truncate">{toolCall.toolName}</span>
          <span className="text-zinc-600">•</span>
          <span className="text-zinc-400 text-[11px] truncate">{toolCall.description}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[10px] font-mono text-zinc-500">
          <span className="capitalize">{toolCall.status.replace('_', ' ')}</span>
          <span className="text-zinc-700">·</span>
          <span>{toolCall.durationMs} ms</span>
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
          )}
        </div>
      </div>

      {/* Accordion Detail View */}
      {isExpanded && (
        <div className="px-3 py-2 border-t border-zinc-800/60 bg-zinc-900/40 text-[11px] font-mono text-zinc-300 space-y-1">
          <div className="flex items-center justify-between text-[10px] text-zinc-500">
            <span>Payload details</span>
            <span>{toolCall.timestamp}</span>
          </div>
          <div className="p-2 rounded bg-zinc-950 border border-zinc-800/80 text-zinc-300 overflow-x-auto">
            {toolCall.details || toolCall.description}
          </div>
        </div>
      )}
    </div>
  );
};
