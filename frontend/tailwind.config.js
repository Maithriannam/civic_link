/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#007BFF',
          primaryDark: '#0062CC',
          light: '#F5F9FF',
          dark: '#1E293B',
        },
      },
      fontFamily: {
        sans: [
          'IBM Plex Sans',
          'IBM Plex Sans Arabic',
          'Noto Sans Devanagari',
          'Noto Sans Telugu',
          'Noto Sans Tamil',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
