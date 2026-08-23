'use client';

import React, { useState } from 'react';
import { Compass, User, CheckCircle2, ShieldCheck, ArrowRight, FileText, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { ChatMessage, ActionPreview, Source } from '@/lib/types';
import { ToolCallGroup } from './ToolCallGroup';
import { SourceConflictAlert } from './SourceConflictAlert';
import { MarkdownRenderer } from './MarkdownRenderer';
import { clsx } from 'clsx';

interface ChatMessageItemProps {
  message: ChatMessage;
  onOpenActionModal?: (action: ActionPreview) => void;
  onSelectEvidence?: (evidence: Source) => void;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({
  message,
  onOpenActionModal,
  onSelectEvidence
}) => {
  const isUser = message.sender === 'user';
  const [showTools, setShowTools] = useState(false);

  if (isUser) {
    return (
      <div className="flex justify-end my-4 font-sans text-xs">
        <div className="max-w-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium rounded-2xl rounded-tr-sm px-4 py-3 shadow-md shadow-emerald-500/10 space-y-1">
          <div className="flex items-center justify-between text-[10px] text-emerald-100 font-mono gap-4 mb-0.5 font-semibold">
            <span className="flex items-center gap-1">
              <User className="w-3 h-3" /> You
            </span>
            <span>{message.timestamp}</span>
          </div>
          <p className="text-[13px] leading-relaxed whitespace-pre-wrap font-normal text-white">{message.content}</p>
        </div>
      </div>
    );
  }

  // Agent message — Clean, flowing ChatGPT-style response in Graphite & Mint
  const responseText = message.decision || message.content;

  return (
    <div className="flex justify-start my-4 font-sans text-xs">
      <div className="w-full bg-[#17191c] border border-[#282c34] rounded-2xl p-5 space-y-4 shadow-xl">
        
        {/* Agent Header */}
        <div className="flex items-center justify-between border-b border-[#282c34] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-emerald-950/80 border border-emerald-800/80 flex items-center justify-center text-emerald-400 shadow-xs">
              <Compass className="w-3.5 h-3.5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-100 text-xs">ParcelPilot AI</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#1e2126] border border-[#282c34] text-emerald-400 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" /> Gemini 3.6 Flash
              </span>
            </div>
          </div>
          <span className="text-[10px] font-mono text-zinc-500">{message.timestamp}</span>
        </div>

        {/* Optional Collapsible Tool Activity Strip */}
        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="border border-[#282c34] rounded-xl overflow-hidden bg-[#131518]">
            <button
              onClick={() => setShowTools(!showTools)}
              className="w-full flex items-center justify-between px-3.5 py-2 hover:bg-[#1e2126] transition-colors text-left font-mono text-[11px] text-zinc-400"
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-xs shadow-emerald-400/50" />
                <span>Tool Execution ({message.toolCalls.length} steps completed)</span>
              </div>
              <div className="flex items-center gap-1 text-zinc-500 text-[10px]">
                <span>{showTools ? 'Hide' : 'Inspect'}</span>
                {showTools ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>
            {showTools && (
              <div className="p-3 border-t border-[#282c34] bg-[#111214]">
                <ToolCallGroup toolCalls={message.toolCalls} />
              </div>
            )}
          </div>
        )}

        {/* Source Conflict Alert */}
        {message.sourceConflict && (
          <SourceConflictAlert conflict={message.sourceConflict} />
        )}

        {/* Direct Natural Markdown Content Body */}
        <div className="pt-1 text-zinc-200">
          <MarkdownRenderer content={responseText} />
        </div>

        {/* Interactive Evidence Pills Footer */}
        {message.evidence && message.evidence.length > 0 && (
          <div className="pt-3 border-t border-[#282c34] space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
              Retrieved Policy & Agreement Sources ({message.evidence.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {message.evidence.map((src) => (
                <button
                  key={src.id}
                  onClick={() => onSelectEvidence?.(src)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1e2126] hover:bg-[#23272e] border border-[#282c34] hover:border-emerald-500/50 text-[11px] text-zinc-300 font-mono transition-all text-left group shadow-xs"
                >
                  <FileText className="w-3 h-3 text-emerald-400 group-hover:scale-110 transition-transform" />
                  <span className="truncate max-w-[240px]">{src.title}</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#111214] group-hover:bg-[#17191c] text-emerald-400/90 border border-[#282c34]">
                    {src.section || src.docId}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Recommended Action Card */}
        {message.recommendedAction && (
          <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-800/50 space-y-2.5 mt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold text-emerald-300 text-xs">Recommended Operational Action</span>
              </div>
              <span
                className={clsx(
                  'text-[10px] font-mono px-2 py-0.5 rounded-md border capitalize font-medium',
                  message.recommendedAction.status === 'executed'
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                    : 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
                )}
              >
                {message.recommendedAction.status.replace('_', ' ')}
              </span>
            </div>

            <h4 className="text-xs font-semibold text-zinc-100">{message.recommendedAction.title}</h4>
            <p className="text-[11px] text-zinc-300 leading-relaxed">{message.recommendedAction.reason}</p>

            <div className="pt-2.5 flex items-center justify-between border-t border-emerald-900/40">
              <span className="text-[10px] font-mono text-emerald-400">{message.recommendedAction.estimatedImpact}</span>
              {message.recommendedAction.status !== 'executed' && onOpenActionModal && (
                <button
                  onClick={() => onOpenActionModal(message.recommendedAction!)}
                  className="py-1.5 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-[11px] flex items-center gap-1.5 transition-all shadow-xs shadow-emerald-500/20"
                >
                  <span>Review & Confirm Action</span>
                  <ArrowRight className="w-3.5 h-3.5 font-bold" />
                </button>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
