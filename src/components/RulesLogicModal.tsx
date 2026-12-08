"use client";

import { X } from "lucide-react";

interface RulesLogicModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Accessible dialog explaining the deterministic financial guardrails and formulas.
 */
export function RulesLogicModal({ open, onClose }: RulesLogicModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logicModalTitle"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-cmd-border bg-cmd-sidebar p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-cmd-border pb-3">
          <h2 id="logicModalTitle" className="text-base font-bold text-cmd-text">
            How LaunchPulse AI Makes Decisions
          </h2>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-cmd-muted hover:bg-cmd-card hover:text-cmd-text"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 space-y-3 text-xs leading-relaxed text-cmd-muted">
          <p>
            Unlike generic AI caption generators, LaunchPulse AI enforces{" "}
            <strong className="text-cmd-text">
              deterministic unit-economics guardrails
            </strong>{" "}
            before calling Google Gemini:
          </p>
          <ul className="list-disc space-y-2 pl-4">
            <li>
              <strong className="text-cmd-lime">3:1 LTV:CAC Ceiling:</strong>{" "}
              <code>Max Safe CAC = (Price × Margin% × Repeat Orders/Yr) / 3</code>.
              Flags warnings if blended acquisition cost violates sustainability.
            </li>
            <li>
              <strong className="text-cmd-warn">RULE_MIN_PAID_BUDGET:</strong>{" "}
              Monthly budgets under <code>₹8,000</code> block Meta &amp; Google paid
              ads so founders avoid wasting small capital in ad-algorithm learning
              phases.
            </li>
            <li>
              <strong className="text-cmd-warn">RULE_PRELAUNCH_NO_ADS:</strong>{" "}
              Idea/Pre-launch startups have paid ads frozen until messaging &amp;
              offer conversion are organically validated.
            </li>
            <li>
              <strong className="text-cmd-teal">RULE_FIX_LEAK_BEFORE_SCALE:</strong>{" "}
              If Visit-to-Lead &lt; 3% or Lead-to-Close &lt; 15%, paid acquisition is
              throttled and budget shifts to trust-building WhatsApp &amp; founder
              credibility channels.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
