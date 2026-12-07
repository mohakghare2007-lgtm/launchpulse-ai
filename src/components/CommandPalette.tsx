"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Bot,
  Command,
  Flame,
  LayoutDashboard,
  Moon,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import { STARTUP_PRESETS } from "@/lib/validation";

export type WorkspaceSection =
  | "overview"
  | "intelligence"
  | "financials"
  | "simulator"
  | "growth"
  | "agent"
  | "risk";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigateWorkspace: (section: WorkspaceSection) => void;
  onNavigateLanding: () => void;
  onSelectPreset: (presetId: string) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onOpenRules: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigateWorkspace,
  onNavigateLanding,
  onSelectPreset,
  theme,
  onToggleTheme,
  onOpenRules,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();

  const navItems: Array<{
    id: string;
    label: string;
    hint: string;
    icon: React.ReactNode;
    action: () => void;
  }> = [
    {
      id: "overview",
      label: "Overview Command Center",
      hint: "Health Orb, KPI Strip, AI Insight",
      icon: <LayoutDashboard className="h-4 w-4 text-cmd-lime" />,
      action: () => {
        onNavigateWorkspace("overview");
        onClose();
      },
    },
    {
      id: "intelligence",
      label: "AI Intelligence & Unit Economics",
      hint: "Startup Inputs, Rule Engine, 100% Budget Split",
      icon: <Activity className="h-4 w-4 text-cmd-teal" />,
      action: () => {
        onNavigateWorkspace("intelligence");
        onClose();
      },
    },
    {
      id: "financials",
      label: "Financials & Survival Predictor",
      hint: "3/6/12-Month Runway, Burn Rate, Recovery",
      icon: <Flame className="h-4 w-4 text-cmd-warn" />,
      action: () => {
        onNavigateWorkspace("financials");
        onClose();
      },
    },
    {
      id: "simulator",
      label: "Digital Twin Simulator",
      hint: "Before vs After Sliders, Save Scenarios, UTM",
      icon: <SlidersHorizontal className="h-4 w-4 text-cmd-lime" />,
      action: () => {
        onNavigateWorkspace("simulator");
        onClose();
      },
    },
    {
      id: "growth",
      label: "Growth & Competitor Engine",
      hint: "7-Day Execution Plan, Copy Scorer, Field Benchmark",
      icon: <TrendingUp className="h-4 w-4 text-cmd-teal" />,
      action: () => {
        onNavigateWorkspace("growth");
        onClose();
      },
    },
    {
      id: "agent",
      label: "AI Growth Agent (PulseBot)",
      hint: "Split-Screen Interactive Startup Strategist",
      icon: <Bot className="h-4 w-4 text-cmd-lime" />,
      action: () => {
        onNavigateWorkspace("agent");
        onClose();
      },
    },
    {
      id: "risk",
      label: "Risk Monitor & Guardrails",
      hint: "Triggered Rules, Burn Alerts, Funnel Leaks",
      icon: <ShieldAlert className="h-4 w-4 text-cmd-danger" />,
      action: () => {
        onNavigateWorkspace("risk");
        onClose();
      },
    },
    {
      id: "landing",
      label: "View Executive Landing Page",
      hint: "Hero & Platform Pillars",
      icon: <Sparkles className="h-4 w-4 text-cmd-muted" />,
      action: () => {
        onNavigateLanding();
        onClose();
      },
    },
    {
      id: "rules",
      label: "Open Decision Rules & Formulas",
      hint: "Transparent Rule-Engine Logic & Guardrails",
      icon: <Command className="h-4 w-4 text-cmd-muted" />,
      action: () => {
        onOpenRules();
        onClose();
      },
    },
    {
      id: "theme",
      label: `Switch to ${theme === "dark" ? "Light" : "Dark Command"} Mode`,
      hint: "Toggle Workspace Appearance",
      icon:
        theme === "dark" ? (
          <Sun className="h-4 w-4 text-cmd-warn" />
        ) : (
          <Moon className="h-4 w-4 text-cmd-teal" />
        ),
      action: () => {
        onToggleTheme();
        onClose();
      },
    },
  ];

  const presetItems = STARTUP_PRESETS.map((p) => ({
    id: `preset-${p.id}`,
    label: `Load Preset: ${p.data.startupName}`,
    hint: p.badge,
    icon: <Sparkles className="h-4 w-4 text-cmd-lime" />,
    action: () => {
      onSelectPreset(p.id);
      onClose();
    },
  }));

  const filtered = [...navItems, ...presetItems].filter(
    (item) =>
      !q ||
      item.label.toLowerCase().includes(q) ||
      item.hint.toLowerCase().includes(q)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-cmd-border bg-cmd-sidebar shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-cmd-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-cmd-lime" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, load startup preset, or run command..."
            aria-label="Command palette search"
            className="w-full bg-transparent text-sm text-cmd-text placeholder-cmd-muted outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-md border border-cmd-border p-1 text-cmd-muted hover:text-cmd-text"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-cmd-muted">
              No matching commands. Try &ldquo;Simulator&rdquo;, &ldquo;Survival&rdquo;, or &ldquo;BeanSprint&rdquo;.
            </p>
          ) : (
            <ul className="space-y-1">
              {filtered.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={item.action}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-cmd-card focus:outline-none focus:ring-2 focus:ring-cmd-lime"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-cmd-border bg-cmd-bg">
                        {item.icon}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-cmd-text">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-cmd-muted">{item.hint}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-cmd-muted">
                      Enter ↵
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-cmd-border bg-cmd-bg/60 px-4 py-2 font-mono text-[10px] text-cmd-muted">
          <span>LAUNCHPULSE COMMAND PALETTE</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
