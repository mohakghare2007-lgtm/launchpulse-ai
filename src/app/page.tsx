"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  LayoutDashboard,
  MessageSquareWarning,
  Rocket,
  Sliders,
  TrendingUp,
  X,
} from "lucide-react";
import { DecisionDashboard } from "@/components/DecisionDashboard";
import { ExecutionWorkspace } from "@/components/ExecutionWorkspace";
import { OverviewSection } from "@/components/OverviewSection";
import { PulseBotWidget } from "@/components/PulseBotWidget";
import { StartupProfileForm } from "@/components/StartupProfileForm";
import { SurvivalBenchmarkPanel } from "@/components/SurvivalBenchmarkPanel";
import { runDecisionEngine, type DecisionReport } from "@/lib/decision-engine";
import type { GeneratedStrategy } from "@/lib/utm";
import { STARTUP_PRESETS, type FounderProfileInput } from "@/lib/validation";

type MainTab =
  | "overview"
  | "inputs"
  | "economics"
  | "survival"
  | "calendar"
  | "scorer"
  | "simulator_utm";

export default function HomePage() {
  const initialProfile = STARTUP_PRESETS[0].data;
  const [activeTab, setActiveTab] = useState<MainTab>("overview");
  const [profile, setProfile] = useState<FounderProfileInput>(initialProfile);
  const [report, setReport] = useState<DecisionReport>(() =>
    runDecisionEngine(initialProfile)
  );
  const [strategy, setStrategy] = useState<GeneratedStrategy | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLogicModal, setShowLogicModal] = useState(false);

  const executePlan = async (
    targetProfile: FounderProfileInput,
    switchToEconomics = false
  ) => {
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
      if (switchToEconomics) {
        setActiveTab("economics");
      }
    } catch {
      setApiError("Network error while connecting to the decision server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    void executePlan(initialProfile, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executePlan(profile, true);
  };

  const handlePresetSelect = (presetData: FounderProfileInput) => {
    setProfile(presetData);
    setReport(runDecisionEngine(presetData));
    void executePlan(presetData, false);
  };

  const handleQuickStartFromOverview = (presetData: FounderProfileInput) => {
    setProfile(presetData);
    setReport(runDecisionEngine(presetData));
    void executePlan(presetData, true);
  };

  const navTabs: { id: MainTab; label: string; icon: React.ReactNode }[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: "inputs",
      label: "Business & Funnel Inputs",
      icon: <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: "economics",
      label: "Rule-Engine & Channel Allocation",
      icon: <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: "survival",
      label: "Survival & Competitors",
      icon: <Activity className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: "calendar",
      label: "7-Day Execution Plan",
      icon: <Calendar className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: "scorer",
      label: "Ad / Pitch Scorer",
      icon: <MessageSquareWarning className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: "simulator_utm",
      label: "ROI Simulator & UTM",
      icon: <Sliders className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Keyboard Accessibility Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-950 focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Executive Brand Header */}
      <header className="bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                aria-hidden="true"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 text-white shadow-md"
              >
                <Rocket className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl font-extrabold tracking-tight text-white">
                    LaunchPulse AI
                  </h1>
                  <span className="rounded-md border border-indigo-400/30 bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                    GTM Engine
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Autonomous Unit-Economics, Budget Guardrails &amp; Growth Execution for Founders
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 sm:inline-flex sm:items-center sm:gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Industries Vertical
              </span>
              <button
                type="button"
                onClick={() => setShowLogicModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <BookOpen className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                Decision Rules &amp; Formulas
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated Top Navigation Tabs */}
        <div className="border-t border-slate-800/80 bg-slate-900/90">
          <nav
            className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6"
            aria-label="Primary Workspace Tabs"
            role="tablist"
          >
            {navTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    isActive
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Active Startup Context Strip */}
      {activeTab !== "overview" && (
        <div className="border-b border-slate-200 bg-white" aria-live="polite">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-slate-600">
              <span className="font-bold text-slate-900">{profile.startupName}</span>
              <span aria-hidden="true">•</span>
              <span>Budget: ₹{profile.monthlyBudget.toLocaleString("en-IN")}/mo</span>
              <span aria-hidden="true">•</span>
              <span>
                Readiness:{" "}
                <strong className="text-indigo-700">{report.readinessScore}/100</strong>
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              Active Engine:{" "}
              {strategy?.engineMode === "GEMINI_LIVE"
                ? "Google Gemini 2.5 Flash + Rule Engine"
                : "Deterministic Rule Engine"}
            </span>
          </div>
        </div>
      )}

      {/* Main Focused Tab Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-6"
      >
        {apiError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {apiError}
          </div>
        )}

        <div
          id={`panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
        >
          {activeTab === "overview" && (
            <OverviewSection
              onGoToInputs={() => setActiveTab("inputs")}
              onQuickStartPreset={handleQuickStartFromOverview}
              onGoToTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === "inputs" && (
            <div className="mx-auto max-w-3xl">
              <StartupProfileForm
                profile={profile}
                fieldErrors={fieldErrors}
                isSubmitting={isSubmitting}
                onChange={setProfile}
                onSelectPreset={handlePresetSelect}
                onSubmit={handleSubmit}
              />
            </div>
          )}

          {activeTab === "economics" && (
            <DecisionDashboard report={report} engineMode={strategy?.engineMode} />
          )}

          {activeTab === "survival" && (
            <SurvivalBenchmarkPanel
              key={`survival-${profile.startupName}`}
              profile={profile}
              report={report}
            />
          )}

          {(activeTab === "calendar" ||
            activeTab === "scorer" ||
            activeTab === "simulator_utm") &&
            (strategy ? (
              <ExecutionWorkspace
                key={profile.startupName}
                section={activeTab}
                profile={profile}
                report={report}
                strategy={strategy}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading your execution strategy...
              </div>
            ))}
        </div>
      </main>

      {/* Executive Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span>
            <strong className="text-slate-700">LaunchPulse AI</strong> • Build Smarter Ecosystems (Industries Vertical)
          </span>
          <span>
            Powered by Google Gemini API (<code>@google/genai</code>) &amp; Deterministic Unit-Economics Guardrails
          </span>
        </div>
      </footer>

      {/* Bottom-Right AI Growth Chatbot */}
      <PulseBotWidget profile={profile} report={report} />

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
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <X className="h-5 w-5" aria-hidden="true" />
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
