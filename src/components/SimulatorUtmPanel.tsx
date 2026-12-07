"use client";

import React, { useState } from "react";
import { Link2, Sliders } from "lucide-react";
import { simulateWhatIf, type DecisionReport } from "@/lib/decision-engine";
import { buildUtmUrl } from "@/lib/utm";
import type { FounderProfileInput } from "@/lib/validation";

interface SimulatorUtmPanelProps {
  profile: FounderProfileInput;
  report: DecisionReport;
}

export function SimulatorUtmPanel({ profile, report }: SimulatorUtmPanelProps) {
  const [simBudget, setSimBudget] = useState(profile.monthlyBudget);
  const [simConvLift, setSimConvLift] = useState(1.25);

  const [utmBaseUrl, setUtmBaseUrl] = useState(
    profile.websiteUrl || "https://yourstartup.in"
  );
  const [utmSource, setUtmSource] = useState("instagram");
  const [utmMedium, setUtmMedium] = useState("organic_reels");
  const [utmCampaign, setUtmCampaign] = useState("launch_week_1");
  const [utmContent, setUtmContent] = useState("hook_a");
  const [copiedUtm, setCopiedUtm] = useState(false);

  const simResult = simulateWhatIf(profile, report, simConvLift, simBudget);
  const builtUtm = buildUtmUrl({
    baseUrl: utmBaseUrl,
    source: utmSource,
    medium: utmMedium,
    campaign: utmCampaign,
    content: utmContent,
  });

  const copyUtm = () => {
    navigator.clipboard.writeText(builtUtm);
    setCopiedUtm(true);
    setTimeout(() => setCopiedUtm(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* What-If ROI Simulator */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Sliders className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            What-If ROI &amp; Conversion Simulator
          </h2>
          <p className="text-xs text-slate-500">
            Model how conversion improvements or spend adjustments impact monthly profit.
          </p>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex justify-between text-xs font-bold text-slate-800">
              <label htmlFor="simBudget">Simulated Monthly Budget</label>
              <span className="text-indigo-700">₹{simBudget.toLocaleString("en-IN")}</span>
            </div>
            <input
              id="simBudget"
              type="range"
              min={0}
              max={100000}
              step={500}
              value={simBudget}
              onChange={(e) => setSimBudget(Number(e.target.value))}
              className="mt-2 w-full accent-indigo-600"
            />
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex justify-between text-xs font-bold text-slate-800">
              <label htmlFor="simLift">Funnel Conversion Lift</label>
              <span className="text-emerald-700">{simConvLift.toFixed(2)}x</span>
            </div>
            <input
              id="simLift"
              type="range"
              min={0.75}
              max={2.5}
              step={0.05}
              value={simConvLift}
              onChange={(e) => setSimConvLift(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3" aria-live="polite">
          <div className="rounded-xl bg-slate-50 p-3.5 text-center">
            <div className="text-[11px] text-slate-500">Effective CAC</div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">
              ₹{simResult.effectiveCac.toLocaleString("en-IN")}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 text-center">
            <div className="text-[11px] text-slate-500">Projected Customers</div>
            <div className="mt-1 text-lg font-extrabold text-indigo-700">
              {simResult.projectedCustomers}/mo
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 text-center">
            <div className="text-[11px] text-slate-500">Gross Profit</div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">
              ₹{simResult.projectedGrossProfit.toLocaleString("en-IN")}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 text-center">
            <div className="text-[11px] text-slate-500">Net Contribution</div>
            <div
              className={`mt-1 text-lg font-extrabold ${
                simResult.netGain >= 0 ? "text-emerald-700" : "text-red-600"
              }`}
            >
              ₹{simResult.netGain.toLocaleString("en-IN")}
            </div>
          </div>
        </div>
      </section>

      {/* UTM Campaign Link Builder */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Link2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            UTM Campaign Link Builder
          </h2>
          <p className="text-xs text-slate-500">
            Generate clean tracked URLs so you know which social channel actually converts.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="utmUrl" className="mb-1 block text-xs font-semibold text-slate-700">
              Destination URL
            </label>
            <input
              id="utmUrl"
              type="text"
              value={utmBaseUrl}
              onChange={(e) => setUtmBaseUrl(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="utmSource" className="mb-1 block text-xs font-semibold text-slate-700">
              Campaign Source
            </label>
            <input
              id="utmSource"
              type="text"
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
              placeholder="instagram / linkedin / whatsapp"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="utmMedium" className="mb-1 block text-xs font-semibold text-slate-700">
              Campaign Medium
            </label>
            <input
              id="utmMedium"
              type="text"
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
              placeholder="organic_reels / paid_ad / referral"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="utmCampaign" className="mb-1 block text-xs font-semibold text-slate-700">
              Campaign Name &amp; Variant
            </label>
            <div className="flex gap-2">
              <input
                id="utmCampaign"
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="launch_week_1"
                className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              <input
                aria-label="UTM Content Variant"
                type="text"
                value={utmContent}
                onChange={(e) => setUtmContent(e.target.value)}
                placeholder="hook_a"
                className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-indigo-700">
              Ready-to-Share Tracked URL
            </span>
            <button
              type="button"
              onClick={copyUtm}
              className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {copiedUtm ? "Copied ✓" : "Copy UTM Link"}
            </button>
          </div>
          <p className="break-all font-mono text-xs text-slate-800">{builtUtm}</p>
        </div>
      </section>
    </div>
  );
}
