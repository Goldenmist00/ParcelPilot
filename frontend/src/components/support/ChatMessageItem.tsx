'use client';

import React from 'react';
import { Compass, User, CheckCircle2, ShieldCheck, ArrowRight, FileText } from 'lucide-react';
import { ChatMessage, ActionPreview } from '@/lib/types';
import { ToolCallGroup } from './ToolCallGroup';
import { SourceConflictAlert } from './SourceConflictAlert';
import { clsx } from 'clsx';

interface ChatMessageItemProps {
  message: ChatMessage;
  onOpenActionModal?: (action: ActionPreview) => void;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({
  message,
  onOpenActionModal
}) => {
  const isUser = message.sender === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end my-3 font-sans text-xs">
        <div className="max-w-xl bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-zinc-200 space-y-1">
          <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono gap-4 mb-1">
            <span className="font-semibold text-zinc-400 flex items-center gap-1">
              <User className="w-3 h-3 text-zinc-400" /> Support Agent
            </span>
            <span>{message.timestamp}</span>
          </div>
          <p className="text-xs leading-relaxed">{message.content}</p>
        </div>
      </div>
    );
  }

  // Agent message
  return (
    <div className="flex justify-start my-4 font-sans text-xs">
      <div className="w-full bg-zinc-950 border border-zinc-800/80 rounded-lg p-4 space-y-3 shadow-sm">
        {/* Agent Header */}
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-emerald-950/80 border border-emerald-800 flex items-center justify-center text-emerald-400">
              <Compass className="w-3 h-3" />
            </div>
            <span className="font-semibold text-zinc-100 text-xs">ParcelPilot AI Agent</span>
            {message.confidence && (
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-800 text-emerald-400">
                {message.confidence} Confidence
              </span>
            )}
          </div>
          <span className="text-[10px] font-mono text-zinc-500">{message.timestamp}</span>
        </div>

        {/* Intro text */}
        <p className="text-zinc-300 leading-relaxed text-xs">{message.content}</p>

        {/* Tool Activity */}
        {message.toolCalls && message.toolCalls.length > 0 && (
          <ToolCallGroup toolCalls={message.toolCalls} />
        )}

        {/* Source Conflict Alert */}
        {message.sourceConflict && (
          <SourceConflictAlert conflict={message.sourceConflict} />
        )}

        {/* Structured Sections: Decision & Why */}
        {message.decision && (
          <div className="p-3 rounded bg-zinc-900/80 border border-zinc-800 space-y-2">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-semibold block mb-0.5">
                Decision
              </span>
              <p className="text-xs font-semibold text-zinc-100 leading-snug">{message.decision}</p>
            </div>

            {message.why && (
              <div className="pt-2 border-t border-zinc-800/60">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-medium block mb-0.5">
                  Why
                </span>
                <p className="text-xs text-zinc-300 leading-relaxed">{message.why}</p>
              </div>
            )}
          </div>
        )}

        {/* Evidence Pills */}
        {message.evidence && message.evidence.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Evidence & Retrieved Sources
            </span>
            <div className="flex flex-wrap gap-1.5">
              {message.evidence.map((src) => (
                <div
                  key={src.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300 font-mono"
                >
                  <FileText className="w-3 h-3 text-emerald-400" />
                  <span className="truncate">{src.title}</span>
                  <span className="text-[9px] px-1 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/60">
                    {src.section}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommended Action Card */}
        {message.recommendedAction && (
          <div className="p-3 rounded bg-emerald-950/20 border border-emerald-900/50 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold text-emerald-300 text-xs">Recommended Action</span>
              </div>
              <span
                className={clsx(
                  'text-[10px] font-mono px-2 py-0.5 rounded border capitalize',
                  message.recommendedAction.status === 'executed'
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                    : 'bg-amber-950 text-amber-300 border-amber-800'
                )}
              >
                {message.recommendedAction.status.replace('_', ' ')}
              </span>
            </div>

            <h4 className="text-xs font-semibold text-zinc-200">{message.recommendedAction.title}</h4>
            <p className="text-[11px] text-zinc-400">{message.recommendedAction.reason}</p>

            <div className="pt-2 flex items-center justify-between border-t border-emerald-900/40">
              <span className="text-[10px] font-mono text-emerald-400">{message.recommendedAction.estimatedImpact}</span>
              {message.recommendedAction.status !== 'executed' && onOpenActionModal && (
                <button
                  onClick={() => onOpenActionModal(message.recommendedAction!)}
                  className="py-1 px-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-semibold text-[11px] flex items-center gap-1 transition-all"
                >
                  <span>Review & Confirm Action</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
