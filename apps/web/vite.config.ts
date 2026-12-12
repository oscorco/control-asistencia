import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    // host:true (0.0.0.0) permite acceder desde otra máquina (p. ej. el Proxmox).
    host: true,
    port: Number(process.env.WEB_PORT) || 3000,
    // En contenedor no hay navegador que abrir: VITE_OPEN=false lo desactiva.
    open: process.env.VITE_OPEN !== 'false',
    // Polling para hot-reload sobre volúmenes/carpetas en red: VITE_USE_POLLING=true.
    watch: process.env.VITE_USE_POLLING === 'true' ? { usePolling: true } : undefined,
  },
})
