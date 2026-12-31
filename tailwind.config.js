/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#03010c',
        midnight: '#07061c',
        violet: '#2a1458',
        rose: '#ff6f9f',
        blush: '#ffc2d4',
        gold: '#f3c27a',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        cinzel: ['Cinzel', 'Georgia', 'serif'],
        script: ['"Great Vibes"', 'cursive'],
        hand: ['Caveat', 'cursive'],
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      screens: {
        xs: '380px',
      },
    },
  },
  plugins: [],
};
