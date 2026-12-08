/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--bg-main)",
        glass: "var(--glass-bg)",
        primary: {
          light: "#d946ef", // pink
          dark: "#7c3aed", // purple
        },
        emergency: "#ef4444",
      },
      backgroundImage: {
        'gradient-neon': 'linear-gradient(135deg, #7c3aed 0%, #d946ef 100%)',
      },
      boxShadow: {
        'neon': '0 0 15px rgba(217, 70, 239, 0.5)',
        'neon-purple': '0 0 15px rgba(124, 58, 237, 0.5)',
      }
    },
  },
  plugins: [],
}

