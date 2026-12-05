/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    './frontend/index.html',
    './frontend/src/**/*.{js,ts,jsx,tsx}',
    './DermAI-main/index.html',
    './DermAI-main/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Primary — deep medical teal
        primary: {
          50: '#eefbf9',
          100: '#d4f5ee',
          200: '#aaeadd',
          300: '#70d8c6',
          400: '#38bda9',
          500: '#1ba08e',
          600: '#128074',
          700: '#126761',
          800: '#135350',
          900: '#134544',
          950: '#062828',
        },
        // Secondary — soft mint
        mint: {
          50: '#f0fdf6',
          100: '#dcfce9',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        // Text — dark navy
        navy: {
          50: '#f4f6fb',
          100: '#e8edf6',
          200: '#cbd6e8',
          300: '#9fb0d2',
          400: '#6b82ad',
          500: '#486189',
          600: '#364c70',
          700: '#2b3c59',
          800: '#1f2c44',
          900: '#152033',
          950: '#0c1424',
        },
        // Background — very light cool grey
        cool: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)',
        'card-hover': '0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 6px -2px rgb(15 23 42 / 0.06)',
        'soft-lg': '0 10px 30px -12px rgb(15 23 42 / 0.18)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-fast': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out both',
        'fade-in-fast': 'fade-in-fast 0.2s ease-out both',
      },
    },
  },
  plugins: [],
};

