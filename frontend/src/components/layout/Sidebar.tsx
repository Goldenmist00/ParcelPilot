'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Compass,
  Ticket,
  Package,
  Users,
  AlertTriangle,
  Settings,
  Plus,
  ChevronDown,
  Building2,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  LogOut,
  User,
  Sliders,
  Check
} from 'lucide-react';
import { useWorkspace, EnterpriseWorkspace } from '@/lib/context/WorkspaceContext';
import { apiService } from '@/lib/services/api';
import { Investigation } from '@/lib/types';
import { Tooltip } from '../common/Tooltip';
import { clsx } from 'clsx';

function SidebarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    sidebarOpen,
    sidebarWidth,
    toggleSidebar,
    setSidebarWidth,
    activeWorkspace,
    allWorkspaces,
    setActiveWorkspace
  } = useWorkspace();

  const [isDragging, setIsDragging] = useState(false);
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [historySearch, setHistorySearch] = useState('');
  const [selectedInvId, setSelectedInvId] = useState<string | null>(null);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);

  // Fetch investigations for sidebar history
  useEffect(() => {
    const loadInvs = async () => {
      const invs = await apiService.getInvestigations();
      setInvestigations(invs);
      const queryId = searchParams.get('id');
      if (queryId) {
        setSelectedInvId(queryId);
      } else if (invs.length > 0) {
        setSelectedInvId(invs[0].id);
      }
    };
    loadInvs();
  }, [searchParams]);

  const navItems = [
    { name: 'Support', href: '/support', icon: Compass, badge: null, shortcut: '⌘B' },
    { name: 'Tickets', href: '/tickets', icon: Ticket, badge: '2 Risk', shortcut: '' },
    { name: 'Orders', href: '/orders', icon: Package, badge: null, shortcut: '' },
    { name: 'Customers', href: '/customers', icon: Users, badge: null, shortcut: '' },
    { name: 'Issues', href: '/issues', icon: AlertTriangle, badge: '3 Active', shortcut: '' },
    { name: 'Settings', href: '/settings', icon: Settings, badge: null, shortcut: '' }
  ];

  const handleNewInvestigation = () => {
    router.push('/support?new=true');
  };

  const handleSelectInvestigation = (invId: string) => {
    setSelectedInvId(invId);
    router.push(`/support?id=${invId}`);
  };

  const filteredInvestigations = investigations.filter((inv) => {
    const matchesSearch =
      inv.title.toLowerCase().includes(historySearch.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(historySearch.toLowerCase()) ||
      inv.id.toLowerCase().includes(historySearch.toLowerCase());

    const isForActiveWorkspace =
      inv.customerId === activeWorkspace.accountId ||
      inv.customerId === activeWorkspace.customerId ||
      inv.customerName?.toLowerCase().includes(activeWorkspace.shortName.toLowerCase());

    return historySearch ? matchesSearch : (matchesSearch && isForActiveWorkspace);
  });

  // Drag-to-resize handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);

    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      setSidebarWidth(startWidth + deltaX);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleDoubleClickReset = () => {
    setSidebarWidth(260);
  };

  return (
    <aside
      style={{ width: sidebarOpen ? `${sidebarWidth}px` : '60px' }}
      className={clsx(
        'shrink-0 bg-[#111214] border-r border-[#282c34] flex flex-col h-screen select-none font-sans text-xs relative transition-all duration-150 ease-out z-30',
        isDragging && 'transition-none select-none'
      )}
    >
      {/* Top Header & Brand */}
      <div className="h-12 px-3 border-b border-[#282c34] flex items-center justify-between shrink-0">
        {sidebarOpen ? (
          <>
            <Link href="/support" className="flex items-center gap-2.5 group min-w-0">
              <div className="w-7 h-7 rounded bg-[#17191c] border border-[#282c34] flex items-center justify-center text-emerald-400 group-hover:border-emerald-500/50 transition-colors shrink-0 shadow-xs">
                <Compass className="w-4 h-4" />
              </div>
              <div className="flex flex-col truncate">
                <span className="font-semibold tracking-tight text-zinc-100 text-sm">
                  ParcelPilot <span className="text-emerald-400 font-mono text-xs">AI</span>
                </span>
              </div>
            </Link>
            <Tooltip content="Collapse Sidebar" shortcut="⌘B" side="right">
              <button
                onClick={toggleSidebar}
                className="p-1 rounded hover:bg-[#17191c] text-zinc-400 hover:text-emerald-400 transition-colors shrink-0"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </Tooltip>
          </>
        ) : (
          <Tooltip content="Expand Sidebar" shortcut="⌘B" side="right" className="mx-auto">
            <button
              onClick={toggleSidebar}
              className="p-1.5 rounded hover:bg-[#17191c] text-zinc-400 hover:text-emerald-400 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4 text-emerald-400" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Workspace Selector (Expanded only) */}
      {sidebarOpen && (
        <div className="p-2 border-b border-[#282c34] relative">
          <button
            onClick={() => setIsWorkspaceMenuOpen(!isWorkspaceMenuOpen)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#17191c] border border-[#282c34] hover:border-emerald-500/40 text-zinc-200 transition-all text-left group shadow-xs"
          >
            <div className="flex items-center gap-2 truncate min-w-0">
              <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <div className="flex flex-col min-w-0 truncate">
                <span className="truncate font-semibold text-[11px] text-zinc-100">{activeWorkspace.name}</span>
                <span className="text-[9px] font-mono text-zinc-500 truncate">{activeWorkspace.accountId}</span>
              </div>
            </div>
            <ChevronDown className={clsx('w-3.5 h-3.5 text-zinc-500 shrink-0 transition-transform duration-150', isWorkspaceMenuOpen && 'rotate-180 text-emerald-400')} />
          </button>

          {/* Workspace Dropdown Popover */}
          {isWorkspaceMenuOpen && (
            <div className="absolute top-full left-2 right-2 mt-1 bg-[#17191c] border border-[#282c34] rounded-xl shadow-2xl z-50 p-1 space-y-1 animate-in fade-in zoom-in-95 duration-100 font-sans">
              <div className="px-2 py-1 text-[10px] font-mono text-zinc-500 uppercase tracking-wider border-b border-[#282c34] flex items-center justify-between">
                <span>Select Enterprise Tenant</span>
                <span className="text-emerald-400 font-semibold">{allWorkspaces.length} active</span>
              </div>

              {allWorkspaces.map((ws: EnterpriseWorkspace) => {
                const isActive = ws.id === activeWorkspace.id;
                return (
                  <button
                    key={ws.id}
                    onClick={() => {
                      setActiveWorkspace(ws);
                      setIsWorkspaceMenuOpen(false);

                      // Switch to corresponding tenant investigation or open new workspace
                      const matchingInv = investigations.find((i) =>
                        i.customerId === ws.accountId ||
                        i.customerId === ws.customerId ||
                        i.customerName?.toLowerCase().includes(ws.shortName.toLowerCase())
                      );

                      if (matchingInv) {
                        setSelectedInvId(matchingInv.id);
                        router.push(`/support?id=${matchingInv.id}`);
                      } else {
                        setSelectedInvId(null);
                        router.push('/support?new=true');
                      }
                    }}
                    className={clsx(
                      'w-full flex items-center justify-between p-2 rounded-lg text-left transition-all text-xs group',
                      isActive ? 'bg-[#1e2126] text-zinc-100 border border-emerald-500/30' : 'hover:bg-[#1e2126]/60 text-zinc-300'
                    )}
                  >
                    <div className="flex items-center gap-2 truncate min-w-0">
                      <div className={clsx('w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0', ws.badgeColor)}>
                        {ws.shortName[0]}
                      </div>
                      <div className="flex flex-col min-w-0 truncate">
                        <span className="font-medium text-[11px] truncate group-hover:text-zinc-100">{ws.name}</span>
                        <span className="text-[9px] font-mono text-zinc-500 truncate">{ws.accountId} • {ws.tier}</span>
                      </div>
                    </div>
                    {isActive && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Primary Action Button (+ New Investigation) */}
      <div className={clsx('p-2 border-b border-[#282c34]', !sidebarOpen && 'flex justify-center')}>
        {sidebarOpen ? (
          <button
            onClick={handleNewInvestigation}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold py-1.5 px-3 rounded shadow-xs shadow-emerald-500/20 transition-all text-xs"
          >
            <Plus className="w-4 h-4 font-bold" />
            <span>New Investigation</span>
          </button>
        ) : (
          <Tooltip content="New Investigation" side="right">
            <button
              onClick={handleNewInvestigation}
              className="w-9 h-9 rounded bg-emerald-500 hover:bg-emerald-400 text-black flex items-center justify-center transition-all shadow-xs shadow-emerald-500/20"
            >
              <Plus className="w-5 h-5 font-bold" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Scrollable Core Body */}
      <div className="flex-1 overflow-y-auto p-2 space-y-4">
        {/* NAVIGATION SECTION */}
        <div className="space-y-0.5">
          {sidebarOpen && (
            <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Navigation
            </div>
          )}

          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/support' && pathname.startsWith(item.href));
            const Icon = item.icon;

            if (!sidebarOpen) {
              return (
                <Tooltip key={item.name} content={item.name} shortcut={item.shortcut} side="right" className="w-full justify-center">
                  <Link
                    href={item.href}
                    className={clsx(
                      'w-9 h-9 rounded flex items-center justify-center transition-all my-0.5',
                      isActive
                        ? 'bg-[#17191c] text-emerald-400 border border-emerald-500/50 shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-[#17191c]/60'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </Link>
                </Tooltip>
              );
            }

            return (
              <Link
                key={item.name}
                href={item.href}
                className={clsx(
                  'flex items-center justify-between px-2.5 py-1.5 rounded transition-all group font-medium text-xs',
                  isActive
                    ? 'bg-[#17191c] text-emerald-300 border-l-2 border-emerald-500 font-semibold shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-[#17191c]/60'
                )}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Icon className={clsx('w-4 h-4 shrink-0 transition-colors', isActive ? 'text-emerald-400' : 'text-zinc-500 group-hover:text-zinc-300')} />
                  <span className="truncate">{item.name}</span>
                </div>
                {item.badge && (
                  <span
                    className={clsx(
                      'text-[10px] font-mono px-1.5 py-0.2 rounded border shrink-0',
                      item.badge.includes('Risk') || item.badge.includes('Active')
                        ? 'bg-amber-950/40 text-amber-300 border-amber-800/50'
                        : 'bg-[#17191c] text-zinc-400 border-[#282c34]'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* INVESTIGATIONS HISTORY SECTION */}
        {sidebarOpen ? (
          <div className="pt-2 border-t border-[#282c34] space-y-2">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                Investigations ({filteredInvestigations.length})
              </span>
            </div>

            {/* History Search Box */}
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-[#17191c] border border-[#282c34] text-zinc-400 shadow-xs">
              <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search investigations..."
                className="w-full bg-transparent text-zinc-200 placeholder-zinc-500 focus:outline-none text-[11px]"
              />
            </div>

            {/* Lightweight Conversation Rows */}
            <div className="space-y-1 pt-1">
              {filteredInvestigations.length === 0 ? (
                <div className="py-4 text-center text-zinc-500 font-mono text-[10px]">
                  No matching investigations
                </div>
              ) : (
                filteredInvestigations.map((inv) => {
                  const isSelected = pathname.startsWith('/support') && inv.id === selectedInvId;
                  return (
                    <button
                      key={inv.id}
                      onClick={() => handleSelectInvestigation(inv.id)}
                      className={clsx(
                        'w-full text-left p-2 rounded transition-all group flex flex-col gap-0.5 border text-xs',
                        isSelected
                          ? 'bg-[#1e2126] border-[#282c34] border-l-2 border-l-emerald-500 font-semibold shadow-xs'
                          : 'bg-transparent border-transparent hover:bg-[#17191c] hover:border-[#282c34]'
                      )}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className={clsx('truncate text-[11px]', isSelected ? 'text-emerald-300 font-semibold' : 'text-zinc-300 group-hover:text-zinc-100')}>
                          {inv.title}
                        </span>
                        {inv.unread && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-xs shadow-emerald-400/50" />
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono">
                        <span className="truncate">{inv.customerName}</span>
                        <span className="shrink-0">{inv.lastActivity}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          /* Collapsed History Icon Rail */
          <div className="pt-2 border-t border-[#282c34] flex flex-col items-center gap-1.5">
            {investigations.map((inv) => {
              const isSelected = pathname.startsWith('/support') && inv.id === selectedInvId;
              return (
                <Tooltip key={inv.id} content={`${inv.title} (${inv.customerName})`} side="right">
                  <button
                    onClick={() => handleSelectInvestigation(inv.id)}
                    className={clsx(
                      'w-8 h-8 rounded flex items-center justify-center font-mono text-[10px] transition-all relative',
                      isSelected
                        ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800 font-bold shadow-xs'
                        : 'bg-[#17191c] text-zinc-400 border border-[#282c34] hover:text-zinc-200'
                    )}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    {inv.unread && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    )}
                  </button>
                </Tooltip>
              );
            })}
          </div>
        )}
      </div>

      {/* Fixed User Profile Footer */}
      <div className="p-2 border-t border-[#282c34] bg-[#111214] relative shrink-0">
        {/* User Popup Menu */}
        {isUserMenuOpen && (
          <div className="absolute bottom-full left-2 right-2 mb-2 bg-[#17191c] border border-[#282c34] rounded-lg p-1.5 shadow-2xl text-xs font-sans space-y-0.5 animate-in fade-in zoom-in-95 duration-100 z-50">
            <button
              onClick={() => {
                setIsUserMenuOpen(false);
                router.push('/settings');
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-[#1e2126] text-zinc-300 hover:text-zinc-100 text-left"
            >
              <User className="w-3.5 h-3.5 text-zinc-400" />
              <span>Profile & Settings</span>
            </button>
            <button
              onClick={() => {
                setIsUserMenuOpen(false);
                router.push('/settings');
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-[#1e2126] text-zinc-300 hover:text-zinc-100 text-left"
            >
              <Sliders className="w-3.5 h-3.5 text-zinc-400" />
              <span>Preferences</span>
            </button>
            <div className="h-px bg-[#282c34] my-1" />
            <button
              onClick={() => setIsUserMenuOpen(false)}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-rose-950/60 text-rose-400 text-left"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        {sidebarOpen ? (
          <div
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="flex items-center gap-2.5 p-1.5 rounded hover:bg-[#17191c] transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 rounded-full bg-[#1e2126] border border-[#282c34] flex items-center justify-center text-zinc-300 shrink-0">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[11px] font-medium text-zinc-200 truncate">Alex Rivera</span>
              <span className="text-[10px] font-mono text-zinc-500 truncate">Tier 2 Support Specialist</span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          </div>
        ) : (
          <Tooltip content="Alex Rivera (Tier 2)" side="right" className="w-full justify-center">
            <div
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="w-8 h-8 rounded-full bg-[#1e2126] border border-[#282c34] flex items-center justify-center text-zinc-300 cursor-pointer hover:border-emerald-500/50 transition-colors"
            >
              <UserCheck className="w-4 h-4 text-emerald-400" />
            </div>
          </Tooltip>
        )}
      </div>

      {/* Drag-to-Resize Handle */}
      {sidebarOpen && (
        <div
          onMouseDown={handleMouseDown}
          onDoubleClick={handleDoubleClickReset}
          className={clsx(
            'absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-amber-500/50 transition-colors z-20',
            isDragging && 'bg-amber-500'
          )}
          title="Drag to resize sidebar (Double click to reset)"
        />
      )}
    </aside>
  );
}

export const Sidebar: React.FC = () => {
  return (
    <Suspense
      fallback={
        <aside className="w-60 bg-zinc-950 border-r border-zinc-800 flex flex-col h-screen shrink-0" />
      }
    >
      <SidebarContent />
    </Suspense>
  );
};
