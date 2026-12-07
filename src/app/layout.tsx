import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LaunchPulse AI — AI-Powered Startup Intelligence & Command Center",
  description:
    "Predict startup cash runway risks, simulate unit economics in a live digital twin, and execute rule-verified growth powered by Google Gemini.",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark">
      <body className="min-h-screen bg-cmd-bg font-sans text-cmd-text antialiased">
        {children}
      </body>
    </html>
  );
}
