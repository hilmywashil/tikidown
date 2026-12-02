import { isDark, reduceMotion } from './utils.js';

// Efek latar Vanta. Ganti EFFECT ke 'net' untuk jaring garis yang dibuat sangat jarang.
// Warna dibuat nyaris sama dengan latar halaman agar tidak mengganggu teks.
const EFFECT = 'waves';
const PRESETS = {
  waves: {
    load: () => import('vanta/dist/vanta.waves.min'),
    opts: (dark) => ({ color: dark ? 0x0c1016 : 0xe6e8ed, shininess: 8, waveHeight: 8, waveSpeed: 0.45, zoom: 1 })
  },
  net: {
    load: () => import('vanta/dist/vanta.net.min'),
    opts: (dark) => ({ color: dark ? 0x1a202b : 0xeceef2, backgroundColor: dark ? 0x0d1015 : 0xfafafa, points: 3, maxDistance: 26, spacing: 28, showDots: false })
  }
};

let bg, run = 0;

// Vanta + three (~600 KB) dimuat belakangan agar tampilan pertama tidak tertahan.
export async function initBg() {
  bg?.destroy();
  bg = null;
  if (reduceMotion) return;
  const id = ++run, preset = PRESETS[EFFECT];
  const [mod, THREE] = await Promise.all([preset.load(), import('three')]);
  if (id !== run) return; // tema berganti lagi saat modul dimuat
  window.THREE = THREE;
  const create = mod.default?.default ?? mod.default;
  bg = create({ el: '#bg', THREE, mouseControls: true, touchControls: true, gyroControls: false, minHeight: 200, minWidth: 200,
    scale: 1, scaleMobile: 1, ...preset.opts(isDark()) });
}
