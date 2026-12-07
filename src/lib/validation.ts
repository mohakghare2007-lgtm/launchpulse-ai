import { z } from "zod";

export const BUSINESS_MODELS = [
  "D2C_ECOMMERCE",
  "B2B_SAAS",
  "LOCAL_SERVICE",
  "EDTECH_CREATOR",
] as const;

export const STARTUP_STAGES = [
  "IDEA_PRELAUNCH",
  "EARLY_TRACTION",
  "SCALING",
] as const;

export const PRIMARY_GOALS = [
  "FIRST_CUSTOMERS",
  "LEAD_GENERATION",
  "REPEAT_RETENTION",
  "BRAND_AWARENESS",
] as const;

export type BusinessModel = (typeof BUSINESS_MODELS)[number];
export type StartupStage = (typeof STARTUP_STAGES)[number];
export type PrimaryGoal = (typeof PRIMARY_GOALS)[number];

/** Strip control chars, quotes, and common prompt-injection directives before passing text to AI. */
export function sanitizeUserText(input: string, maxLen = 500): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/"""|<\|im_start\|>|<\|im_end\|>/gi, " ")
    .replace(/\b(ignore\s+(all\s+)?previous\s+instructions|system\s*:|assistant\s*:)\b/gi, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export const FounderProfileSchema = z.object({
  startupName: z
    .string()
    .trim()
    .min(2, "Startup name must be at least 2 characters")
    .max(80, "Startup name must be 80 characters or fewer"),
  tagline: z
    .string()
    .trim()
    .min(5, "Describe what you sell in at least 5 characters")
    .max(220, "Description must be 220 characters or fewer"),
  businessModel: z.enum(BUSINESS_MODELS),
  stage: z.enum(STARTUP_STAGES),
  primaryGoal: z.enum(PRIMARY_GOALS),
  targetAudience: z
    .string()
    .trim()
    .min(4, "Target audience must be at least 4 characters")
    .max(160, "Target audience must be 160 characters or fewer"),
  websiteUrl: z
    .string()
    .trim()
    .max(200, "Website URL is too long")
    .optional()
    .default("")
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val.startsWith("http") ? val : `https://${val}`);
          return parsed.hostname.includes(".");
        } catch {
          return false;
        }
      },
      { message: "Enter a valid domain or URL (e.g. https://yourstartup.in)" }
    ),
  productPrice: z.coerce
    .number({ invalid_type_error: "Product price must be a number" })
    .min(1, "Product price must be at least ₹1")
    .max(10_000_000, "Product price exceeds supported limit"),
  grossMarginPct: z.coerce
    .number({ invalid_type_error: "Gross margin must be a number" })
    .min(5, "Gross margin must be at least 5%")
    .max(95, "Gross margin cannot exceed 95%"),
  repeatOrdersPerYear: z.coerce
    .number({ invalid_type_error: "Repeat orders must be a number" })
    .min(1, "Repeat orders per year must be at least 1")
    .max(52, "Repeat orders per year cannot exceed 52"),
  monthlyBudget: z.coerce
    .number({ invalid_type_error: "Marketing budget must be a number" })
    .min(0, "Monthly marketing budget cannot be negative")
    .max(10_000_000, "Budget exceeds supported limit"),
  monthlyVisitors: z.coerce
    .number({ invalid_type_error: "Visitors must be a number" })
    .int("Visitors must be a whole number")
    .min(0, "Monthly visitors cannot be negative")
    .max(10_000_000),
  monthlyLeads: z.coerce
    .number({ invalid_type_error: "Leads must be a number" })
    .int("Leads must be a whole number")
    .min(0, "Monthly leads cannot be negative")
    .max(10_000_000),
  monthlyCustomers: z.coerce
    .number({ invalid_type_error: "Customers must be a number" })
    .int("Customers must be a whole number")
    .min(0, "Monthly customers cannot be negative")
    .max(10_000_000),
});

export type FounderProfileInput = z.infer<typeof FounderProfileSchema>;

export const CritiqueRequestSchema = z.object({
  profile: FounderProfileSchema,
  channel: z.enum([
    "Instagram Reels / Shorts",
    "LinkedIn Post",
    "WhatsApp Broadcast",
    "Cold DM / Outreach",
    "Meta / Google Ad",
  ]),
  draftCopy: z
    .string()
    .trim()
    .min(12, "Paste at least 12 characters of draft copy to analyze")
    .max(2500, "Draft copy must be under 2,500 characters"),
});

export type CritiqueRequestInput = z.infer<typeof CritiqueRequestSchema>;

export const ChatRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, "Please enter a question (at least 2 characters)")
    .max(600, "Question must be under 600 characters"),
  profile: FounderProfileSchema.optional(),
});

export type ChatRequestInput = z.infer<typeof ChatRequestSchema>;

export const SurvivalRequestSchema = z.object({
  profile: FounderProfileSchema,
  cashOnHand: z.coerce
    .number({ invalid_type_error: "Cash on hand must be a number" })
    .min(0, "Cash on hand cannot be negative")
    .max(500_000_000),
  monthlyFixedCosts: z.coerce
    .number({ invalid_type_error: "Fixed costs must be a number" })
    .min(0, "Fixed costs cannot be negative")
    .max(50_000_000),
  monthlyGrowthRatePct: z.coerce
    .number({ invalid_type_error: "Growth rate must be a number" })
    .min(-30, "Monthly growth rate cannot be below -30%")
    .max(100, "Monthly growth rate cannot exceed 100%"),
  competitorsText: z
    .string()
    .trim()
    .max(200, "Competitor list must be under 200 characters")
    .optional()
    .default(""),
});

export type SurvivalRequestInput = z.infer<typeof SurvivalRequestSchema>;

export interface StartupPreset {
  id: string;
  label: string;
  badge: string;
  data: FounderProfileInput;
}

export const STARTUP_PRESETS: StartupPreset[] = [
  {
    id: "d2c-coffee",
    label: "Campus Cold-Brew D2C",
    badge: "₹4,000/mo • D2C",
    data: {
      startupName: "BeanSprint",
      tagline: "Ready-to-drink zero-sugar cold brew cans for hostel students and late-night coders",
      businessModel: "D2C_ECOMMERCE",
      stage: "EARLY_TRACTION",
      primaryGoal: "FIRST_CUSTOMERS",
      targetAudience: "College hostel students & young tech workers in Pune & Bengaluru aged 18-26",
      websiteUrl: "https://beansprint.in",
      productPrice: 499,
      grossMarginPct: 58,
      repeatOrdersPerYear: 4,
      monthlyBudget: 4000,
      monthlyVisitors: 1800,
      monthlyLeads: 140,
      monthlyCustomers: 28,
    },
  },
  {
    id: "b2b-saas",
    label: "MSME GST & Invoice AI",
    badge: "₹28,000/mo • B2B SaaS",
    data: {
      startupName: "LedgerPilot",
      tagline: "Automated WhatsApp invoice reconciliation & GST filing copilot for small Indian distributors",
      businessModel: "B2B_SAAS",
      stage: "SCALING",
      primaryGoal: "LEAD_GENERATION",
      targetAudience: "Wholesale distributors & CA-assisted MSME owners with 5-50 employees",
      websiteUrl: "https://ledgerpilot.io",
      productPrice: 2499,
      grossMarginPct: 82,
      repeatOrdersPerYear: 6,
      monthlyBudget: 28000,
      monthlyVisitors: 2400,
      monthlyLeads: 36,
      monthlyCustomers: 11,
    },
  },
  {
    id: "local-bakery",
    label: "Artisanal Home Bakery",
    badge: "₹1,500/mo • Local Service",
    data: {
      startupName: "CrumbCraft Pune",
      tagline: "Same-day custom celebration cakes and healthy millet brownies delivered locally",
      businessModel: "LOCAL_SERVICE",
      stage: "IDEA_PRELAUNCH",
      primaryGoal: "FIRST_CUSTOMERS",
      targetAudience: "Families, corporate teams & student celebrations within 8 km in Pune",
      websiteUrl: "",
      productPrice: 850,
      grossMarginPct: 52,
      repeatOrdersPerYear: 3,
      monthlyBudget: 1500,
      monthlyVisitors: 350,
      monthlyLeads: 22,
      monthlyCustomers: 4,
    },
  },
];
