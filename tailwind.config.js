/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        matcha: {
          50: "#F3F7E9",
          100: "#DDE7C7",
          200: "#C5D8A5",
          300: "#ABC67D",
          400: "#91B652",
          500: "#74A12E",
          600: "#5F8D2F",
          700: "#4A7A30",
          800: "#355823",
          900: "#243C18",
        },
        cream: {
          50: "#FFFCF6",
          100: "#F6F4F0",
          200: "#E8DFC8",
          300: "#D7C9AA",
        },
        earth: {
          500: "#8B6B52",
          600: "#654834",
          700: "#49301F",
          800: "#2C1D11",
          900: "#1E130B",
        },
        clay: {
          100: "#F0E6D4",
          300: "#C7AA8C",
          500: "#8B6B52",
        },
        alert: "#D9534F",
      },
      animation: {
        splash: "splash 3s ease-in-out",
        float: "float 8s ease-in-out infinite",
        receipt: "receipt 900ms ease-out both",
        pulseSoft: "pulseSoft 1.8s ease-in-out infinite",
      },
      keyframes: {
        splash: {
          "0%": { opacity: 0, transform: "scale(0.5)" },
          "50%": { opacity: 1, transform: "scale(1.1)" },
          "100%": { opacity: 1, transform: "scale(1)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-14px) rotate(4deg)" },
        },
        receipt: {
          "0%": { opacity: 0, transform: "translateY(18px) scale(0.98)" },
          "100%": { opacity: 1, transform: "translateY(0) scale(1)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: 0.75 },
          "50%": { opacity: 1 },
        },
      },
      fontSize: {
        touch: "20px",
      },
    },
  },
  plugins: [],
};
