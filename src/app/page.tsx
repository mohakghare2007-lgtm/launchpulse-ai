"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Building2, Rocket, X } from "lucide-react";
import { DecisionDashboard } from "@/components/DecisionDashboard";
import { ExecutionWorkspace } from "@/components/ExecutionWorkspace";
import { StartupProfileForm } from "@/components/StartupProfileForm";
import { runDecisionEngine, type DecisionReport } from "@/lib/decision-engine";
import type { GeneratedStrategy } from "@/lib/utm";
import { STARTUP_PRESETS, type FounderProfileInput } from "@/lib/validation";

export default function HomePage() {
  const initialProfile = STARTUP_PRESETS[0].data;
  const [profile, setProfile] = useState<FounderProfileInput>(initialProfile);
  const [report, setReport] = useState<DecisionReport>(() =>
    runDecisionEngine(initialProfile)
  );
  const [strategy, setStrategy] = useState<GeneratedStrategy | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLogicModal, setShowLogicModal] = useState(false);

  const executePlan = async (targetProfile: FounderProfileInput) => {
    setIsSubmitting(true);
    setApiError(null);
    setFieldErrors({});

    try {
      const res = await fetch("/api/strategy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(targetProfile),
      });
      const json = await res.json();

      if (!res.ok) {
        setApiError(json.error || "Unable to compute strategy. Check your inputs.");
        if (json.fieldErrors) {
          setFieldErrors(json.fieldErrors);
        }
        return;
      }

      setReport(json.report);
      setStrategy(json.strategy);
    } catch {
      setApiError("Network error while connecting to the decision server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    void executePlan(initialProfile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executePlan(profile);
  };

  const handlePresetSelect = (presetData: FounderProfileInput) => {
    setProfile(presetData);
    void executePlan(presetData);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Rocket className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                LaunchPulse AI
              </h1>
              <p className="text-xs text-slate-500">
                Founder Growth, Unit Economics &amp; GTM Decision Engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">
              <Building2 className="h-3.5 w-3.5" />
              Vertical: Industries
            </span>
            <button
              type="button"
              onClick={() => setShowLogicModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Decision Rules &amp; Formulas
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {apiError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {apiError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5">
            <StartupProfileForm
              profile={profile}
              fieldErrors={fieldErrors}
              isSubmitting={isSubmitting}
              onChange={setProfile}
              onSelectPreset={handlePresetSelect}
              onSubmit={handleSubmit}
            />
          </div>

          {/* Right Column: Decision Engine + Execution Tools */}
          <div className="space-y-6 lg:col-span-7">
            <DecisionDashboard report={report} engineMode={strategy?.engineMode} />

            {strategy ? (
              <ExecutionWorkspace
                profile={profile}
                report={report}
                strategy={strategy}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Generating your 7-day execution plan and growth toolkit...
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Underlying Rules Modal */}
      {showLogicModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logicModalTitle"
        >
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 id="logicModalTitle" className="text-base font-bold text-slate-900">
                How LaunchPulse AI Makes Decisions
              </h2>
              <button
                type="button"
                onClick={() => setShowLogicModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700">
              <p>
                Unlike generic AI caption generators, LaunchPulse AI computes{" "}
                <strong>deterministic unit-economics guardrails</strong> before calling Gemini:
              </p>
              <ul className="list-disc space-y-2 pl-4">
                <li>
                  <strong>3:1 LTV:CAC Ceiling:</strong>{" "}
                  <code>Max Safe CAC = (Price × Margin% × Repeat Orders/Yr) / 3</code>. Flags warnings if blended acquisition cost violates sustainability.
                </li>
                <li>
                  <strong>RULE_MIN_PAID_BUDGET:</strong> Monthly budgets under{" "}
                  <code>₹8,000</code> block Meta &amp; Google paid ads so founders don&apos;t burn small capital in ad-algorithm learning phases.
                </li>
                <li>
                  <strong>RULE_PRELAUNCH_NO_ADS:</strong> Idea/Pre-launch startups have paid ads frozen until messaging &amp; offer conversion are organically validated.
                </li>
                <li>
                  <strong>RULE_FIX_LEAK_BEFORE_SCALE:</strong> If Visit-to-Lead &lt; 3% or Lead-to-Close &lt; 15%, paid acquisition is throttled and budget shifts to trust-building WhatsApp &amp; founder credibility channels.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
