import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // allow tunnels (ngrok etc.) to reach the preview server
  preview: {
    host: true,
    allowedHosts: true,
    // same-origin API so one tunnel serves both the site and the backend
    proxy: { '/api': 'http://localhost:4000' },
  },
  server: { proxy: { '/api': 'http://localhost:4000' } },
})
