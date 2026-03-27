/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#c0c1ff',
        'primary-glow': '#4b4dd8',
        secondary: '#ffb0cd',
        'secondary-glow': '#aa0266',
        'bg-dim': '#0b1326',
        'bg-canvas': '#131b2e',
        'bg-surface': '#2d3449',
        'text-main': '#dae2fd',
        'text-muted': '#c7c4d8',
        outline: '#464555',
      },
      boxShadow: {
        float: '0 20px 60px rgba(11, 19, 38, 0.4)',
      },
      borderRadius: {
        shell: '28px',
      },
      fontFamily: {
        display: ['Manrope', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
