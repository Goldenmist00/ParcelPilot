'use client';

import React from 'react';
import { Compass, ArrowRight, ShieldCheck, Database, Zap } from 'lucide-react';

interface QuickPromptCardsProps {
  onSelectPrompt: (prompt: string) => void;
}

export const QuickPromptCards: React.FC<QuickPromptCardsProps> = ({ onSelectPrompt }) => {
  const prompts = [
    {
      title: 'Can Northstar cancel ORD-1001 without a fee?',
      description: 'Check fee waiver clause (§4.2) vs carrier pickup delay telemetry.',
      category: 'Fee Waiver & Exceptions'
    },
    {
      title: 'Why is ticket T-1042 approaching its SLA?',
      description: 'Inspect ticket timeline, delay attribution, and remaining SLA risk window.',
      category: 'SLA Investigation'
    },
    {
      title: 'Does this customer qualify for a service credit?',
      description: 'Verify carrier fault percentage and delay threshold SOPs.',
      category: 'Service Credit Eligibility'
    },
    {
      title: 'Investigate repeated carrier-delay complaints.',
      description: 'Analyze Midwest freight corridor performance across recent orders.',
      category: 'Systemic Issue Analysis'
    }
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-2xl mx-auto font-sans">
      {/* Icon Badge */}
      <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-emerald-400 mb-4 shadow-sm">
        <Compass className="w-6 h-6" />
      </div>

      <h2 className="text-lg font-semibold text-zinc-100 tracking-tight mb-1">
        Investigate a customer issue
      </h2>
      <p className="text-xs text-zinc-400 max-w-md mb-8 leading-relaxed">
        The agent can search customer agreements, inspect operational order data, calculate SLA eligibility, and prepare verified actions.
      </p>

      {/* Suggested Prompts Grid */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        {prompts.map((p, idx) => (
          <button
            key={idx}
            onClick={() => onSelectPrompt(p.title)}
            className="p-3.5 rounded-lg bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 transition-all group flex flex-col justify-between h-32"
          >
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-medium block mb-1">
                {p.category}
              </span>
              <h3 className="text-xs font-semibold text-zinc-200 group-hover:text-zinc-100 leading-snug">
                {p.title}
              </h3>
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-zinc-800/60">
              <span className="text-[11px] text-zinc-500 line-clamp-1">{p.description}</span>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
