"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  Command,
  Flame,
  LayoutDashboard,
  Menu,
  Moon,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import { CalendarPanel } from "@/components/CalendarPanel";
import {
  CommandPalette,
  type WorkspaceSection,
} from "@/components/CommandPalette";
import { CopyScorerPanel } from "@/components/CopyScorerPanel";
import { DecisionDashboard } from "@/components/DecisionDashboard";
import { DigitalTwinSimulator } from "@/components/DigitalTwinSimulator";
import { GrowthAgentSplit } from "@/components/GrowthAgentSplit";
import { LandingHero } from "@/components/LandingHero";
import { PulseBotWidget } from "@/components/PulseBotWidget";
import {
  LivePulseWave,
  StartupHealthOrb,
} from "@/components/StartupHealthOrb";
import { StartupProfileForm } from "@/components/StartupProfileForm";
import { SurvivalBenchmarkPanel } from "@/components/SurvivalBenchmarkPanel";
import { runDecisionEngine, type DecisionReport } from "@/lib/decision-engine";
import { runSurvivalEngine } from "@/lib/survival-engine";
import type { GeneratedStrategy } from "@/lib/utm";
import { STARTUP_PRESETS, type FounderProfileInput } from "@/lib/validation";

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

  // Restore theme & custom startup profile from localStorage on client mount
  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("lp_theme");
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
      }
      const savedProfileRaw = window.localStorage.getItem("lp_active_profile");
      if (savedProfileRaw) {
        const parsed = JSON.parse(savedProfileRaw) as FounderProfileInput;
        if (parsed && typeof parsed.startupName === "string" && parsed.startupName.length >= 2) {
          setProfile(parsed);
          setReport(runDecisionEngine(parsed));
          void executePlan(parsed);
          return;
        }
      }
    } catch {
      // Ignore storage restrictions
    }
    void executePlan(initialProfile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync theme attribute on <html> & persist preference
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem("lp_theme", theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme]);

  const persistProfile = (next: FounderProfileInput) => {
    try {
      window.localStorage.setItem("lp_active_profile", JSON.stringify(next));
    } catch {
      // Ignore storage restrictions
    }
  };

  // Global Ctrl+K / Cmd+K Command Palette & Escape handlers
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

  const executePlan = async (
    targetProfile: FounderProfileInput,
    targetSection?: WorkspaceSection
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
        setApiError(
          json.error || "Unable to compute strategy. Check your inputs."
        );
        if (json.fieldErrors) {
          setFieldErrors(json.fieldErrors);
        }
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
  };

  // Initial load handled together with localStorage restore above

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

  const sidebarItems: Array<{
    id: WorkspaceSection;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "intelligence",
      label: "AI Intelligence",
      icon: <Activity className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "financials",
      label: "Financials",
      icon: <Flame className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "simulator",
      label: "Simulator",
      icon: <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "growth",
      label: "Growth",
      icon: <TrendingUp className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "agent",
      label: "AI Growth Agent",
      icon: <Bot className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "risk",
      label: "Risk Monitor",
      icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
      badge:
        report.guardrailsTriggered.length > 0
          ? String(report.guardrailsTriggered.length)
          : undefined,
    },
  ];

  const monthlyRevenue = profile.monthlyCustomers * profile.productPrice;

  return (
    <div data-theme={theme} className="min-h-screen bg-cmd-bg text-cmd-text">
      {/* Keyboard Accessibility Skip Link */}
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
          {/* Left Command Sidebar (Desktop + Slide-over Mobile) */}
          <aside
            className={`${
              mobileMenuOpen
                ? "fixed inset-y-0 left-0 z-40 flex w-64"
                : "hidden md:flex md:w-64"
            } shrink-0 flex-col justify-between border-r border-cmd-border bg-cmd-sidebar p-4`}
            aria-label="Command Center Sidebar"
          >
            <div className="space-y-6">
              {/* Brand & Live Status */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setViewMode("landing")}
                  className="flex items-center gap-2.5 text-left"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cmd-lime/40 bg-[#141D27]">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M2.5 13h4l2.5-6 4 11 2.5-5H21"
                        stroke="#B7F36B"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="19" cy="6" r="2.2" fill="#38D9B5" />
                    </svg>
                  </div>
                  <div>
                    <span className="block font-mono text-xs font-bold tracking-[0.12em] text-cmd-text">
                      LAUNCHPULSE
                    </span>
                    <span className="flex items-center gap-1.5 font-mono text-[10px] font-medium text-cmd-lime">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cmd-lime" />
                      SYSTEM ACTIVE
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1 text-cmd-muted md:hidden"
                  aria-label="Close sidebar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Workspace Navigation */}
              <div>
                <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-cmd-muted">
                  WORKSPACE
                </p>
                <nav
                  role="tablist"
                  aria-label="Command Center Sections"
                  className="space-y-1"
                >
                  {sidebarItems.map((item) => {
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        id={`tab-${item.id}`}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-controls={`panel-${item.id}`}
                        onClick={() => {
                          setActiveSection(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime ${
                          active
                            ? "bg-cmd-lime text-[#090D12] shadow-sm"
                            : "text-cmd-muted hover:bg-cmd-card hover:text-cmd-text"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                        {item.badge && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              active
                                ? "bg-[#090D12]/20 text-[#090D12]"
                                : "bg-cmd-warn/20 text-cmd-warn"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Quick Startup Switcher */}
              <div className="border-t border-cmd-border pt-4">
                <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-cmd-muted">
                  ACTIVE STARTUP
                </p>
                <div className="space-y-1">
                  {STARTUP_PRESETS.map((p) => {
                    const active = profile.startupName === p.data.startupName;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handlePresetSelect(p.data)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                          active
                            ? "border border-cmd-lime/40 bg-cmd-lime/10 font-semibold text-cmd-lime"
                            : "text-cmd-muted hover:bg-cmd-card hover:text-cmd-text"
                        }`}
                      >
                        <span>{p.data.startupName}</span>
                        <span className="font-mono text-[10px] opacity-75">
                          ₹{p.data.monthlyBudget.toLocaleString("en-IN")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sidebar Utility Controls */}
            <div className="space-y-1.5 border-t border-cmd-border pt-4">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="flex w-full items-center justify-between rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs font-medium text-cmd-muted transition hover:border-cmd-lime/40 hover:text-cmd-text"
              >
                <span className="flex items-center gap-2">
                  <Command className="h-3.5 w-3.5 text-cmd-lime" />
                  Command Palette
                </span>
                <span className="font-mono text-[10px]">Ctrl+K</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLogicModal(true)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-cmd-muted transition hover:bg-cmd-card hover:text-cmd-text"
              >
                <BookOpen className="h-3.5 w-3.5 text-cmd-teal" />
                Decision Rules &amp; Formulas
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setTheme((prev) => (prev === "dark" ? "light" : "dark"))
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-cmd-border bg-cmd-bg px-2.5 py-2 text-xs font-medium text-cmd-muted transition hover:text-cmd-text"
                >
                  {theme === "dark" ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-cmd-warn" />
                      Light
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-cmd-teal" />
                      Dark
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("landing")}
                  className="flex flex-1 items-center justify-center rounded-xl border border-cmd-border bg-cmd-bg px-2.5 py-2 text-xs font-medium text-cmd-muted transition hover:text-cmd-text"
                >
                  Landing
                </button>
              </div>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Top Telemetry Header */}
            <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-cmd-border bg-cmd-bg/90 px-4 py-3 backdrop-blur-md sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation sidebar"
                  className="rounded-lg border border-cmd-border bg-cmd-card p-2 text-cmd-text md:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div>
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
                {/* SECTION 1: EXECUTIVE OVERVIEW */}
                {activeSection === "overview" && (
                  <div className="space-y-6">
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-cmd-lime">
                        FOUNDER COMMAND BRIEFING
                      </p>
                      <h1 className="mt-1 text-2xl font-bold text-cmd-text sm:text-3xl">
                        Good evening, Founder.
                      </h1>
                      <p className="mt-0.5 text-sm text-cmd-muted">
                        Here&apos;s {profile.startupName}&apos;s live startup
                        intelligence overview.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                      {/* Center-Left: Health Orb + 4 KPI Cards */}
                      <div className="space-y-4 lg:col-span-8">
                        <div className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-cmd-border bg-cmd-card p-6 sm:grid-cols-12">
                          <div className="flex justify-center sm:col-span-5">
                            <StartupHealthOrb
                              readinessScore={report.readinessScore}
                              survivalScore={survival.survivalScore}
                              startupName={profile.startupName}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3 sm:col-span-7">
                            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
                              <p className="font-mono text-[10px] uppercase text-cmd-muted">
                                Monthly Revenue
                              </p>
                              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-cmd-text">
                                ₹{monthlyRevenue.toLocaleString("en-IN")}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-cmd-muted">
                                {profile.monthlyCustomers} paid orders/mo
                              </p>
                            </div>

                            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
                              <p className="font-mono text-[10px] uppercase text-cmd-muted">
                                Net Burn Rate
                              </p>
                              <p
                                className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                                  survival.netMonthlyBurn <= 0
                                    ? "text-cmd-lime"
                                    : "text-cmd-warn"
                                }`}
                              >
                                {survival.netMonthlyBurn <= 0
                                  ? "Profitable"
                                  : `₹${survival.netMonthlyBurn.toLocaleString("en-IN")}`}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-cmd-muted">
                                Budget ₹
                                {profile.monthlyBudget.toLocaleString("en-IN")}
                              </p>
                            </div>

                            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
                              <p className="font-mono text-[10px] uppercase text-cmd-muted">
                                Cash Runway
                              </p>
                              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-cmd-teal">
                                {survival.baseRunwayMonths === null
                                  ? "Self-Sustaining"
                                  : `${survival.baseRunwayMonths} mo`}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-cmd-muted">
                                Survival {survival.survivalScore}/100
                              </p>
                            </div>

                            <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
                              <p className="font-mono text-[10px] uppercase text-cmd-muted">
                                Max Safe CAC (3:1)
                              </p>
                              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-cmd-lime">
                                ₹{report.unitEconomics.maxAffordableCac}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-cmd-muted">
                                Funnel {report.funnelDiagnosis.overallConvPct}%
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Quick Jump Action Cards */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <button
                            type="button"
                            onClick={() => setActiveSection("intelligence")}
                            className="rounded-xl border border-cmd-border bg-cmd-card p-4 text-left transition hover:border-cmd-lime/50"
                          >
                            <p className="font-mono text-[10px] uppercase text-cmd-lime">
                              UNIT ECONOMICS
                            </p>
                            <p className="mt-1 text-xs font-bold text-cmd-text">
                              Edit Funnel &amp; Channels →
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveSection("simulator")}
                            className="rounded-xl border border-cmd-border bg-cmd-card p-4 text-left transition hover:border-cmd-teal/50"
                          >
                            <p className="font-mono text-[10px] uppercase text-cmd-teal">
                              DIGITAL TWIN
                            </p>
                            <p className="mt-1 text-xs font-bold text-cmd-text">
                              Run Before → After Model →
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveSection("financials")}
                            className="rounded-xl border border-cmd-border bg-cmd-card p-4 text-left transition hover:border-cmd-warn/50"
                          >
                            <p className="font-mono text-[10px] uppercase text-cmd-warn">
                              SURVIVAL RADAR
                            </p>
                            <p className="mt-1 text-xs font-bold text-cmd-text">
                              Inspect 12-Mo Cash Curves →
                            </p>
                          </button>
                        </div>
                      </div>

                      {/* Compact Right AI INSIGHT Panel */}
                      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-cmd-lime/30 bg-cmd-card p-5 lg:col-span-4">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-cmd-lime">
                              <Sparkles className="h-3.5 w-3.5" />
                              AI INSIGHT
                            </span>
                            <LivePulseWave active />
                          </div>

                          <p className="mt-4 text-sm font-bold leading-snug text-cmd-text">
                            {report.funnelDiagnosis.headline}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-cmd-muted">
                            {report.funnelDiagnosis.actionDirective}
                          </p>

                          <div className="mt-4 space-y-2 border-t border-cmd-border pt-4">
                            <p className="font-mono text-[10px] uppercase text-cmd-muted">
                              PRIORITY DIRECTIVE
                            </p>
                            <p className="text-xs font-medium text-cmd-teal">
                              {report.priorityFocus}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2 border-t border-cmd-border pt-4">
                          <button
                            type="button"
                            onClick={() => setActiveSection("agent")}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-cmd-lime px-4 py-2.5 text-xs font-bold text-[#090D12] transition hover:brightness-105"
                          >
                            View recommendation with Agent
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveSection("growth")}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-cmd-border bg-cmd-bg px-4 py-2 text-xs font-semibold text-cmd-text transition hover:border-cmd-teal/40"
                          >
                            Open 7-Day Growth Sprint
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* SECTION 2: AI INTELLIGENCE (INPUTS + RULE-ENGINE DASHBOARD) */}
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

                {/* SECTION 3: FINANCIALS (AI STARTUP SURVIVAL PREDICTOR) */}
                {activeSection === "financials" && (
                  <SurvivalBenchmarkPanel
                    key={`fin-${profile.startupName}`}
                    profile={profile}
                    report={report}
                    mode="survival"
                  />
                )}

                {/* SECTION 4: DIGITAL TWIN SIMULATOR */}
                {activeSection === "simulator" && (
                  <DigitalTwinSimulator
                    key={`twin-${profile.startupName}`}
                    profile={profile}
                    report={report}
                  />
                )}

                {/* SECTION 5: GROWTH (7-DAY CALENDAR + COPY SCORER + COMPETITOR BENCHMARK) */}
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

                {/* SECTION 6: AI GROWTH AGENT (SPLIT SCREEN) */}
                {activeSection === "agent" && (
                  <GrowthAgentSplit
                    key={`agent-${profile.startupName}`}
                    profile={profile}
                    report={report}
                    survival={survival}
                    onNavigate={setActiveSection}
                  />
                )}

                {/* SECTION 7: RISK MONITOR */}
                {activeSection === "risk" && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-cmd-warn" />
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cmd-warn">
                          RISK MONITOR &amp; GUARDRAIL ENGINE
                        </span>
                      </div>
                      <h2 className="mt-1 text-xl font-bold text-cmd-text">
                        Real-Time Capital Protection &amp; Risk Alerts
                      </h2>
                      <p className="mt-0.5 text-xs text-cmd-muted">
                        Triggered rule guardrails, unit-economics warnings, and
                        runway risks for {profile.startupName}.
                      </p>
                    </div>

                    <DecisionDashboard
                      report={report}
                      engineMode={strategy?.engineMode}
                    />
                    <SurvivalBenchmarkPanel
                      key={`risk-surv-${profile.startupName}`}
                      profile={profile}
                      report={report}
                      mode="both"
                    />
                  </div>
                )}
              </div>
            </main>
          </div>
        </div>
      )}

      {/* Floating PulseBot Widget (hidden on dedicated split Agent view so it never overlaps) */}
      {!(viewMode === "workspace" && activeSection === "agent") && (
        <PulseBotWidget profile={profile} report={report} />
      )}

      {/* Command Palette (Ctrl + K) */}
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

      {/* Underlying Rules & Formulas Modal */}
      {showLogicModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logicModalTitle"
          onClick={() => setShowLogicModal(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-cmd-border bg-cmd-sidebar p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-cmd-border pb-3">
              <h2
                id="logicModalTitle"
                className="text-base font-bold text-cmd-text"
              >
                How LaunchPulse AI Makes Decisions
              </h2>
              <button
                type="button"
                onClick={() => setShowLogicModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-cmd-muted hover:bg-cmd-card hover:text-cmd-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmd-lime"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs leading-relaxed text-cmd-muted">
              <p>
                Unlike generic AI caption generators, LaunchPulse AI enforces{" "}
                <strong className="text-cmd-text">
                  deterministic unit-economics guardrails
                </strong>{" "}
                before calling Google Gemini:
              </p>
              <ul className="list-disc space-y-2 pl-4">
                <li>
                  <strong className="text-cmd-lime">3:1 LTV:CAC Ceiling:</strong>{" "}
                  <code>Max Safe CAC = (Price × Margin% × Repeat Orders/Yr) / 3</code>.
                  Flags warnings if blended acquisition cost violates sustainability.
                </li>
                <li>
                  <strong className="text-cmd-warn">RULE_MIN_PAID_BUDGET:</strong>{" "}
                  Monthly budgets under <code>₹8,000</code> block Meta &amp;
                  Google paid ads so founders don&apos;t burn small capital in
                  ad-algorithm learning phases.
                </li>
                <li>
                  <strong className="text-cmd-warn">RULE_PRELAUNCH_NO_ADS:</strong>{" "}
                  Idea/Pre-launch startups have paid ads frozen until messaging
                  &amp; offer conversion are organically validated.
                </li>
                <li>
                  <strong className="text-cmd-teal">RULE_FIX_LEAK_BEFORE_SCALE:</strong>{" "}
                  If Visit-to-Lead &lt; 3% or Lead-to-Close &lt; 15%, paid
                  acquisition is throttled and budget shifts to trust-building
                  WhatsApp &amp; founder credibility channels.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
