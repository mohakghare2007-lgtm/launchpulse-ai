"use client";

import React, { useState } from "react";
import {
  Calendar,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Link2,
  Loader2,
  MessageSquareWarning,
  Sliders,
} from "lucide-react";
import { simulateWhatIf, type DecisionReport } from "@/lib/decision-engine";
import type { CritiqueResult } from "@/lib/gemini-service";
import {
  buildUtmUrl,
  calendarToCsv,
  strategyToMarkdown,
  type GeneratedStrategy,
} from "@/lib/utm";
import type { CritiqueRequestInput, FounderProfileInput } from "@/lib/validation";

interface ExecutionWorkspaceProps {
  profile: FounderProfileInput;
  report: DecisionReport;
  strategy: GeneratedStrategy;
}

type TabId = "calendar" | "scorer" | "simulator" | "utm";

export function ExecutionWorkspace({
  profile,
  report,
  strategy,
}: ExecutionWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabId>("calendar");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Copy Scorer state
  const [critiqueChannel, setCritiqueChannel] =
    useState<CritiqueRequestInput["channel"]>("Instagram Reels / Shorts");
  const [draftCopy, setDraftCopy] = useState(
    `Hey check out ${profile.startupName}! We make ${profile.tagline}. Buy now!`
  );
  const [critiqueLoading, setCritiqueLoading] = useState(false);
  const [critiqueError, setCritiqueError] = useState<string | null>(null);
  const [critiqueResult, setCritiqueResult] = useState<CritiqueResult | null>(null);

  // What-If Simulator state
  const [simBudget, setSimBudget] = useState(profile.monthlyBudget);
  const [simConvLift, setSimConvLift] = useState(1.25);

  // UTM Builder state
  const [utmBaseUrl, setUtmBaseUrl] = useState(
    profile.websiteUrl || "https://yourstartup.in"
  );
  const [utmSource, setUtmSource] = useState("instagram");
  const [utmMedium, setUtmMedium] = useState("organic_reels");
  const [utmCampaign, setUtmCampaign] = useState("launch_week_1");
  const [utmContent, setUtmContent] = useState("hook_a");

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCritiqueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCritiqueError(null);
    setCritiqueLoading(true);
    try {
      const res = await fetch("/api/critique", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          channel: critiqueChannel,
          draftCopy,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCritiqueError(json.error || "Failed to evaluate draft copy.");
      } else {
        setCritiqueResult(json.critique);
      }
    } catch {
      setCritiqueError("Network error while scoring draft copy.");
    } finally {
      setCritiqueLoading(false);
    }
  };

  const simResult = simulateWhatIf(profile, report, simConvLift, simBudget);
  const builtUtm = buildUtmUrl({
    baseUrl: utmBaseUrl,
    source: utmSource,
    medium: utmMedium,
    campaign: utmCampaign,
    content: utmContent,
  });

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "calendar", label: "7-Day Execution Plan", icon: <Calendar className="h-3.5 w-3.5" /> },
    { id: "scorer", label: "Ad / Pitch Scorer", icon: <MessageSquareWarning className="h-3.5 w-3.5" /> },
    { id: "simulator", label: "ROI Simulator", icon: <Sliders className="h-3.5 w-3.5" /> },
    { id: "utm", label: "UTM Link Builder", icon: <Link2 className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Workspace Tabs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Growth Execution Tools">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadFile(
                `${profile.startupName.toLowerCase().replace(/\s+/g, "-")}-gtm-brief.md`,
                strategyToMarkdown(profile, report, strategy),
                "text/markdown"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Brief (.md)
          </button>
          <button
            type="button"
            onClick={() =>
              downloadFile(
                `${profile.startupName.toLowerCase().replace(/\s+/g, "-")}-7day-calendar.csv`,
                calendarToCsv(strategy.sevenDayCalendar),
                "text/csv"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* TAB 1: 7-Day Action Calendar */}
      {activeTab === "calendar" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              Positioning &amp; Strategic Angle
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {strategy.positioningStatement}
            </p>
            <p className="mt-1 text-xs text-slate-600">{strategy.primaryAngle}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="mb-2 text-xs font-bold text-slate-800">
                A/B Headline Tests (Landing &amp; Bio)
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {strategy.abHeadlines.map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="mb-2 text-xs font-bold text-slate-800">
                48-Hour Quick Wins
              </div>
              <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-700">
                {strategy.quickWins48h.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            {strategy.sevenDayCalendar.map((item) => {
              const fullDraft = `${item.hook}\n\n${item.body}\n\n${item.cta}`;
              const copyKey = `day-${item.day}`;
              return (
                <div
                  key={item.day}
                  className="rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
                        Day {item.day}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {item.channel}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {item.format}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-slate-500">
                        {item.bestTimeIst}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(copyKey, fullDraft)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {copiedId === copyKey ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy Post
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 text-xs font-bold text-slate-800">
                    Hook: {item.hook}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.body}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px]">
                    <span className="font-semibold text-indigo-700">
                      CTA: {item.cta}
                    </span>
                    <span className="text-slate-500">
                      KPI: {item.kpiToTrack}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Ad / Pitch Copy Scorer */}
      {activeTab === "scorer" && (
        <div className="space-y-4">
          <form onSubmit={handleCritiqueSubmit} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="critiqueChannel" className="text-xs font-bold text-slate-800">
                Target Channel for This Draft
              </label>
              <select
                id="critiqueChannel"
                value={critiqueChannel}
                onChange={(e) =>
                  setCritiqueChannel(e.target.value as CritiqueRequestInput["channel"])
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value="Instagram Reels / Shorts">Instagram Reels / Shorts</option>
                <option value="LinkedIn Post">LinkedIn Post</option>
                <option value="WhatsApp Broadcast">WhatsApp Broadcast</option>
                <option value="Cold DM / Outreach">Cold DM / Outreach</option>
                <option value="Meta / Google Ad">Meta / Google Ad</option>
              </select>
            </div>

            <textarea
              rows={4}
              value={draftCopy}
              onChange={(e) => setDraftCopy(e.target.value)}
              placeholder="Paste your rough ad caption, LinkedIn post, or WhatsApp pitch..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />

            {critiqueError && (
              <p className="text-xs font-semibold text-red-600">{critiqueError}</p>
            )}

            <button
              type="submit"
              disabled={critiqueLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {critiqueLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Score Draft &amp; Generate High-Converting Rewrite
            </button>
          </form>

          {critiqueResult && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">
                  Conversion Copy Score: {critiqueResult.totalScore}/100
                </span>
                <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {critiqueResult.engineMode === "GEMINI_LIVE"
                    ? "Gemini 2.5 Flash"
                    : "Heuristic + Rule Scorer"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Hook", critiqueResult.breakdown.hookStrength],
                  ["Clarity", critiqueResult.breakdown.clarity],
                  ["Persona Fit", critiqueResult.breakdown.personaFit],
                  ["CTA Power", critiqueResult.breakdown.ctaPower],
                ].map(([label, score]) => (
                  <div key={String(label)} className="rounded-lg bg-white p-2.5 text-center shadow-xs">
                    <div className="text-[11px] text-slate-500">{label}</div>
                    <div className="text-base font-extrabold text-indigo-700">
                      {score}/25
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-red-100 bg-white p-3">
                  <div className="mb-1 text-xs font-bold text-red-700">Issues Caught</div>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
                    {critiqueResult.issuesDetected.map((issue, idx) => (
                      <li key={idx}>{issue}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-emerald-100 bg-white p-3">
                  <div className="mb-1 text-xs font-bold text-emerald-700">Strengths</div>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
                    {critiqueResult.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-lg border border-indigo-200 bg-white p-3.5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-700">
                    Improved Rewrite for {critiqueChannel}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("rewrite", critiqueResult.rewrittenCopy)}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedId === "rewrite" ? "Copied ✓" : "Copy Rewrite"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800">
                  {critiqueResult.rewrittenCopy}
                </pre>
                <p className="mt-2 text-[11px] text-slate-500">
                  <strong>Why this converts better:</strong> {critiqueResult.whyItWorksBetter}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: What-If ROI Simulator */}
      {activeTab === "simulator" && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Test how improving your conversion copy or adjusting your monthly spend impacts customer acquisition and profit.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex justify-between text-xs font-bold text-slate-800">
                <label htmlFor="simBudget">Simulated Monthly Budget</label>
                <span className="text-indigo-700">
                  ₹{simBudget.toLocaleString("en-IN")}
                </span>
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

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
        </div>
      )}

      {/* TAB 4: UTM Campaign Link Builder */}
      {activeTab === "utm" && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Never post un-tracked links on social media. Generate clean UTM links so you know which channel actually brought paying customers.
          </p>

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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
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
                  className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
                <input
                  aria-label="UTM Content Variant"
                  type="text"
                  value={utmContent}
                  onChange={(e) => setUtmContent(e.target.value)}
                  placeholder="hook_a"
                  className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-indigo-700">
                Ready-to-Share Tracked URL
              </span>
              <button
                type="button"
                onClick={() => copyText("utm-url", builtUtm)}
                className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
              >
                {copiedId === "utm-url" ? "Copied ✓" : "Copy UTM Link"}
              </button>
            </div>
            <p className="break-all font-mono text-xs text-slate-800">{builtUtm}</p>
          </div>
        </div>
      )}
    </div>
  );
}
