/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        success: "#10b981",
        warning: "#f59e0b",
        danger: "#ef4444",
        info: "#3b82f6",
        // KAI-419: glass tokens (values live in src/index.css). Prefer the
        // .glass classes / GlassSurface, which add the solid fallbacks;
        // these exist for composing a matching border or tint by hand.
        glass: {
          DEFAULT: "rgb(var(--glass-tint) / var(--glass-alpha))",
          solid: "rgb(var(--glass-solid))",
          border: "var(--glass-border)",
        },
      },
      spacing: {
        layout: "64px",
        huge: "96px",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        // Inputs, selects and boxed controls share the button corner.
        control: "var(--radius-control)",
        card: "16px",
        image: "16px",
        dialog: "20px",
        pill: "9999px",
      },
      transitionDuration: {
        press: "100ms",
        fast: "150ms",
        content: "180ms",
        dialog: "200ms",
        sheet: "250ms",
        celebration: "400ms",
      },
      transitionTimingFunction: {
        motion: "cubic-bezier(0.22, 1, 0.36, 1)",
        "motion-out": "cubic-bezier(0, 0, 0.2, 1)",
      },
      boxShadow: {
        card: "0 4px 6px -1px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.05)",
        hover:
          "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
        modal:
          "0 20px 25px -5px rgb(0 0 0 / 0.15), 0 8px 10px -6px rgb(0 0 0 / 0.15)",
        // KAI-419: top highlight + drop shadow of a glass surface.
        glass: "var(--glass-highlight), var(--glass-shadow)",
      },
    },
  },
  plugins: [],
};
