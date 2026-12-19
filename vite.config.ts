import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const basePath = process.env.VITE_BASE_PATH || '/'
const baseParts = basePath.split('/').filter(Boolean)
const base = baseParts.length ? `/${baseParts.join('/')}/` : '/'

export default defineConfig({
  base,
  plugins: [react()],
  server: { host: '0.0.0.0', allowedHosts: true },
  preview: { host: '0.0.0.0', allowedHosts: true },
})
