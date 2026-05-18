import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // ── Base surfaces ─────────────────────────────────────────
        night:         "#000000",
        "night-soft":  "#090909",
        charcoal:      "#101012",
        graphite:      "#18181c",
        iron:          "#28282e",
        bg:            "#000000",
        "bg-soft":     "#090909",
        "bg-card":     "#101012",
        "bg-elevated": "#18181c",

        // ── Text ──────────────────────────────────────────────────
        snow:    "#f0f0f5",
        silk:    "#c8c8d4",
        mist:    "#808090",
        frost:   "#4a4a58",
        ink:           "#f0f0f5",
        "ink-soft":    "#c8c8d4",
        "ink-mute":    "#808090",

        // ── Borders ───────────────────────────────────────────────
        line: "rgba(240,240,245,0.07)",

        // ── Accents ───────────────────────────────────────────────
        gold:          "#c9a84c",
        "gold-light":  "#e8c96a",
        "gold-dim":    "#6b5820",
        cream:         "#f0f0f5",
        accent:        "#c9a84c",
        "accent-2":    "#9b6bae",
        ok:            "#4aae7a",
      },

      fontFamily: {
        sans:    ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "ui-serif", "Georgia", "serif"],
      },

      fontSize: {
        "2xs": ["0.65rem",  { lineHeight: "1" }],
        "xs":  ["0.75rem",  { lineHeight: "1.4" }],
        "sm":  ["0.875rem", { lineHeight: "1.5" }],
        "base":["1rem",     { lineHeight: "1.6" }],
        "lg":  ["1.125rem", { lineHeight: "1.5" }],
        "xl":  ["1.25rem",  { lineHeight: "1.4" }],
        "2xl": ["1.5rem",   { lineHeight: "1.3" }],
        "3xl": ["1.875rem", { lineHeight: "1.2" }],
        "4xl": ["2.25rem",  { lineHeight: "1.1" }],
        "5xl": ["3rem",     { lineHeight: "1" }],
      },

      letterSpacing: {
        tightest: "-0.05em",
        tighter:  "-0.03em",
        tight:    "-0.015em",
        normal:   "0",
        wide:     "0.05em",
        wider:    "0.12em",
        widest:   "0.2em",
      },

      borderRadius: {
        "2":  "2px",
        "4":  "4px",
        "8":  "8px",
        "12": "12px",
        "16": "16px",
        "24": "24px",
        "full": "9999px",
      },

      transitionTimingFunction: {
        smooth: "cubic-bezier(.22,.61,.36,1)",
        soft:   "cubic-bezier(.4,0,.2,1)",
        expo:   "cubic-bezier(.16,1,.3,1)",
      },

      boxShadow: {
        "card":  "0 1px 2px rgba(0,0,0,.5), 0 4px 16px rgba(0,0,0,.35), inset 0 1px 0 rgba(240,240,245,.04)",
        "lift":  "0 20px 48px -12px rgba(0,0,0,.7), 0 0 32px -8px rgba(201,168,76,.12)",
        "glow":  "0 0 48px -8px rgba(201,168,76,.3), 0 0 96px -24px rgba(201,168,76,.15)",
        "inner": "inset 0 1px 0 rgba(240,240,245,.06), inset 0 -1px 0 rgba(0,0,0,.4)",
      },

      animation: {
        "fade-up": "fadeUp .5s cubic-bezier(.22,.61,.36,1) forwards",
      },

      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(16px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
      },
    },
  },
  plugins: [],
};

export default config;
