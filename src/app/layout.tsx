import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LaunchPulse AI — Founder Growth & GTM Decision Engine",
  description:
    "Context-aware unit economics, budget guardrail engine, and Gemini AI campaign execution co-pilot for first-time startup founders and MSMEs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
