/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#0A1224',
          900: '#0F1B33',
          800: '#162544',
          700: '#1F3157',
          600: '#2E4370',
        },
        lavender: {
          50: '#F7F6FC',
          100: '#F1EFFA',
          200: '#E5E1F6',
          300: '#CFC8EE',
        },
        accent: {
          DEFAULT: '#5548C8',
          hover: '#4438AE',
          light: '#6D61D6',
          soft: '#EEECFB',
        },
        canvas: '#F7F8FC',
        ink: {
          primary: '#0F172A',
          secondary: '#475569',
          muted: '#64748B',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 27, 51, 0.04), 0 1px 3px rgba(15, 27, 51, 0.03)',
        elevated: '0 8px 24px -6px rgba(15, 27, 51, 0.08), 0 2px 6px rgba(15, 27, 51, 0.04)',
      },
      borderRadius: {
        card: '12px',
        control: '8px',
      },
    },
  },
  plugins: [],
};
