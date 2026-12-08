"use client";

import type { ScenarioForecast } from "@/lib/survival-engine";

interface RunwayTrajectoryChartProps {
  best: ScenarioForecast;
  normal: ScenarioForecast;
  worst: ScenarioForecast;
}

/**
 * Accessible SVG line chart projecting 12-month Best, Normal, and Worst-case cash trajectories.
 */
export function RunwayTrajectoryChart({
  best,
  normal,
  worst,
}: RunwayTrajectoryChartProps) {
  const allVals = [
    0,
    ...best.monthlyCashPoints,
    ...normal.monthlyCashPoints,
    ...worst.monthlyCashPoints,
  ];
  const maxVal = Math.max(...allVals, 10000);
  const minVal = Math.min(...allVals, 0);
  const range = Math.max(maxVal - minVal, 1);

  const width = 560;
  const height = 180;
  const padX = 36;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const toPoints = (arr: number[]) =>
    arr
      .map((val, idx) => {
        const x = padX + (idx / 12) * plotW;
        const y = padY + ((maxVal - val) / range) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  const zeroY = padY + ((maxVal - 0) / range) * plotH;

  return (
    <div className="overflow-hidden rounded-xl border border-cmd-border bg-[#090D12] p-4 text-[#F3F6FA]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono font-bold text-[#F3F6FA]">
          12-Month Cash Runway Trajectory (₹)
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1 text-[#B7F36B]">
            <span className="h-2 w-2 rounded-full bg-[#B7F36B]" aria-hidden="true" /> Best Case
          </span>
          <span className="inline-flex items-center gap-1 text-[#38D9B5]">
            <span className="h-2 w-2 rounded-full bg-[#38D9B5]" aria-hidden="true" /> Normal Case
          </span>
          <span className="inline-flex items-center gap-1 text-[#FF647C]">
            <span className="h-2 w-2 rounded-full bg-[#FF647C]" aria-hidden="true" /> Worst Case
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full"
        role="img"
        aria-labelledby="runwayChartTitle runwayChartDesc"
      >
        <title id="runwayChartTitle">12-Month Cash Runway Trajectory</title>
        <desc id="runwayChartDesc">
          12-month cash runway ending at ₹{best.month12Cash.toLocaleString("en-IN")} (Best), ₹
          {normal.month12Cash.toLocaleString("en-IN")} (Normal), and ₹
          {worst.month12Cash.toLocaleString("en-IN")} (Worst).
        </desc>

        <line
          x1={padX}
          y1={zeroY}
          x2={width - padX}
          y2={zeroY}
          stroke="#334155"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        <text x="6" y={zeroY + 4} fill="#9BA8B7" fontSize="9" fontFamily="monospace">
          ₹0
        </text>

        <polyline
          fill="none"
          stroke="#FF647C"
          strokeWidth="2.5"
          points={toPoints(worst.monthlyCashPoints)}
        />
        <polyline
          fill="none"
          stroke="#38D9B5"
          strokeWidth="2.8"
          points={toPoints(normal.monthlyCashPoints)}
        />
        <polyline
          fill="none"
          stroke="#B7F36B"
          strokeWidth="2.8"
          points={toPoints(best.monthlyCashPoints)}
        />

        {[0, 3, 6, 9, 12].map((m) => {
          const x = padX + (m / 12) * plotW;
          return (
            <text
              key={m}
              x={x}
              y={height - 2}
              textAnchor="middle"
              fill="#9BA8B7"
              fontSize="9"
              fontFamily="monospace"
            >
              M{m}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
