"use client";

import { AlertTriangle } from "lucide-react";
import type { DecisionReport } from "@/lib/decision-engine";
import type { FounderProfileInput } from "@/lib/validation";
import { DecisionDashboard } from "./DecisionDashboard";
import { SurvivalBenchmarkPanel } from "./SurvivalBenchmarkPanel";

interface RiskMonitorPanelProps {
  profile: FounderProfileInput;
  report: DecisionReport;
  engineMode?: "GEMINI_LIVE" | "DETERMINISTIC_FALLBACK";
}

/**
 * Dedicated Risk Monitor combining rule-engine budget guardrails,
 * survival burn warnings, and competitor vulnerability gaps.
 */
export function RiskMonitorPanel({
  profile,
  report,
  engineMode,
}: RiskMonitorPanelProps) {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-cmd-warn" aria-hidden="true" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cmd-warn">
            RISK MONITOR &amp; GUARDRAIL ENGINE
          </span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-cmd-text">
          Real-Time Capital Protection &amp; Risk Alerts
        </h2>
        <p className="mt-0.5 text-xs text-cmd-muted">
          Triggered rule guardrails, unit-economics warnings, and runway risks
          for {profile.startupName}.
        </p>
      </div>

      <DecisionDashboard report={report} engineMode={engineMode} />
      <SurvivalBenchmarkPanel
        key={`risk-surv-${profile.startupName}`}
        profile={profile}
        report={report}
        mode="both"
      />
    </div>
  );
}
