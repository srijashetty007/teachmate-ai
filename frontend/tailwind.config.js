/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F0F4FA',
          100: '#DCE5F2',
          200: '#B8CBE5',
          500: '#2E4C80',
          600: '#223B66',
          700: '#182C50',
          800: '#11203D',
          900: '#0B162C',
        },
        lavender: {
          50: '#F6F4FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#7C6FE6',
          600: '#6454D6',
          700: '#5141B8',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(15, 30, 61, 0.06)',
        card: '0 1px 3px rgba(15, 30, 61, 0.05), 0 8px 24px -4px rgba(15, 30, 61, 0.05)',
      },
    },
  },
  plugins: [],
}
