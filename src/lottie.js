import lottie from 'lottie-web/build/player/lottie_light';
import { isDark, reduceMotion } from './utils.js';

let lotties = [];

/* ---------- Lottie: dibuat dari kode, warna mengikuti tema ---------- */
const palette = () => (isDark() ? { ink: [.95, .96, .97, 1], gray: [.2, .23, .29, 1] } : { ink: [.067, .094, .153, 1], gray: [.9, .91, .92, 1] });
const RED = [.996, .173, .333, 1];
const val = (k) => ({ a: 0, k });
const kf = (vals, step = 30, linear = false) => ({ a: 1, k: vals.map((s, i) => {
  const f = { t: i * step, s: Array.isArray(s) ? s : [s] };
  if (i < vals.length - 1) { f.i = { x: [linear ? 1 : .5], y: [1] }; f.o = { x: [linear ? 0 : .5], y: [0] }; }
  return f;
}) });
const xf = (p) => ({ ty: 'tr', p: p || val([0, 0]), a: val([0, 0]), s: val([100, 100]), r: val(0), o: val(100) });
const fill = (c) => ({ ty: 'fl', c: val(c), o: val(100), r: 1 });
const stroke = (c, w = 6) => ({ ty: 'st', c: val(c), o: val(100), w: val(w), lc: 2, lj: 2 });
const rect = (w, h, r) => ({ ty: 'rc', d: 1, s: val([w, h]), p: val([0, 0]), r: val(r) });
const circle = (d) => ({ ty: 'el', d: 1, s: val([d, d]), p: val([0, 0]) });
const line = (v) => ({ ty: 'sh', ks: val({ i: v.map(() => [0, 0]), o: v.map(() => [0, 0]), v, c: false }) });
const group = (...it) => ({ ty: 'gr', it });
const lottieData = (shapes) => ({ v: '5.7.0', fr: 30, ip: 0, op: 60, w: 120, h: 120, ddd: 0, assets: [], layers: [{
  ddd: 0, ind: 1, ty: 4, nm: 'l', sr: 1, ao: 0, ip: 0, op: 60, st: 0, bm: 0, shapes,
  ks: { o: val(100), r: val(0), p: val([60, 60, 0]), a: val([0, 0, 0]), s: val([100, 100, 100]) } }] });

const ANIMS = {
  link: ({ ink }) => [
    group(rect(92, 52, 14), stroke(ink, 5), xf()),
    group(rect(6, 24, 3), fill(RED), xf(kf([[-28, 0], [28, 0], [-28, 0]])))
  ],
  load: ({ gray }) => [
    // Layer pertama tampil paling atas: busur merah harus di atas lingkaran abu-abu
    group(circle(72), stroke(RED, 7), { ty: 'tm', s: val(0), e: val(30), o: kf([0, 360, 720], 30, true), m: 1 }, xf()),
    group(circle(72), stroke(gray, 7), xf())
  ],
  save: ({ ink }) => [
    group(rect(70, 7, 3.5), fill(ink), xf(val([0, 34]))),
    group(line([[0, -30], [0, 10]]), line([[-20, -10], [0, 10], [20, -10]]), stroke(RED, 7), xf(kf([[0, -6], [0, 8], [0, -6]])))
  ]
};
export function mountLotties() {
  lotties.forEach((a) => a.destroy());
  lotties = [];
  document.querySelectorAll('.lottie').forEach((el) => lotties.push(lottie.loadAnimation({
    container: el, renderer: 'svg', loop: true, autoplay: !reduceMotion, animationData: lottieData(ANIMS[el.dataset.anim](palette()))
  })));
}
