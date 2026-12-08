"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Menu } from "lucide-react";
import { CalendarPanel } from "@/components/CalendarPanel";
import {
  CommandPalette,
  type WorkspaceSection,
} from "@/components/CommandPalette";
import { CommandSidebar } from "@/components/CommandSidebar";
import { CopyScorerPanel } from "@/components/CopyScorerPanel";
import { DecisionDashboard } from "@/components/DecisionDashboard";
import { DigitalTwinSimulator } from "@/components/DigitalTwinSimulator";
import { GrowthAgentSplit } from "@/components/GrowthAgentSplit";
import { LandingHero } from "@/components/LandingHero";
import { OverviewWorkspace } from "@/components/OverviewWorkspace";
import { PulseBotWidget } from "@/components/PulseBotWidget";
import { RiskMonitorPanel } from "@/components/RiskMonitorPanel";
import { RulesLogicModal } from "@/components/RulesLogicModal";
import { LivePulseWave } from "@/components/StartupHealthOrb";
import { StartupProfileForm } from "@/components/StartupProfileForm";
import { SurvivalBenchmarkPanel } from "@/components/SurvivalBenchmarkPanel";
import { runDecisionEngine, type DecisionReport } from "@/lib/decision-engine";
import { runSurvivalEngine } from "@/lib/survival-engine";
import type { GeneratedStrategy } from "@/lib/utm";
import { STARTUP_PRESETS, type FounderProfileInput } from "@/lib/validation";

/**
 * Root LaunchPulse AI Command Center orchestrating Landing & Workspace views.
 */
export default function HomePage() {
  const initialProfile = STARTUP_PRESETS[0].data;

  const [viewMode, setViewMode] = useState<"landing" | "workspace">("landing");
  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>("overview");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState<FounderProfileInput>(initialProfile);
  const [report, setReport] = useState<DecisionReport>(() =>
    runDecisionEngine(initialProfile)
  );
  const [strategy, setStrategy] = useState<GeneratedStrategy | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLogicModal, setShowLogicModal] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const survival = useMemo(
    () =>
      runSurvivalEngine(profile, report, {
        cashOnHand: 250000,
        monthlyFixedCosts: 30000,
        monthlyGrowthRatePct: 12,
        competitorsText: "",
      }),
    [profile, report]
  );

  const executePlan = useCallback(
    async (targetProfile: FounderProfileInput, targetSection?: WorkspaceSection) => {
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
          setApiError(
            json.error || "Unable to compute strategy. Check your inputs."
          );
          if (json.fieldErrors) setFieldErrors(json.fieldErrors);
          return;
        }

        setReport(json.report);
        setStrategy(json.strategy);
        if (targetSection) {
          setViewMode("workspace");
          setActiveSection(targetSection);
        }
      } catch {
        setApiError("Network error while connecting to the decision server.");
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  useEffect(() => {
    let targetProfile = STARTUP_PRESETS[0].data;
    try {
      const savedTheme = window.localStorage.getItem("lp_theme");
      if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);

      const savedProfileRaw = window.localStorage.getItem("lp_active_profile");
      if (savedProfileRaw) {
        const parsed = JSON.parse(savedProfileRaw) as FounderProfileInput;
        if (
          parsed &&
          typeof parsed.startupName === "string" &&
          parsed.startupName.length >= 2
        ) {
          targetProfile = parsed;
          setProfile(parsed);
          setReport(runDecisionEngine(parsed));
        }
      }
    } catch {
      // Ignore storage restrictions
    }
    void executePlan(targetProfile);
  }, [executePlan]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem("lp_theme", theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setShowLogicModal(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const persistProfile = (next: FounderProfileInput) => {
    try {
      window.localStorage.setItem("lp_active_profile", JSON.stringify(next));
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    persistProfile(profile);
    void executePlan(profile, "intelligence");
  };

  const handlePresetSelect = (presetData: FounderProfileInput) => {
    setProfile(presetData);
    persistProfile(presetData);
    setReport(runDecisionEngine(presetData));
    void executePlan(presetData);
  };

  const handleSelectPresetById = (presetId: string) => {
    const found = STARTUP_PRESETS.find((p) => p.id === presetId);
    if (found) handlePresetSelect(found.data);
  };

  const handleLaunchDashboard = (section: WorkspaceSection = "overview") => {
    setActiveSection(section);
    setViewMode("workspace");
  };

  return (
    <div data-theme={theme} className="min-h-screen bg-cmd-bg text-cmd-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cmd-lime focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#090D12] focus:shadow-lg"
      >
        Skip to main content
      </a>

      {viewMode === "landing" ? (
        <LandingHero
          profile={profile}
          report={report}
          survival={survival}
          onLaunchDashboard={handleLaunchDashboard}
          onSelectPreset={handleSelectPresetById}
          onOpenRules={() => setShowLogicModal(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === "dark" ? "light" : "dark"))
          }
        />
      ) : (
        <div className="flex min-h-screen bg-cmd-bg text-cmd-text">
          <CommandSidebar
            activeSection={activeSection}
            activeStartupName={profile.startupName}
            guardrailCount={report.guardrailsTriggered.length}
            mobileMenuOpen={mobileMenuOpen}
            theme={theme}
            onSelectSection={setActiveSection}
            onSelectPreset={handlePresetSelect}
            onOpenPalette={() => setPaletteOpen(true)}
            onOpenRules={() => setShowLogicModal(true)}
            onToggleTheme={() =>
              setTheme((prev) => (prev === "dark" ? "light" : "dark"))
            }
            onGoLanding={() => setViewMode("landing")}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-cmd-border bg-cmd-bg/90 px-4 py-3 backdrop-blur-md sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation sidebar"
                  className="rounded-lg border border-cmd-border bg-cmd-card p-2 text-cmd-text md:hidden"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-cmd-text">
                    {profile.startupName}
                  </span>
                  <span className="rounded border border-cmd-border bg-cmd-card px-2 py-0.5 font-mono text-[10px] text-cmd-teal">
                    {profile.businessModel.replace("_", " ")}
                  </span>
                  <span className="hidden rounded border border-cmd-lime/30 bg-cmd-lime/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cmd-lime sm:inline-block">
                    Readiness {report.readinessScore}/100
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3" aria-live="polite">
                <div className="hidden items-center gap-2 rounded-lg border border-cmd-border bg-cmd-card px-2.5 py-1 sm:flex">
                  <LivePulseWave active />
                  <span className="font-mono text-[10px] text-cmd-muted">
                    {strategy?.engineMode === "GEMINI_LIVE"
                      ? "Gemini AI + Rules"
                      : "Deterministic Engine"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  className="rounded-lg border border-cmd-border bg-cmd-card px-2.5 py-1.5 font-mono text-[11px] text-cmd-muted hover:border-cmd-lime/50 hover:text-cmd-text"
                >
                  Ctrl+K
                </button>
              </div>
            </header>

            <main
              id="main-content"
              tabIndex={-1}
              className="mx-auto w-full max-w-6xl flex-1 p-4 focus:outline-none sm:p-6"
            >
              {apiError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-cmd-danger/40 bg-cmd-danger/10 px-4 py-3 text-xs font-semibold text-cmd-danger"
                >
                  {apiError}
                </div>
              )}

              <div
                id={`panel-${activeSection}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeSection}`}
              >
                {activeSection === "overview" && (
                  <OverviewWorkspace
                    profile={profile}
                    report={report}
                    survival={survival}
                    strategy={strategy}
                    onNavigate={setActiveSection}
                  />
                )}

                {activeSection === "intelligence" && (
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                    <div className="xl:col-span-5">
                      <StartupProfileForm
                        profile={profile}
                        fieldErrors={fieldErrors}
                        isSubmitting={isSubmitting}
                        onChange={setProfile}
                        onSelectPreset={handlePresetSelect}
                        onSubmit={handleSubmit}
                      />
                    </div>
                    <div className="xl:col-span-7">
                      <DecisionDashboard
                        report={report}
                        engineMode={strategy?.engineMode}
                      />
                    </div>
                  </div>
                )}

                {activeSection === "financials" && (
                  <SurvivalBenchmarkPanel
                    key={`fin-${profile.startupName}`}
                    profile={profile}
                    report={report}
                    mode="survival"
                  />
                )}

                {activeSection === "simulator" && (
                  <DigitalTwinSimulator
                    key={`twin-${profile.startupName}`}
                    profile={profile}
                    report={report}
                  />
                )}

                {activeSection === "growth" && (
                  <div className="space-y-6">
                    {strategy ? (
                      <CalendarPanel
                        profile={profile}
                        report={report}
                        strategy={strategy}
                      />
                    ) : (
                      <div className="rounded-2xl border border-cmd-border bg-cmd-card p-8 text-center text-xs text-cmd-muted">
                        Synthesizing 7-day execution calendar...
                      </div>
                    )}
                    <CopyScorerPanel
                      key={`copy-${profile.startupName}`}
                      profile={profile}
                    />
                    <SurvivalBenchmarkPanel
                      key={`comp-${profile.startupName}`}
                      profile={profile}
                      report={report}
                      mode="competitor"
                    />
                  </div>
                )}

                {activeSection === "agent" && (
                  <GrowthAgentSplit
                    key={`agent-${profile.startupName}`}
                    profile={profile}
                    report={report}
                    survival={survival}
                    onNavigate={setActiveSection}
                  />
                )}

                {activeSection === "risk" && (
                  <RiskMonitorPanel
                    profile={profile}
                    report={report}
                    engineMode={strategy?.engineMode}
                  />
                )}
              </div>
            </main>
          </div>
        </div>
      )}

      {!(viewMode === "workspace" && activeSection === "agent") && (
        <PulseBotWidget profile={profile} report={report} />
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigateWorkspace={(sec) => {
          setViewMode("workspace");
          setActiveSection(sec);
        }}
        onNavigateLanding={() => setViewMode("landing")}
        onSelectPreset={handleSelectPresetById}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === "dark" ? "light" : "dark"))
        }
        onOpenRules={() => setShowLogicModal(true)}
      />

      <RulesLogicModal
        open={showLogicModal}
        onClose={() => setShowLogicModal(false)}
      />
    </div>
  );
}
