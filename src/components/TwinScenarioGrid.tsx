"use client";

import { Trash2, TrendingUp } from "lucide-react";

export interface SavedScenario {
  id: string;
  name: string;
  budget: number;
  convLift: number;
  marginPct: number;
  effectiveCac: number;
  projectedCustomers: number;
  projectedGrossProfit: number;
  netGain: number;
}

interface TwinScenarioGridProps {
  scenarios: SavedScenario[];
  onClear: () => void;
}

/**
 * Displays saved Digital Twin simulation snapshots for side-by-side comparison.
 */
export function TwinScenarioGrid({ scenarios, onClear }: TwinScenarioGridProps) {
  if (scenarios.length === 0) return null;

  return (
    <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-cmd-teal" aria-hidden="true" />
          <h3 className="text-sm font-bold text-cmd-text">
            Saved Scenario Snapshots ({scenarios.length}/5)
          </h3>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 text-xs text-cmd-muted hover:text-cmd-danger"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
        {scenarios.map((sc) => (
          <div key={sc.id} className="rounded-xl border border-cmd-border bg-cmd-bg p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cmd-text">{sc.name}</span>
              <span className="font-mono text-[11px] text-cmd-lime">
                ₹{sc.budget.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px]">
              <div>
                <p className="text-cmd-muted">Lift</p>
                <p className="font-semibold text-cmd-text">{sc.convLift.toFixed(1)}x</p>
              </div>
              <div>
                <p className="text-cmd-muted">Buyers</p>
                <p className="font-semibold text-cmd-teal">{sc.projectedCustomers}</p>
              </div>
              <div>
                <p className="text-cmd-muted">Net</p>
                <p
                  className={`font-semibold ${
                    sc.netGain >= 0 ? "text-cmd-lime" : "text-cmd-danger"
                  }`}
                >
                  ₹{Math.round(sc.netGain).toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
