import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{astro,html,tsx,ts,jsx,js}"],
  theme: {
    extend: {
      colors: {
        bg: "#06070b",
        fg: "#f5f5f7",
        ink: "#1d1d1f",
        accent: "#8b5cf6",
        "accent-glow": "rgba(196, 132, 252, 0.45)",
      },
      fontFamily: {
        display: ["Geist", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        mono: ["Geist Mono", "ui-monospace", "monospace"],
        sans: ["Geist", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
      maxWidth: {
        fr: "980px",
        "fr-wide": "1440px",
      },
    },
  },
  plugins: [],
};

export default config;
