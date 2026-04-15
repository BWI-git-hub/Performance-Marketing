/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Platform brand colors
        meta: {
          DEFAULT: '#1877F2',
          dark: '#0d5ecf',
          light: '#e8f0fe',
        },
        google: {
          DEFAULT: '#EA4335',
          dark: '#c5221f',
          light: '#fce8e6',
        },
        microsoft: {
          DEFAULT: '#00A4EF',
          dark: '#0078d4',
          light: '#e3f5ff',
        },
        linkedin: {
          DEFAULT: '#0A66C2',
          dark: '#004182',
          light: '#e7f0f9',
        },
        bing: {
          DEFAULT: '#008373',
          dark: '#005f52',
          light: '#e0f5f3',
        },
        // App colors
        sidebar: {
          bg: '#0f1117',
          active: '#1a1d27',
          border: '#1e2130',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
