'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  if (!content) return null;

  return (
    <div className="text-zinc-200 text-[13px] leading-relaxed space-y-3 font-sans break-words selection:bg-emerald-500/30">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1 className="text-base font-bold text-zinc-100 mt-4 mb-2 tracking-tight border-b border-zinc-800 pb-1" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="text-sm font-semibold text-zinc-100 mt-3 mb-1.5 tracking-tight flex items-center gap-1.5" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-[13px] font-semibold text-emerald-400 mt-2.5 mb-1" {...props} />
          ),
          h4: ({ node, ...props }) => (
            <h4 className="text-xs font-semibold text-zinc-300 mt-2 mb-1" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="text-zinc-300 leading-relaxed my-1.5" {...props} />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-semibold text-zinc-100" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc list-outside ml-4 space-y-1 my-2 text-zinc-300" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal list-outside ml-4 space-y-1.5 my-2 text-zinc-300 font-normal" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="leading-relaxed pl-0.5" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-2 border-emerald-500/60 bg-zinc-900/60 pl-3 py-1.5 my-2 text-zinc-300 text-xs rounded-r" {...props} />
          ),
          code: ({ node, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match && !String(children).includes('\n');
            return isInline ? (
              <code className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-emerald-300 font-mono text-[11px]" {...props}>
                {children}
              </code>
            ) : (
              <div className="my-2 rounded-lg bg-zinc-900 border border-zinc-800 p-3 overflow-x-auto">
                <code className="font-mono text-xs text-zinc-200 block" {...props}>
                  {children}
                </code>
              </div>
            );
          },
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-3 rounded-lg border border-zinc-800">
              <table className="min-w-full divide-y divide-zinc-800 text-left text-xs" {...props} />
            </div>
          ),
          th: ({ node, ...props }) => (
            <th className="bg-zinc-900 px-3 py-2 font-semibold text-zinc-200 border-b border-zinc-800 font-mono text-[11px]" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="px-3 py-2 text-zinc-300 border-b border-zinc-800/60" {...props} />
          )
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
