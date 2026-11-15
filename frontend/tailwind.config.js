/** All colours come from CSS variables in src/theme.css, so re-skinning the
 *  whole app = editing that one file. */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        accent: { 1: "rgb(var(--accent-1) / <alpha-value>)", 2: "rgb(var(--accent-2) / <alpha-value>)" },
        ink: "rgb(var(--text) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        ok: "rgb(var(--ok) / <alpha-value>)",
        warn: "rgb(var(--warn) / <alpha-value>)",
        info: "rgb(var(--info) / <alpha-value>)",
        bad: "rgb(var(--bad) / <alpha-value>)",
      },
      fontFamily: { sans: ["Inter", "system-ui", "Segoe UI", "Noto Sans Devanagari", "sans-serif"] },
      boxShadow: { glass: "0 8px 32px 0 rgb(0 0 0 / 0.35)" },
    },
  },
  plugins: [],
};
