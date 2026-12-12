/** @type {import('tailwindcss').Config} */
export default {
  // Tailwind looks for class names in these files
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Brand palette based on #B7DABB (soft mint green)
        brand: {
          50: "#F3F9F5",
          100: "#E6F3E9",
          200: "#D3E9D8",
          300: "#B7DABB",
          400: "#8FC29A",
          500: "#64A575",
          600: "#45845A",
          700: "#366A49",
          800: "#2C553C",
          900: "#244633",
        },
      },
      boxShadow: {
        soft: "0 8px 24px rgba(54, 106, 73, 0.08)",
      },
    },
  },
  plugins: [],
};
