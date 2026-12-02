import { $, reduceMotion, sleep } from './utils.js';

// Tampil minimal 1,3 detik, lalu menunggu halaman dan font siap (maksimal 4 detik) sebelum menutup.
// Promise selesai saat penutupan DIMULAI, sehingga konten bisa muncul bersamaan dengan layar yang memudar.
export async function runSplash() {
  const el = $('splash');
  if (!el) return;
  if (reduceMotion) return el.remove();
  const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
  await Promise.race([Promise.all([sleep(1300), loaded, document.fonts?.ready]), sleep(4000)]);
  el.classList.add('leaving');
  setTimeout(() => el.remove(), 500);
}
