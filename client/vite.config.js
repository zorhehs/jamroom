import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const apiTarget = process.env.JAMROOM_API || 'http://localhost:4000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    allowedHosts: ['.sslip.io'],
    proxy: {
      '/api': apiTarget,
      '/socket.io': { target: apiTarget, ws: true }
    }
  }
})
