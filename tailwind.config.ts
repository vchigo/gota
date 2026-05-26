import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary)',
          light: 'var(--color-primary-light)',
          dark: 'var(--color-primary-dark)',
        },
        accent: 'var(--color-accent)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
        surface: 'var(--color-surface)',
        card: 'var(--color-card)',
        border: 'var(--color-border)',
        text: {
          DEFAULT: 'var(--color-text)',
          muted: 'var(--color-text-muted)',
        },
      },
      fontFamily: {
        sans: ['var(--font-montserrat)', 'Helvetica Neue', 'Arial', 'sans-serif'],
        display: [
          'var(--font-outfit)',
          'var(--font-montserrat)',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(3 43 79 / 0.04), 0 1px 3px 0 rgb(3 43 79 / 0.06)',
        'card-hover':
          '0 4px 12px -2px rgb(3 43 79 / 0.10), 0 2px 6px -1px rgb(3 43 79 / 0.08)',
      },
    },
  },
  plugins: [],
}
export default config
