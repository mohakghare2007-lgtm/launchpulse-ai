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

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      aria-label="Startup Growth Profile Form"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            1. Business &amp; Funnel Inputs
          </h2>
          <p className="text-xs text-slate-500">
            Load a preset or enter your startup numbers to run the rule engine.
          </p>
        </div>
      </div>

      {/* Preset Quick-Pick Pills */}
      <div className="mb-4">
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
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
                    ? "border-indigo-600 bg-indigo-50/70 text-indigo-950"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-semibold">{preset.label}</div>
                <div className="text-[11px] text-slate-500">{preset.badge}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Core Identity */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="startupName" className="mb-1 block text-xs font-semibold text-slate-700">
            Startup / Business Name *
          </label>
          <input
            id="startupName"
            type="text"
            value={profile.startupName}
            onChange={(e) => updateField("startupName", e.target.value)}
            placeholder="e.g. BeanSprint"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          {err("startupName") && (
            <p className="mt-1 text-xs text-red-600">{err("startupName")}</p>
          )}
        </div>

        <div>
          <label htmlFor="websiteUrl" className="mb-1 block text-xs font-semibold text-slate-700">
            Website / Store URL (Optional)
          </label>
          <input
            id="websiteUrl"
            type="text"
            value={profile.websiteUrl}
            onChange={(e) => updateField("websiteUrl", e.target.value)}
            placeholder="https://yourstartup.in"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          {err("websiteUrl") && (
            <p className="mt-1 text-xs text-red-600">{err("websiteUrl")}</p>
          )}
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor="tagline" className="mb-1 block text-xs font-semibold text-slate-700">
          What Do You Sell &amp; Why Does It Matter? *
        </label>
        <input
          id="tagline"
          type="text"
          value={profile.tagline}
          onChange={(e) => updateField("tagline", e.target.value)}
          placeholder="One-line product/service pitch..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        {err("tagline") && <p className="mt-1 text-xs text-red-600">{err("tagline")}</p>}
      </div>

      <div className="mt-3">
        <label htmlFor="targetAudience" className="mb-1 block text-xs font-semibold text-slate-700">
          Target Buyer Persona *
        </label>
        <input
          id="targetAudience"
          type="text"
          value={profile.targetAudience}
          onChange={(e) => updateField("targetAudience", e.target.value)}
          placeholder="e.g. College students in Pune, SME owners with 5-50 staff"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        {err("targetAudience") && (
          <p className="mt-1 text-xs text-red-600">{err("targetAudience")}</p>
        )}
      </div>

      {/* Classification Selectors */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="businessModel" className="mb-1 block text-xs font-semibold text-slate-700">
            Business Model
          </label>
          <select
            id="businessModel"
            value={profile.businessModel}
            onChange={(e) =>
              updateField("businessModel", e.target.value as FounderProfileInput["businessModel"])
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          >
            <option value="D2C_ECOMMERCE">D2C / E-Commerce</option>
            <option value="B2B_SAAS">B2B SaaS / Software</option>
            <option value="LOCAL_SERVICE">Local / Retail Service</option>
            <option value="EDTECH_CREATOR">EdTech / Creator</option>
          </select>
        </div>

        <div>
          <label htmlFor="stage" className="mb-1 block text-xs font-semibold text-slate-700">
            Startup Stage
          </label>
          <select
            id="stage"
            value={profile.stage}
            onChange={(e) =>
              updateField("stage", e.target.value as FounderProfileInput["stage"])
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          >
            <option value="IDEA_PRELAUNCH">Idea / Pre-Launch</option>
            <option value="EARLY_TRACTION">Early Traction</option>
            <option value="SCALING">Scaling Revenue</option>
          </select>
        </div>

        <div>
          <label htmlFor="primaryGoal" className="mb-1 block text-xs font-semibold text-slate-700">
            Primary Goal
          </label>
          <select
            id="primaryGoal"
            value={profile.primaryGoal}
            onChange={(e) =>
              updateField("primaryGoal", e.target.value as FounderProfileInput["primaryGoal"])
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          >
            <option value="FIRST_CUSTOMERS">First 100 Customers</option>
            <option value="LEAD_GENERATION">Inbound Leads / Demos</option>
            <option value="REPEAT_RETENTION">Repeat Orders</option>
            <option value="BRAND_AWARENESS">Brand Reach</option>
          </select>
        </div>
      </div>

      {/* Unit Economics Numbers */}
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
        <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
          Unit Economics &amp; Budget Guardrails
        </span>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="productPrice" className="mb-1 block text-[11px] font-semibold text-slate-700">
              Price (₹)
            </label>
            <input
              id="productPrice"
              type="number"
              min={1}
              value={profile.productPrice}
              onChange={(e) => updateField("productPrice", Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            {err("productPrice") && (
              <p className="mt-1 text-[11px] text-red-600">{err("productPrice")}</p>
            )}
          </div>

          <div>
            <label htmlFor="grossMarginPct" className="mb-1 block text-[11px] font-semibold text-slate-700">
              Gross Margin (%)
            </label>
            <input
              id="grossMarginPct"
              type="number"
              min={5}
              max={95}
              value={profile.grossMarginPct}
              onChange={(e) => updateField("grossMarginPct", Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            {err("grossMarginPct") && (
              <p className="mt-1 text-[11px] text-red-600">{err("grossMarginPct")}</p>
            )}
          </div>

          <div>
            <label htmlFor="repeatOrdersPerYear" className="mb-1 block text-[11px] font-semibold text-slate-700">
              Orders / Yr / Buyer
            </label>
            <input
              id="repeatOrdersPerYear"
              type="number"
              min={1}
              max={52}
              value={profile.repeatOrdersPerYear}
              onChange={(e) => updateField("repeatOrdersPerYear", Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            {err("repeatOrdersPerYear") && (
              <p className="mt-1 text-[11px] text-red-600">{err("repeatOrdersPerYear")}</p>
            )}
          </div>

          <div>
            <label htmlFor="monthlyBudget" className="mb-1 block text-[11px] font-semibold text-slate-700">
              Monthly Budget (₹)
            </label>
            <input
              id="monthlyBudget"
              type="number"
              min={0}
              value={profile.monthlyBudget}
              onChange={(e) => updateField("monthlyBudget", Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            {err("monthlyBudget") && (
              <p className="mt-1 text-[11px] text-red-600">{err("monthlyBudget")}</p>
            )}
          </div>
        </div>
      </div>

      {/* Funnel Metrics */}
      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
        <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
          Current Monthly Funnel (Enter 0 if Pre-Launch)
        </span>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="monthlyVisitors" className="mb-1 block text-[11px] font-semibold text-slate-700">
              Visitors / Views
            </label>
            <input
              id="monthlyVisitors"
              type="number"
              min={0}
              value={profile.monthlyVisitors}
              onChange={(e) => updateField("monthlyVisitors", Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            {err("monthlyVisitors") && (
              <p className="mt-1 text-[11px] text-red-600">{err("monthlyVisitors")}</p>
            )}
          </div>

          <div>
            <label htmlFor="monthlyLeads" className="mb-1 block text-[11px] font-semibold text-slate-700">
              Leads / Inquiries
            </label>
            <input
              id="monthlyLeads"
              type="number"
              min={0}
              value={profile.monthlyLeads}
              onChange={(e) => updateField("monthlyLeads", Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            {err("monthlyLeads") && (
              <p className="mt-1 text-[11px] text-red-600">{err("monthlyLeads")}</p>
            )}
          </div>

          <div>
            <label htmlFor="monthlyCustomers" className="mb-1 block text-[11px] font-semibold text-slate-700">
              Paid Customers
            </label>
            <input
              id="monthlyCustomers"
              type="number"
              min={0}
              value={profile.monthlyCustomers}
              onChange={(e) => updateField("monthlyCustomers", Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            {err("monthlyCustomers") && (
              <p className="mt-1 text-[11px] text-red-600">{err("monthlyCustomers")}</p>
            )}
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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
