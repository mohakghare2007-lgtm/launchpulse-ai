"use client";

import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Flame,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Terminal,
} from "lucide-react";
import type { DecisionReport } from "@/lib/decision-engine";
import type { SurvivalReport } from "@/lib/survival-engine";
import { STARTUP_PRESETS, type FounderProfileInput } from "@/lib/validation";
import type { WorkspaceSection } from "./CommandPalette";
import { LivePulseWave, StartupHealthOrb } from "./StartupHealthOrb";

interface LandingHeroProps {
  profile: FounderProfileInput;
  report: DecisionReport;
  survival: SurvivalReport;
  onLaunchDashboard: (section?: WorkspaceSection) => void;
  onSelectPreset: (presetId: string) => void;
  onOpenRules: () => void;
  onOpenPalette: () => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

export function LandingHero({
  profile,
  report,
  survival,
  onLaunchDashboard,
  onSelectPreset,
  onOpenRules,
  onOpenPalette,
  theme,
  onToggleTheme,
}: LandingHeroProps) {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-cmd-bg text-cmd-text">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-cmd-border bg-cmd-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cmd-lime/40 bg-[#141D27] shadow-inner">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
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
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-cmd-text">
                  LaunchPulse AI
                </span>
                <span className="hidden rounded border border-cmd-border bg-cmd-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-cmd-lime sm:inline-block">
                  v2.0 CMD
                </span>
              </div>
              <p className="hidden text-[11px] text-cmd-muted sm:block">
                The Intelligence Behind Every Startup Decision
              </p>
            </div>
          </div>

          <nav
            aria-label="Primary landing navigation"
            className="hidden items-center gap-6 text-xs font-medium text-cmd-muted md:flex"
          >
            <button
              type="button"
              onClick={() => scrollTo("platform-section")}
              className="transition hover:text-cmd-text"
            >
              Platform
            </button>
            <button
              type="button"
              onClick={() => onLaunchDashboard("intelligence")}
              className="transition hover:text-cmd-text"
            >
              Intelligence
            </button>
            <button
              type="button"
              onClick={() => onLaunchDashboard("financials")}
              className="transition hover:text-cmd-text"
            >
              Solutions
            </button>
            <button
              type="button"
              onClick={onOpenRules}
              className="transition hover:text-cmd-text"
            >
              Rules &amp; Pricing
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPalette}
              title="Command Palette (Ctrl + K)"
              className="hidden items-center gap-1.5 rounded-lg border border-cmd-border bg-cmd-card px-2.5 py-1.5 font-mono text-[11px] text-cmd-muted transition hover:border-cmd-lime/40 hover:text-cmd-text sm:inline-flex"
            >
              <Terminal className="h-3.5 w-3.5 text-cmd-lime" />
              <span>Ctrl+K</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="rounded-lg border border-cmd-border bg-cmd-card p-2 text-cmd-muted transition hover:text-cmd-text"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-cmd-warn" />
              ) : (
                <Moon className="h-4 w-4 text-cmd-teal" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onLaunchDashboard("overview")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cmd-lime px-4 py-2 text-xs font-bold text-[#090D12] transition hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-cmd-lime"
            >
              Launch Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero */}
      <main id="main-content">
        <section className="mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 lg:px-8 lg:pt-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-cmd-lime/25 bg-cmd-card px-3 py-1">
                <span
                  className="h-2 w-2 animate-pulse rounded-full bg-cmd-lime"
                  aria-hidden="true"
                />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-cmd-lime">
                  AI-POWERED STARTUP INTELLIGENCE
                </span>
              </div>

              <h1 className="mt-5 text-4xl font-bold tracking-tight text-cmd-text sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                Don&apos;t just build a startup.{" "}
                <span className="text-cmd-lime">
                  Build a startup that survives.
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-cmd-muted sm:text-lg">
                Predict cash runway risks before burn escalates, simulate unit
                economics with a live digital twin, and generate rule-verified
                growth execution powered by deterministic guardrails + Gemini AI.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onLaunchDashboard("overview")}
                  className="inline-flex items-center gap-2 rounded-xl bg-cmd-lime px-6 py-3 text-sm font-bold text-[#090D12] transition hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-cmd-lime"
                >
                  Explore Intelligence
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchDashboard("simulator")}
                  className="inline-flex items-center gap-2 rounded-xl border border-cmd-border bg-cmd-card px-5 py-3 text-sm font-semibold text-cmd-text transition hover:border-cmd-teal/50 hover:text-cmd-teal"
                >
                  <SlidersHorizontal className="h-4 w-4 text-cmd-teal" />
                  Launch Digital Twin
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo("platform-section")}
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-xs font-semibold text-cmd-muted transition hover:text-cmd-text"
                >
                  View Platform
                </button>
              </div>

              {/* Preset Quick Switcher */}
              <div className="mt-9 border-t border-cmd-border pt-5">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-cmd-muted">
                  INSTANT COMMAND CENTER PRESETS — CLICK TO INSPECT
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {STARTUP_PRESETS.map((preset) => {
                    const active =
                      profile.startupName === preset.data.startupName;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onSelectPreset(preset.id);
                          onLaunchDashboard("overview");
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? "border-cmd-lime/60 bg-cmd-lime/10 text-cmd-lime"
                            : "border-cmd-border bg-cmd-card text-cmd-muted hover:border-cmd-text/30 hover:text-cmd-text"
                        }`}
                      >
                        <span className="font-semibold">
                          {preset.data.startupName}
                        </span>{" "}
                        <span className="opacity-75">· {preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Interactive Telemetry Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-cmd-border pb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full bg-cmd-lime"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cmd-text">
                      COMMAND TELEMETRY · {profile.startupName.toUpperCase()}
                    </span>
                  </div>
                  <LivePulseWave active />
                </div>

                <div className="py-5">
                  <StartupHealthOrb
                    readinessScore={report.readinessScore}
                    survivalScore={survival.survivalScore}
                    startupName={`${profile.startupName} · ${profile.businessModel}`}
                    compact
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 border-t border-cmd-border pt-4">
                  <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3">
                    <p className="font-mono text-[10px] uppercase text-cmd-muted">
                      Max Safe CAC
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums text-cmd-lime">
                      ₹{report.unitEconomics.maxAffordableCac.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3">
                    <p className="font-mono text-[10px] uppercase text-cmd-muted">
                      Normal Runway
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums text-cmd-teal">
                      {survival.baseRunwayMonths === null
                        ? "Self-Sustaining"
                        : `${survival.baseRunwayMonths} mo`}
                    </p>
                  </div>
                  <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3">
                    <p className="font-mono text-[10px] uppercase text-cmd-muted">
                      Break-Even
                    </p>
                    <p className="mt-1 font-mono text-base font-bold tabular-nums text-cmd-text">
                      {report.unitEconomics.breakEvenOrders} orders/mo
                    </p>
                  </div>
                  <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3">
                    <p className="font-mono text-[10px] uppercase text-cmd-muted">
                      Guardrails
                    </p>
                    <p className="mt-1 font-mono text-base font-bold tabular-nums text-cmd-warn">
                      {report.guardrailsTriggered.length} triggered
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-cmd-teal/30 bg-cmd-bg p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cmd-teal">
                      AI INSIGHT
                    </span>
                    <button
                      type="button"
                      onClick={() => onLaunchDashboard("overview")}
                      className="font-mono text-[11px] font-semibold text-cmd-lime hover:underline"
                    >
                      Open terminal →
                    </button>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-cmd-muted">
                    {report.funnelDiagnosis.headline}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 01 Predict / 02 Simulate / 03 Execute */}
        <section
          id="platform-section"
          className="border-t border-cmd-border bg-cmd-sidebar/50 py-14"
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
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* 01 Predict */}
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
                  Calculate exact monthly burn rate, break-even gap, and 3 / 6
                  / 12-month cash runway across Best, Normal, and Worst-case
                  scenarios with prioritized recovery moves.
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cmd-lime group-hover:underline">
                  Open Survival Engine <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>

              {/* 02 Simulate */}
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
                  Stress-test budget, funnel conversion lift, and pricing in a
                  live Before vs After digital twin. Compare profit trajectories
                  and save scenarios before committing capital.
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cmd-teal group-hover:underline">
                  Open Digital Twin <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>

              {/* 03 Execute */}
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
                  <ShieldCheck className="h-4 w-4 text-cmd-lime" />5 Hard
                  Financial Guardrails
                </span>
                <span className="inline-flex items-center gap-1.5 text-cmd-text">
                  <CheckCircle2 className="h-4 w-4 text-cmd-teal" />
                  Live Gemini AI + Deterministic Fallback
                </span>
                <span className="inline-flex items-center gap-1.5 text-cmd-text">
                  <Sparkles className="h-4 w-4 text-cmd-lime" />
                  100% Budget Split Verification
                </span>
              </div>
              <span className="font-mono text-[11px] text-cmd-muted">
                Press Ctrl + K anywhere for Command Palette
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
