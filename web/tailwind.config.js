/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'], mono: ['JetBrains Mono', 'ui-monospace', 'monospace'] },
      colors: {
        slate: { 850: '#151e2e', 950: '#0a0d12' },
        // Acento sobrio: el "cyan" del módulo Finance se remapea a un azul acero
        indigo: { 50:'#f1f7f9',100:'#dcebf0',200:'#bfd9e2',300:'#9cc4d2',400:'#7fb0c1',500:'#5f95a8',600:'#4a7787',700:'#3d6270',800:'#34505b',900:'#2c424b',950:'#16252b' },
        purple: { 50:'#f1f7f9',100:'#dcebf0',200:'#bfd9e2',300:'#9cc4d2',400:'#7fb0c1',500:'#5f95a8',600:'#4a7787',700:'#3d6270',800:'#34505b',900:'#2c424b',950:'#16252b' },
        cyan: { 50:'#f1f7f9',100:'#dcebf0',200:'#bfd9e2',300:'#9cc4d2',400:'#7fb0c1',500:'#5f95a8',600:'#4a7787',700:'#3d6270',800:'#34505b',900:'#2c424b',950:'#16252b' },
      },
    },
  },
  plugins: [],
}
