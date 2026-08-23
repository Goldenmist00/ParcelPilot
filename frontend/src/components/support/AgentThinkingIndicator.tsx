'use client';

import React, { useState, useEffect } from 'react';
import { Search, Database, Scale, Sparkles, RefreshCw, FileText, CheckCircle2 } from 'lucide-react';
import { clsx } from 'clsx';

interface Step {
  id: string;
  icon: React.ElementType;
  title: string;
  category: string;
  detail: string;
  startSecond: number;
}

const STEPS: Step[] = [
  {
    id: 'step-1',
    icon: Search,
    title: 'Searching Knowledge Base',
    category: 'Docs › Supabase pgvector',
    detail: 'Retrieving signed customer agreement, SOPs & policy embeddings...',
    startSecond: 0
  },
  {
    id: 'step-2',
    icon: Database,
    title: 'Querying Operational Telemetry',
    category: 'Data › PostgreSQL',
    detail: 'Inspecting live order exceptions, transit timeline & SLA deadlines...',
    startSecond: 1.4
  },
  {
    id: 'step-3',
    icon: Scale,
    title: 'Evaluating Policy Hierarchy',
    category: 'Engine › Precedence Resolver',
    detail: 'Checking signed contract override clauses (Rank 0) vs baseline support policy...',
    startSecond: 3.2
  },
  {
    id: 'step-4',
    icon: Sparkles,
    title: 'Synthesizing Verified Decision',
    category: 'Model › Gemini 2.5 Flash',
    detail: 'Formulating structured operational analysis & recommendations...',
    startSecond: 4.8
  }
];

export const AgentThinkingIndicator: React.FC = () => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed((prev) => +(prev + 0.1).toFixed(1));
    }, 100);
    return () => clearInterval(timer);
  }, []);

  const visibleSteps = STEPS.filter((s) => elapsed >= s.startSecond);

  return (
    <div className="flex justify-start my-4 font-sans text-xs animate-in fade-in duration-150">
      <div className="w-full max-w-2xl py-2 pl-2">
        <div className="space-y-0 relative">
          {visibleSteps.map((step, idx) => {
            const isLast = idx === visibleSteps.length - 1;
            const Icon = step.icon;

            return (
              <div key={step.id} className="relative pl-7 pb-4 group animate-in fade-in slide-in-from-top-1 duration-200">
                {/* Connecting Vertical Line */}
                {!isLast && (
                  <div className="absolute left-[11px] top-4.5 bottom-0 w-px bg-[#282c34]" />
                )}

                {/* Left Node Icon */}
                <div className="absolute left-0 top-0.5 flex items-center justify-center">
                  <div
                    className={clsx(
                      'w-5.5 h-5.5 rounded-full flex items-center justify-center transition-all',
                      isLast
                        ? 'text-emerald-400 bg-[#17191c] border border-emerald-500/50 shadow-sm shadow-emerald-500/20'
                        : 'text-zinc-500 bg-[#17191c]/60 border border-[#282c34]'
                    )}
                  >
                    <Icon className={clsx('w-3 h-3', isLast && 'animate-pulse')} />
                  </div>
                </div>

                {/* Step Content */}
                <div className="space-y-0.5 pt-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={clsx('font-medium text-[12.5px] transition-colors', isLast ? 'text-emerald-300' : 'text-zinc-400')}>
                      {step.title}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-500">
                      {step.category}
                    </span>
                  </div>
                  <p className={clsx('text-[11.5px] leading-relaxed transition-colors', isLast ? 'text-zinc-300' : 'text-zinc-600 line-clamp-1')}>
                    {step.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
