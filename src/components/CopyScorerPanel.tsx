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
    <div className="space-y-4 rounded-2xl border border-cmd-border bg-cmd-card p-6">
      <div className="border-b border-cmd-border pb-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-cmd-text">
          <MessageSquareWarning className="h-4 w-4 text-cmd-teal" aria-hidden="true" />
          Ad, Post &amp; Cold Pitch Copy Scorer
        </h2>
        <p className="text-xs text-cmd-muted">
          Audit your marketing draft against {profile.startupName}&apos;s buyer persona before publishing.
        </p>
      </div>

      <form onSubmit={handleCritiqueSubmit} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="critiqueChannel" className="text-xs font-bold text-cmd-text">
            Target Channel for This Draft
          </label>
          <select
            id="critiqueChannel"
            value={critiqueChannel}
            onChange={(e) =>
              setCritiqueChannel(e.target.value as CritiqueRequestInput["channel"])
            }
            className="rounded-xl border border-cmd-border bg-cmd-bg px-3 py-1.5 text-xs font-semibold text-cmd-text focus:border-cmd-lime focus:outline-none"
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
            className="w-full rounded-xl border border-cmd-border bg-cmd-bg p-3 text-xs text-cmd-text placeholder-cmd-muted focus:border-cmd-lime focus:outline-none"
          />
        </div>

        {critiqueError && (
          <p role="alert" className="text-xs font-semibold text-cmd-danger">
            {critiqueError}
          </p>
        )}

        <button
          type="submit"
          disabled={critiqueLoading}
          className="inline-flex items-center gap-2 rounded-xl bg-cmd-lime px-5 py-2.5 text-xs font-bold text-[#090D12] transition hover:brightness-105 disabled:opacity-60"
        >
          {critiqueLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          Score Draft &amp; Generate High-Converting Rewrite
        </button>
      </form>

      <div aria-live="polite">
        {critiqueResult && (
          <div className="space-y-3 rounded-xl border border-cmd-border bg-cmd-bg p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-cmd-text">
                Conversion Copy Score:{" "}
                <span className="text-cmd-lime">{critiqueResult.totalScore}/100</span>
              </span>
              <span className="rounded border border-cmd-border bg-cmd-card px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cmd-teal">
                {critiqueResult.engineMode === "GEMINI_LIVE"
                  ? "Gemini AI"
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
                <div key={String(label)} className="rounded-lg border border-cmd-border bg-cmd-card p-2.5 text-center">
                  <div className="font-mono text-[10px] uppercase text-cmd-muted">{label}</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-cmd-lime">{score}/25</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-cmd-danger/30 bg-cmd-danger/5 p-3">
                <div className="mb-1 text-xs font-bold text-cmd-danger">Issues Caught</div>
                <ul className="list-disc space-y-1 pl-4 text-xs text-cmd-text/90">
                  {critiqueResult.issuesDetected.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-cmd-teal/30 bg-cmd-teal/5 p-3">
                <div className="mb-1 text-xs font-bold text-cmd-teal">Strengths</div>
                <ul className="list-disc space-y-1 pl-4 text-xs text-cmd-text/90">
                  {critiqueResult.strengths.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-lg border border-cmd-lime/30 bg-cmd-card p-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-bold text-cmd-lime">
                  Improved Rewrite for {critiqueChannel}
                </span>
                <button
                  type="button"
                  onClick={copyRewrite}
                  className="inline-flex items-center gap-1 rounded border border-cmd-border bg-cmd-bg px-2 py-0.5 font-mono text-[11px] font-semibold text-cmd-text hover:border-cmd-lime/40"
                >
                  {copiedRewrite ? "Copied ✓" : "Copy Rewrite"}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-cmd-text">
                {critiqueResult.rewrittenCopy}
              </pre>
              <p className="mt-2 text-[11px] text-cmd-muted">
                <strong className="text-cmd-teal">Why this converts better:</strong>{" "}
                {critiqueResult.whyItWorksBetter}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
