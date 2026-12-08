"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  Copy,
  Link2,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { simulateWhatIf, type DecisionReport } from "@/lib/decision-engine";
import { buildUtmUrl } from "@/lib/utm";
import type { FounderProfileInput } from "@/lib/validation";

interface SavedScenario {
  id: string;
  name: string;
  budget: number;
  convLift: number;
  marginPct: number;
  effectiveCac: number;
  projectedCustomers: number;
  projectedGrossProfit: number;
  netGain: number;
}

interface DigitalTwinSimulatorProps {
  profile: FounderProfileInput;
  report: DecisionReport;
}

export function DigitalTwinSimulator({
  profile,
  report,
}: DigitalTwinSimulatorProps) {
  const [simBudget, setSimBudget] = useState<number>(profile.monthlyBudget);
  const [simConvLift, setSimConvLift] = useState<number>(1.3);
  const [simMarginPct, setSimMarginPct] = useState<number>(
    profile.grossMarginPct
  );
  const storageKey = `lp_twin_scenarios_${profile.startupName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")}`;

  const [scenarioLabel, setScenarioLabel] = useState<string>(
    "Lean Funnel Boost"
  );
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedScenarios(parsed.slice(0, 5));
      } else {
        setSavedScenarios([]);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [storageKey]);

  const persistScenarios = (items: SavedScenario[]) => {
    setSavedScenarios(items);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // Ignore storage quota / private-mode failures
    }
  };

  const [utmSource, setUtmSource] = useState("instagram");
  const [utmMedium, setUtmMedium] = useState("reel");
  const [utmCampaign, setUtmCampaign] = useState("founder_launch_week1");
  const [copiedUtm, setCopiedUtm] = useState(false);

  const baseline = useMemo(
    () =>
      simulateWhatIf(profile, report, 1.0, Math.max(500, profile.monthlyBudget)),
    [profile, report]
  );

  const simulatedProfile = useMemo(
    () => ({
      ...profile,
      grossMarginPct: simMarginPct,
    }),
    [profile, simMarginPct]
  );

  const simResult = useMemo(
    () => simulateWhatIf(simulatedProfile, report, simConvLift, simBudget),
    [simulatedProfile, report, simConvLift, simBudget]
  );

  const profitDelta = simResult.netGain - baseline.netGain;
  const customerDelta = simResult.projectedCustomers - baseline.projectedCustomers;
  const cacDelta = simResult.effectiveCac - baseline.effectiveCac;

  const maxBarRevenue = Math.max(
    baseline.projectedGrossProfit,
    simResult.projectedGrossProfit,
    1000
  );

  const handleSaveScenario = () => {
    const cleanName =
      scenarioLabel.trim() || `Scenario #${savedScenarios.length + 1}`;
    const entry: SavedScenario = {
      id: `${Date.now()}`,
      name: cleanName,
      budget: simBudget,
      convLift: simConvLift,
      marginPct: simMarginPct,
      effectiveCac: simResult.effectiveCac,
      projectedCustomers: simResult.projectedCustomers,
      projectedGrossProfit: simResult.projectedGrossProfit,
      netGain: simResult.netGain,
    };
    persistScenarios([entry, ...savedScenarios].slice(0, 5));
  };

  const resetSliders = () => {
    setSimBudget(profile.monthlyBudget);
    setSimConvLift(1.0);
    setSimMarginPct(profile.grossMarginPct);
  };

  const utmUrl = buildUtmUrl({
    baseUrl: profile.websiteUrl || "https://yourstartup.com",
    source: utmSource,
    medium: utmMedium,
    campaign: utmCampaign,
  });

  const handleCopyUtm = async () => {
    await navigator.clipboard.writeText(utmUrl);
    setCopiedUtm(true);
    setTimeout(() => setCopiedUtm(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cmd-border bg-cmd-card p-5">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-cmd-lime" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-cmd-lime">
              DIGITAL TWIN SIMULATOR
            </span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-cmd-text">
            Before → After Unit Economics Stress Test
          </h2>
          <p className="mt-0.5 text-xs text-cmd-muted">
            Adjust capital, funnel conversion lift, and margin to model outcomes
            before spending a rupee.
          </p>
        </div>

        <button
          type="button"
          onClick={resetSliders}
          className="inline-flex items-center gap-1.5 rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs font-medium text-cmd-muted transition hover:text-cmd-text"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Baseline
        </button>
      </div>

      {/* Main Split: Left Large Sliders | Right BEFORE -> AFTER Visual */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Interactive Sliders */}
        <div className="space-y-5 rounded-2xl border border-cmd-border bg-cmd-card p-5 lg:col-span-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cmd-teal">
            SIMULATION VARIABLES
          </p>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="twin-budget" className="font-semibold text-cmd-text">
                Monthly GTM Budget
              </label>
              <span className="rounded bg-cmd-bg px-2 py-0.5 font-mono font-bold text-cmd-lime">
                ₹{simBudget.toLocaleString("en-IN")}
              </span>
            </div>
            <input
              id="twin-budget"
              type="range"
              min={500}
              max={100000}
              step={500}
              value={simBudget}
              onChange={(e) => setSimBudget(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer accent-[#B7F36B]"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-cmd-muted">
              <span>₹500</span>
              <span>Current: ₹{profile.monthlyBudget.toLocaleString("en-IN")}</span>
              <span>₹1,00,000</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="twin-conv" className="font-semibold text-cmd-text">
                Funnel Conversion Multiplier
              </label>
              <span className="rounded bg-cmd-bg px-2 py-0.5 font-mono font-bold text-cmd-teal">
                {simConvLift.toFixed(1)}x
              </span>
            </div>
            <input
              id="twin-conv"
              type="range"
              min={0.8}
              max={2.5}
              step={0.1}
              value={simConvLift}
              onChange={(e) => setSimConvLift(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer accent-[#38D9B5]"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-cmd-muted">
              <span>0.8x (Dip)</span>
              <span>1.0x Baseline</span>
              <span>2.5x Optimized</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="twin-margin" className="font-semibold text-cmd-text">
                Gross Margin Sensitivity (%)
              </label>
              <span className="rounded bg-cmd-bg px-2 py-0.5 font-mono font-bold text-cmd-text">
                {simMarginPct}%
              </span>
            </div>
            <input
              id="twin-margin"
              type="range"
              min={15}
              max={95}
              step={1}
              value={simMarginPct}
              onChange={(e) => setSimMarginPct(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer accent-[#B7F36B]"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-cmd-muted">
              <span>15%</span>
              <span>Current: {profile.grossMarginPct}%</span>
              <span>95%</span>
            </div>
          </div>

          {/* Save Scenario Controls */}
          <div className="border-t border-cmd-border pt-4">
            <label
              htmlFor="scenario-name"
              className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-cmd-muted"
            >
              Snapshot This Simulation
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="scenario-name"
                type="text"
                value={scenarioLabel}
                onChange={(e) => setScenarioLabel(e.target.value)}
                placeholder="Scenario name..."
                className="w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs text-cmd-text outline-none focus:border-cmd-lime"
              />
              <button
                type="button"
                onClick={handleSaveScenario}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-cmd-lime px-3.5 py-2 text-xs font-bold text-[#090D12] transition hover:brightness-105"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Large BEFORE -> AFTER Comparison */}
        <div className="space-y-4 rounded-2xl border border-cmd-border bg-cmd-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cmd-lime">
              LIVE DIGITAL TWIN DELTA · BEFORE → AFTER
            </p>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                profitDelta >= 0
                  ? "bg-cmd-lime/15 text-cmd-lime"
                  : "bg-cmd-danger/15 text-cmd-danger"
              }`}
            >
              {profitDelta >= 0 ? "+" : ""}
              ₹{Math.round(profitDelta).toLocaleString("en-IN")} Net Delta
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Metric 1: Effective CAC */}
            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-4">
              <p className="font-mono text-[10px] uppercase text-cmd-muted">
                Effective CAC
              </p>
              <div className="mt-2 flex items-center gap-2 font-mono">
                <span className="text-xs text-cmd-muted line-through">
                  ₹{Math.round(baseline.effectiveCac)}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-cmd-lime" />
                <span className="text-xl font-bold tabular-nums text-cmd-text">
                  ₹{Math.round(simResult.effectiveCac)}
                </span>
              </div>
              <p
                className={`mt-1.5 font-mono text-[11px] ${
                  cacDelta <= 0 ? "text-cmd-teal" : "text-cmd-warn"
                }`}
              >
                {cacDelta <= 0
                  ? `${Math.abs(Math.round(cacDelta))} cheaper per buyer`
                  : `+₹${Math.round(cacDelta)} higher CAC`}
              </p>
            </div>

            {/* Metric 2: Projected Customers */}
            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-4">
              <p className="font-mono text-[10px] uppercase text-cmd-muted">
                Est. New Customers
              </p>
              <div className="mt-2 flex items-center gap-2 font-mono">
                <span className="text-xs text-cmd-muted">
                  {baseline.projectedCustomers}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-cmd-lime" />
                <span className="text-xl font-bold tabular-nums text-cmd-lime">
                  {simResult.projectedCustomers}
                </span>
              </div>
              <p className="mt-1.5 font-mono text-[11px] text-cmd-muted">
                {customerDelta >= 0 ? "+" : ""}
                {customerDelta} buyers/mo
              </p>
            </div>

            {/* Metric 3: Net Gain */}
            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-4">
              <p className="font-mono text-[10px] uppercase text-cmd-muted">
                Projected Net Gain
              </p>
              <div className="mt-2 flex items-center gap-2 font-mono">
                <span className="text-xs text-cmd-muted">
                  ₹{Math.round(baseline.netGain).toLocaleString("en-IN")}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-cmd-lime" />
                <span
                  className={`text-xl font-bold tabular-nums ${
                    simResult.netGain >= 0 ? "text-cmd-teal" : "text-cmd-danger"
                  }`}
                >
                  ₹{Math.round(simResult.netGain).toLocaleString("en-IN")}
                </span>
              </div>
              <p className="mt-1.5 font-mono text-[11px] text-cmd-muted">
                Gross Profit: ₹
                {Math.round(simResult.projectedGrossProfit).toLocaleString(
                  "en-IN"
                )}
              </p>
            </div>
          </div>

          {/* Visual Comparison Bars */}
          <div className="rounded-xl border border-cmd-border bg-cmd-bg p-4">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-semibold text-cmd-text">
                Gross Profit Trajectory Comparison
              </span>
              <span className="font-mono text-[11px] text-cmd-muted">
                Max Safe CAC Guardrail: ₹{report.unitEconomics.maxAffordableCac}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between font-mono text-[11px] text-cmd-muted">
                  <span>BEFORE (Baseline)</span>
                  <span>
                    ₹{Math.round(baseline.projectedGrossProfit).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-cmd-card">
                  <div
                    className="h-full rounded-full bg-cmd-muted/60 transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          6,
                          Math.round(
                            (baseline.projectedGrossProfit / maxBarRevenue) * 100
                          )
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono text-[11px] text-cmd-lime">
                  <span>AFTER (Digital Twin)</span>
                  <span>
                    ₹
                    {Math.round(simResult.projectedGrossProfit).toLocaleString(
                      "en-IN"
                    )}
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-cmd-card">
                  <div
                    className="h-full rounded-full bg-cmd-lime transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          6,
                          Math.round(
                            (simResult.projectedGrossProfit / maxBarRevenue) *
                              100
                          )
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Scenario Comparison Grid */}
      {savedScenarios.length > 0 && (
        <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-cmd-teal" />
              <h3 className="text-sm font-bold text-cmd-text">
                Saved Scenario Snapshots ({savedScenarios.length}/5)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => persistScenarios([])}
              className="inline-flex items-center gap-1 text-xs text-cmd-muted hover:text-cmd-danger"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {savedScenarios.map((sc) => (
              <div
                key={sc.id}
                className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cmd-text">
                    {sc.name}
                  </span>
                  <span className="font-mono text-[11px] text-cmd-lime">
                    ₹{sc.budget.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px]">
                  <div>
                    <p className="text-cmd-muted">Lift</p>
                    <p className="font-semibold text-cmd-text">
                      {sc.convLift.toFixed(1)}x
                    </p>
                  </div>
                  <div>
                    <p className="text-cmd-muted">Buyers</p>
                    <p className="font-semibold text-cmd-teal">
                      {sc.projectedCustomers}
                    </p>
                  </div>
                  <div>
                    <p className="text-cmd-muted">Net</p>
                    <p
                      className={`font-semibold ${
                        sc.netGain >= 0 ? "text-cmd-lime" : "text-cmd-danger"
                      }`}
                    >
                      ₹{Math.round(sc.netGain).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* UTM Tracking Link Builder */}
      <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-cmd-teal" />
          <h3 className="text-sm font-bold text-cmd-text">
            Campaign UTM Attribution Builder
          </h3>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="twin-utm-source"
              className="block font-mono text-[10px] uppercase text-cmd-muted"
            >
              Source
            </label>
            <input
              id="twin-utm-source"
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
              className="mt-1 w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs text-cmd-text outline-none focus:border-cmd-lime"
            />
          </div>
          <div>
            <label
              htmlFor="twin-utm-medium"
              className="block font-mono text-[10px] uppercase text-cmd-muted"
            >
              Medium
            </label>
            <input
              id="twin-utm-medium"
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
              className="mt-1 w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs text-cmd-text outline-none focus:border-cmd-lime"
            />
          </div>
          <div>
            <label
              htmlFor="twin-utm-campaign"
              className="block font-mono text-[10px] uppercase text-cmd-muted"
            >
              Campaign
            </label>
            <input
              id="twin-utm-campaign"
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              className="mt-1 w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs text-cmd-text outline-none focus:border-cmd-lime"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cmd-border bg-cmd-bg p-3">
          <code className="break-all font-mono text-[11px] text-cmd-teal">
            {utmUrl}
          </code>
          <button
            type="button"
            onClick={handleCopyUtm}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-cmd-lime/40 bg-cmd-lime/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-cmd-lime hover:bg-cmd-lime/20"
          >
            {copiedUtm ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy UTM
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
