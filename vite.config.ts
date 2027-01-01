import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const src = fileURLToPath(new URL('./src', import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': src },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    // Разрешаем доступ через превью-прокси (иначе Vite блокирует чужой Host).
    allowedHosts: true,
    cors: true,
  },
})
