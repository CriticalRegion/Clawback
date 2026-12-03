import type { Config } from "tailwindcss";

// Tailwind 3 (Tailwind 4 needs Node 20+; this machine is Node 18.19).
// Owner: @naman (UI owner). Every value is a CSS variable from app/globals.css; the design is in .hackathon/DESIGN.md.
const rgb = (name: string) => `rgb(var(--${name}-rgb) / <alpha-value>)`;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // The four colours, one meaning each
        scan: rgb("scan"), // cyan: system, live, loading, focus, THE CLAW
        you: rgb("you"), // red: you, overpaying, the gap (never errors)
        win: rgb("win"), // gold: verified wins, money clawed back
        web: rgb("web"), // white: dated web prices and text
        // Surfaces and text ramp
        ink: rgb("ink"),
        surface: { DEFAULT: rgb("surface"), 2: rgb("surface-2") },
        line: "var(--line)",
        text: { DEFAULT: rgb("web"), 2: rgb("text-2"), 3: rgb("text-3") },
        // shadcn/ui names
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: { DEFAULT: "var(--card)", foreground: "var(--card-foreground)" },
        popover: { DEFAULT: "var(--popover)", foreground: "var(--popover-foreground)" },
        primary: { DEFAULT: "var(--primary)", foreground: "var(--primary-foreground)" },
        secondary: { DEFAULT: "var(--secondary)", foreground: "var(--secondary-foreground)" },
        muted: { DEFAULT: "var(--muted)", foreground: "var(--muted-foreground)" },
        accent: { DEFAULT: "var(--accent)", foreground: "var(--accent-foreground)" },
        destructive: { DEFAULT: "var(--destructive)", foreground: "var(--ink)" },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
      },
      fontFamily: {
        text: ["var(--font-text)"],
        figure: ["var(--font-figure)"],
        sans: ["var(--font-text)"],
        mono: ["var(--font-figure)"],
      },
      fontSize: {
        // Phone (390 wide)
        meta: ["var(--fs-meta)", { lineHeight: "var(--lh-meta)" }],
        small: ["var(--fs-small)", { lineHeight: "var(--lh-small)" }],
        body: ["var(--fs-body)", { lineHeight: "var(--lh-body)" }],
        title: ["var(--fs-title)", { lineHeight: "var(--lh-title)" }],
        head: ["var(--fs-head)", { lineHeight: "var(--lh-head)" }],
        "figure-s": ["var(--fs-figure-s)", { lineHeight: "1" }],
        figure: ["var(--fs-figure)", { lineHeight: "1" }],
        // Projector (wall, fluid; px at 1920: 24 / 32 / 44 / 80 / 128)
        "wall-meta": ["var(--wall-meta)", { lineHeight: "1.3" }],
        "wall-body": ["var(--wall-body)", { lineHeight: "1.3" }],
        "wall-title": ["var(--wall-title)", { lineHeight: "1.15" }],
        "wall-figure-s": ["var(--wall-figure-s)", { lineHeight: "1" }],
        "wall-figure": ["var(--wall-figure)", { lineHeight: "1" }],
      },
      spacing: {
        // Tailwind's default 4px steps stay; these are the named layout gutters
        "wall-margin": "var(--wall-margin)",
        "wall-gap": "var(--wall-gap)",
        phone: "var(--phone-margin)",
      },
      borderRadius: {
        chip: "var(--radius-chip)",
        control: "var(--radius-control)",
        sheet: "var(--radius-sheet)",
        sm: "var(--radius-chip)",
        md: "var(--radius-control)",
        lg: "var(--radius-sheet)",
      },
      boxShadow: {
        none: "none",
      },
      transitionTimingFunction: {
        out: "var(--ease-out)",
        carry: "var(--ease-carry)",
      },
      transitionDuration: {
        ui: "150ms",
        fade: "200ms",
      },
      // THE CLAW: keyframes live in app/globals.css (they read --claw-*-y set inline by components/wall/Claw)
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
};

export default config;
