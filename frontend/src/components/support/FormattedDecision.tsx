'use client';

import React from 'react';
import { ShieldCheck, AlertCircle, FileText, ArrowRight } from 'lucide-react';

interface FormattedDecisionProps {
  content: string;
}

export const FormattedDecision: React.FC<FormattedDecisionProps> = ({ content }) => {
  if (!content) return null;

  // Split content into major sections if structured headings exist
  const sections = parseSections(content);

  return (
    <div className="space-y-3 font-sans text-xs">
      {sections.map((sec, idx) => (
        <div
          key={idx}
          className="p-3 rounded-lg bg-zinc-900/90 border border-zinc-800/80 space-y-1.5 transition-all"
        >
          {sec.title && (
            <div className="flex items-center gap-1.5 pb-1 border-b border-zinc-800/60">
              {getSectionIcon(sec.title)}
              <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-200">
                {sec.title}
              </span>
            </div>
          )}
          <div className="text-zinc-300 leading-relaxed space-y-1.5 font-sans">
            {sec.lines.map((line, lIdx) => (
              <div key={lIdx}>{renderLine(line)}</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

function getSectionIcon(title: string) {
  const t = title.toLowerCase();
  if (t.includes('decision') || t.includes('summary')) {
    return <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
  }
  if (t.includes('root cause') || t.includes('operational')) {
    return <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
  }
  if (t.includes('policy') || t.includes('hierarchy')) {
    return <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
  }
  return <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
}

interface ParsedSection {
  title?: string;
  lines: string[];
}

function parseSections(raw: string): ParsedSection[] {
  const lines = raw.split(/\r?\n/);
  const sections: ParsedSection[] = [];
  let currentSection: ParsedSection = { lines: [] };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Check for section headers like **Decision / Summary**, **Root Cause / Operational Context**, etc.
    const headerMatch = trimmed.match(/^\*\*([^*:]+?)(?:\s*\/\s*([^*:]+?))?\*\*:?\s*(.*)$/);
    if (headerMatch && !trimmed.startsWith('**Decision:**') && (
      trimmed.toLowerCase().includes('decision') ||
      trimmed.toLowerCase().includes('root cause') ||
      trimmed.toLowerCase().includes('policy') ||
      trimmed.toLowerCase().includes('recommended') ||
      trimmed.toLowerCase().includes('summary')
    )) {
      if (currentSection.lines.length > 0 || currentSection.title) {
        sections.push(currentSection);
      }
      currentSection = {
        title: headerMatch[1] + (headerMatch[2] ? ` / ${headerMatch[2]}` : ''),
        lines: headerMatch[3] ? [headerMatch[3]] : []
      };
    } else {
      currentSection.lines.push(trimmed);
    }
  }

  if (currentSection.lines.length > 0 || currentSection.title) {
    sections.push(currentSection);
  }

  return sections.length > 0 ? sections : [{ lines: [raw] }];
}

function renderLine(line: string) {
  // Handle numbered lists e.g. "1. Ensuring immediate..."
  const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
  if (numMatch) {
    return (
      <div className="flex items-start gap-2 pl-1 py-0.5">
        <span className="font-mono text-emerald-400 font-semibold shrink-0">{numMatch[1]}.</span>
        <span className="flex-1">{formatInline(numMatch[2])}</span>
      </div>
    );
  }

  // Handle bullet lists e.g. "* Do not cancel..." or "- ..." or "● ..."
  const bulletMatch = line.match(/^([*\-●])\s+(.*)$/);
  if (bulletMatch) {
    return (
      <div className="flex items-start gap-2 pl-1 py-0.5">
        <span className="text-emerald-400 shrink-0 mt-0.5">•</span>
        <span className="flex-1">{formatInline(bulletMatch[2])}</span>
      </div>
    );
  }

  return <p className="leading-relaxed">{formatInline(line)}</p>;
}

function formatInline(text: string): React.ReactNode[] {
  // Parse inline bold **bold**
  const parts = text.split(/(\*\*[^*]+?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const boldText = part.slice(2, -2);
      return (
        <strong key={i} className="text-zinc-100 font-semibold">
          {boldText}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}
