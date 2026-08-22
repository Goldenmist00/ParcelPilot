'use client';

import React, { useState } from 'react';
import { Wrench, ChevronDown, ChevronUp } from 'lucide-react';
import { ToolCall } from '@/lib/types';
import { ToolCallItem } from './ToolCallItem';

interface ToolCallGroupProps {
  toolCalls: ToolCall[];
}

export const ToolCallGroup: React.FC<ToolCallGroupProps> = ({ toolCalls }) => {
  const [isOpen, setIsOpen] = useState(true);

  if (!toolCalls || toolCalls.length === 0) return null;

  const totalDuration = toolCalls.reduce((acc, curr) => acc + curr.durationMs, 0);

  return (
    <div className="my-2 border border-zinc-800/80 rounded bg-zinc-900/30 overflow-hidden font-sans text-xs">
      {/* Group Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 bg-zinc-900/60 flex items-center justify-between hover:bg-zinc-900/90 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          <Wrench className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-medium text-zinc-300 text-xs">
            Tool Activity ({toolCalls.length} step{toolCalls.length > 1 ? 's' : ''})
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-500">
          <span>{totalDuration} ms total</span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />}
        </div>
      </button>

      {/* Tool Call list */}
      {isOpen && (
        <div className="p-2 space-y-1.5 bg-zinc-950/40">
          {toolCalls.map((tc) => (
            <ToolCallItem key={tc.id} toolCall={tc} />
          ))}
        </div>
      )}
    </div>
  );
};
