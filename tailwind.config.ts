import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forge: {
          orange: "#ff6a00",
          amber: "#ff9f1c",
          charcoal: "#080808",
          panel: "#101010",
          line: "rgba(255,255,255,0.12)",
        },
      },
      boxShadow: {
        orange: "0 0 40px rgba(255,106,0,0.35)",
        panel: "0 24px 80px rgba(0,0,0,0.45)",
      },
      backgroundImage: {
        "radial-grid":
          "radial-gradient(circle at top right, rgba(255,106,0,0.22), transparent 34%), radial-gradient(circle at 18% 16%, rgba(255,159,28,0.13), transparent 28%)",
      },
    },
  },
  plugins: [],
};

export default config;
