'use client';

import React, { useState } from 'react';
import { WorkspaceProvider } from '@/lib/context/WorkspaceContext';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { CommandPalette } from './CommandPalette';

interface AppShellContentProps {
  children: React.ReactNode;
}

const AppShellContent: React.FC<AppShellContentProps> = ({ children }) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#111214] text-zinc-100 font-sans antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Right Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#111214]">
        {/* Top Header */}
        <Topbar onOpenSearch={() => setIsSearchOpen(true)} />

        {/* Dynamic Route Content */}
        <main className="flex-1 min-h-0 overflow-hidden relative">
          {children}
        </main>
      </div>

      {/* Cmd+K Global Search Command Palette */}
      <CommandPalette isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </div>
  );
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <WorkspaceProvider>
      <AppShellContent>{children}</AppShellContent>
    </WorkspaceProvider>
  );
};
