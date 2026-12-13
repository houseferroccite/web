import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        canvas: "#F4F6FA",
        canvasDark: "#0F172A",
        borderSoft: "#E2E8F0",
        accentIndigo: "#4F46E5",
        accentTeal: "#14B8A6",
        work: "#4F46E5",
        home: "#F59E0B",
        health: "#10B981",
        family: "#EC4899",
        personal: "#8B5CF6",
      },
      boxShadow: {
        card: "0 8px 24px rgba(15, 23, 42, 0.06)",
      },
      borderRadius: {
        "2xl": "20px",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
