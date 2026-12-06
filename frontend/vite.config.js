import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Django backend allows CORS only from http://localhost:5173,
// so the dev server is pinned to that exact port.
export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true
  }
})
