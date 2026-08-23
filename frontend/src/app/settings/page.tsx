'use client';

import React, { useState } from 'react';
import { Settings, User, Building2, Bell, Shield, Bot, Save, Check } from 'lucide-react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'workspace' | 'notifications' | 'ai'>('ai');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-[#111214] overflow-hidden font-sans text-xs select-none">
      {/* Header */}
      <div className="p-4 border-b border-[#282c34] bg-[#111214] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-emerald-400" />
          <h1 className="text-base font-semibold text-zinc-100 tracking-tight">System & AI Settings</h1>
        </div>
        <button
          onClick={handleSave}
          className="py-1.5 px-3 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-semibold flex items-center gap-1.5 transition-all text-xs shadow-xs shadow-emerald-500/20"
        >
          {saved ? <Check className="w-3.5 h-3.5 font-bold" /> : <Save className="w-3.5 h-3.5" />}
          <span>{saved ? 'Settings Saved' : 'Save Changes'}</span>
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Tabs */}
        <div className="w-48 bg-[#111214] border-r border-[#282c34] p-2 space-y-1">
          <button
            onClick={() => setActiveTab('ai')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded text-left transition-all ${
              activeTab === 'ai' ? 'bg-[#17191c] text-emerald-300 font-semibold border-l-2 border-emerald-500 shadow-xs' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Bot className="w-4 h-4 text-emerald-400" />
            <span>AI Preferences</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded text-left transition-all ${
              activeTab === 'profile' ? 'bg-[#17191c] text-emerald-300 font-semibold border-l-2 border-emerald-500 shadow-xs' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <User className="w-4 h-4 text-zinc-400" />
            <span>Profile</span>
          </button>

          <button
            onClick={() => setActiveTab('workspace')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded text-left transition-all ${
              activeTab === 'workspace' ? 'bg-[#17191c] text-emerald-300 font-semibold border-l-2 border-emerald-500 shadow-xs' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Building2 className="w-4 h-4 text-zinc-400" />
            <span>Workspace</span>
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded text-left transition-all ${
              activeTab === 'notifications' ? 'bg-[#17191c] text-emerald-300 font-semibold border-l-2 border-emerald-500 shadow-xs' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Bell className="w-4 h-4 text-zinc-400" />
            <span>Notifications</span>
          </button>
        </div>

        {/* Tab Content Panel */}
        <div className="flex-1 p-6 overflow-y-auto max-w-2xl space-y-6">
          {activeTab === 'ai' && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-zinc-100 border-b border-[#282c34] pb-2">
                Agent Tools & Confidence Thresholds
              </h2>

              <div className="p-4 rounded-lg bg-[#17191c] border border-[#282c34] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-zinc-200 block text-xs">Human-in-the-Loop Confirmation</span>
                    <span className="text-[11px] text-zinc-400">Require explicit agent operator approval before executing state-changing actions.</span>
                  </div>
                  <input type="checkbox" defaultChecked className="accent-emerald-500 w-4 h-4" />
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#17191c] border border-[#282c34] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-zinc-200 block text-xs">Document Vector Search Top-K</span>
                    <span className="text-[11px] text-zinc-400">Number of policy section excerpts retrieved per RAG query.</span>
                  </div>
                  <span className="font-mono font-semibold text-emerald-400">3 Excerpts</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-zinc-100 border-b border-[#282c34] pb-2">
                User Profile Information
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Full Name</label>
                  <input
                    type="text"
                    defaultValue="Alex Rivera"
                    className="w-full p-2 rounded bg-[#17191c] border border-[#282c34] text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Role Title</label>
                  <input
                    type="text"
                    defaultValue="Tier 2 Support Specialist"
                    className="w-full p-2 rounded bg-[#17191c] border border-[#282c34] text-zinc-200 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'workspace' && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-zinc-100 border-b border-[#282c34] pb-2">
                Workspace & Operations Setup
              </h2>
              <div className="p-4 rounded-lg bg-[#17191c] border border-[#282c34] space-y-2">
                <span className="font-semibold text-zinc-200 block text-xs">Default Workspace</span>
                <span className="text-zinc-400 font-mono text-xs">Northstar Operations (ACC-NORTHSTAR-001)</span>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-zinc-100 border-b border-[#282c34] pb-2">
                SLA & Carrier Alerts
              </h2>
              <div className="p-4 rounded-lg bg-[#17191c] border border-[#282c34] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-200 text-xs">High-Severity SLA Risk Alerts</span>
                  <input type="checkbox" defaultChecked className="accent-emerald-500 w-4 h-4" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
