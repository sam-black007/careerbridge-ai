/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cb: {
          canvas: '#0B0B10',
          surface: '#14141D',
          elevated: '#1B1B26',
          slate: '#262636',
          'table-head': '#1A1A25',
          border: '#262636',
          'border-strong': '#36364C',
          heading: '#F7F7FA',
          primary: '#8275FF',
          'primary-hover': '#968BFF',
          link: '#A89FFF',
          highlight: '#FF792F',
          text: '#D4D6E0',
          muted: '#9FA3B8',
        },
      },
      fontFamily: {
        display: [
          '"Space Grotesk"',
          'Inter',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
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
