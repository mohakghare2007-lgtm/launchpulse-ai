import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cmd: {
          bg: "var(--bg-page)",
          sidebar: "var(--bg-sidebar)",
          card: "var(--bg-card)",
          elevated: "var(--bg-elevated)",
          lime: "var(--accent-lime)",
          teal: "var(--accent-teal)",
          text: "var(--text-main)",
          muted: "var(--text-muted)",
          warn: "var(--accent-warn)",
          danger: "var(--accent-danger)",
          border: "var(--border-subtle)",
        },
      },
      fontFamily: {
        sans: [
          "Space Grotesk",
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "IBM Plex Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
