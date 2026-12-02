import { annotate } from 'rough-notation';
import { $, reduceMotion } from './utils.js';

// Digambar ulang saat font siap, layar di-resize, atau tema berganti agar posisinya selalu pas.
export const MARKS = {
  ad: { el: $('hl-ad'), opts: () => ({ type: 'underline', strokeWidth: 3, iterations: 2, padding: 2, color: '#fe2c55' }) },
  ready: { el: $('ready'), opts: () => ({ type: 'underline', strokeWidth: 2, color: '#fe2c55' }) }
};

export function drawMark(key, animateIn = false) {
  const m = MARKS[key];
  m.drawn = true;
  m.ann?.remove();
  m.ann = null;
  if (reduceMotion || !m.el.getClientRects().length) return; // lewati jika elemen tersembunyi
  m.ann = annotate(m.el, { animate: animateIn, animationDuration: 600, ...m.opts() });
  m.ann.show();
}
export function clearMark(key) {
  MARKS[key].ann?.remove();
  MARKS[key].ann = null;
  MARKS[key].drawn = false;
}
export const drawAll = () => Object.keys(MARKS).forEach((k) => MARKS[k].drawn && drawMark(k));

let timer;
addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(drawAll, 200); });
