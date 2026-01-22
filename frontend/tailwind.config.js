/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        background: "#F5F5F0",
        foreground: "#1F2421",
        primary: {
          DEFAULT: "#1A4D2E",
          foreground: "#FFFFFF"
        },
        secondary: {
          DEFAULT: "#E8E8E3",
          foreground: "#1F2421"
        },
        accent: {
          DEFAULT: "#E07A5F",
          foreground: "#FFFFFF"
        },
        muted: {
          DEFAULT: "#E8E8E3",
          foreground: "#5C6B63"
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#1F2421"
        },
        border: "#D1D1CD",
        input: "#E8E8E3",
        ring: "#1A4D2E"
      },
      fontFamily: {
        heading: ["Outfit", "sans-serif"],
        body: ["Plus Jakarta Sans", "sans-serif"]
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem"
      }
    }
  },
  plugins: []
};
