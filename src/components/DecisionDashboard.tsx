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
    HEALTHY: "border-emerald-200 bg-emerald-50 text-emerald-800",
    TIGHT: "border-amber-200 bg-amber-50 text-amber-800",
    CRITICAL: "border-red-200 bg-red-50 text-red-800",
  };

  return (
    <div className="space-y-4">
      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>GTM Readiness</span>
            <Gauge className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {report.readinessScore}
            <span className="text-sm font-medium text-slate-400">/100</span>
          </div>
          <span
            className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
              healthColors[unitEconomics.healthStatus]
            }`}
          >
            {unitEconomics.healthStatus} ECONOMICS
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Max Safe CAC (3:1)
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            ₹{unitEconomics.maxAffordableCac.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Est. Blended: ₹{unitEconomics.estimatedBlendedCac.toLocaleString("en-IN")}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Break-Even Orders
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {unitEconomics.breakEvenOrders}
            <span className="ml-1 text-xs font-medium text-slate-400">/mo</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Profit/Order: ₹{unitEconomics.grossProfitPerOrder.toLocaleString("en-IN")}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">
            Projected Profit
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-700">
            ₹{unitEconomics.projectedMonthlyGrossProfit.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            ~{unitEconomics.projectedNewCustomers} customers • ROI{" "}
            {unitEconomics.projectedNetRoiPct}%
          </div>
        </div>
      </div>

      {/* Funnel Bottleneck Diagnosis */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Target className="h-4 w-4 text-indigo-600" />
            Funnel Bottleneck Diagnostic
          </h3>
          {engineMode && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                engineMode === "GEMINI_LIVE"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {engineMode === "GEMINI_LIVE"
                ? "● Gemini 2.5 Flash + Rule Engine"
                : "● Deterministic Rule Engine"}
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
          <div>
            <div className="text-[11px] text-slate-500">Visit ➔ Lead</div>
            <div className="text-base font-bold text-slate-900">
              {funnelDiagnosis.visitToLeadPct}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Lead ➔ Close</div>
            <div className="text-base font-bold text-slate-900">
              {funnelDiagnosis.leadToCustomerPct}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Overall Conv.</div>
            <div className="text-base font-bold text-indigo-700">
              {funnelDiagnosis.overallConvPct}%
            </div>
          </div>
        </div>

        <p className="mt-3 text-sm font-semibold text-slate-800">
          {funnelDiagnosis.headline}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          {funnelDiagnosis.actionDirective}
        </p>
      </div>

      {/* Guardrail Alerts (Rule Engine Trace) */}
      {guardrailsTriggered.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            Strategic Guardrails Triggered ({guardrailsTriggered.length})
          </h3>
          <div className="space-y-2.5">
            {guardrailsTriggered.map((alert) => {
              const style =
                alert.severity === "CRITICAL"
                  ? "border-red-200 bg-red-50/70 text-red-900"
                  : alert.severity === "WARNING"
                  ? "border-amber-200 bg-amber-50/70 text-amber-900"
                  : "border-sky-200 bg-sky-50/70 text-sky-900";
              const Icon =
                alert.severity === "CRITICAL"
                  ? AlertTriangle
                  : alert.severity === "WARNING"
                  ? ShieldAlert
                  : Info;
              return (
                <div key={alert.code} className={`rounded-xl border p-3 ${style}`}>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{alert.title}</span>
                    <span className="ml-auto rounded bg-white/70 px-1.5 py-0.5 font-mono text-[10px]">
                      {alert.code}
                    </span>
                  </div>
                  <p className="mt-1 text-xs opacity-90">{alert.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Channel Allocation Plan */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Rule-Engine Channel &amp; Budget Allocation (100%)
          </h3>
          <span className="text-xs font-medium text-slate-500">
            Annual LTV: ₹{unitEconomics.annualLtv.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="space-y-3">
          {channelAllocations.map((channel) => (
            <div
              key={channel.id}
              className={`rounded-xl border p-3 transition ${
                channel.blockedByRule
                  ? "border-slate-200 bg-slate-50 opacity-75"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {channel.name}
                  </span>
                  {channel.blockedByRule && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                      <Ban className="h-2.5 w-2.5" />
                      BLOCKED BY GUARDRAIL
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-sm font-extrabold text-indigo-700">
                    {channel.sharePct}%
                  </span>
                  <span className="ml-2 text-xs font-semibold text-slate-600">
                    ₹{channel.monthlySpend.toLocaleString("en-IN")}/mo
                  </span>
                </div>
              </div>

              <div
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={`${channel.name} allocation percentage`}
                aria-valuenow={channel.sharePct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    channel.blockedByRule ? "bg-slate-300" : "bg-indigo-600"
                  }`}
                  style={{ width: `${channel.sharePct}%` }}
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  <strong className="text-slate-700">{channel.role}:</strong>{" "}
                  {channel.reasoning}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-slate-500">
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
