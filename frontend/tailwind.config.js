/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cb: {
          canvas: '#0B0B10',
          surface: '#181821',
          slate: '#292938',
          'table-head': '#1E1E2A',
          border: '#292938',
          'border-strong': '#3A3A4E',
          heading: '#F4F4F8',
          primary: '#8275FF',
          'primary-hover': '#9388FF',
          highlight: '#FF792F',
          text: '#C5C7D0',
          muted: '#8E92A4',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
    },
  },
  plugins: [],
};
