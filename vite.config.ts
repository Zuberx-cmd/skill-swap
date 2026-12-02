import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // allow tunnels (ngrok etc.) to reach the preview server
  preview: { host: true, allowedHosts: true },
})
