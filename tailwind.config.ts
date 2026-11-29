import type { Config } from "tailwindcss";
import forms from "@tailwindcss/forms";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" }, screens: { "2xl": "1320px" } },
    extend: {
      colors: {
        ink: { DEFAULT: "#101814", soft: "#3D4A44", mute: "#5B6862" },
        paper: "#F2F4EF",
        line: "#DCE1DA",
        brand: { DEFAULT: "#0D3A2C", dark: "#082519", tint: "#E6EFE9" },
        solder: { DEFAULT: "#0D3A2C", deep: "#082519", mid: "#13503F", light: "#1E6B55" },
        copper: { DEFAULT: "#C97A2B", light: "#E9A65C", tint: "#FBEBDC", dark: "#9A5413" },
        sale: "#C2362F",
        ok: "#1E8A4C",
      },
      fontFamily: {
        display: ['"Readex Pro Variable"', '"Readex Pro"', "system-ui", "sans-serif"],
        sans: ['"Readex Pro Variable"', '"Readex Pro"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: { card: "14px" },
      keyframes: {
        pulseLed: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".35" } },
        traceFlow: { to: { strokeDashoffset: "0" } },
      },
      animation: {
        led: "pulseLed 2.4s ease-in-out infinite",
        trace: "traceFlow 2.2s ease-out forwards",
      },
    },
  },
  plugins: [forms],
};
export default config;
