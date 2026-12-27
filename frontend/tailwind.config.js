/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Hind Siliguri', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#05070f',
          900: '#080c18',
          800: '#0b1226',
          700: '#111a33',
        },
        accent: {
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
        },
      },
      boxShadow: {
        glow: '0 20px 60px -24px rgba(99,102,241,0.55)',
        lift: '0 30px 80px -40px rgba(0,0,0,0.8)',
      },
      keyframes: {
        drift: {
          '0%': { transform: 'translate3d(-4%, -2%, 0) scale(1)' },
          '100%': { transform: 'translate3d(6%, 4%, 0) scale(1.12)' },
        },
        floaty: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        drift: 'drift 18s ease-in-out infinite alternate',
        floaty: 'floaty 6s ease-in-out infinite',
        'fade-up': 'fadeUp 0.5s ease both',
        shimmer: 'shimmer 2.4s linear infinite',
        'pulse-soft': 'pulseSoft 2.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
