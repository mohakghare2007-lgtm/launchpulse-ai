"use client";

import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { buildUtmUrl } from "@/lib/utm";

interface UtmBuilderCardProps {
  websiteUrl: string;
}

/**
 * Generates clean, sanitized UTM attribution links for campaign tracking.
 */
export function UtmBuilderCard({ websiteUrl }: UtmBuilderCardProps) {
  const [utmSource, setUtmSource] = useState("instagram");
  const [utmMedium, setUtmMedium] = useState("reel");
  const [utmCampaign, setUtmCampaign] = useState("founder_launch_week1");
  const [copiedUtm, setCopiedUtm] = useState(false);

  const utmUrl = buildUtmUrl({
    baseUrl: websiteUrl || "https://yourstartup.com",
    source: utmSource,
    medium: utmMedium,
    campaign: utmCampaign,
  });

  const handleCopyUtm = async () => {
    await navigator.clipboard.writeText(utmUrl);
    setCopiedUtm(true);
    setTimeout(() => setCopiedUtm(false), 1800);
  };

  return (
    <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
      <div className="flex items-center gap-2">
        <Link2 className="h-4 w-4 text-cmd-teal" aria-hidden="true" />
        <h3 className="text-sm font-bold text-cmd-text">
          Campaign UTM Attribution Builder
        </h3>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="twin-utm-source"
            className="block font-mono text-[10px] uppercase text-cmd-muted"
          >
            Source
          </label>
          <input
            id="twin-utm-source"
            value={utmSource}
            onChange={(e) => setUtmSource(e.target.value)}
            className="mt-1 w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs text-cmd-text outline-none focus:border-cmd-lime"
          />
        </div>
        <div>
          <label
            htmlFor="twin-utm-medium"
            className="block font-mono text-[10px] uppercase text-cmd-muted"
          >
            Medium
          </label>
          <input
            id="twin-utm-medium"
            value={utmMedium}
            onChange={(e) => setUtmMedium(e.target.value)}
            className="mt-1 w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs text-cmd-text outline-none focus:border-cmd-lime"
          />
        </div>
        <div>
          <label
            htmlFor="twin-utm-campaign"
            className="block font-mono text-[10px] uppercase text-cmd-muted"
          >
            Campaign
          </label>
          <input
            id="twin-utm-campaign"
            value={utmCampaign}
            onChange={(e) => setUtmCampaign(e.target.value)}
            className="mt-1 w-full rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs text-cmd-text outline-none focus:border-cmd-lime"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cmd-border bg-cmd-bg p-3">
        <code className="break-all font-mono text-[11px] text-cmd-teal">
          {utmUrl}
        </code>
        <button
          type="button"
          onClick={handleCopyUtm}
          aria-label="Copy generated UTM tracking link"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-cmd-lime/40 bg-cmd-lime/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-cmd-lime hover:bg-cmd-lime/20"
        >
          {copiedUtm ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy UTM
            </>
          )}
        </button>
      </div>
    </div>
  );
}
