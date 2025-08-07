/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'dark-bg': '#1F2937', // bg-gray-900
        'accent-red': '#DC2626', // text-red-600
        'dark-gray': '#374151', // dark gray
        'maroon': '#7F1D1D', // deep maroon
        'dark-bg': '#1a202c', // Define custom color
      },
    },
  },
  plugins: [],
}
