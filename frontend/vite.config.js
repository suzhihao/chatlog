import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:5030',
      '/image': 'http://127.0.0.1:5030',
      '/video': 'http://127.0.0.1:5030',
      '/voice': 'http://127.0.0.1:5030',
      '/file': 'http://127.0.0.1:5030',
      '/data': 'http://127.0.0.1:5030',
      '/health': 'http://127.0.0.1:5030',
    }
  },
  build: {
    outDir: 'dist',
  }
})
