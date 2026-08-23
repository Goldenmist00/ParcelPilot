'use client';

import React from 'react';
import { X, FileText, ShieldAlert, Sparkles, Copy, Check } from 'lucide-react';
import { Source } from '@/lib/types';
import { clsx } from 'clsx';

interface EvidenceViewerModalProps {
  evidence: Source | null;
  onClose: () => void;
}

export const EvidenceViewerModal: React.FC<EvidenceViewerModalProps> = ({ evidence, onClose }) => {
  const [copied, setCopied] = React.useState(false);

  if (!evidence) return null;

  const handleCopy = () => {
    if (evidence.text) {
      navigator.clipboard.writeText(evidence.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getRankBadge = (rank?: number) => {
    if (rank === 0) return { label: 'Authority Rank 0 (Highest - Customer Agreement)', color: 'bg-emerald-950/80 text-emerald-300 border-emerald-800' };
    if (rank === 1) return { label: 'Authority Rank 1 (Operational SOP)', color: 'bg-[#1e2126] text-emerald-200 border-[#282c34]' };
    if (rank === 2) return { label: 'Authority Rank 2 (Support Policy v3)', color: 'bg-[#17191c] text-zinc-300 border-[#282c34]' };
    if (rank === 3) return { label: 'Authority Rank 3 (Product Guide)', color: 'bg-[#131518] text-zinc-400 border-[#282c34]' };
    return { label: `Authority Rank ${rank ?? 'N/A'} (Deprecated)`, color: 'bg-rose-950 text-rose-300 border-rose-800' };
  };

  const rankInfo = getRankBadge(evidence.authorityRank);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150 font-sans text-xs">
      <div className="w-full max-w-2xl bg-[#17191c] border border-[#282c34] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="px-4 py-3 bg-[#111214] border-b border-[#282c34] flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-emerald-950/80 border border-emerald-800/80 flex items-center justify-center text-emerald-400 shrink-0">
              <FileText className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-zinc-100 text-sm truncate">{evidence.title}</h3>
              <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
                <span className="text-emerald-400/90">{evidence.docId || evidence.id}</span>
                {evidence.section && <span>• {evidence.section}</span>}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#1e2126] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metadata Badges Bar */}
        <div className="px-4 py-2.5 bg-[#131518] border-b border-[#282c34] flex flex-wrap items-center gap-2 text-[10px] font-mono">
          <span className={clsx('px-2 py-0.5 rounded border', rankInfo.color)}>
            {rankInfo.label}
          </span>
          {evidence.relevanceScore !== undefined && (
            <span className="px-2 py-0.5 rounded bg-[#111214] border border-[#282c34] text-emerald-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Similarity: {Math.round(evidence.relevanceScore * 100)}%</span>
            </span>
          )}
          {evidence.deprecated && (
            <span className="px-2 py-0.5 rounded bg-rose-950 border border-rose-800 text-rose-300 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>DEPRECATED SOURCE</span>
            </span>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 font-mono text-[11px] leading-relaxed text-zinc-300">
          <div className="bg-[#111214] rounded-lg p-3.5 border border-[#282c34] whitespace-pre-wrap select-text">
            {evidence.text || (
              <span className="text-zinc-500 italic">
                {evidence.excerpt || 'Retrieved document segment from Supabase pgvector.'}
              </span>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-2.5 bg-[#111214] border-t border-[#282c34] flex items-center justify-between text-[11px]">
          <span className="text-zinc-500 font-mono text-[10px]">Indexed via Supabase pgvector (3072-dim embeddings)</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-2.5 py-1 rounded bg-[#1e2126] hover:bg-[#23272e] border border-[#282c34] text-zinc-200 flex items-center gap-1.5 transition-colors text-[11px]"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy Text'}</span>
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-[11px] transition-colors"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
