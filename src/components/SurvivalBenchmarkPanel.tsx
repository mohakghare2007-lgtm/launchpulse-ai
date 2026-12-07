"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Sparkles,
  Swords,
  TrendingUp,
} from "lucide-react";
import type { DecisionReport } from "@/lib/decision-engine";
import {
  runSurvivalEngine,
  type ScenarioForecast,
  type SurvivalReport,
} from "@/lib/survival-engine";
import type { FounderProfileInput } from "@/lib/validation";

interface SurvivalBenchmarkPanelProps {
  profile: FounderProfileInput;
  report: DecisionReport;
  mode?: "both" | "survival" | "competitor";
}

function RunwayTrajectoryChart({
  best,
  normal,
  worst,
}: {
  best: ScenarioForecast;
  normal: ScenarioForecast;
  worst: ScenarioForecast;
}) {
  const allVals = [
    0,
    ...best.monthlyCashPoints,
    ...normal.monthlyCashPoints,
    ...worst.monthlyCashPoints,
  ];
  const maxVal = Math.max(...allVals, 10000);
  const minVal = Math.min(...allVals, 0);
  const range = Math.max(maxVal - minVal, 1);

  const width = 560;
  const height = 180;
  const padX = 36;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const toPoints = (arr: number[]) =>
    arr
      .map((val, idx) => {
        const x = padX + (idx / 12) * plotW;
        const y = padY + ((maxVal - val) / range) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  const zeroY = padY + ((maxVal - 0) / range) * plotH;

  return (
    <div className="overflow-hidden rounded-xl border border-cmd-border bg-[#090D12] p-4 text-[#F3F6FA]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono font-bold text-[#F3F6FA]">
          12-Month Cash Runway Trajectory (₹)
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1 text-[#B7F36B]">
            <span className="h-2 w-2 rounded-full bg-[#B7F36B]" /> Best Case
          </span>
          <span className="inline-flex items-center gap-1 text-[#38D9B5]">
            <span className="h-2 w-2 rounded-full bg-[#38D9B5]" /> Normal Case
          </span>
          <span className="inline-flex items-center gap-1 text-[#FF647C]">
            <span className="h-2 w-2 rounded-full bg-[#FF647C]" /> Worst Case
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full"
        role="img"
        aria-label="12-month Best, Normal, and Worst case cash runway forecast chart"
      >
        <line
          x1={padX}
          y1={zeroY}
          x2={width - padX}
          y2={zeroY}
          stroke="#334155"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        <text x="6" y={zeroY + 4} fill="#8D9AA8" fontSize="9" fontFamily="monospace">
          ₹0
        </text>

        <polyline
          fill="none"
          stroke="#FF647C"
          strokeWidth="2.5"
          points={toPoints(worst.monthlyCashPoints)}
        />
        <polyline
          fill="none"
          stroke="#38D9B5"
          strokeWidth="2.8"
          points={toPoints(normal.monthlyCashPoints)}
        />
        <polyline
          fill="none"
          stroke="#B7F36B"
          strokeWidth="2.8"
          points={toPoints(best.monthlyCashPoints)}
        />

        {[0, 3, 6, 9, 12].map((m) => {
          const x = padX + (m / 12) * plotW;
          return (
            <text
              key={m}
              x={x}
              y={height - 2}
              textAnchor="middle"
              fill="#8D9AA8"
              fontSize="9"
              fontFamily="monospace"
            >
              M{m}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export function SurvivalBenchmarkPanel({
  profile,
  report,
  mode = "both",
}: SurvivalBenchmarkPanelProps) {
  const [cashOnHand, setCashOnHand] = useState(250000);
  const [monthlyFixedCosts, setMonthlyFixedCosts] = useState(30000);
  const [monthlyGrowthRatePct, setMonthlyGrowthRatePct] = useState(12);
  const [competitorsText, setCompetitorsText] = useState("");
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<"GEMINI_LIVE" | "DETERMINISTIC_FALLBACK" | null>(
    null
  );
  const [loadingAi, setLoadingAi] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const survival: SurvivalReport = useMemo(
    () =>
      runSurvivalEngine(profile, report, {
        cashOnHand: Math.max(0, cashOnHand || 0),
        monthlyFixedCosts: Math.max(0, monthlyFixedCosts || 0),
        monthlyGrowthRatePct: Math.max(-30, Math.min(100, monthlyGrowthRatePct || 0)),
        competitorsText,
      }),
    [profile, report, cashOnHand, monthlyFixedCosts, monthlyGrowthRatePct, competitorsText]
  );

  const handleAnalyzeWithAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setLoadingAi(true);
    try {
      const res = await fetch("/api/survival", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          cashOnHand,
          monthlyFixedCosts,
          monthlyGrowthRatePct,
          competitorsText,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Please check your survival inputs.");
      } else {
        setAiNote(json.aiAdvisorNote);
        setAiMode(json.engineMode);
      }
    } catch {
      setFormError("Network error while analyzing survival forecast.");
    } finally {
      setLoadingAi(false);
    }
  };

  const healthColor =
    survival.healthBadge === "RESILIENT"
      ? "border-cmd-lime/40 bg-cmd-lime/10 text-cmd-lime"
      : survival.healthBadge === "CAUTION"
        ? "border-cmd-warn/40 bg-cmd-warn/10 text-cmd-warn"
        : "border-cmd-danger/40 bg-cmd-danger/10 text-cmd-danger";

  const scenarioBadge = (status: ScenarioForecast["status"]) => {
    if (status === "SURVIVES") return "bg-cmd-lime/15 text-cmd-lime";
    if (status === "AT_RISK") return "bg-cmd-warn/15 text-cmd-warn";
    return "bg-cmd-danger/15 text-cmd-danger";
  };

  const inputCls =
    "w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 font-mono text-xs text-cmd-text focus:border-cmd-lime focus:outline-none";

  return (
    <div className="space-y-6">
      {(mode === "both" || mode === "survival") && (
        <section className="space-y-5 rounded-2xl border border-cmd-border bg-cmd-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cmd-border pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-cmd-text">
                <Activity className="h-4 w-4 text-cmd-lime" aria-hidden="true" />
                AI Startup Survival Predictor (3, 6 &amp; 12-Month Runway)
              </h2>
              <p className="text-xs text-cmd-muted">
                Stress-tests {profile.startupName}&apos;s cash burn, break-even gap, and financial risks.
              </p>
            </div>
            <span className={`rounded-full border px-3 py-1 font-mono text-xs font-bold ${healthColor}`}>
              Survival Index: {survival.survivalScore}/100 ({survival.healthBadge.replace("_", " ")})
            </span>
          </div>

          <form onSubmit={handleAnalyzeWithAi} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="cashOnHand" className="mb-1 block text-xs font-semibold text-cmd-text">
                  Cash in Bank (₹)
                </label>
                <input
                  id="cashOnHand"
                  type="number"
                  min={0}
                  value={cashOnHand}
                  onChange={(e) => setCashOnHand(Number(e.target.value))}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="monthlyFixedCosts" className="mb-1 block text-xs font-semibold text-cmd-text">
                  Monthly Fixed Costs (₹)
                </label>
                <input
                  id="monthlyFixedCosts"
                  type="number"
                  min={0}
                  value={monthlyFixedCosts}
                  onChange={(e) => setMonthlyFixedCosts(Number(e.target.value))}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="monthlyGrowthRatePct" className="mb-1 block text-xs font-semibold text-cmd-text">
                  Expected MoM Growth (%)
                </label>
                <input
                  id="monthlyGrowthRatePct"
                  type="number"
                  min={-30}
                  max={100}
                  value={monthlyGrowthRatePct}
                  onChange={(e) => setMonthlyGrowthRatePct(Number(e.target.value))}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="competitorsText" className="mb-1 block text-xs font-semibold text-cmd-text">
                  Competitors (Optional)
                </label>
                <input
                  id="competitorsText"
                  type="text"
                  value={competitorsText}
                  onChange={(e) => setCompetitorsText(e.target.value)}
                  placeholder="e.g. Blue Tokai, Sleepy Owl"
                  className="w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs text-cmd-text placeholder-cmd-muted focus:border-cmd-lime focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-semibold text-cmd-danger">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={loadingAi}
              className="inline-flex items-center gap-2 rounded-xl bg-cmd-lime px-4 py-2 text-xs font-bold text-[#090D12] transition hover:brightness-105 disabled:opacity-60"
            >
              {loadingAi ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Generate AI Survival &amp; Recovery Brief
            </button>
          </form>

          {/* Key Burn & Break-Even KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
              <div className="font-mono text-[10px] uppercase text-cmd-muted">Net Monthly Burn</div>
              <div
                className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                  survival.netMonthlyBurn <= 0 ? "text-cmd-lime" : "text-cmd-text"
                }`}
              >
                {survival.netMonthlyBurn <= 0
                  ? `+₹${Math.abs(survival.netMonthlyBurn).toLocaleString("en-IN")}`
                  : `₹${survival.netMonthlyBurn.toLocaleString("en-IN")}/mo`}
              </div>
              <div className="mt-0.5 text-[11px] text-cmd-muted">
                {survival.netMonthlyBurn <= 0
                  ? "Profitable cashflow"
                  : `Outflow ₹${survival.totalMonthlyBurnOutflow.toLocaleString("en-IN")}`}
              </div>
            </div>

            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
              <div className="font-mono text-[10px] uppercase text-cmd-muted">Cash Runway</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-cmd-teal">
                {survival.baseRunwayMonths === null
                  ? "Self-Sustaining"
                  : `${survival.baseRunwayMonths} mo`}
              </div>
              <div className="mt-0.5 text-[11px] text-cmd-muted">
                At current burn &amp; margin
              </div>
            </div>

            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
              <div className="font-mono text-[10px] uppercase text-cmd-muted">Break-Even Target</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-cmd-text">
                {survival.breakEvenMonthlyOrders} orders/mo
              </div>
              <div className="mt-0.5 text-[11px] text-cmd-muted">
                ₹{survival.breakEvenMonthlyRevenue.toLocaleString("en-IN")}/mo revenue
              </div>
            </div>

            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
              <div className="font-mono text-[10px] uppercase text-cmd-muted">Break-Even Gap</div>
              <div
                className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                  survival.monthlyOrderGap === 0 ? "text-cmd-lime" : "text-cmd-warn"
                }`}
              >
                {survival.monthlyOrderGap === 0
                  ? "0 (Profitable)"
                  : `+${survival.monthlyOrderGap} orders`}
              </div>
              <div className="mt-0.5 text-[11px] text-cmd-muted">
                Current: {profile.monthlyCustomers}/mo
              </div>
            </div>
          </div>

          <RunwayTrajectoryChart
            best={survival.forecasts.best}
            normal={survival.forecasts.normal}
            worst={survival.forecasts.worst}
          />

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-cmd-border font-mono text-[10px] uppercase text-cmd-muted">
                  <th className="py-2 pr-3 font-semibold">Scenario</th>
                  <th className="py-2 pr-3 font-semibold">MoM Growth</th>
                  <th className="py-2 pr-3 font-semibold">3-Month Cash</th>
                  <th className="py-2 pr-3 font-semibold">6-Month Cash</th>
                  <th className="py-2 pr-3 font-semibold">12-Month Cash</th>
                  <th className="py-2 font-semibold">12-Mo Outlook</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cmd-border">
                {[
                  survival.forecasts.best,
                  survival.forecasts.normal,
                  survival.forecasts.worst,
                ].map((sc) => (
                  <tr key={sc.label}>
                    <td className="py-2.5 pr-3 font-bold text-cmd-text">{sc.label}</td>
                    <td className="py-2.5 pr-3 font-mono text-cmd-muted">{sc.monthlyGrowthPct}%</td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-cmd-text">
                      ₹{sc.month3Cash.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-cmd-text">
                      ₹{sc.month6Cash.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-bold tabular-nums text-cmd-lime">
                      ₹{sc.month12Cash.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${scenarioBadge(
                          sc.status
                        )}`}
                      >
                        {sc.status === "SURVIVES"
                          ? "SURVIVES 12 MO"
                          : sc.status === "AT_RISK"
                            ? `TIGHT (${sc.monthsSurvived} mo)`
                            : `DEPLETED (M${sc.monthsSurvived + 1})`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-cmd-border bg-cmd-bg p-4">
              <h3 className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-cmd-warn">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Financial Risk Detector
              </h3>
              {survival.risks.map((risk) => (
                <div
                  key={risk.code}
                  className={`rounded-lg border p-3 text-xs ${
                    risk.severity === "CRITICAL"
                      ? "border-cmd-danger/40 bg-cmd-danger/10 text-cmd-danger"
                      : risk.severity === "WARNING"
                        ? "border-cmd-warn/40 bg-cmd-warn/10 text-cmd-warn"
                        : "border-cmd-lime/35 bg-cmd-lime/10 text-cmd-lime"
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    {risk.severity === "SAFE" ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{risk.title}</span>
                  </div>
                  <p className="mt-1 text-cmd-text/90">{risk.detail}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 rounded-xl border border-cmd-teal/30 bg-cmd-bg p-4">
              <h3 className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-cmd-teal">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                Recovery &amp; Runway Extension Plan
              </h3>
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-cmd-muted">
                {survival.recoveryRecommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
              {aiNote && (
                <div className="mt-2 rounded-lg border border-cmd-lime/30 bg-cmd-card p-3 text-xs text-cmd-text">
                  <div className="mb-1 font-mono text-[10px] font-bold uppercase text-cmd-lime">
                    {aiMode === "GEMINI_LIVE"
                      ? "Gemini AI CFO & Competitive Note"
                      : "Automated CFO Note"}
                  </div>
                  {aiNote}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {(mode === "both" || mode === "competitor") && (
        <section className="space-y-4 rounded-2xl border border-cmd-border bg-cmd-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cmd-border pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-cmd-text">
                <Swords className="h-4 w-4 text-cmd-teal" aria-hidden="true" />
                Field Growth &amp; Competitor Benchmark ({survival.competitorBenchmark.fieldLabel})
              </h2>
              <p className="text-xs text-cmd-muted">
                Comparing {profile.startupName} against:{" "}
                <strong className="text-cmd-text">
                  {survival.competitorBenchmark.referenceCompetitors.join(", ")}
                </strong>
              </p>
            </div>
            <span className="rounded-full border border-cmd-teal/35 bg-cmd-teal/10 px-3 py-1 font-mono text-xs font-bold text-cmd-teal">
              Competitive Strength: {survival.competitorBenchmark.competitiveScore}/100
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-cmd-lime/30 bg-cmd-bg p-3.5 text-xs">
              <div className="font-mono text-[10px] font-bold uppercase text-cmd-lime">
                Where You Lead
              </div>
              <p className="mt-1 text-cmd-text">{survival.competitorBenchmark.edgeSummary}</p>
            </div>
            <div className="rounded-xl border border-cmd-warn/30 bg-cmd-bg p-3.5 text-xs">
              <div className="font-mono text-[10px] font-bold uppercase text-cmd-warn">
                Primary Catch-Up Priority
              </div>
              <p className="mt-1 text-cmd-text">{survival.competitorBenchmark.catchUpPriority}</p>
            </div>
          </div>

          <div className="space-y-3">
            {survival.competitorBenchmark.metrics.map((m) => {
              const verdictBadge =
                m.verdict === "LEADING"
                  ? "bg-cmd-lime/15 text-cmd-lime"
                  : m.verdict === "COMPETITIVE"
                    ? "bg-cmd-teal/15 text-cmd-teal"
                    : "bg-cmd-danger/15 text-cmd-danger";

              const fmt = (val: number) =>
                m.unit === "₹" ? `₹${val.toLocaleString("en-IN")}` : `${val}${m.unit}`;

              const scaleMax = Math.max(m.yours, m.industryAvg, m.topCompetitors, 1);
              const yourPct = Math.min(100, Math.round((m.yours / scaleMax) * 100));

              return (
                <div key={m.metric} className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-cmd-text">{m.metric}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${verdictBadge}`}
                      >
                        {m.verdict}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 font-mono text-xs">
                      <span>
                        You: <strong className="text-cmd-lime">{fmt(m.yours)}</strong>
                      </span>
                      <span className="text-cmd-muted">Field Avg: {fmt(m.industryAvg)}</span>
                      <span className="text-cmd-teal">Top Peers: {fmt(m.topCompetitors)}</span>
                    </div>
                  </div>

                  <div
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-cmd-card"
                    role="progressbar"
                    aria-label={`${m.metric} benchmark bar`}
                    aria-valuenow={yourPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full ${
                        m.verdict === "LEADING"
                          ? "bg-cmd-lime"
                          : m.verdict === "COMPETITIVE"
                            ? "bg-cmd-teal"
                            : "bg-cmd-danger"
                      }`}
                      style={{ width: `${yourPct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-cmd-muted">{m.gapNote}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
