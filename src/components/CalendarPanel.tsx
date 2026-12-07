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
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            7-Day Context-Aware Execution Calendar — {profile.startupName}
          </h2>
          <p className="text-xs text-slate-500">
            Tailored strictly to your allowed channels, budget ceiling, and current bottleneck.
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
          Positioning &amp; Strategic Angle
        </div>
        <p className="mt-1 text-sm font-semibold text-slate-900">
          {strategy.positioningStatement}
        </p>
        <p className="mt-1 text-xs text-slate-600">{strategy.primaryAngle}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="mb-2 text-xs font-bold text-slate-800">
            A/B Headline Tests (Landing &amp; Bio)
          </div>
          <ul className="space-y-1.5 text-xs text-slate-700">
            {strategy.abHeadlines.map((h, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                  {String.fromCharCode(65 + i)}
                </span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <div className="mb-2 text-xs font-bold text-slate-800">48-Hour Quick Wins</div>
          <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-700">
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
              className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
                      Day {item.day}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{item.channel}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(copyKey, fullDraft)}
                    aria-label={`Copy Day ${item.day} post`}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    {copiedId === copyKey ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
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

                <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                    {item.format}
                  </span>
                  <span>• {item.bestTimeIst}</span>
                </div>

                <p className="mt-2.5 text-xs font-bold text-slate-800">Hook: {item.hook}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.body}</p>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px]">
                <span className="font-semibold text-indigo-700">CTA: {item.cta}</span>
                <span className="text-slate-500">KPI: {item.kpiToTrack}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
