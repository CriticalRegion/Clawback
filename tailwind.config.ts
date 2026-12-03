import type { Config } from "tailwindcss";

// Minimal Tailwind 3 config (Tailwind 4 needs Node 20+; this machine is Node 18.19).
// The UI owner (@naman) owns this file from here: extend the theme as needed.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};

export default config;
