'use client';

import React from 'react';
import { Compass, FileText, Database, Scale, ShieldCheck } from 'lucide-react';

interface QuickPromptCardsProps {
  onSelectPrompt?: (prompt: string) => void;
  workspaceName?: string;
}

export const QuickPromptCards: React.FC<QuickPromptCardsProps> = ({ workspaceName }) => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-xl mx-auto font-sans my-auto animate-in fade-in zoom-in-95 duration-200">
      {/* Sleek Glowing Icon Badge */}
      <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-400 mb-4 shadow-xl relative group">
        <div className="absolute inset-0 bg-emerald-500/10 rounded-2xl blur-md group-hover:bg-emerald-500/20 transition-all" />
        <Compass className="w-7 h-7 relative z-10" />
      </div>

      <h2 className="text-xl font-semibold text-zinc-100 tracking-tight mb-2">
        {workspaceName ? `How can I help with ${workspaceName}?` : 'How can I help you today?'}
      </h2>
      <p className="text-xs text-zinc-400 max-w-md mb-6 leading-relaxed">
        Ask any question to inspect operational telemetry, verify customer contract clauses, detect SLA risks, or execute verified escalation actions.
      </p>

      {/* Capability Feature Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-zinc-400">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 text-zinc-300">
          <FileText className="w-3.5 h-3.5 text-sky-400" />
          <span>Vector Document RAG</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 text-zinc-300">
          <Database className="w-3.5 h-3.5 text-amber-400" />
          <span>Operational DB Telemetry</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 text-zinc-300">
          <Scale className="w-3.5 h-3.5 text-indigo-400" />
          <span>Hierarchy Resolution</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 text-zinc-300">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>HITL Action Tool</span>
        </div>
      </div>
    </div>
  );
};
