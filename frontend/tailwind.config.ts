import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      ink: '#0B1633',
      muted: '#475569',
      primary: '#0369A1',
      canvas: '#F7F9FC',
      surface: '#FFFFFF',
      border: '#E2E8F0',
      warning: {
        surface: '#FFFBEB',
        ink: '#78350F',
      },
    },
    fontFamily: {
      display: ['"Plus Jakarta Sans Variable"', '"Plus Jakarta Sans"', 'sans-serif'],
      sans: ['"Inter Variable"', 'Inter', 'sans-serif'],
      mono: ['"JetBrains Mono Variable"', '"JetBrains Mono"', 'monospace'],
    },
    fontSize: {
      display: ['36px', { lineHeight: '44px', fontWeight: '700', letterSpacing: '-0.02em' }],
      heading: ['22px', { lineHeight: '28px', fontWeight: '700', letterSpacing: '-0.015em' }],
      body: ['16px', { lineHeight: '24px', fontWeight: '400' }],
      label: ['14px', { lineHeight: '20px', fontWeight: '500' }],
      meta: ['12px', { lineHeight: '16px', fontWeight: '600' }],
    },
    borderRadius: {
      none: '0px',
      control: '8px',
      card: '16px',
    },
    boxShadow: {
      none: 'none',
      card: '0 2px 8px rgba(11, 22, 51, 0.06)',
    },
    extend: {
      spacing: {
        '4.5': '16px',
      },
      zIndex: {
        sticky: '100',
        header: '200',
        dropdown: '1000',
        backdrop: '1100',
        modal: '1200',
        toast: '1300',
        tooltip: '1400',
      },
    },
  },
  plugins: [],
};

export default config;
