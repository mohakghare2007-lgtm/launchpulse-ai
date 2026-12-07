"use client";

import React, { useState } from "react";
import { Loader2, MessageSquareWarning } from "lucide-react";
import type { CritiqueResult } from "@/lib/gemini-service";
import type { CritiqueRequestInput, FounderProfileInput } from "@/lib/validation";

interface CopyScorerPanelProps {
  profile: FounderProfileInput;
}

export function CopyScorerPanel({ profile }: CopyScorerPanelProps) {
  const [critiqueChannel, setCritiqueChannel] =
    useState<CritiqueRequestInput["channel"]>("Instagram Reels / Shorts");
  const [draftCopy, setDraftCopy] = useState(
    `Hey check out ${profile.startupName}! We make ${profile.tagline}. Buy now!`
  );
  const [critiqueLoading, setCritiqueLoading] = useState(false);
  const [critiqueError, setCritiqueError] = useState<string | null>(null);
  const [critiqueResult, setCritiqueResult] = useState<CritiqueResult | null>(null);
  const [copiedRewrite, setCopiedRewrite] = useState(false);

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

  const copyRewrite = () => {
    if (!critiqueResult) return;
    navigator.clipboard.writeText(critiqueResult.rewrittenCopy);
    setCopiedRewrite(true);
    setTimeout(() => setCopiedRewrite(false), 1800);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <MessageSquareWarning className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          Ad, Post &amp; Cold Pitch Copy Scorer
        </h2>
        <p className="text-xs text-slate-500">
          Audit your marketing draft against {profile.startupName}&apos;s buyer persona before publishing.
        </p>
      </div>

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
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <option value="Instagram Reels / Shorts">Instagram Reels / Shorts</option>
            <option value="LinkedIn Post">LinkedIn Post</option>
            <option value="WhatsApp Broadcast">WhatsApp Broadcast</option>
            <option value="Cold DM / Outreach">Cold DM / Outreach</option>
            <option value="Meta / Google Ad">Meta / Google Ad</option>
          </select>
        </div>

        <div>
          <label htmlFor="draftCopyInput" className="sr-only">
            Marketing Draft Copy
          </label>
          <textarea
            id="draftCopyInput"
            rows={4}
            value={draftCopy}
            onChange={(e) => setDraftCopy(e.target.value)}
            placeholder="Paste your rough ad caption, LinkedIn post, or WhatsApp pitch..."
            className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {critiqueError && (
          <p role="alert" className="text-xs font-semibold text-red-600">
            {critiqueError}
          </p>
        )}

        <button
          type="submit"
          disabled={critiqueLoading}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          {critiqueLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          Score Draft &amp; Generate High-Converting Rewrite
        </button>
      </form>

      <div aria-live="polite">
        {critiqueResult && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">
                Conversion Copy Score: {critiqueResult.totalScore}/100
              </span>
              <span className="rounded bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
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
                  <div className="text-base font-extrabold text-indigo-700">{score}/25</div>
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
                  onClick={copyRewrite}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  {copiedRewrite ? "Copied ✓" : "Copy Rewrite"}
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
    </div>
  );
}
