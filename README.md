# TikiDown (Vite + JavaScript)

Stack: Vite + Tailwind CSS v4 + Bootstrap Icons. Build membutuhkan Node.js 20 atau lebih baru.

## Pengembangan (di komputer)
    npm install
    npm start        # terminal 1: backend di http://localhost:3000
    npm run dev      # terminal 2: frontend di http://localhost:5173 (hot reload, /api diteruskan ke backend)

## Produksi
    npm run build    # hasil di folder dist/
    npm start        # server.js menyajikan dist/ + API

## Deploy ke cPanel (Setup Node.js App)
Unggah `dist/` (seluruh isinya, sebagai folder dist) dan `server.js` ke folder aplikasi, lalu Restart.
Startup file tetap `server.js`. Jangan klik "Run NPM Install" di hosting: build dilakukan di komputer.
Environment variables (YTDLP_PATH, FFMPEG_PATH, TMPDIR, YTDLP_COOKIES, MAX_JOBS) tidak berubah.
