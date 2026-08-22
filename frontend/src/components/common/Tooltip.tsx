'use client';

import React, { useState } from 'react';
import { clsx } from 'clsx';

interface TooltipProps {
  content: string;
  shortcut?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  children: React.ReactNode;
  className?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  shortcut,
  side = 'right',
  children,
  className
}) => {
  const [isVisible, setIsVisible] = useState(false);

  const getPositionClasses = () => {
    switch (side) {
      case 'top':
        return 'bottom-full mb-1.5 left-1/2 -translate-x-1/2';
      case 'right':
        return 'left-full ml-2 top-1/2 -translate-y-1/2';
      case 'bottom':
        return 'top-full mt-1.5 left-1/2 -translate-x-1/2';
      case 'left':
        return 'right-full mr-2 top-1/2 -translate-y-1/2';
      default:
        return 'left-full ml-2 top-1/2 -translate-y-1/2';
    }
  };

  return (
    <div
      className={clsx('relative inline-flex items-center', className)}
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div
          className={clsx(
            'absolute z-50 px-2 py-1 bg-zinc-900 text-zinc-100 text-[10px] font-sans font-medium rounded border border-zinc-700/80 shadow-xl whitespace-nowrap pointer-events-none flex items-center gap-1.5 animate-in fade-in zoom-in-95 duration-100',
            getPositionClasses()
          )}
        >
          <span>{content}</span>
          {shortcut && (
            <kbd className="px-1 py-0.2 bg-zinc-800 text-zinc-400 font-mono text-[9px] rounded border border-zinc-700">
              {shortcut}
            </kbd>
          )}
        </div>
      )}
    </div>
  );
};
