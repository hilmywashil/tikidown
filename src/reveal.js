import { animate, inView, stagger } from 'motion';
import { $, reduceMotion } from './utils.js';

// Bagian "Cara menggunakan": judul dan kartu muncul bertahap saat di-scroll ke layar (sekali saja),
// lalu ikon Lottie di tiap kartu muncul membal menyusul.
export function revealOnScroll() {
  const section = $('cara-pakai');
  if (!section || reduceMotion || !('IntersectionObserver' in window)) return; // tanpa dukungan: biarkan tampil biasa
  const blocks = section.querySelectorAll('[data-reveal]');
  const icons = section.querySelectorAll('.lottie');
  [...blocks, ...icons].forEach((el) => (el.style.opacity = '0'));

  let stop;
  stop = inView(section, () => {
    stop?.(); // jalankan sekali
    animate(blocks, { opacity: [0, 1], transform: ['translateY(24px)', 'translateY(0)'] }, { duration: 0.5, delay: stagger(0.12), ease: 'easeOut' });
    animate(icons, { opacity: [0, 1], transform: ['scale(0.6)', 'scale(1)'] }, { duration: 0.5, delay: stagger(0.12, { startDelay: 0.35 }), ease: 'backOut' });
  }, { amount: 0.25 });
}
