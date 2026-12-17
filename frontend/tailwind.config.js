/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--canvas)",
        surface: "var(--surface)",
        ink: "var(--ink)",
        brand: "var(--brand)",
        warning: "var(--warning)",
        critical: "var(--critical)",
        unknown: "var(--unknown)",
        mismatch: "var(--mismatch)",
      },
      borderRadius: { "2xl": "1rem" },
      boxShadow: { card: "0 20px 50px rgba(2, 7, 19, .28)" },
    },
  },
  plugins: [],
};

