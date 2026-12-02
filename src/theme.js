import { $, root, isDark } from './utils.js';
import { initBg } from './background.js';
import { mountLotties } from './lottie.js';
import { drawAll } from './notation.js';

export function setTheme(theme, save = true) {
  root.dataset.theme = theme;
  if (save) { try { localStorage.setItem('theme', theme); } catch {} }
  $('theme-icon').className = isDark() ? 'bi bi-sun' : 'bi bi-moon-stars';
  $('theme').setAttribute('aria-label', isDark() ? 'Beralih ke tema terang' : 'Beralih ke tema gelap');
  initBg().catch((err) => console.warn('Vanta gagal dimuat:', err));
  mountLotties();
  drawAll();
}

export function initTheme() {
  $('theme').onclick = () => setTheme(isDark() ? 'light' : 'dark');
  setTheme(root.dataset.theme, false); // tema awal sudah diset oleh skrip kecil di index.html
}
