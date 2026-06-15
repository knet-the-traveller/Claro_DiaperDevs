/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          maroon: {
            DEFAULT: '#7c191e',
            hover: '#962027',
            dark: '#5a1014',
            light: '#fca5a5'
          },
          gold: {
            DEFAULT: '#d97706',
            active: '#eab308',
            light: '#fffbeb'
          },
          cream: '#f5f4f0',
          base: '#fcfbfa'
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
