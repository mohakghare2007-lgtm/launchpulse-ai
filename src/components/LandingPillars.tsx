"use client";

import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Flame,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { WorkspaceSection } from "./CommandPalette";

interface LandingPillarsProps {
  onLaunchDashboard: (section?: WorkspaceSection) => void;
}

/**
 * Three-pillar platform section ("01 Predict / 02 Simulate / 03 Execute") with semantic button cards.
 */
export function LandingPillars({ onLaunchDashboard }: LandingPillarsProps) {
  return (
    <section
      id="platform-section"
      className="border-t border-cmd-border bg-cmd-sidebar/50 py-14"
      aria-label="Platform Capabilities"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-cmd-teal">
              ARCHITECTURE OF SURVIVAL
            </p>
            <h2 className="mt-1.5 text-2xl font-bold text-cmd-text sm:text-3xl">
              Built for founders who verify numbers before spending.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onLaunchDashboard("overview")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cmd-border bg-cmd-card px-3.5 py-2 text-xs font-semibold text-cmd-lime transition hover:border-cmd-lime/50"
          >
            Enter Command Workspace
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() => onLaunchDashboard("financials")}
            className="group rounded-2xl border border-cmd-border bg-cmd-card p-6 text-left transition hover:border-cmd-lime/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-cmd-lime">
                01 · PREDICT
              </span>
              <Flame className="h-5 w-5 text-cmd-warn" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-lg font-bold text-cmd-text">
              AI Startup Survival Predictor
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-cmd-muted">
              Calculate exact monthly burn rate, break-even gap, and 3 / 6 /
              12-month cash runway across Best, Normal, and Worst-case scenarios
              with prioritized recovery moves.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cmd-lime group-hover:underline">
              Open Survival Engine <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onLaunchDashboard("simulator")}
            className="group rounded-2xl border border-cmd-border bg-cmd-card p-6 text-left transition hover:border-cmd-teal/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-cmd-teal">
                02 · SIMULATE
              </span>
              <SlidersHorizontal className="h-5 w-5 text-cmd-teal" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-lg font-bold text-cmd-text">
              Digital Twin Simulator
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-cmd-muted">
              Stress-test budget, funnel conversion lift, and pricing in a live
              Before vs After digital twin. Compare profit trajectories and save
              scenarios before committing capital.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cmd-teal group-hover:underline">
              Open Digital Twin <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onLaunchDashboard("agent")}
            className="group rounded-2xl border border-cmd-border bg-cmd-card p-6 text-left transition hover:border-cmd-lime/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-cmd-lime">
                03 · EXECUTE
              </span>
              <Activity className="h-5 w-5 text-cmd-lime" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-lg font-bold text-cmd-text">
              Rule-Verified Growth &amp; Agent
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-cmd-muted">
              Hard financial guardrails block unprofitable ads automatically,
              while Gemini AI + PulseBot Growth Agent draft your 7-day
              execution sprint, UTM links, and competitor benchmarks.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cmd-lime group-hover:underline">
              Open Growth Agent <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-cmd-border bg-cmd-card px-5 py-3.5 text-xs text-cmd-muted">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-cmd-text">
              <ShieldCheck className="h-4 w-4 text-cmd-lime" aria-hidden="true" />
              5 Hard Financial Guardrails
            </span>
            <span className="inline-flex items-center gap-1.5 text-cmd-text">
              <CheckCircle2 className="h-4 w-4 text-cmd-teal" aria-hidden="true" />
              Live Gemini AI + Deterministic Fallback
            </span>
            <span className="inline-flex items-center gap-1.5 text-cmd-text">
              <Sparkles className="h-4 w-4 text-cmd-lime" aria-hidden="true" />
              100% Budget Split Verification
            </span>
          </div>
          <span className="font-mono text-[11px] text-cmd-muted">
            Press Ctrl + K anywhere for Command Palette
          </span>
        </div>
      </div>
    </section>
  );
}
