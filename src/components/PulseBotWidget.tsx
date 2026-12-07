"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Send, X } from "lucide-react";
import type { DecisionReport } from "@/lib/decision-engine";
import type { FounderProfileInput } from "@/lib/validation";

interface PulseBotWidgetProps {
  profile: FounderProfileInput;
  report: DecisionReport;
}

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  engineLabel?: string;
}

function BusinessRobotAvatar({ sizeClass = "h-11 w-11" }: { sizeClass?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={`${sizeClass} shrink-0 rounded-full`}
      role="img"
      aria-label="PulseBot business growth robot avatar"
    >
      <defs>
        <linearGradient id="botBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
      </defs>
      {/* Circular dark navy backdrop */}
      <circle cx="32" cy="32" r="31" fill="url(#botBg)" stroke="#34D399" strokeWidth="2" />

      {/* Subtle rising growth bars in background */}
      <rect x="11" y="42" width="5" height="10" rx="1.5" fill="#10B981" fillOpacity="0.35" />
      <rect x="18" y="36" width="5" height="16" rx="1.5" fill="#10B981" fillOpacity="0.45" />
      <rect x="42" y="34" width="5" height="18" rx="1.5" fill="#10B981" fillOpacity="0.45" />
      <rect x="49" y="27" width="5" height="25" rx="1.5" fill="#10B981" fillOpacity="0.55" />

      {/* Robot antenna */}
      <line x1="32" y1="9" x2="32" y2="15" stroke="#818CF8" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="8" r="2.6" fill="#34D399" />

      {/* Robot head */}
      <rect x="18" y="15" width="28" height="21" rx="6" fill="#E2E8F0" stroke="#6366F1" strokeWidth="2" />
      {/* Visor */}
      <rect x="22" y="20" width="20" height="9" rx="4" fill="#0F172A" />
      <circle cx="27.5" cy="24.5" r="2.1" fill="#34D399" />
      <circle cx="36.5" cy="24.5" r="2.1" fill="#34D399" />

      {/* Robot business suit & tie */}
      <path d="M21 38C21 36.5 23 35.5 32 35.5C41 35.5 43 36.5 43 38L45 53H19L21 38Z" fill="#334155" />
      <path d="M28 36L32 42L36 36" fill="#F8FAFC" />
      <path d="M32 39L34 45L32 51L30 45L32 39Z" fill="#10B981" />

      {/* Rising stock/growth trend arrow & coin badge */}
      <path
        d="M12 24L18 19L22 22"
        stroke="#34D399"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="17" r="7.5" fill="#10B981" stroke="#0F172A" strokeWidth="1.5" />
      <text
        x="50"
        y="20.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="9"
        fontWeight="800"
        fontFamily="system-ui, sans-serif"
      >
        ₹
      </text>
    </svg>
  );
}

const STARTER_QUESTIONS = [
  "What is 3:1 LTV:CAC?",
  "Why are Paid Ads blocked?",
  "Explain my funnel score",
];

export function PulseBotWidget({ profile, report }: PulseBotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: `Hi! I'm PulseBot, your LaunchPulse AI growth guide. Ask me about CAC, 3:1 LTV:CAC, Break-Even orders, rule guardrails, UTM links, or your ${profile.startupName} plan.`,
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (trimmed.length < 2 || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          profile,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: "bot",
            text: json.error || "Sorry, I couldn't answer that right now. Please try again.",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: "bot",
            text: json.reply.answer,
            engineLabel:
              json.reply.engineMode === "GEMINI_LIVE"
                ? "Gemini AI"
                : "Rule Knowledge",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: "Network error while contacting PulseBot. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {/* Open Chat Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="PulseBot Growth AI Assistant"
          className="flex h-[470px] w-[min(92vw,370px)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Bot Header */}
          <div className="flex items-center justify-between bg-slate-950 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <BusinessRobotAvatar sizeClass="h-9 w-9" />
              <div>
                <div className="flex items-center gap-1.5 text-sm font-extrabold">
                  <span>PulseBot</span>
                  <span
                    className="inline-block h-2 w-2 rounded-full bg-emerald-400"
                    title="Online"
                  />
                </div>
                <p className="text-[11px] text-slate-300">
                  Growth &amp; Business AI ({profile.startupName})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close PulseBot chat"
              className="rounded-lg p-1 text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Messages */}
          <div
            className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5"
            aria-live="polite"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                    m.sender === "user"
                      ? "rounded-br-sm bg-indigo-600 text-white"
                      : "rounded-bl-sm border border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.engineLabel && (
                    <span className="mt-1 block text-[10px] font-semibold text-emerald-700">
                      {m.engineLabel} • Context: {report.readinessScore}/100
                    </span>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" aria-hidden="true" />
                  PulseBot is analyzing...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Starter Prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
            {STARTER_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendQuestion(q)}
                disabled={isLoading}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5"
          >
            <label htmlFor="pulsebot-input" className="sr-only">
              Ask PulseBot a question about LaunchPulse AI or business terms
            </label>
            <input
              id="pulsebot-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about CAC, rules, tabs, strategy..."
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={isLoading || input.trim().length < 2}
              aria-label="Send message to PulseBot"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-indigo-600 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Bottom-Right Floating Circle Robot + Name Beside It */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Minimize PulseBot chat" : "Open PulseBot AI Assistant"}
        className="group flex items-center gap-2.5 rounded-full border border-slate-700 bg-slate-950 p-1.5 pr-4 text-left text-white shadow-xl transition hover:scale-[1.02] hover:border-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        <div className="relative rounded-full">
          <BusinessRobotAvatar sizeClass="h-11 w-11" />
          <span
            aria-hidden="true"
            className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-950 bg-emerald-400"
          />
        </div>
        <div className="leading-tight">
          <div className="text-xs font-extrabold tracking-tight text-white">
            PulseBot
          </div>
          <div className="text-[10px] font-medium text-emerald-300">
            {isOpen ? "Minimize" : "Ask Growth AI"}
          </div>
        </div>
      </button>
    </div>
  );
}
