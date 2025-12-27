/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'dark-bg': '#000000',
        'dark-surface': '#1f1f1f',
        'dark-surface-2': '#2d2d2d',
        'accent-red': '#B22222',
        'accent-red-light': '#DC2626',
        'dark-gray': '#374151',
      },
    },
  },
  plugins: [],
}
