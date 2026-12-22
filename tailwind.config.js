/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { olive: { 500: '#7B8F4C', 700: '#55682D', 800: '#4A5B27', 900: '#333F1B' } },
    },
  },
  plugins: [],
};
