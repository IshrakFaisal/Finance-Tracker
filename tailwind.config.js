/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#18212f',
        mist: '#eef3f8',
        sage: '#6a8f75',
        coral: '#d9735f',
        gold: '#c99a2e'
      },
      boxShadow: {
        soft: '0 18px 45px rgba(24, 33, 47, 0.08)'
      }
    }
  },
  plugins: []
};
