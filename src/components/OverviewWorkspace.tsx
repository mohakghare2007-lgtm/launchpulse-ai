"use client";

import { ArrowRight, Download, Sparkles } from "lucide-react";
import type { DecisionReport } from "@/lib/decision-engine";
import type { SurvivalReport } from "@/lib/survival-engine";
import { strategyToMarkdown, type GeneratedStrategy } from "@/lib/utm";
import type { FounderProfileInput } from "@/lib/validation";
import type { WorkspaceSection } from "./CommandPalette";
import { LivePulseWave, StartupHealthOrb } from "./StartupHealthOrb";

interface OverviewWorkspaceProps {
  profile: FounderProfileInput;
  report: DecisionReport;
  survival: SurvivalReport;
  strategy: GeneratedStrategy | null;
  onNavigate: (section: WorkspaceSection) => void;
}

/**
 * Executive Overview pane displaying the Startup Health Orb, core KPIs,
 * quick jump cards, one-click executive brief export, and live AI insight panel.
 */
export function OverviewWorkspace({
  profile,
  report,
  survival,
  strategy,
  onNavigate,
}: OverviewWorkspaceProps) {
  const monthlyRevenue = profile.monthlyCustomers * profile.productPrice;

  const exportBrief = () => {
    if (!strategy) return;
    const md = strategyToMarkdown(profile, report, strategy);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${profile.startupName
      .toLowerCase()
      .replace(/\s+/g, "-")}-executive-brief.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-cmd-lime">
            FOUNDER COMMAND BRIEFING
          </p>
          <h1 className="mt-1 text-2xl font-bold text-cmd-text sm:text-3xl">
            Good evening, Founder.
          </h1>
          <p className="mt-0.5 text-sm text-cmd-muted">
            Here&apos;s {profile.startupName}&apos;s live startup intelligence overview.
          </p>
        </div>

        {strategy && (
          <button
            type="button"
            onClick={exportBrief}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cmd-border bg-cmd-card px-3.5 py-2 text-xs font-semibold text-cmd-text transition hover:border-cmd-lime/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
          >
            <Download className="h-3.5 w-3.5 text-cmd-lime" aria-hidden="true" />
            Export Executive Brief (.md)
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Center-Left: Health Orb + 4 KPI Cards */}
        <div className="space-y-4 lg:col-span-8">
          <div className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-cmd-border bg-cmd-card p-6 sm:grid-cols-12">
            <div className="flex justify-center sm:col-span-5">
              <StartupHealthOrb
                readinessScore={report.readinessScore}
                survivalScore={survival.survivalScore}
                startupName={profile.startupName}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:col-span-7">
              <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
                <p className="font-mono text-[10px] uppercase text-cmd-muted">
                  Monthly Revenue
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-cmd-text">
                  ₹{monthlyRevenue.toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-cmd-muted">
                  {profile.monthlyCustomers} paid orders/mo
                </p>
              </div>

              <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
                <p className="font-mono text-[10px] uppercase text-cmd-muted">
                  Net Burn Rate
                </p>
                <p
                  className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                    survival.netMonthlyBurn <= 0 ? "text-cmd-lime" : "text-cmd-warn"
                  }`}
                >
                  {survival.netMonthlyBurn <= 0
                    ? "Profitable"
                    : `₹${survival.netMonthlyBurn.toLocaleString("en-IN")}`}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-cmd-muted">
                  Budget ₹{profile.monthlyBudget.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
                <p className="font-mono text-[10px] uppercase text-cmd-muted">
                  Cash Runway
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-cmd-teal">
                  {survival.baseRunwayMonths === null
                    ? "Self-Sustaining"
                    : `${survival.baseRunwayMonths} mo`}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-cmd-muted">
                  Survival {survival.survivalScore}/100
                </p>
              </div>

              <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
                <p className="font-mono text-[10px] uppercase text-cmd-muted">
                  Max Safe CAC (3:1)
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-cmd-lime">
                  ₹{report.unitEconomics.maxAffordableCac}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-cmd-muted">
                  Funnel {report.funnelDiagnosis.overallConvPct}%
                </p>
              </div>
            </div>
          </div>

          {/* Quick Jump Action Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onNavigate("intelligence")}
              className="rounded-xl border border-cmd-border bg-cmd-card p-4 text-left transition hover:border-cmd-lime/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
            >
              <p className="font-mono text-[10px] uppercase text-cmd-lime">
                UNIT ECONOMICS
              </p>
              <p className="mt-1 text-xs font-bold text-cmd-text">
                Edit Funnel &amp; Channels →
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("simulator")}
              className="rounded-xl border border-cmd-border bg-cmd-card p-4 text-left transition hover:border-cmd-teal/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
            >
              <p className="font-mono text-[10px] uppercase text-cmd-teal">
                DIGITAL TWIN
              </p>
              <p className="mt-1 text-xs font-bold text-cmd-text">
                Run Before → After Model →
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("financials")}
              className="rounded-xl border border-cmd-border bg-cmd-card p-4 text-left transition hover:border-cmd-warn/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
            >
              <p className="font-mono text-[10px] uppercase text-cmd-warn">
                SURVIVAL RADAR
              </p>
              <p className="mt-1 text-xs font-bold text-cmd-text">
                Inspect 12-Mo Cash Curves →
              </p>
            </button>
          </div>
        </div>

        {/* Compact Right AI INSIGHT Panel */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-cmd-lime/30 bg-cmd-card p-5 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-cmd-lime">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                AI INSIGHT
              </span>
              <LivePulseWave active />
            </div>

            <p className="mt-4 text-sm font-bold leading-snug text-cmd-text">
              {report.funnelDiagnosis.headline}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-cmd-muted">
              {report.funnelDiagnosis.actionDirective}
            </p>

            <div className="mt-4 space-y-2 border-t border-cmd-border pt-4">
              <p className="font-mono text-[10px] uppercase text-cmd-muted">
                PRIORITY DIRECTIVE
              </p>
              <p className="text-xs font-medium text-cmd-teal">
                {report.priorityFocus}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-cmd-border pt-4">
            <button
              type="button"
              onClick={() => onNavigate("agent")}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-cmd-lime px-4 py-2.5 text-xs font-bold text-[#090D12] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
            >
              View recommendation with Agent
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("growth")}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-cmd-border bg-cmd-bg px-4 py-2 text-xs font-semibold text-cmd-text transition hover:border-cmd-teal/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
            >
              Open 7-Day Growth Sprint
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
