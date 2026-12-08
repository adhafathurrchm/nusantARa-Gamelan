/** @type {import('tailwindcss').Config} */
// Token mengikuti DESIGN.md: 2 warna inti (tembaga, sogan), 1 aksen (kuningan),
// netral gading/pasir, dan 1 pasang warna semantik penanda laras (slendro, pelog).
module.exports = {
  content: [
    "./index.html",
    "./js/**/*.js"
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Fredoka', 'Quicksand', 'sans-serif'],
        quicksand: ['Quicksand', 'sans-serif'],
      },
      colors: {
        // Inti 1: Tembaga Lebur (besalen)
        tembaga: {
          50: '#FFF4EA',
          100: '#FFE4CC',
          200: '#FFC79A',
          300: '#FFA463',
          400: '#F77F2B',
          500: '#E2651F',
          600: '#C14E15',
          700: '#9B3C11',
          800: '#7A2E12',
          900: '#5A220F',
        },
        // Inti 2: Tinta Sogan
        sogan: {
          50: '#FDF8F3',
          100: '#F7ECDF',
          200: '#EBD5BD',
          300: '#D8B48E',
          600: '#724A33',
          700: '#5C3A28',
          800: '#4A2C1D',
          900: '#3B2114',
        },
        tinta: '#2C1A12',
        // Aksen tunggal: Kuningan
        kuningan: {
          100: '#FFF6D9',
          200: '#FFE9A8',
          300: '#FBD87A',
          400: '#F2B437',
          500: '#D99A1C',
          600: '#B07A12',
        },
        // Netral: Gading & Pasir Galeri
        gading: '#FFFDF8',
        pasir: {
          50: '#FDFAF2',
          100: '#F7F0E3',
          200: '#EDE2CD',
          300: '#E0D2B6',
          400: '#CDBB9A',
        },
        // Semantik: penanda laras. Hanya untuk menandai tangga nada.
        slendro: {
          50: '#ECFBF4',
          100: '#D2F3E3',
          700: '#0B6E4F',
          800: '#085840',
        },
        pelog: {
          50: '#FFF1F4',
          100: '#FFDDE4',
          700: '#B3123C',
          800: '#8E0E30',
        },
      },
      borderRadius: {
        // Radius bertingkat sebagai alat hierarki (DESIGN.md bagian 5)
        panggung: '28px',
        kartu: '20px',
        kontrol: '12px',
      },
      boxShadow: {
        duduk: '0 2px 6px rgba(44, 26, 18, 0.10)',
        mengambang: '0 12px 26px -10px rgba(44, 26, 18, 0.28)',
        panggung: '0 24px 48px -14px rgba(44, 26, 18, 0.38)',
        pencon: '0 18px 34px -12px rgba(90, 34, 15, 0.55)',
      },
      fontSize: {
        'display-xl': ['clamp(2.25rem, 5vw, 3.5rem)', { lineHeight: '1.04', letterSpacing: '-0.018em' }],
        'display-lg': ['clamp(2rem, 4.6vw, 3.25rem)', { lineHeight: '1.05', letterSpacing: '-0.018em' }],
        'display-md': ['clamp(1.5rem, 3vw, 2.25rem)', { lineHeight: '1.1', letterSpacing: '-0.012em' }],
      },
    },
  },
  plugins: [],
};
