import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["var(--font-sans)", "system-ui", "sans-serif"], display: ["var(--font-display)", "system-ui", "sans-serif"] },
      colors: {
        ink: { 950: "#05060f", 900: "#0a0c1b", 800: "#11142a", 700: "#1a1e3a", 600: "#272c52" },
        brand: { 50: "#eef2ff", 200: "#c7d2fe", 300: "#a5b4fc", 400: "#818cf8", 500: "#6366f1", 600: "#4f46e5" },
        aqua: { 300: "#67e8f9", 400: "#22d3ee", 500: "#06b6d4" },
      },
      boxShadow: { glow: "0 0 60px -15px rgba(99,102,241,.55)", card: "0 20px 50px -20px rgba(0,0,0,.6)" },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-12px)" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: { float: "float 6s ease-in-out infinite", shimmer: "shimmer 6s linear infinite" },
    },
  },
  plugins: [],
} satisfies Config;
