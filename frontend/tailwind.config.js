/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Kantumruy Pro"', '"Khmer OS Battambang"', 'system-ui', 'sans-serif'],
        khmer: ['"Battambang"', '"Kantumruy Pro"', '"Khmer OS Battambang"', '"Khmer OS Siemreap"', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dce7ff',
          200: '#c0d5ff',
          300: '#95b9ff',
          400: '#6392ff',
          500: '#3f6bfa',
          600: '#2748ef',
          700: '#1f36dc',
          800: '#202eb2',
          900: '#1f2d8c',
        },
      },
    },
  },
  plugins: [],
};
