import React from "react";

export function UnitEconomicsVisual({ className = "w-full h-auto" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 280"
      fill="none"
      className={className}
      role="img"
      aria-label="Unit Economics and 3:1 LTV to CAC Guardrail Dashboard"
    >
      <rect width="480" height="280" rx="16" fill="#0F172A" />
      <rect x="20" y="20" width="440" height="240" rx="12" fill="#1E293B" stroke="#334155" />
      <circle cx="44" cy="40" r="5" fill="#EF4444" />
      <circle cx="62" cy="40" r="5" fill="#F59E0B" />
      <circle cx="80" cy="40" r="5" fill="#10B981" />
      <text
        x="104"
        y="44"
        fill="#94A3B8"
        fontFamily="system-ui, sans-serif"
        fontSize="11"
        fontWeight="600"
      >
        UNIT ECONOMICS &amp; 3:1 LTV:CAC GUARDRAIL
      </text>
      <rect x="36" y="66" width="126" height="72" rx="8" fill="#0F172A" stroke="#334155" />
      <text x="48" y="88" fill="#94A3B8" fontFamily="system-ui, sans-serif" fontSize="10">
        MAX SAFE CAC
      </text>
      <text
        x="48"
        y="118"
        fill="#34D399"
        fontFamily="system-ui, sans-serif"
        fontSize="22"
        fontWeight="700"
      >
        ₹386
      </text>
      <rect x="177" y="66" width="126" height="72" rx="8" fill="#0F172A" stroke="#334155" />
      <text x="189" y="88" fill="#94A3B8" fontFamily="system-ui, sans-serif" fontSize="10">
        BLENDED CAC
      </text>
      <text
        x="189"
        y="118"
        fill="#818CF8"
        fontFamily="system-ui, sans-serif"
        fontSize="22"
        fontWeight="700"
      >
        ₹128
      </text>
      <rect x="318" y="66" width="126" height="72" rx="8" fill="#0F172A" stroke="#334155" />
      <text x="330" y="88" fill="#94A3B8" fontFamily="system-ui, sans-serif" fontSize="10">
        BREAK-EVEN
      </text>
      <text
        x="330"
        y="118"
        fill="#F8FAFC"
        fontFamily="system-ui, sans-serif"
        fontSize="22"
        fontWeight="700"
      >
        14 / mo
      </text>
      <rect x="36" y="156" width="408" height="84" rx="8" fill="#0F172A" stroke="#334155" />
      <text
        x="50"
        y="178"
        fill="#CBD5E1"
        fontFamily="system-ui, sans-serif"
        fontSize="11"
        fontWeight="600"
      >
        RULE_MIN_PAID_BUDGET (&lt; ₹8,000/mo)
      </text>
      <rect x="50" y="192" width="260" height="10" rx="5" fill="#4F46E5" />
      <rect x="316" y="192" width="110" height="10" rx="5" fill="#334155" />
      <text
        x="50"
        y="222"
        fill="#34D399"
        fontFamily="system-ui, sans-serif"
        fontSize="10"
        fontWeight="600"
      >
        ✓ Paid Ads Blocked • 100% Routed to Organic Reels, WhatsApp &amp; Micro-Creators
      </text>
    </svg>
  );
}

export function FunnelDiagnosticVisual({ className = "w-full h-auto" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 280"
      fill="none"
      className={className}
      role="img"
      aria-label="Funnel Bottleneck Diagnostic Engine Preview"
    >
      <rect width="480" height="280" rx="16" fill="#0F172A" />
      <rect x="20" y="20" width="440" height="240" rx="12" fill="#1E293B" stroke="#334155" />
      <text
        x="36"
        y="46"
        fill="#94A3B8"
        fontFamily="system-ui, sans-serif"
        fontSize="11"
        fontWeight="600"
      >
        FUNNEL BOTTLENECK DIAGNOSTIC ENGINE
      </text>
      <rect x="36" y="68" width="118" height="90" rx="10" fill="#312E81" stroke="#6366F1" />
      <text
        x="50"
        y="94"
        fill="#C7D2FE"
        fontFamily="system-ui, sans-serif"
        fontSize="10"
        fontWeight="600"
      >
        1. VISITORS
      </text>
      <text
        x="50"
        y="124"
        fill="#FFFFFF"
        fontFamily="system-ui, sans-serif"
        fontSize="22"
        fontWeight="700"
      >
        2,400
      </text>
      <text x="50" y="144" fill="#A5B4FC" fontFamily="system-ui, sans-serif" fontSize="10">
        Top of Funnel
      </text>
      <path d="M162 113H178" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="184" y="68" width="118" height="90" rx="10" fill="#451A03" stroke="#F59E0B" />
      <text
        x="198"
        y="94"
        fill="#FDE68A"
        fontFamily="system-ui, sans-serif"
        fontSize="10"
        fontWeight="600"
      >
        2. LEADS (1.5%)
      </text>
      <text
        x="198"
        y="124"
        fill="#FFFFFF"
        fontFamily="system-ui, sans-serif"
        fontSize="22"
        fontWeight="700"
      >
        36
      </text>
      <text x="198" y="144" fill="#FBBF24" fontFamily="system-ui, sans-serif" fontSize="10">
        ⚠ Offer Trust Leak
      </text>
      <path d="M310 113H326" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="332" y="68" width="112" height="90" rx="10" fill="#064E3B" stroke="#10B981" />
      <text
        x="346"
        y="94"
        fill="#A7F3D0"
        fontFamily="system-ui, sans-serif"
        fontSize="10"
        fontWeight="600"
      >
        3. CUSTOMERS
      </text>
      <text
        x="346"
        y="124"
        fill="#FFFFFF"
        fontFamily="system-ui, sans-serif"
        fontSize="22"
        fontWeight="700"
      >
        11
      </text>
      <text x="346" y="144" fill="#6EE7B7" fontFamily="system-ui, sans-serif" fontSize="10">
        30.5% Close Rate
      </text>
      <rect x="36" y="176" width="408" height="64" rx="10" fill="#0F172A" stroke="#334155" />
      <text
        x="52"
        y="200"
        fill="#FBBF24"
        fontFamily="system-ui, sans-serif"
        fontSize="11"
        fontWeight="700"
      >
        DIRECTIVE: RULE_FIX_LEAK_BEFORE_SCALE
      </text>
      <text x="52" y="220" fill="#CBD5E1" fontFamily="system-ui, sans-serif" fontSize="11">
        Throttle paid ads 50% • Fix headline proof &amp; WhatsApp follow-up first
      </text>
    </svg>
  );
}

export function GtmExecutionVisual({ className = "w-full h-auto" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 280"
      fill="none"
      className={className}
      role="img"
      aria-label="7-Day Action Calendar and Ad Copy Scorer Preview"
    >
      <rect width="480" height="280" rx="16" fill="#0F172A" />
      <rect x="20" y="20" width="440" height="240" rx="12" fill="#1E293B" stroke="#334155" />
      <text
        x="36"
        y="46"
        fill="#94A3B8"
        fontFamily="system-ui, sans-serif"
        fontSize="11"
        fontWeight="600"
      >
        CONTEXT-AWARE GTM EXECUTION &amp; COPY SCORING
      </text>
      <rect x="36" y="64" width="196" height="176" rx="10" fill="#0F172A" stroke="#334155" />
      <text
        x="50"
        y="88"
        fill="#818CF8"
        fontFamily="system-ui, sans-serif"
        fontSize="11"
        fontWeight="700"
      >
        7-DAY ACTION CALENDAR
      </text>
      <rect x="50" y="102" width="168" height="26" rx="5" fill="#1E293B" />
      <text x="58" y="119" fill="#E2E8F0" fontFamily="system-ui, sans-serif" fontSize="10">
        Day 1 • Problem Hook Reel
      </text>
      <rect x="50" y="136" width="168" height="26" rx="5" fill="#1E293B" />
      <text x="58" y="153" fill="#E2E8F0" fontFamily="system-ui, sans-serif" fontSize="10">
        Day 3 • Build Proof Demo
      </text>
      <rect x="50" y="170" width="168" height="26" rx="5" fill="#1E293B" />
      <text x="58" y="187" fill="#E2E8F0" fontFamily="system-ui, sans-serif" fontSize="10">
        Day 5 • Referral Push + UTM
      </text>
      <text x="50" y="222" fill="#94A3B8" fontFamily="system-ui, sans-serif" fontSize="10">
        Export: Markdown (.md) + CSV
      </text>
      <rect x="248" y="64" width="196" height="176" rx="10" fill="#0F172A" stroke="#334155" />
      <text
        x="262"
        y="88"
        fill="#34D399"
        fontFamily="system-ui, sans-serif"
        fontSize="11"
        fontWeight="700"
      >
        AD / PITCH COPY SCORER
      </text>
      <text
        x="262"
        y="122"
        fill="#FFFFFF"
        fontFamily="system-ui, sans-serif"
        fontSize="26"
        fontWeight="700"
      >
        84
        <tspan fill="#64748B" fontSize="14">
          /100
        </tspan>
      </text>
      <rect x="262" y="138" width="168" height="8" rx="4" fill="#334155" />
      <rect x="262" y="138" width="141" height="8" rx="4" fill="#10B981" />
      <text x="262" y="168" fill="#CBD5E1" fontFamily="system-ui, sans-serif" fontSize="10">
        Hook: 22/25  •  Clarity: 21/25
      </text>
      <text x="262" y="186" fill="#CBD5E1" fontFamily="system-ui, sans-serif" fontSize="10">
        Persona: 20/25  •  CTA: 21/25
      </text>
      <rect x="262" y="202" width="168" height="24" rx="6" fill="#4F46E5" />
      <text
        x="296"
        y="218"
        fill="#FFFFFF"
        fontFamily="system-ui, sans-serif"
        fontSize="10"
        fontWeight="700"
      >
        AI Rewrite Ready ✓
      </text>
    </svg>
  );
}
