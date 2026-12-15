/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        smart: {
          canvas: "var(--smart-bg-canvas)",
          surface: "var(--smart-bg-surface)",
          elevated: "var(--smart-bg-elevated)",
          hover: "var(--smart-bg-hover)",
          border: {
            subtle: "var(--smart-border-subtle)",
            luminous: "var(--smart-border-luminous)",
          },
          text: {
            primary: "var(--smart-text-primary)",
            secondary: "var(--smart-text-secondary)",
            muted: "var(--smart-text-muted)",
          },
          accent: "var(--smart-accent-primary)",
          positive: "var(--smart-positive)",
          negative: "var(--smart-negative)",
          warning: "var(--smart-warning)",
        },
      },
    },
  },
  plugins: [],
};
