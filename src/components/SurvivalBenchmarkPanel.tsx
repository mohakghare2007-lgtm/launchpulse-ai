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
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 p-4 text-white">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-200">
          12-Month Cash Runway Trajectory (₹)
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Best Case
          </span>
          <span className="inline-flex items-center gap-1 text-indigo-400">
            <span className="h-2 w-2 rounded-full bg-indigo-400" /> Normal Case
          </span>
          <span className="inline-flex items-center gap-1 text-rose-400">
            <span className="h-2 w-2 rounded-full bg-rose-400" /> Worst Case
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full"
        role="img"
        aria-label="12-month Best, Normal, and Worst case cash runway forecast chart"
      >
        {/* Zero cash baseline */}
        <line
          x1={padX}
          y1={zeroY}
          x2={width - padX}
          y2={zeroY}
          stroke="#475569"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        <text x="6" y={zeroY + 4} fill="#94A3B8" fontSize="9" fontFamily="system-ui">
          ₹0
        </text>

        {/* Scenario lines */}
        <polyline
          fill="none"
          stroke="#FB7185"
          strokeWidth="2.5"
          points={toPoints(worst.monthlyCashPoints)}
        />
        <polyline
          fill="none"
          stroke="#818CF8"
          strokeWidth="2.8"
          points={toPoints(normal.monthlyCashPoints)}
        />
        <polyline
          fill="none"
          stroke="#34D399"
          strokeWidth="2.8"
          points={toPoints(best.monthlyCashPoints)}
        />

        {/* Month markers */}
        {[0, 3, 6, 9, 12].map((m) => {
          const x = padX + (m / 12) * plotW;
          return (
            <text
              key={m}
              x={x}
              y={height - 2}
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="9"
              fontFamily="system-ui"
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
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : survival.healthBadge === "CAUTION"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-red-200 bg-red-50 text-red-800";

  const scenarioBadge = (status: ScenarioForecast["status"]) => {
    if (status === "SURVIVES") return "bg-emerald-100 text-emerald-800";
    if (status === "AT_RISK") return "bg-amber-100 text-amber-800";
    return "bg-red-100 text-red-800";
  };

  return (
    <div className="space-y-6">
      {/* PART 1: AI STARTUP SURVIVAL PREDICTOR */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Activity className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              AI Startup Survival Predictor (3, 6 &amp; 12-Month Runway)
            </h2>
            <p className="text-xs text-slate-500">
              Stress-tests {profile.startupName}&apos;s cash burn, break-even gap, and financial risks before capital runs out.
            </p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${healthColor}`}>
            Survival Index: {survival.survivalScore}/100 ({survival.healthBadge.replace("_", " ")})
          </span>
        </div>

        {/* Interactive Financial Inputs */}
        <form onSubmit={handleAnalyzeWithAi} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="cashOnHand" className="mb-1 block text-xs font-semibold text-slate-700">
                Cash in Bank (₹)
              </label>
              <input
                id="cashOnHand"
                type="number"
                min={0}
                value={cashOnHand}
                onChange={(e) => setCashOnHand(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="monthlyFixedCosts" className="mb-1 block text-xs font-semibold text-slate-700">
                Monthly Fixed Costs (₹)
              </label>
              <input
                id="monthlyFixedCosts"
                type="number"
                min={0}
                value={monthlyFixedCosts}
                onChange={(e) => setMonthlyFixedCosts(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="monthlyGrowthRatePct" className="mb-1 block text-xs font-semibold text-slate-700">
                Expected MoM Growth (%)
              </label>
              <input
                id="monthlyGrowthRatePct"
                type="number"
                min={-30}
                max={100}
                value={monthlyGrowthRatePct}
                onChange={(e) => setMonthlyGrowthRatePct(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="competitorsText" className="mb-1 block text-xs font-semibold text-slate-700">
                Competitors (Optional)
              </label>
              <input
                id="competitorsText"
                type="text"
                value={competitorsText}
                onChange={(e) => setCompetitorsText(e.target.value)}
                placeholder="e.g. Blue Tokai, Sleepy Owl"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-red-600">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={loadingAi}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
          >
            {loadingAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Generate AI Survival &amp; Competitive Recovery Brief
          </button>
        </form>

        {/* Key Burn & Break-Even KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">Net Monthly Burn</div>
            <div
              className={`mt-1 text-xl font-extrabold ${
                survival.netMonthlyBurn <= 0 ? "text-emerald-700" : "text-slate-900"
              }`}
            >
              {survival.netMonthlyBurn <= 0
                ? `+₹${Math.abs(survival.netMonthlyBurn).toLocaleString("en-IN")}`
                : `₹${survival.netMonthlyBurn.toLocaleString("en-IN")}/mo`}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {survival.netMonthlyBurn <= 0 ? "Profitable cashflow" : `Outflow ₹${survival.totalMonthlyBurnOutflow.toLocaleString("en-IN")}`}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">Cash Runway</div>
            <div className="mt-1 text-xl font-extrabold text-indigo-700">
              {survival.baseRunwayMonths === null
                ? "Self-Sustaining"
                : `${survival.baseRunwayMonths} mo`}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              At current burn &amp; margin
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">Break-Even Target</div>
            <div className="mt-1 text-xl font-extrabold text-slate-900">
              {survival.breakEvenMonthlyOrders} orders/mo
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              ₹{survival.breakEvenMonthlyRevenue.toLocaleString("en-IN")}/mo revenue
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">Order Gap to Break-Even</div>
            <div
              className={`mt-1 text-xl font-extrabold ${
                survival.monthlyOrderGap === 0 ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {survival.monthlyOrderGap === 0
                ? "0 (Profitable)"
                : `+${survival.monthlyOrderGap} orders`}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Current: {profile.monthlyCustomers}/mo
            </div>
          </div>
        </div>

        {/* 12-Month Curve + 3-Scenario Table */}
        <RunwayTrajectoryChart
          best={survival.forecasts.best}
          normal={survival.forecasts.normal}
          worst={survival.forecasts.worst}
        />

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Scenario</th>
                <th className="py-2 pr-3 font-semibold">MoM Growth</th>
                <th className="py-2 pr-3 font-semibold">3-Month Cash</th>
                <th className="py-2 pr-3 font-semibold">6-Month Cash</th>
                <th className="py-2 pr-3 font-semibold">12-Month Cash</th>
                <th className="py-2 font-semibold">12-Mo Outlook</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                survival.forecasts.best,
                survival.forecasts.normal,
                survival.forecasts.worst,
              ].map((sc) => (
                <tr key={sc.label}>
                  <td className="py-2.5 pr-3 font-bold text-slate-900">{sc.label}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{sc.monthlyGrowthPct}%</td>
                  <td className="py-2.5 pr-3 font-mono text-slate-800">
                    ₹{sc.month3Cash.toLocaleString("en-IN")}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-slate-800">
                    ₹{sc.month6Cash.toLocaleString("en-IN")}
                  </td>
                  <td className="py-2.5 pr-3 font-mono font-bold text-slate-900">
                    ₹{sc.month12Cash.toLocaleString("en-IN")}
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${scenarioBadge(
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

        {/* Risks & Recovery Recommendations */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-slate-200 p-4">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <ShieldAlert className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Financial Risk Detector
            </h3>
            {survival.risks.map((risk) => (
              <div
                key={risk.code}
                className={`rounded-lg border p-3 text-xs ${
                  risk.severity === "CRITICAL"
                    ? "border-red-200 bg-red-50 text-red-900"
                    : risk.severity === "WARNING"
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : "border-emerald-200 bg-emerald-50 text-emerald-900"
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
                <p className="mt-1 opacity-90">{risk.detail}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-800">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              Recovery &amp; Runway Extension Plan
            </h3>
            <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
              {survival.recoveryRecommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
            {aiNote && (
              <div className="mt-2 rounded-lg border border-indigo-200 bg-white p-3 text-xs text-slate-800">
                <div className="mb-1 text-[10px] font-bold uppercase text-indigo-700">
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

      {/* PART 2: COMPETITOR & FIELD GROWTH BENCHMARK */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Swords className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              Field Growth &amp; Competitor Benchmark ({survival.competitorBenchmark.fieldLabel})
            </h2>
            <p className="text-xs text-slate-500">
              Comparing {profile.startupName} against:{" "}
              <strong className="text-slate-700">
                {survival.competitorBenchmark.referenceCompetitors.join(", ")}
              </strong>
            </p>
          </div>
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">
            Competitive Strength: {survival.competitorBenchmark.competitiveScore}/100
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-emerald-950">
            <div className="font-bold">Where You Lead</div>
            <p className="mt-1">{survival.competitorBenchmark.edgeSummary}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs text-amber-950">
            <div className="font-bold">Primary Catch-Up Priority</div>
            <p className="mt-1">{survival.competitorBenchmark.catchUpPriority}</p>
          </div>
        </div>

        <div className="space-y-3">
          {survival.competitorBenchmark.metrics.map((m) => {
            const verdictBadge =
              m.verdict === "LEADING"
                ? "bg-emerald-100 text-emerald-800"
                : m.verdict === "COMPETITIVE"
                  ? "bg-indigo-100 text-indigo-800"
                  : "bg-red-100 text-red-800";

            const fmt = (val: number) =>
              m.unit === "₹" ? `₹${val.toLocaleString("en-IN")}` : `${val}${m.unit}`;

            const scaleMax = Math.max(m.yours, m.industryAvg, m.topCompetitors, 1);
            const yourPct = Math.min(100, Math.round((m.yours / scaleMax) * 100));

            return (
              <div key={m.metric} className="rounded-xl border border-slate-200 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{m.metric}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${verdictBadge}`}
                    >
                      {m.verdict}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span>
                      You: <strong className="text-indigo-700">{fmt(m.yours)}</strong>
                    </span>
                    <span className="text-slate-500">Field Avg: {fmt(m.industryAvg)}</span>
                    <span className="text-emerald-700">
                      Top Peers: {fmt(m.topCompetitors)}
                    </span>
                  </div>
                </div>

                <div
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-label={`${m.metric} benchmark bar`}
                  aria-valuenow={yourPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full rounded-full ${
                      m.verdict === "LEADING"
                        ? "bg-emerald-500"
                        : m.verdict === "COMPETITIVE"
                          ? "bg-indigo-600"
                          : "bg-rose-500"
                    }`}
                    style={{ width: `${yourPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-600">{m.gapNote}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
