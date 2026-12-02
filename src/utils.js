import { animate, stagger as motionStagger } from 'motion';

export const API_BASE = ''; // ubah jika backend berada di domain lain
export const $ = (id) => document.getElementById(id);
export const root = document.documentElement;
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isDark = () => root.dataset.theme === 'dark';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const stagger = (s) => motionStagger(s);

export const fadeIn = (target, opts = {}) => {
  const found = typeof target === 'string' ? document.querySelector(target) : target;
  if (reduceMotion || !found) return; // target tidak ada: jangan sampai menghentikan skrip lain
  try { animate(target, { opacity: [0, 1], transform: ['translateY(10px)', 'translateY(0)'] }, { duration: 0.35, ...opts }); } catch (err) { console.warn(err); }
};
