"use client";

import React from "react";
import {
  Activity,
  BookOpen,
  Bot,
  Command,
  Flame,
  LayoutDashboard,
  Moon,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import { STARTUP_PRESETS, type FounderProfileInput } from "@/lib/validation";
import type { WorkspaceSection } from "./CommandPalette";

interface CommandSidebarProps {
  activeSection: WorkspaceSection;
  activeStartupName: string;
  guardrailCount: number;
  mobileMenuOpen: boolean;
  theme: "dark" | "light";
  onSelectSection: (section: WorkspaceSection) => void;
  onSelectPreset: (preset: FounderProfileInput) => void;
  onOpenPalette: () => void;
  onOpenRules: () => void;
  onToggleTheme: () => void;
  onGoLanding: () => void;
  onCloseMobile: () => void;
}

/**
 * Left Command Center navigation sidebar with WAI-ARIA vertical tablist keyboard support.
 */
export function CommandSidebar({
  activeSection,
  activeStartupName,
  guardrailCount,
  mobileMenuOpen,
  theme,
  onSelectSection,
  onSelectPreset,
  onOpenPalette,
  onOpenRules,
  onToggleTheme,
  onGoLanding,
  onCloseMobile,
}: CommandSidebarProps) {
  const sidebarItems: Array<{
    id: WorkspaceSection;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "intelligence",
      label: "AI Intelligence",
      icon: <Activity className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "financials",
      label: "Financials",
      icon: <Flame className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "simulator",
      label: "Simulator",
      icon: <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "growth",
      label: "Growth",
      icon: <TrendingUp className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "agent",
      label: "AI Growth Agent",
      icon: <Bot className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "risk",
      label: "Risk Monitor",
      icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
      badge: guardrailCount > 0 ? String(guardrailCount) : undefined,
    },
  ];

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const nextIdx =
      e.key === "ArrowDown"
        ? (idx + 1) % sidebarItems.length
        : (idx - 1 + sidebarItems.length) % sidebarItems.length;
    const nextSection = sidebarItems[nextIdx].id;
    onSelectSection(nextSection);
    document.getElementById(`tab-${nextSection}`)?.focus();
  };

  return (
    <aside
      className={`${
        mobileMenuOpen
          ? "fixed inset-y-0 left-0 z-40 flex w-64"
          : "hidden md:flex md:w-64"
      } shrink-0 flex-col justify-between border-r border-cmd-border bg-cmd-sidebar p-4`}
      aria-label="Command Center Sidebar"
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onGoLanding}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cmd-lime/40 bg-[#141D27]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M2.5 13h4l2.5-6 4 11 2.5-5H21"
                  stroke="#B7F36B"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="19" cy="6" r="2.2" fill="#38D9B5" />
              </svg>
            </div>
            <div>
              <span className="block font-mono text-xs font-bold tracking-[0.12em] text-cmd-text">
                LAUNCHPULSE
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[10px] font-medium text-cmd-lime">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cmd-lime" />
                SYSTEM ACTIVE
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-cmd-muted md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div>
          <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-cmd-muted">
            WORKSPACE
          </p>
          <nav
            role="tablist"
            aria-orientation="vertical"
            aria-label="Command Center Sections"
            className="space-y-1"
          >
            {sidebarItems.map((item, idx) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  id={`tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`panel-${item.id}`}
                  onClick={() => {
                    onSelectSection(item.id);
                    onCloseMobile();
                  }}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "bg-cmd-lime text-[#090D12] shadow-sm"
                      : "text-cmd-muted hover:bg-cmd-card hover:text-cmd-text"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        active
                          ? "bg-[#090D12]/20 text-[#090D12]"
                          : "bg-cmd-warn/20 text-cmd-warn"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-cmd-border pt-4">
          <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-cmd-muted">
            ACTIVE STARTUP
          </p>
          <div className="space-y-1">
            {STARTUP_PRESETS.map((p) => {
              const active = activeStartupName === p.data.startupName;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPreset(p.data)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                    active
                      ? "border border-cmd-lime/40 bg-cmd-lime/10 font-semibold text-cmd-lime"
                      : "text-cmd-muted hover:bg-cmd-card hover:text-cmd-text"
                  }`}
                >
                  <span>{p.data.startupName}</span>
                  <span className="font-mono text-[10px]">
                    ₹{p.data.monthlyBudget.toLocaleString("en-IN")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-1.5 border-t border-cmd-border pt-4">
        <button
          type="button"
          onClick={onOpenPalette}
          className="flex w-full items-center justify-between rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs font-medium text-cmd-muted transition hover:border-cmd-lime/40 hover:text-cmd-text"
        >
          <span className="flex items-center gap-2">
            <Command className="h-3.5 w-3.5 text-cmd-lime" aria-hidden="true" />
            Command Palette
          </span>
          <span className="font-mono text-[10px]">Ctrl+K</span>
        </button>

        <button
          type="button"
          onClick={onOpenRules}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-cmd-muted transition hover:bg-cmd-card hover:text-cmd-text"
        >
          <BookOpen className="h-3.5 w-3.5 text-cmd-teal" aria-hidden="true" />
          Decision Rules &amp; Formulas
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-cmd-border bg-cmd-bg px-2.5 py-2 text-xs font-medium text-cmd-muted transition hover:text-cmd-text"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-cmd-warn" aria-hidden="true" />
                Light
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-cmd-teal" aria-hidden="true" />
                Dark
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onGoLanding}
            className="flex flex-1 items-center justify-center rounded-xl border border-cmd-border bg-cmd-bg px-2.5 py-2 text-xs font-medium text-cmd-muted transition hover:text-cmd-text"
          >
            Landing
          </button>
        </div>
      </div>
    </aside>
  );
}
