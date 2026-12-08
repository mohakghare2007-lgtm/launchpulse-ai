"use client";

import React from "react";
import { Loader2, Sparkles, TrendingUp } from "lucide-react";
import {
  STARTUP_PRESETS,
  type FounderProfileInput,
} from "@/lib/validation";

interface StartupProfileFormProps {
  profile: FounderProfileInput;
  fieldErrors: Record<string, string[] | undefined>;
  isSubmitting: boolean;
  onChange: (updated: FounderProfileInput) => void;
  onSelectPreset: (presetData: FounderProfileInput) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function StartupProfileForm({
  profile,
  fieldErrors,
  isSubmitting,
  onChange,
  onSelectPreset,
  onSubmit,
}: StartupProfileFormProps) {
  const updateField = <K extends keyof FounderProfileInput>(
    key: K,
    value: FounderProfileInput[K]
  ) => {
    onChange({ ...profile, [key]: value });
  };

  const err = (name: keyof FounderProfileInput) => fieldErrors[name]?.[0];

  const inputCls =
    "w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs text-cmd-text placeholder-cmd-muted focus:border-cmd-lime focus:outline-none";

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-cmd-border bg-cmd-card p-5"
      aria-label="Startup Growth Profile Form"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-cmd-text">
            <TrendingUp className="h-4 w-4 text-cmd-lime" />
            Business &amp; Funnel Inputs
          </h2>
          <p className="text-xs text-cmd-muted">
            Load a preset or enter startup telemetry to trigger rule verification.
          </p>
        </div>
      </div>

      {/* Preset Quick-Pick Pills */}
      <div className="mb-4">
        <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-cmd-muted">
          Quick Startup Scenarios
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {STARTUP_PRESETS.map((preset) => {
            const active = profile.startupName === preset.data.startupName;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.data)}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? "border-cmd-lime/60 bg-cmd-lime/10 text-cmd-lime"
                    : "border-cmd-border bg-cmd-bg text-cmd-muted hover:border-cmd-text/30 hover:text-cmd-text"
                }`}
              >
                <div className="text-xs font-semibold">{preset.label}</div>
                <div className="font-mono text-[10px] opacity-80">{preset.badge}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Core Identity */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="startupName" className="mb-1 block text-xs font-semibold text-cmd-text">
            Startup / Business Name *
          </label>
          <input
            id="startupName"
            type="text"
            value={profile.startupName}
            aria-invalid={Boolean(err("startupName"))}
            onChange={(e) => updateField("startupName", e.target.value)}
            placeholder="e.g. BeanSprint"
            className={inputCls}
          />
          {err("startupName") && (
            <p role="alert" className="mt-1 text-xs text-cmd-danger">{err("startupName")}</p>
          )}
        </div>

        <div>
          <label htmlFor="websiteUrl" className="mb-1 block text-xs font-semibold text-cmd-text">
            Website / Store URL (Optional)
          </label>
          <input
            id="websiteUrl"
            type="text"
            value={profile.websiteUrl}
            aria-invalid={Boolean(err("websiteUrl"))}
            onChange={(e) => updateField("websiteUrl", e.target.value)}
            placeholder="https://yourstartup.in"
            className={inputCls}
          />
          {err("websiteUrl") && (
            <p role="alert" className="mt-1 text-xs text-cmd-danger">{err("websiteUrl")}</p>
          )}
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor="tagline" className="mb-1 block text-xs font-semibold text-cmd-text">
          What Do You Sell &amp; Why Does It Matter? *
        </label>
        <input
          id="tagline"
          type="text"
          value={profile.tagline}
          aria-invalid={Boolean(err("tagline"))}
          onChange={(e) => updateField("tagline", e.target.value)}
          placeholder="One-line product/service pitch..."
          className={inputCls}
        />
        {err("tagline") && (
          <p role="alert" className="mt-1 text-xs text-cmd-danger">{err("tagline")}</p>
        )}
      </div>

      <div className="mt-3">
        <label htmlFor="targetAudience" className="mb-1 block text-xs font-semibold text-cmd-text">
          Target Buyer Persona *
        </label>
        <input
          id="targetAudience"
          type="text"
          value={profile.targetAudience}
          aria-invalid={Boolean(err("targetAudience"))}
          onChange={(e) => updateField("targetAudience", e.target.value)}
          placeholder="e.g. College students in Pune, SME owners with 5-50 staff"
          className={inputCls}
        />
        {err("targetAudience") && (
          <p role="alert" className="mt-1 text-xs text-cmd-danger">{err("targetAudience")}</p>
        )}
      </div>

      {/* Classification Selectors */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="businessModel" className="mb-1 block text-xs font-semibold text-cmd-text">
            Business Model
          </label>
          <select
            id="businessModel"
            value={profile.businessModel}
            onChange={(e) =>
              updateField("businessModel", e.target.value as FounderProfileInput["businessModel"])
            }
            className={inputCls}
          >
            <option value="D2C_ECOMMERCE">D2C / E-Commerce</option>
            <option value="B2B_SAAS">B2B SaaS / Software</option>
            <option value="LOCAL_SERVICE">Local / Retail Service</option>
            <option value="EDTECH_CREATOR">EdTech / Creator</option>
          </select>
        </div>

        <div>
          <label htmlFor="stage" className="mb-1 block text-xs font-semibold text-cmd-text">
            Startup Stage
          </label>
          <select
            id="stage"
            value={profile.stage}
            onChange={(e) =>
              updateField("stage", e.target.value as FounderProfileInput["stage"])
            }
            className={inputCls}
          >
            <option value="IDEA_PRELAUNCH">Idea / Pre-Launch</option>
            <option value="EARLY_TRACTION">Early Traction</option>
            <option value="SCALING">Scaling Revenue</option>
          </select>
        </div>

        <div>
          <label htmlFor="primaryGoal" className="mb-1 block text-xs font-semibold text-cmd-text">
            Primary Goal
          </label>
          <select
            id="primaryGoal"
            value={profile.primaryGoal}
            onChange={(e) =>
              updateField("primaryGoal", e.target.value as FounderProfileInput["primaryGoal"])
            }
            className={inputCls}
          >
            <option value="FIRST_CUSTOMERS">First 100 Customers</option>
            <option value="LEAD_GENERATION">Inbound Leads / Demos</option>
            <option value="REPEAT_RETENTION">Repeat Orders</option>
            <option value="BRAND_AWARENESS">Brand Reach</option>
          </select>
        </div>
      </div>

      {/* Unit Economics Numbers */}
      <div className="mt-4 rounded-xl border border-cmd-border bg-cmd-bg/60 p-3.5">
        <span className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-wider text-cmd-teal">
          Unit Economics &amp; Budget Guardrails
        </span>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="productPrice" className="mb-1 block text-[11px] font-semibold text-cmd-muted">
              Price (₹)
            </label>
            <input
              id="productPrice"
              type="number"
              min={1}
              value={profile.productPrice}
              aria-invalid={Boolean(err("productPrice"))}
              onChange={(e) => updateField("productPrice", Number(e.target.value))}
              className={`${inputCls} font-mono`}
            />
            {err("productPrice") && (
              <p role="alert" className="mt-1 text-[11px] text-cmd-danger">{err("productPrice")}</p>
            )}
          </div>

          <div>
            <label htmlFor="grossMarginPct" className="mb-1 block text-[11px] font-semibold text-cmd-muted">
              Gross Margin (%)
            </label>
            <input
              id="grossMarginPct"
              type="number"
              min={5}
              max={95}
              value={profile.grossMarginPct}
              aria-invalid={Boolean(err("grossMarginPct"))}
              onChange={(e) => updateField("grossMarginPct", Number(e.target.value))}
              className={`${inputCls} font-mono`}
            />
            {err("grossMarginPct") && (
              <p role="alert" className="mt-1 text-[11px] text-cmd-danger">{err("grossMarginPct")}</p>
            )}
          </div>

          <div>
            <label htmlFor="repeatOrdersPerYear" className="mb-1 block text-[11px] font-semibold text-cmd-muted">
              Orders / Yr / Buyer
            </label>
            <input
              id="repeatOrdersPerYear"
              type="number"
              min={1}
              max={52}
              value={profile.repeatOrdersPerYear}
              aria-invalid={Boolean(err("repeatOrdersPerYear"))}
              onChange={(e) => updateField("repeatOrdersPerYear", Number(e.target.value))}
              className={`${inputCls} font-mono`}
            />
            {err("repeatOrdersPerYear") && (
              <p role="alert" className="mt-1 text-[11px] text-cmd-danger">{err("repeatOrdersPerYear")}</p>
            )}
          </div>

          <div>
            <label htmlFor="monthlyBudget" className="mb-1 block text-[11px] font-semibold text-cmd-muted">
              Monthly Budget (₹)
            </label>
            <input
              id="monthlyBudget"
              type="number"
              min={0}
              value={profile.monthlyBudget}
              aria-invalid={Boolean(err("monthlyBudget"))}
              onChange={(e) => updateField("monthlyBudget", Number(e.target.value))}
              className={`${inputCls} font-mono`}
            />
            {err("monthlyBudget") && (
              <p role="alert" className="mt-1 text-[11px] text-cmd-danger">{err("monthlyBudget")}</p>
            )}
          </div>
        </div>
      </div>

      {/* Funnel Metrics */}
      <div className="mt-3 rounded-xl border border-cmd-border bg-cmd-bg/60 p-3.5">
        <span className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-wider text-cmd-teal">
          Current Monthly Funnel (Enter 0 if Pre-Launch)
        </span>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="monthlyVisitors" className="mb-1 block text-[11px] font-semibold text-cmd-muted">
              Visitors / Views
            </label>
            <input
              id="monthlyVisitors"
              type="number"
              min={0}
              value={profile.monthlyVisitors}
              aria-invalid={Boolean(err("monthlyVisitors"))}
              onChange={(e) => updateField("monthlyVisitors", Number(e.target.value))}
              className={`${inputCls} font-mono`}
            />
            {err("monthlyVisitors") && (
              <p role="alert" className="mt-1 text-[11px] text-cmd-danger">{err("monthlyVisitors")}</p>
            )}
          </div>

          <div>
            <label htmlFor="monthlyLeads" className="mb-1 block text-[11px] font-semibold text-cmd-muted">
              Leads / Inquiries
            </label>
            <input
              id="monthlyLeads"
              type="number"
              min={0}
              value={profile.monthlyLeads}
              aria-invalid={Boolean(err("monthlyLeads"))}
              onChange={(e) => updateField("monthlyLeads", Number(e.target.value))}
              className={`${inputCls} font-mono`}
            />
            {err("monthlyLeads") && (
              <p role="alert" className="mt-1 text-[11px] text-cmd-danger">{err("monthlyLeads")}</p>
            )}
          </div>

          <div>
            <label htmlFor="monthlyCustomers" className="mb-1 block text-[11px] font-semibold text-cmd-muted">
              Paid Customers
            </label>
            <input
              id="monthlyCustomers"
              type="number"
              min={0}
              value={profile.monthlyCustomers}
              aria-invalid={Boolean(err("monthlyCustomers"))}
              onChange={(e) => updateField("monthlyCustomers", Number(e.target.value))}
              className={`${inputCls} font-mono`}
            />
            {err("monthlyCustomers") && (
              <p role="alert" className="mt-1 text-[11px] text-cmd-danger">{err("monthlyCustomers")}</p>
            )}
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-cmd-lime px-4 py-3 text-xs font-bold text-[#090D12] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Running Decision Engine &amp; Gemini Strategy...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Run Decision Engine &amp; Generate GTM Plan
          </>
        )}
      </button>
    </form>
  );
}
