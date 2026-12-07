"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bot,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { DecisionReport } from "@/lib/decision-engine";
import type { SurvivalReport } from "@/lib/survival-engine";
import type { FounderProfileInput } from "@/lib/validation";
import type { WorkspaceSection } from "./CommandPalette";

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  text: string;
}

interface GrowthAgentSplitProps {
  profile: FounderProfileInput;
  report: DecisionReport;
  survival: SurvivalReport;
  onNavigate: (section: WorkspaceSection) => void;
}

const STARTER_QUESTIONS = [
  "How can I grow revenue without raising ad budget?",
  "Explain my CAC vs LTV guardrail in short",
  "What is our fastest way to extend runway?",
  "Why did our conversion bottleneck happen?",
];

export function GrowthAgentSplit({
  profile,
  report,
  survival,
  onNavigate,
}: GrowthAgentSplitProps) {
  const runwayText =
    survival.baseRunwayMonths === null
      ? "Self-Sustaining"
      : `${survival.baseRunwayMonths} months`;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "agent-init",
      role: "bot",
      text: `I'm PulseBot, your Growth Intelligence Agent for ${profile.startupName}. I have your live funnel conversion (${report.funnelDiagnosis.overallConvPct.toFixed(2)}%), Max Safe CAC (₹${report.unitEconomics.maxAffordableCac}), and ${runwayText} runway loaded.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  const askQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, profile }),
      });
      const json = await res.json();
      if (!res.ok || !json.reply) {
        throw new Error(json.error || "Unable to respond right now.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: "bot",
          text: json.reply.answer,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "bot",
          text: "I ran into a network issue reaching the intelligence engine. Please retry.",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cmd-border bg-cmd-card px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cmd-lime/30 bg-cmd-bg text-cmd-lime">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-cmd-text">
                Growth Intelligence Agent
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cmd-lime/30 bg-cmd-lime/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cmd-lime">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cmd-lime" />
                Ready
              </span>
            </div>
            <p className="text-xs text-cmd-muted">
              Grounded in {profile.startupName}&apos;s real-time unit economics &amp; survival metrics
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setMessages([
              {
                id: "agent-reset",
                role: "bot",
                text: `Conversation cleared. Ask any question about ${profile.startupName}'s unit economics, growth, or runway.`,
              },
            ])
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-cmd-border bg-cmd-bg px-3 py-1.5 text-xs text-cmd-muted transition hover:text-cmd-text"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Reset Session
        </button>
      </div>

      {/* Split Workspace: Left Conversation | Right Live Context */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Conversation */}
        <div className="flex h-[520px] flex-col rounded-2xl border border-cmd-border bg-cmd-card lg:col-span-7">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-cmd-lime font-medium text-[#090D12]"
                      : "border border-cmd-border bg-cmd-bg text-cmd-text"
                  }`}
                >
                  {msg.role === "bot" && (
                    <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-cmd-teal">
                      AI ANALYSIS · PULSEBOT
                    </p>
                  )}
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-cmd-border bg-cmd-bg px-4 py-2.5 text-xs text-cmd-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-cmd-lime" />
                  Synthesizing analysis...
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-cmd-border p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => askQuestion(q)}
                  className="rounded-lg border border-cmd-border bg-cmd-bg px-2.5 py-1 text-[11px] text-cmd-muted transition hover:border-cmd-lime/40 hover:text-cmd-text"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askQuestion(input);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask question..."
                aria-label="Ask Growth Intelligence Agent"
                className="w-full rounded-xl border border-cmd-border bg-cmd-bg px-3.5 py-2.5 text-xs text-cmd-text placeholder-cmd-muted outline-none focus:border-cmd-lime"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-cmd-lime px-4 py-2.5 text-xs font-bold text-[#090D12] transition hover:brightness-105 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Ask
              </button>
            </form>
          </div>
        </div>

        {/* Right: Active Startup Context + Recommended Actions */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="rounded-2xl border border-cmd-border bg-cmd-card p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cmd-teal">
              LIVE BUSINESS CONTEXT
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3">
                <p className="font-mono text-[10px] text-cmd-muted">READINESS</p>
                <p className="mt-1 font-mono text-lg font-bold text-cmd-lime">
                  {report.readinessScore}/100
                </p>
              </div>
              <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3">
                <p className="font-mono text-[10px] text-cmd-muted">RUNWAY</p>
                <p className="mt-1 font-mono text-lg font-bold text-cmd-teal">
                  {runwayText}
                </p>
              </div>
              <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3">
                <p className="font-mono text-[10px] text-cmd-muted">MAX CAC</p>
                <p className="mt-1 font-mono text-base font-bold text-cmd-text">
                  ₹{report.unitEconomics.maxAffordableCac}
                </p>
              </div>
              <div className="rounded-xl border border-cmd-border bg-cmd-bg p-3">
                <p className="font-mono text-[10px] text-cmd-muted">FUNNEL CONV</p>
                <p className="mt-1 font-mono text-base font-bold text-cmd-text">
                  {report.funnelDiagnosis.overallConvPct.toFixed(2)}%
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-cmd-border bg-cmd-bg p-3">
              <p className="font-mono text-[10px] text-cmd-muted">
                DETECTED BOTTLENECK
              </p>
              <p className="mt-1 text-xs leading-relaxed text-cmd-text">
                {report.funnelDiagnosis.headline} — {report.funnelDiagnosis.actionDirective}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-cmd-lime/25 bg-cmd-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cmd-lime" />
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cmd-lime">
                RECOMMENDED NEXT ACTIONS
              </p>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-cmd-muted">
              <li className="rounded-lg border border-cmd-border bg-cmd-bg px-3 py-2">
                <strong className="text-cmd-text">1. Test Conversion Lift:</strong>{" "}
                Run a Digital Twin simulation at 1.4x funnel lift.
              </li>
              <li className="rounded-lg border border-cmd-border bg-cmd-bg px-3 py-2">
                <strong className="text-cmd-text">2. Protect Runway:</strong>{" "}
                {survival.recoveryRecommendations[0] ?? "Trim high-CAC spend."}
              </li>
            </ul>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => onNavigate("simulator")}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs font-semibold text-cmd-lime transition hover:border-cmd-lime/50"
              >
                Open Simulator <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("financials")}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-cmd-border bg-cmd-bg px-3 py-2 text-xs font-semibold text-cmd-teal transition hover:border-cmd-teal/50"
              >
                Runway View <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
