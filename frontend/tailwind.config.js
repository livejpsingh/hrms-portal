/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{html,ts}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1E3A8A', // Enterprise Navy
          hover: '#1D4ED8',
          light: '#DBEAFE',
        },
        surface: {
          DEFAULT: '#F8FAFC', // App Canvas
          card: '#FFFFFF',
          border: '#E2E8F0',
        },
        status: {
          green: '#15803D', // Cleared / BGV Green / Paid
          amber: '#B45309', // Pending Checker / BGV Amber
          red: '#B91C1C',   // Blocked / BGV Red / High Risk
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 23 42 / 0.05)',
      },
    },
  },
  plugins: [],
};
