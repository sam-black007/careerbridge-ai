/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cb: {
          canvas: 'var(--cb-bg-canvas)',
          surface: 'var(--cb-bg-surface)',
          elevated: 'var(--cb-bg-elevated)',
          slate: 'var(--cb-bg-slate)',
          'table-head': 'var(--cb-bg-table-head)',
          border: 'var(--cb-border)',
          'border-strong': 'var(--cb-border-strong)',
          heading: 'var(--cb-text-heading)',
          primary: 'var(--cb-primary)',
          'primary-hover': 'var(--cb-primary-hover)',
          link: 'var(--cb-link)',
          highlight: 'var(--cb-highlight)',
          text: 'var(--cb-text-primary)',
          muted: 'var(--cb-text-muted)',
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
