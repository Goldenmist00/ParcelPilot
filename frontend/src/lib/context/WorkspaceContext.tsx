'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

interface PreFocusState {
  sidebarOpen: boolean;
  evidencePanelOpen: boolean;
}

interface WorkspaceContextType {
  sidebarOpen: boolean;
  sidebarWidth: number;
  evidencePanelOpen: boolean;
  evidencePanelWidth: number;
  focusMode: boolean;
  evidenceSections: Record<string, boolean>;

  toggleSidebar: () => void;
  toggleEvidencePanel: () => void;
  toggleFocusMode: () => void;
  setSidebarWidth: (w: number) => void;
  setEvidencePanelWidth: (w: number) => void;
  toggleEvidenceSection: (sectionKey: string) => void;
}

const STORAGE_KEY = 'parcelpilot_workspace_config_v3';

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidthState] = useState(260);

  const [evidencePanelOpen, setEvidencePanelOpen] = useState(true);
  const [evidencePanelWidth, setEvidencePanelWidthState] = useState(320);

  const [focusMode, setFocusModeState] = useState(false);
  const [preFocusState, setPreFocusState] = useState<PreFocusState | null>(null);

  const [evidenceSections, setEvidenceSections] = useState<Record<string, boolean>>({
    customer: true,
    order: true,
    ticket: true,
    sources: true,
    policy: true
  });

  // Load layout from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.sidebarOpen === 'boolean') setSidebarOpen(parsed.sidebarOpen);
        if (typeof parsed.sidebarWidth === 'number') setSidebarWidthState(parsed.sidebarWidth);

        if (typeof parsed.evidencePanelOpen === 'boolean') setEvidencePanelOpen(parsed.evidencePanelOpen);
        if (typeof parsed.evidencePanelWidth === 'number') setEvidencePanelWidthState(parsed.evidencePanelWidth);

        if (typeof parsed.focusMode === 'boolean') setFocusModeState(parsed.focusMode);
        if (parsed.evidenceSections) setEvidenceSections(parsed.evidenceSections);
      }
    } catch (e) {
      console.warn('Could not load workspace layout config', e);
    }
  }, []);

  // Save layout config to localStorage
  useEffect(() => {
    try {
      const config = {
        sidebarOpen,
        sidebarWidth,
        evidencePanelOpen,
        evidencePanelWidth,
        focusMode,
        evidenceSections
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch (e) {
      console.warn('Could not save workspace layout config', e);
    }
  }, [
    sidebarOpen,
    sidebarWidth,
    evidencePanelOpen,
    evidencePanelWidth,
    focusMode,
    evidenceSections
  ]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;

      // ⌘/Ctrl + B -> Toggle Unified Sidebar
      if (isCmdOrCtrl && !e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      }

      // ⌘/Ctrl + . -> Toggle Evidence Panel
      if (isCmdOrCtrl && e.key === '.') {
        e.preventDefault();
        toggleEvidencePanel();
      }

      // ⌘/Ctrl + Shift + F -> Toggle Focus Mode
      if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFocusMode();
      }

      // Escape -> Exit Focus Mode
      if (e.key === 'Escape' && focusMode) {
        toggleFocusMode();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen, evidencePanelOpen, focusMode, preFocusState]);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const toggleEvidencePanel = () => setEvidencePanelOpen((prev) => !prev);

  const toggleFocusMode = () => {
    if (!focusMode) {
      setPreFocusState({
        sidebarOpen,
        evidencePanelOpen
      });
      setSidebarOpen(false);
      setEvidencePanelOpen(false);
      setFocusModeState(true);
    } else {
      if (preFocusState) {
        setSidebarOpen(preFocusState.sidebarOpen);
        setEvidencePanelOpen(preFocusState.evidencePanelOpen);
      } else {
        setSidebarOpen(true);
        setEvidencePanelOpen(true);
      }
      setFocusModeState(false);
    }
  };

  const setSidebarWidth = (w: number) => {
    const clamped = Math.max(220, Math.min(340, w));
    setSidebarWidthState(clamped);
  };

  const setEvidencePanelWidth = (w: number) => {
    const clamped = Math.max(280, Math.min(420, w));
    setEvidencePanelWidthState(clamped);
  };

  const toggleEvidenceSection = (sectionKey: string) => {
    setEvidenceSections((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey]
    }));
  };

  return (
    <WorkspaceContext.Provider
      value={{
        sidebarOpen,
        sidebarWidth,
        evidencePanelOpen,
        evidencePanelWidth,
        focusMode,
        evidenceSections,
        toggleSidebar,
        toggleEvidencePanel,
        toggleFocusMode,
        setSidebarWidth,
        setEvidencePanelWidth,
        toggleEvidenceSection
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
