import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  server: {
    // En desarrollo la API va por proxy: no hace falta CORS en el backend.
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        // Via proxy la peticion es del mismo origen: se quita Origin para que el backend no la trate como CORS (403 en POST).
        configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
})
