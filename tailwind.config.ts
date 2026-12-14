import type { Config } from "tailwindcss";

/**
 * ValtiqStay brand tokens. Keep this palette aligned with src/styles/tokens.css.
 * Gold is a precise accent; champagne white provides warm contrast against navy.
 */
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          "50": "#eef2f6",
          "100": "#dce4ec",
          "200": "#bdcbd9",
          "300": "#91a6bb",
          "400": "#647f9b",
          "500": "#45627f",
          "600": "#304b66",
          "700": "#203b55",
          "800": "#172f47",
          "900": "#10243a",
          "950": "#0a1929",
          DEFAULT: "#10243a",
        },
        gold: {
          lighter: "#f1e5c9",
          light: "#ddc48f",
          DEFAULT: "#c5a15b",
          dark: "#a88443",
          darker: "#80632f",
        },
        champagne: {
          lighter: "#fbf8f2",
          light: "#f7f1e7",
          DEFAULT: "#f3ebdd",
          dark: "#e4d8c4",
          darker: "#cdbd9f",
        },
        black: "#111111",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
