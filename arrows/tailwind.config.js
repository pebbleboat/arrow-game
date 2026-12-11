// Tailwind config for twrnc (must be CommonJS)
/** @type {import('twrnc').TWConfig} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#141A2E',
        surface: '#222B47',
        surfaceDeep: '#1B2340',
        border: '#3A4670',
        cream: '#F4F1EA',
        muted: '#A9B2CE',
        accent: '#FFB62E',
        primary: '#6B7FD7',
        primaryLight: '#8FA0F0',
        danger: '#FF6B6B',
        lockedText: '#8A94B3',
      },
      fontFamily: {
        'fredoka-semibold': 'Fredoka-SemiBold',
        'fredoka-bold': 'Fredoka-Bold',
        'nunito-semibold': 'Nunito-SemiBold',
        'nunito-bold': 'Nunito-Bold',
        'nunito-extrabold': 'Nunito-ExtraBold',
      },
    },
  },
  plugins: [],
};
