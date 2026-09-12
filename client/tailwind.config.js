/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        tele: {
          dark: '#0f172a',
          card: '#1e293b',
          accent: '#0284c7',
          neon: '#06b6d4'
        }
      }
    },
  },
  plugins: [],
}
