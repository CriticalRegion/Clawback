import type { Config } from "tailwindcss";

// Same token names as the Lovable template (shadcn/ui HSL vars) plus the wall's own colours.
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "var(--ink)",
        you: "var(--you)",
        win: "var(--win)",
        web: "var(--web)",
        scan: "var(--scan)",
        line: "var(--line)",
      },
      borderRadius: { sheet: "var(--radius-sheet)", control: "var(--radius-control)", chip: "var(--radius-chip)" },
      animation: {
        "claw-travel": "claw-travel var(--claw-total) linear both",
        "claw-prong-l": "claw-prong-l var(--claw-total) linear both",
        "claw-prong-r": "claw-prong-r var(--claw-total) linear both",
        "claw-dot": "claw-dot var(--claw-total) linear both",
        "claw-seal": "claw-seal var(--claw-total) linear both",
      },
    },
  },
  plugins: [],
} satisfies Config;
