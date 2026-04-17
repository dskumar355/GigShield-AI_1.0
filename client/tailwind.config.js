/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#081522',
        tide: '#0f2f44',
        mint: '#40e0a6',
        sky: '#6ccff6',
        ember: '#f17a4a'
      },
      boxShadow: {
        glow: '0 0 40px rgba(108, 207, 246, 0.15)'
      }
    },
  },
  plugins: [],
}
