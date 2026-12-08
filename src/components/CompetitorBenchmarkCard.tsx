"use client";

import { Swords } from "lucide-react";
import type { CompetitorBenchmarkReport } from "@/lib/survival-engine";

interface CompetitorBenchmarkCardProps {
  startupName: string;
  benchmark: CompetitorBenchmarkReport;
}

/**
 * Benchmarks startup unit economics and funnel conversion against industry field averages and top peers.
 */
export function CompetitorBenchmarkCard({
  startupName,
  benchmark,
}: CompetitorBenchmarkCardProps) {
  return (
    <section
      className="space-y-4 rounded-2xl border border-cmd-border bg-cmd-card p-6"
      aria-label="Field Growth and Competitor Benchmark"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cmd-border pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-cmd-text">
            <Swords className="h-4 w-4 text-cmd-teal" aria-hidden="true" />
            Field Growth &amp; Competitor Benchmark ({benchmark.fieldLabel})
          </h2>
          <p className="text-xs text-cmd-muted">
            Comparing {startupName} against:{" "}
            <strong className="text-cmd-text">
              {benchmark.referenceCompetitors.join(", ")}
            </strong>
          </p>
        </div>
        <span className="rounded-full border border-cmd-teal/35 bg-cmd-teal/10 px-3 py-1 font-mono text-xs font-bold text-cmd-teal">
          Competitive Strength: {benchmark.competitiveScore}/100
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-cmd-lime/30 bg-cmd-bg p-3.5 text-xs">
          <div className="font-mono text-[10px] font-bold uppercase text-cmd-lime">
            Where You Lead
          </div>
          <p className="mt-1 text-cmd-text">{benchmark.edgeSummary}</p>
        </div>
        <div className="rounded-xl border border-cmd-warn/30 bg-cmd-bg p-3.5 text-xs">
          <div className="font-mono text-[10px] font-bold uppercase text-cmd-warn">
            Primary Catch-Up Priority
          </div>
          <p className="mt-1 text-cmd-text">{benchmark.catchUpPriority}</p>
        </div>
      </div>

      <div className="space-y-3">
        {benchmark.metrics.map((m) => {
          const verdictBadge =
            m.verdict === "LEADING"
              ? "bg-cmd-lime/15 text-cmd-lime"
              : m.verdict === "COMPETITIVE"
                ? "bg-cmd-teal/15 text-cmd-teal"
                : "bg-cmd-danger/15 text-cmd-danger";

          const fmt = (val: number) =>
            m.unit === "₹" ? `₹${val.toLocaleString("en-IN")}` : `${val}${m.unit}`;

          const scaleMax = Math.max(m.yours, m.industryAvg, m.topCompetitors, 1);
          const yourPct = Math.min(100, Math.round((m.yours / scaleMax) * 100));

          return (
            <div key={m.metric} className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-cmd-text">{m.metric}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${verdictBadge}`}
                  >
                    {m.verdict}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 font-mono text-xs">
                  <span>
                    You: <strong className="text-cmd-lime">{fmt(m.yours)}</strong>
                  </span>
                  <span className="text-cmd-muted">Field Avg: {fmt(m.industryAvg)}</span>
                  <span className="text-cmd-teal">Top Peers: {fmt(m.topCompetitors)}</span>
                </div>
              </div>

              <div
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-cmd-card"
                role="progressbar"
                aria-label={`${m.metric} benchmark bar`}
                aria-valuenow={yourPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`h-full rounded-full ${
                    m.verdict === "LEADING"
                      ? "bg-cmd-lime"
                      : m.verdict === "COMPETITIVE"
                        ? "bg-cmd-teal"
                        : "bg-cmd-danger"
                  }`}
                  style={{ width: `${yourPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-cmd-muted">{m.gapNote}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
