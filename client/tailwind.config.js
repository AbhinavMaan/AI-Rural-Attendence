/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        rural: {
          warm: '#FBF8F3',
          sand: '#EFE9DE',
          earth: '#8B5A2B',
          terracotta: '#C85A32',
          clay: '#9C4124'
        }
      }
    },
  },
  plugins: [],
}
