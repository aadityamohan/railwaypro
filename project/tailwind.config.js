/** Tokens are explained in ../DESIGN.md
 * @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ground: '#E9EDEC',
        sheet: '#FFFFFF',
        rule: '#C3CBCB',
        ink: '#15191B',
        muted: '#4A5558',
        board: '#FFD100',
        stop: '#B3201B',
        caution: '#835000',
        proceed: '#0B6E3A',
      },
      fontFamily: { sans: ['Anek Devanagari', 'system-ui', 'sans-serif'] },
      borderRadius: { DEFAULT: '3px' },
    },
  },
  plugins: [],
}
