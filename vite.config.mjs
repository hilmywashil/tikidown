import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// Saat `npm run dev`, permintaan /api diteruskan ke server.js (jalankan `npm start` di terminal lain).
export default defineConfig({
  plugins: [tailwindcss()],
  server: { proxy: { '/api': 'http://localhost:3000' } },
  build: { chunkSizeWarningLimit: 800 }
});
