"use client";

import React from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cpu,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { STARTUP_PRESETS, type FounderProfileInput } from "@/lib/validation";

interface OverviewSectionProps {
  onGoToInputs: () => void;
  onQuickStartPreset: (presetData: FounderProfileInput) => void;
  onGoToTab: (tab: "economics" | "calendar" | "scorer" | "simulator_utm") => void;
}

export function OverviewSection({
  onGoToInputs,
  onQuickStartPreset,
  onGoToTab,
}: OverviewSectionProps) {
  return (
    <div className="space-y-8">
      {/* Executive Hero Info Card */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
              <Cpu className="h-3.5 w-3.5" />
              Industries Vertical • Autonomous Growth &amp; GTM Decision Engine
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Stop guessing marketing budgets. Make unit-economics-backed growth decisions.
            </h2>

            <p className="text-sm leading-relaxed text-slate-600">
              First-time startup founders and small businesses often waste scarce capital on paid ads before fixing conversion leaks or knowing their safe Customer Acquisition Cost (CAC).{" "}
              <strong className="text-slate-900">LaunchPulse AI</strong> combines a deterministic financial rule engine with context-aware Gemini AI so every rupee and social campaign is grounded in real business math.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onGoToInputs}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
              >
                Enter Business &amp; Funnel Inputs
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onGoToTab("economics")}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <BarChart3 className="h-4 w-4 text-indigo-600" />
                View Sample Analysis
              </button>
            </div>

            <div className="pt-2">
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Or Test Immediately With a Real Startup Scenario:
              </span>
              <div className="flex flex-wrap gap-2">
                {STARTUP_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onQuickStartPreset(preset.data)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-900"
                  >
                    {preset.label}{" "}
                    <span className="text-slate-400">({preset.badge})</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 shadow-md">
              <img
                src="/visuals/unit-economics.svg"
                alt="LaunchPulse AI Unit Economics and 3:1 LTV:CAC Guardrail Preview"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities & Product Visuals */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <img
            src="/visuals/unit-economics.svg"
            alt="Unit Economics and Paid Ad Threshold Guardrails"
            className="h-44 w-full border-b border-slate-100 bg-slate-950 object-cover"
          />
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
                <ShieldCheck className="h-4 w-4" />
                Financial Guardrails
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Rule-Engine Channel Allocation
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Automatically blocks wasteful Meta/Google ad spend below ₹8,000/mo or during pre-launch, enforcing a 3:1 LTV:CAC ceiling across 6 channels.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onGoToTab("economics")}
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
            >
              Open Rule-Engine Tab <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <img
            src="/visuals/funnel-diagnostic.svg"
            alt="Funnel Bottleneck Diagnostic Visualization"
            className="h-44 w-full border-b border-slate-100 bg-slate-950 object-cover"
          />
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
                <Layers className="h-4 w-4" />
                Bottleneck Detection
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Funnel Leak &amp; ROI Simulator
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Pinpoints whether your startup is leaking at Top-of-Funnel Reach, Offer Trust (&lt;3%), or Sales Closing (&lt;15%), plus live What-If sliders.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onGoToTab("simulator_utm")}
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
            >
              Open ROI Simulator &amp; UTM <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <img
            src="/visuals/gtm-execution.svg"
            alt="7-Day Action Calendar and Ad Copy Scorer Preview"
            className="h-44 w-full border-b border-slate-100 bg-slate-950 object-cover"
          />
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Execution Co-Pilot
              </div>
              <h3 className="text-base font-bold text-slate-900">
                7-Day Calendar &amp; Pitch Scorer
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Generates channel-matched daily posts, A/B headlines, copy scoring (Hook, Clarity, Persona, CTA), and one-click Markdown/CSV exports.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onGoToTab("scorer")}
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
            >
              Open Ad / Pitch Scorer <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
