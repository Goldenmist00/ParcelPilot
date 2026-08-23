'use client';

import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, CheckCircle2, Loader2, X, ArrowRight } from 'lucide-react';
import { ActionPreview } from '@/lib/types';
import { clsx } from 'clsx';

interface ActionConfirmationModalProps {
  action: ActionPreview;
  onConfirm: (actionId: string) => Promise<void>;
  onCancel: () => void;
}

export const ActionConfirmationModal: React.FC<ActionConfirmationModalProps> = ({
  action,
  onConfirm,
  onCancel
}) => {
  const [isExecuting, setIsExecuting] = useState(false);

  const handleConfirm = async () => {
    setIsExecuting(true);
    await onConfirm(action.id);
    setIsExecuting(false);
  };

  const isExecuted = action.status === 'executed';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 font-sans text-xs">
      <div className="w-full max-w-md bg-[#17191c] border border-[#282c34] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 bg-[#111214] border-b border-[#282c34] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-emerald-950/80 border border-emerald-800/80 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <span className="font-semibold text-zinc-100 text-sm">Action Confirmation</span>
          </div>
          <button onClick={onCancel} className="text-zinc-500 hover:text-zinc-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          <div className="p-3 rounded bg-[#111214] border border-[#282c34] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Action Type</span>
              <span className="text-[10px] font-mono text-emerald-400 font-semibold">{action.actionType}</span>
            </div>
            <h3 className="text-xs font-semibold text-zinc-200">{action.title}</h3>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded bg-[#111214] border border-[#282c34]">
              <span className="text-[10px] text-zinc-500 font-mono block">Target Entity</span>
              <span className="font-semibold text-zinc-200 font-mono">{action.targetEntity} {action.targetId}</span>
            </div>
            <div className="p-2 rounded bg-[#111214] border border-[#282c34]">
              <span className="text-[10px] text-zinc-500 font-mono block">Priority</span>
              <span className="font-semibold text-emerald-400 font-mono">{action.priority}</span>
            </div>
            <div className="p-2 rounded bg-[#111214] border border-[#282c34]">
              <span className="text-[10px] text-zinc-500 font-mono block">Assigned Team</span>
              <span className="font-medium text-zinc-300">{action.assignedTeam}</span>
            </div>
            <div className="p-2 rounded bg-[#111214] border border-[#282c34]">
              <span className="text-[10px] text-zinc-500 font-mono block">Current Status</span>
              <span className="font-medium text-emerald-400 capitalize">{action.status.replace('_', ' ')}</span>
            </div>
          </div>

          <div className="p-2.5 rounded bg-[#111214] border border-[#282c34] text-[11px] space-y-1">
            <span className="text-[10px] font-mono text-zinc-500 uppercase">Reason</span>
            <p className="text-zinc-300">{action.reason}</p>
          </div>

          <div className="p-2.5 rounded bg-emerald-950/30 border border-emerald-800/60 text-[11px] text-emerald-300 space-y-1">
            <span className="text-[10px] font-mono uppercase font-semibold">Estimated Impact</span>
            <p>{action.estimatedImpact}</p>
          </div>

          {!isExecuted && (
            <div className="p-2 rounded bg-[#111214] border border-emerald-900/40 text-[10px] text-emerald-300/90 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>This action has been prepared by the agent but has not been executed yet. User confirmation is required.</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-3 bg-[#111214] border-t border-[#282c34] flex items-center justify-end gap-2">
          {isExecuted ? (
            <div className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded bg-emerald-950/60 border border-emerald-800 text-emerald-300 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Action Successfully Executed</span>
            </div>
          ) : (
            <>
              <button
                onClick={onCancel}
                disabled={isExecuting}
                className="py-1.5 px-3 rounded bg-[#1e2126] hover:bg-[#23272e] text-zinc-300 font-medium transition-colors border border-[#282c34]"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={isExecuting}
                className="py-1.5 px-3 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-semibold flex items-center gap-1.5 transition-all shadow-xs shadow-emerald-500/20"
              >
                {isExecuting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                    <span>Executing...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm & Execute Action</span>
                    <ArrowRight className="w-3.5 h-3.5 font-bold" />
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
