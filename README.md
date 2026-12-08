# LaunchPulse AI — Founder Growth, Unit Economics & GTM Decision Engine

> **Chosen Vertical:** **Industries** (Business Growth, Workflow Automation, Business Analytics, and Intelligent Decision-Making)  
> **Event:** Build Smarter Ecosystems | Hack2skill (H2S)

---

## 1. Project Title
**LaunchPulse AI** — Autonomous Unit-Economics, Channel Guardrail & Context-Aware Go-To-Market (GTM) Decision Engine for First-Time Startup Founders and MSMEs.

---

## 2. Chosen Vertical
**Industries** — specifically targeting early-stage businesses, D2C startups, B2B SaaS teams, and local service founders struggling with customer acquisition economics and marketing execution.

---

## 3. Problem Identified
Millions of first-time founders, college-campus D2C brands, and small Indian MSMEs launch products without business or marketing training. As a result, they suffer three costly failures:
1. **Blind Ad Spend:** Burning small budgets (₹1,500–₹6,000/month) on Google/Meta ads before reaching statistical significance or product-market fit.
2. **Broken Unit Economics:** Acquiring customers at a higher Cost-Per-Acquisition (CAC) than their gross margin and Lifetime Value (LTV) can sustain.
3. **Generic AI Content:** Copy-pasting generic social media captions from chatbots without diagnosing where their actual conversion funnel is leaking (Reach vs. Offer Trust vs. Follow-Up Close).

---

## 4. Target Audience & Persona
- **Primary Persona:** *Aarav (21–32), First-Time Solo Founder / Small Business Owner* (e.g., campus cold-brew D2C founder, early B2B SaaS builder, or local artisanal service business).
- **Pain Points:** Limited monthly marketing budget (₹0–₹30,000/mo), no dedicated CMO or growth analyst, unsure whether to invest in Reels, LinkedIn, WhatsApp, or Paid Ads, and unable to tell why website visitors aren't converting into paying buyers.

---

## 5. Proposed Solution
**LaunchPulse AI** replaces generic "write me an Instagram post" chatbots with a **two-stage intelligent system**:
1. **Deterministic Unit-Economics & Guardrail Rule Engine:** Computes real margin math, max affordable CAC (3:1 LTV:CAC ceiling), break-even orders, funnel bottleneck diagnosis, and explicitly blocks or throttles wasteful channels before any campaign is generated.
2. **Context-Aware Gemini 2.5 Flash Execution Co-Pilot:** Uses those exact mathematical constraints and bottleneck findings to generate a tailored 7-day execution calendar, A/B headlines, an interactive **Ad/Pitch Copy Scorer & Rewriter**, a **What-If ROI Simulator**, and a **UTM Campaign Link Builder** — with automatic deterministic fallback if an API key is absent or rate-limited.

---

## 6. Approach & Logic (Workflows, Decision-Making, Underlying Rules)

### System Workflow
1. **Validate Inputs (`src/lib/validation.ts`):** Strict `Zod` schema checks price, gross margin (5–95%), repeat purchase frequency, monthly budget, and funnel metrics (visitors, leads, customers), returning field-level validation errors on invalid data.
2. **Compute Unit Economics & Funnel Health (`src/lib/decision-engine.ts`):**
   - `Gross Profit / Order = Product Price × (Gross Margin % / 100)`
   - `Annual LTV = Gross Profit / Order × Repeat Orders per Year`
   - `Max Safe CAC = Annual LTV / 3` *(enforces a healthy 3:1 LTV:CAC ceiling)*
   - `Break-Even Orders = ceil(Monthly Budget / Gross Profit / Order)`
   - **Funnel Bottleneck Tree:**
     - If Visitors `< 500` → `TOP_OF_FUNNEL_REACH`
     - Else if Visit-to-Lead `< 3.0%` → `OFFER_CONVERSION_TRUST`
     - Else if Lead-to-Close `< 15.0%` → `SALES_FOLLOWUP_CLOSE`
     - Else → `HEALTHY_FUNNEL`
3. **Execute Channel Guardrail Rules:**
   - `RULE_PRELAUNCH_NO_ADS`: Freezes Meta & Google Paid Ads (`0%`) during `IDEA_PRELAUNCH` so founders validate offer-market fit before paying for clicks.
   - `RULE_MIN_PAID_BUDGET`: Blocks Meta & Google Paid Ads when `monthlyBudget < ₹8,000` (insufficient for ad-algorithm learning phases) and shifts 100% of weight to Organic Short-Form Video, WhatsApp Referral Loops, and Micro-Creators.
   - `RULE_LOW_CAC_CEILING`: Caps high-CPC Google Search Ads when `maxAffordableCac < ₹250`.
   - `RULE_FIX_LEAK_BEFORE_SCALE`: When a conversion or closing leak is detected, throttles cold paid ads by 40–50% and reallocates weight to high-trust WhatsApp follow-ups & founder authority.
   - `RULE_UNIT_ECONOMICS_RISK`: Flags a critical warning if estimated blended CAC exceeds `1.15 × maxAffordableCac`.
4. **Synthesize Grounded Strategy & Copy Critique (`src/lib/gemini-service.ts`):**
   - Sanitizes user text against prompt injection and sends the computed economics + allowed channels + bottleneck directive to `gemini-2.5-flash` (server-side only).
   - If `GEMINI_API_KEY` is not set or an API timeout occurs, falls back seamlessly to a rule-driven context-aware strategy & heuristic copy scorer so the app remains 100% functional.

---

## 7. Technology Stack & Google Services
- **Google Services Used:**
  - **Google Gemini API (`@google/genai` SDK):** Uses `gemini-flash-lite-latest` / `gemini-flash-latest` / `gemini-2.5-flash` (with dynamic model discovery & JSON mode) to generate grounded 7-day execution calendars, conversion copy critiques, survival advisor notes, and `PulseBot` answers.
  - **Google AI Studio:** API key provisioning via `GEMINI_API_KEY` stored strictly in server-side environment variables.
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS, Lucide Icons, inline zero-latency SVG visuals
- **Backend / API:** Next.js Route Handlers (`/api/strategy`, `/api/critique`, `/api/survival`, `/api/chat`, `/api/health`) with bounded 5-minute TTL response caching (`X-Cache: HIT | MISS`)
- **Validation & Security:** Shared API security boundary (`src/lib/request-guard.ts`) enforcing `32 KB` max JSON body limits (`HTTP 413`), Zod schema validation (`HTTP 400`), prompt-injection sanitization, per-IP sliding-window rate limiter (`HTTP 429`), strict `http:`/`https:` UTM protocol sanitization, and strict HTTP security headers (`Content-Security-Policy` without `'unsafe-eval'` in production, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`)
- **Modular AI Architecture:** Split cleanly into single-purpose engines under `src/lib/ai/` (`gemini-client.ts`, `strategy-ai.ts`, `critique-ai.ts`, `chat-and-survival-ai.ts`) with `gemini-service.ts` as public facade
- **Testing & Accessibility:** Node.js native test runner (`npm test`) verifying 37 unit, API-guard, A11y, XSS/key-redaction security, and end-to-end integration checks; WAI-ARIA `tablist`/arrow navigation, `<th scope="col">` table semantics, SVG `<title>`/`<desc>`, `aria-valuetext`, `aria-invalid` alerts, `@media (prefers-reduced-motion: reduce)`, and high-contrast Dark/Light themes

---

## 8. How It Works (Main Features & Command Center UI)
1. **Executive Landing View & Command Center Workspace (`#090D12` Dark Theme + Light Toggle):** Opens with a high-impact intelligence landing page featuring the **Startup Health Orb**, Live Pulse indicator, and `01 Predict / 02 Simulate / 03 Execute` pillars before transitioning into the full left-sidebar Command Center (`Overview`, `AI Intelligence`, `Financials`, `Simulator`, `Growth`, `AI Growth Agent`, `Risk Monitor`).
2. **Command Palette (`Ctrl + K` / `Cmd + K`):** Jump directly to any workspace section, toggle Dark/Light mode, inspect rule-engine formulas, or switch startup presets via keyboard.
3. **Business & Funnel Inputs + 1-Click Presets (`AI Intelligence`):** Choose one of 3 startup presets (*BeanSprint*, *LedgerPilot*, *CrumbCraft Pune*) or enter custom numbers to inspect GTM Readiness Score (0–100), Max Safe CAC, Break-Even Orders, Funnel Diagnostics, triggered Guardrail Codes, and 100% channel allocation.
4. **AI Startup Survival Predictor & Competitor Growth Benchmark (`Financials` / `Growth` / `/api/survival`):** Computes Net Monthly Burn, Break-Even Revenue/Orders, 3/6/12-month cash runway across **Best, Normal, and Worst-Case** curves, flags financial burn risks, and benchmarks 5 key growth metrics against industry peers.
5. **Digital Twin Simulator (`Simulator`):** Drag interactive sliders for budget, funnel conversion lift, and gross margin to inspect real-time **Before → After** deltas, gross profit trajectory bars, **Save Scenario** snapshots, and UTM Campaign tracking links.
6. **7-Day Execution Plan & Copy Scorer (`Growth`):** Copy day-by-day hooks/bodies/CTAs, export **Markdown (`.md`)** or **CSV (`.csv`)**, and score marketing copy across Hook, Clarity, Persona Fit, and CTA Power (0–100).
7. **AI Growth Agent Split View & Floating `PulseBot` (`/api/chat`):** Converse in a dedicated split-screen Growth Agent view (chat on the left, live startup context & recommended next actions on the right) or via the floating bottom-right circular `PulseBot` launcher.

---

## 9. Deployment & Local Setup Instructions

### Running Locally
```bash
git clone https://github.com/mohakghare2007-lgtm/launchpulse-ai.git
cd launchpulse-ai
npm install
```
Create `.env.local` (never commit this file):
```env
GEMINI_API_KEY=your_google_ai_studio_api_key
```
Run tests, production build, and start the app:
```bash
npm test
npm run build
npm start
```
Open `http://localhost:3000`.

### Deploying to Vercel (Public URL)
1. Import the public GitHub repository on [vercel.com](https://vercel.com).
2. Add `GEMINI_API_KEY` under **Project Settings ➔ Environment Variables**.
3. Click **Deploy** (single `main` branch deploys automatically with zero extra branches).

---

### Sample Input, Output & Testing Evidence
- **Sample Preset Input (`BeanSprint` — Campus Cold-Brew D2C):** Price `₹499`, Margin `58%`, `4` repeat orders/yr, Budget `₹4,000/mo`, Visitors `1,800`, Leads `140`, Paid Customers `28`.
- **Deterministic Engine Output:** Readiness Score `98/100`, Max Safe CAC `₹386`, Break-Even `14 orders/mo`, Guardrail `RULE_MIN_PAID_BUDGET` triggered (paid ads blocked `0%`, 100% routed across Instagram Reels/Shorts, WhatsApp Referrals, Micro-Creators & Niche Communities).
- **Automated Test Suite:** `npm test` verifies 37 automated test cases across rule guardrails, unit economics, survival forecasting, competitor benchmarking, all 4 business models, shared `32 KB` / `429` API security boundary (`guardAndValidateJson`), XSS UTM & API-key redaction hygiene, accessibility & header invariants, and AI fallbacks.

---

## 10. Assumptions & Limitations
- **Industry Benchmark Baselines:** Channel CAC estimates (`₹75–₹690`) and funnel conversion thresholds (`3%` visit-to-lead, `15%` lead-to-close) are calibrated around Indian D2C, SMB, and early SaaS averages and serve as directional decision guardrails rather than guaranteed ad-auction prices.
- **No External Ad-Platform OAuth:** To keep onboarding instant and protect user credentials, LaunchPulse AI does not directly auto-post or pull live Meta/Google Ads Manager billing APIs; founders copy/export creatives and UTM links into their channels.
- **Gemini Key Optionality:** When `GEMINI_API_KEY` is configured on the server, strategy & copy rewrites run live via `gemini-2.5-flash`; without a key, the app uses its deterministic rule-based synthesizer.

---

## 11. Live Application Link
- **Public Live URL:** https://launchpulse-ai.vercel.app/
- **GitHub Repository:** https://github.com/mohakghare2007-lgtm/launchpulse-ai *(Single `main` branch, public repository)*
