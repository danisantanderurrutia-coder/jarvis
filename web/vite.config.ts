import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5190,
    proxy: {
      '/api': 'http://localhost:4000',
      '/hub': 'http://localhost:4000',
      '/feed': 'http://localhost:4000'
    }
  },
})
