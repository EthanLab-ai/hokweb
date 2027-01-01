import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0b0c0f",
          900: "#111318",
          850: "#161922",
          800: "#1c202b",
          700: "#262b38",
          600: "#39404f",
        },
        gold: {
          400: "#e6b450",
          500: "#d69e2e",
          600: "#b07d1c",
        },
        jade: {
          400: "#5bbf9b",
          500: "#3f9e7d",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      maxWidth: { content: "1200px" },
    },
  },
  plugins: [],
};

export default config;
