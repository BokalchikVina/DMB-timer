import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const src = fileURLToPath(new URL('./src', import.meta.url))

// https://vite.dev/config/
// base берём из env: локально и в Capacitor это «/» (корень), а на GitHub Pages
// приложение живёт в подпапке репозитория (/DMB-timer/) — задаётся в workflow.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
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
