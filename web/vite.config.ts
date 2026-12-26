import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // same origin in dev, so the API needs no CORS setup
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } },
})
