"use client";

import React, { useState } from "react";
import { Check, Copy, Download, FileSpreadsheet } from "lucide-react";
import type { DecisionReport } from "@/lib/decision-engine";
import {
  calendarToCsv,
  strategyToMarkdown,
  type GeneratedStrategy,
} from "@/lib/utm";
import type { FounderProfileInput } from "@/lib/validation";

interface CalendarPanelProps {
  profile: FounderProfileInput;
  report: DecisionReport;
  strategy: GeneratedStrategy;
}

export function CalendarPanel({ profile, report, strategy }: CalendarPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 rounded-2xl border border-cmd-border bg-cmd-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cmd-border pb-4">
        <div>
          <h2 className="text-base font-bold text-cmd-text">
            7-Day Context-Aware Execution Calendar — {profile.startupName}
          </h2>
          <p className="text-xs text-cmd-muted">
            Tailored strictly to allowed channels, budget ceiling, and bottleneck priority.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadFile(
                `${profile.startupName.toLowerCase().replace(/\s+/g, "-")}-gtm-brief.md`,
                strategyToMarkdown(profile, report, strategy),
                "text/markdown"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-cmd-border bg-cmd-bg px-3 py-1.5 text-xs font-semibold text-cmd-text transition hover:border-cmd-lime/50"
          >
            <Download className="h-3.5 w-3.5 text-cmd-lime" aria-hidden="true" />
            Export Brief (.md)
          </button>
          <button
            type="button"
            onClick={() =>
              downloadFile(
                `${profile.startupName.toLowerCase().replace(/\s+/g, "-")}-7day-calendar.csv`,
                calendarToCsv(strategy.sevenDayCalendar),
                "text/csv"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-cmd-border bg-cmd-bg px-3 py-1.5 text-xs font-semibold text-cmd-text transition hover:border-cmd-teal/50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-cmd-teal" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-cmd-lime/25 bg-cmd-bg p-4">
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-cmd-lime">
          Positioning &amp; Strategic Angle
        </div>
        <p className="mt-1 text-sm font-semibold text-cmd-text">
          {strategy.positioningStatement}
        </p>
        <p className="mt-1 text-xs text-cmd-muted">{strategy.primaryAngle}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-cmd-border bg-cmd-bg p-4">
          <div className="mb-2 text-xs font-bold text-cmd-text">
            A/B Headline Tests (Landing &amp; Bio)
          </div>
          <ul className="space-y-1.5 text-xs text-cmd-muted">
            {strategy.abHeadlines.map((h, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="rounded border border-cmd-border bg-cmd-card px-1.5 py-0.5 font-mono text-[10px] font-bold text-cmd-teal">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="text-cmd-text">{h}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-cmd-border bg-cmd-bg p-4">
          <div className="mb-2 text-xs font-bold text-cmd-text">48-Hour Quick Wins</div>
          <ul className="list-disc space-y-1.5 pl-4 text-xs text-cmd-muted">
            {strategy.quickWins48h.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {strategy.sevenDayCalendar.map((item) => {
          const fullDraft = `${item.hook}\n\n${item.body}\n\n${item.cta}`;
          const copyKey = `day-${item.day}`;
          return (
            <article
              key={item.day}
              className="flex flex-col justify-between rounded-xl border border-cmd-border bg-cmd-bg p-4 transition hover:border-cmd-lime/40"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-cmd-lime px-2 py-0.5 font-mono text-xs font-bold text-[#090D12]">
                      Day {item.day}
                    </span>
                    <span className="text-sm font-bold text-cmd-text">{item.channel}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(copyKey, fullDraft)}
                    aria-label={`Copy Day ${item.day} post`}
                    className="inline-flex items-center gap-1 rounded-lg border border-cmd-border bg-cmd-card px-2 py-1 font-mono text-[11px] font-semibold text-cmd-text hover:border-cmd-lime/40"
                  >
                    {copiedId === copyKey ? (
                      <>
                        <Check className="h-3 w-3 text-cmd-lime" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        Copy Post
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-cmd-muted">
                  <span className="rounded border border-cmd-border bg-cmd-card px-2 py-0.5 text-cmd-teal">
                    {item.format}
                  </span>
                  <span>• {item.bestTimeIst}</span>
                </div>

                <p className="mt-2.5 text-xs font-bold text-cmd-text">Hook: {item.hook}</p>
                <p className="mt-1 text-xs leading-relaxed text-cmd-muted">{item.body}</p>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-cmd-border pt-2 font-mono text-[11px]">
                <span className="font-semibold text-cmd-lime">CTA: {item.cta}</span>
                <span className="text-cmd-muted">KPI: {item.kpiToTrack}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
