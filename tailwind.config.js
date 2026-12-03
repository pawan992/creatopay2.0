/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: '#07060D',
        surface: '#110F1D',
        'surface-elevated': '#19162B',
        'surface-border': '#282342',
        ink: {
          primary: '#F8FAFC',
          secondary: '#B4B0CC',
          muted: '#7B7696',
        },
        accent: {
          violet: '#8B5CF6',
          violetHover: '#7C3AED',
          magenta: '#D946EF',
          gold: '#F5C451',
          goldHover: '#EAB308',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 28px -4px rgba(139, 92, 246, 0.45)',
        glowStrong: '0 0 42px -4px rgba(139, 92, 246, 0.7)',
        goldGlow: '0 0 28px -4px rgba(245, 196, 81, 0.4)',
        glass: '0 16px 40px -12px rgba(0, 0, 0, 0.7), inset 0 1px 0 0 rgba(255, 255, 255, 0.06)',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        pulseAura: {
          '0%, 100%': { opacity: '0.45', transform: 'scale(1)' },
          '50%': { opacity: '0.75', transform: 'scale(1.06)' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 6s ease-in-out infinite',
        shimmer: 'shimmer 4s linear infinite',
        'pulse-aura': 'pulseAura 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};