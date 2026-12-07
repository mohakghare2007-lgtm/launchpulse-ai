"use client";

import React from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Gauge,
  Info,
  ShieldAlert,
  Target,
} from "lucide-react";
import type { DecisionReport } from "@/lib/decision-engine";

interface DecisionDashboardProps {
  report: DecisionReport;
  engineMode?: "GEMINI_LIVE" | "DETERMINISTIC_FALLBACK";
}

export function DecisionDashboard({
  report,
  engineMode,
}: DecisionDashboardProps) {
  const { unitEconomics, funnelDiagnosis, channelAllocations, guardrailsTriggered } = report;

  const healthColors = {
    HEALTHY: "border-cmd-lime/35 bg-cmd-lime/10 text-cmd-lime",
    TIGHT: "border-cmd-warn/35 bg-cmd-warn/10 text-cmd-warn",
    CRITICAL: "border-cmd-danger/35 bg-cmd-danger/10 text-cmd-danger",
  };

  return (
    <div className="space-y-4">
      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-cmd-border bg-cmd-card p-4">
          <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-cmd-muted">
            <span>GTM Readiness</span>
            <Gauge className="h-4 w-4 text-cmd-lime" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-cmd-text">
            {report.readinessScore}
            <span className="text-sm font-medium text-cmd-muted">/100</span>
          </div>
          <span
            className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
              healthColors[unitEconomics.healthStatus]
            }`}
          >
            {unitEconomics.healthStatus} ECONOMICS
          </span>
        </div>

        <div className="rounded-2xl border border-cmd-border bg-cmd-card p-4">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cmd-muted">
            Max Safe CAC (3:1)
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-cmd-lime">
            ₹{unitEconomics.maxAffordableCac.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 font-mono text-[11px] text-cmd-muted">
            Est. Blended: ₹{unitEconomics.estimatedBlendedCac.toLocaleString("en-IN")}
          </div>
        </div>

        <div className="rounded-2xl border border-cmd-border bg-cmd-card p-4">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cmd-muted">
            Break-Even Orders
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-cmd-text">
            {unitEconomics.breakEvenOrders}
            <span className="ml-1 text-xs font-medium text-cmd-muted">/mo</span>
          </div>
          <div className="mt-1 font-mono text-[11px] text-cmd-muted">
            Profit/Order: ₹{unitEconomics.grossProfitPerOrder.toLocaleString("en-IN")}
          </div>
        </div>

        <div className="rounded-2xl border border-cmd-border bg-cmd-card p-4">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cmd-muted">
            Projected Profit
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-cmd-teal">
            ₹{unitEconomics.projectedMonthlyGrossProfit.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 font-mono text-[11px] text-cmd-muted">
            ~{unitEconomics.projectedNewCustomers} buyers • ROI{" "}
            {unitEconomics.projectedNetRoiPct}%
          </div>
        </div>
      </div>

      {/* Funnel Bottleneck Diagnosis */}
      <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-cmd-text">
            <Target className="h-4 w-4 text-cmd-teal" />
            Funnel Bottleneck Diagnostic
          </h3>
          {engineMode && (
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                engineMode === "GEMINI_LIVE"
                  ? "border-cmd-lime/40 bg-cmd-lime/10 text-cmd-lime"
                  : "border-cmd-border bg-cmd-bg text-cmd-muted"
              }`}
            >
              {engineMode === "GEMINI_LIVE"
                ? "● Gemini AI + Rule Engine"
                : "● Deterministic Rule Engine"}
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-cmd-border bg-cmd-bg p-3 text-center">
          <div>
            <div className="font-mono text-[10px] uppercase text-cmd-muted">Visit → Lead</div>
            <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-cmd-text">
              {funnelDiagnosis.visitToLeadPct}%
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase text-cmd-muted">Lead → Close</div>
            <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-cmd-text">
              {funnelDiagnosis.leadToCustomerPct}%
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase text-cmd-muted">Overall Conv.</div>
            <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-cmd-lime">
              {funnelDiagnosis.overallConvPct}%
            </div>
          </div>
        </div>

        <p className="mt-3 text-sm font-semibold text-cmd-text">
          {funnelDiagnosis.headline}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-cmd-muted">
          {funnelDiagnosis.actionDirective}
        </p>
      </div>

      {/* Guardrail Alerts (Rule Engine Trace) */}
      {guardrailsTriggered.length > 0 && (
        <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-cmd-text">
            <ShieldAlert className="h-4 w-4 text-cmd-warn" />
            Strategic Guardrails Triggered ({guardrailsTriggered.length})
          </h3>
          <div className="space-y-2.5">
            {guardrailsTriggered.map((alert) => {
              const style =
                alert.severity === "CRITICAL"
                  ? "border-cmd-danger/40 bg-cmd-danger/10 text-cmd-danger"
                  : alert.severity === "WARNING"
                    ? "border-cmd-warn/40 bg-cmd-warn/10 text-cmd-warn"
                    : "border-cmd-teal/40 bg-cmd-teal/10 text-cmd-teal";
              const Icon =
                alert.severity === "CRITICAL"
                  ? AlertTriangle
                  : alert.severity === "WARNING"
                    ? ShieldAlert
                    : Info;
              return (
                <div key={alert.code} className={`rounded-xl border p-3.5 ${style}`}>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{alert.title}</span>
                    <span className="ml-auto rounded border border-current/25 bg-cmd-bg/60 px-1.5 py-0.5 font-mono text-[10px]">
                      {alert.code}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-cmd-text/90">{alert.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Channel Allocation Plan */}
      <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-cmd-text">
            <CheckCircle2 className="h-4 w-4 text-cmd-lime" />
            Rule-Engine Channel &amp; Budget Allocation (100%)
          </h3>
          <span className="font-mono text-xs font-medium text-cmd-muted">
            Annual LTV: ₹{unitEconomics.annualLtv.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="space-y-3">
          {channelAllocations.map((channel) => (
            <div
              key={channel.id}
              className={`rounded-xl border p-3.5 transition ${
                channel.blockedByRule
                  ? "border-cmd-border bg-cmd-bg/40 opacity-75"
                  : "border-cmd-border bg-cmd-bg"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-cmd-text">
                    {channel.name}
                  </span>
                  {channel.blockedByRule && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-cmd-danger/40 bg-cmd-danger/10 px-2 py-0.5 font-mono text-[10px] font-bold text-cmd-danger">
                      <Ban className="h-2.5 w-2.5" />
                      BLOCKED BY GUARDRAIL
                    </span>
                  )}
                </div>
                <div className="text-right font-mono">
                  <span className="text-sm font-bold text-cmd-lime">
                    {channel.sharePct}%
                  </span>
                  <span className="ml-2 text-xs font-semibold text-cmd-muted">
                    ₹{channel.monthlySpend.toLocaleString("en-IN")}/mo
                  </span>
                </div>
              </div>

              <div
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-cmd-card"
                role="progressbar"
                aria-label={`${channel.name} allocation percentage`}
                aria-valuenow={channel.sharePct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    channel.blockedByRule ? "bg-cmd-muted/40" : "bg-cmd-lime"
                  }`}
                  style={{ width: `${channel.sharePct}%` }}
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-cmd-muted">
                <span>
                  <strong className="text-cmd-text">{channel.role}:</strong>{" "}
                  {channel.reasoning}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-cmd-teal">
                  Est. CAC ~₹{channel.estimatedCac}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
