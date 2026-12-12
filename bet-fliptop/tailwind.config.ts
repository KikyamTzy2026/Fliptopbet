import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0c0c0b",
        bone: "#f1ede4",
        olive: "#1d2b1f",
        moss: "#2f6b3a",
        flip: { red: "#d8281c", yellow: "#f4c21d" },
      },
      fontFamily: {
        display: ["var(--font-display)", "Impact", "cursive"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
