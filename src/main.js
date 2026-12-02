import 'bootstrap-icons/font/bootstrap-icons.css';
import './style.css';
import { $, fadeIn, stagger } from './utils.js';
import { MARKS, drawMark, clearMark } from './notation.js';
import { initTheme } from './theme.js';
import { runSplash } from './splash.js';
import { revealOnScroll } from './reveal.js';
import { resolveVideo, prepareFile } from './api.js';

const els = { form: $('form'), url: $('url'), submit: $('submit'), notice: $('notice'), loading: $('loading'), result: $('result') };
const RE = {
  tiktok: /^https?:\/\/((www|m|vm|vt)\.)?tiktok\.com\/\S+/i,
  youtube: /^https?:\/\/((www|m|music)\.)?(youtube\.com\/(watch\?|shorts\/|live\/)|youtu\.be\/)\S+/i,
  instagram: /^https?:\/\/(www\.)?instagram\.com\/(p|reel|reels|tv)\/[\w-]+/i
};
const detect = (u) => Object.keys(RE).find((k) => RE[k].test(u));
const PLATFORM = { tiktok: ['bi-tiktok', 'TikTok'], youtube: ['bi-youtube', 'YouTube'], instagram: ['bi-instagram', 'Instagram'] };
const BTN = { hd: 'dl-hd', sd: 'dl-sd', mp3: 'dl-mp3', thumb: 'dl-thumb' };
const STAGES = ['Memeriksa tautan...', 'Mengambil data video...', 'Menyiapkan tautan unduhan...'];
let timer;

/* ---------- Helper UI ---------- */
const show = (el) => { el.hidden = false; fadeIn(el); };
const hide = (...list) => list.forEach((el) => (el.hidden = true));
const notify = (msg) => {
  $('notice-text').textContent = msg;
  show(els.notice);
  els.notice.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};
const errorText = (err) => (err instanceof TypeError ? 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.' : err.message);
$('notice-close').onclick = () => hide(els.notice);

function startLoading() {
  let w = 5;
  hide(els.notice, els.result);
  show(els.loading);
  els.submit.disabled = true;
  $('loading-text').textContent = STAGES[0];
  timer = setInterval(() => {
    w = Math.min(w + (92 - w) * 0.12, 92);
    $('bar').style.width = w + '%';
    $('loading-text').textContent = STAGES[Math.min(Math.floor(w / 35), STAGES.length - 1)];
  }, 400);
}
function stopLoading() {
  clearInterval(timer);
  $('bar').style.width = '100%';
  els.submit.disabled = false;
  hide(els.loading);
}

/* ---------- Pratinjau & hasil ---------- */
function clearPreview() {
  const v = $('video');
  v.onerror = null;
  v.pause(); v.removeAttribute('src'); v.removeAttribute('poster'); v.load();
  $('embed').removeAttribute('src');
}
function setPreview(p) {
  clearPreview();
  $('video').hidden = p.type !== 'video';
  $('embed').hidden = p.type !== 'embed';
  if (p.type === 'embed') return ($('embed').src = p.src);
  const v = $('video');
  if (p.poster) v.poster = p.poster;
  v.onerror = () => { v.onerror = null; v.removeAttribute('src'); v.load(); }; // gagal diputar: tampilkan thumbnail saja
  if (p.src) v.src = p.src;
}

function render(d) {
  const [icon, name] = PLATFORM[d.platform];
  $('platform').innerHTML = `<i class="bi ${icon}"></i>${name}`;
  $('author').textContent = d.author ? `${d.author}${d.username ? ' (@' + d.username + ')' : ''}` : name;
  $('title').textContent = d.title || '';
  $('avatar').hidden = !d.avatar;
  if (d.avatar) $('avatar').src = d.avatar;
  for (const k in BTN) {
    const a = $(BTN[k]), href = d.links[k];
    a.classList.toggle('disabled', !href);
    a.dataset.prepare = d.prepare && k !== 'thumb' ? '1' : '';
    href ? (a.href = href) : a.removeAttribute('href');
  }
  setPreview(d.preview);
  show(els.result);
  fadeIn('#actions .btn', { delay: stagger(0.06) });
  setTimeout(() => drawMark('ready', true), 450); // tunggu animasi masuk selesai
}

/* ---------- Event ---------- */
els.form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = els.url.value.trim();
  if (!detect(url)) return notify('Tautan tidak valid. Gunakan tautan video TikTok, YouTube, atau Instagram.');
  startLoading();
  try {
    const data = await resolveVideo(url);
    stopLoading();
    render(data);
  } catch (err) {
    stopLoading();
    notify(errorText(err));
  }
});

$('actions').addEventListener('click', async (e) => {
  const a = e.target.closest('a[data-prepare="1"]');
  if (!a) return;
  e.preventDefault();
  const icon = a.querySelector('i'), old = icon.className;
  a.classList.add('disabled');
  icon.className = 'spinner';
  try {
    location.href = await prepareFile(a.href);
  } catch (err) {
    notify(errorText(err));
  } finally {
    a.classList.remove('disabled');
    icon.className = old;
  }
});

$('reset').onclick = () => {
  clearPreview();
  clearMark('ready');
  els.url.value = '';
  els.url.dispatchEvent(new Event('input'));
  hide(els.result, els.notice);
  els.url.focus();
};

// Tandai platform yang terdeteksi saat pengguna menempel tautan
els.url.addEventListener('input', () => {
  const p = detect(els.url.value.trim());
  document.querySelectorAll('.platforms .chip').forEach((c) => c.classList.toggle('active', c.dataset.p === p));
});

/* ---------- Inisialisasi ---------- */
try { initTheme(); } catch (err) { console.error(err); }
runSplash().finally(() => {
  fadeIn('#hero-inner > *', { delay: stagger(0.08) });
  setTimeout(() => drawMark('ad', true), 700); // setelah teks tampil dan font siap
  revealOnScroll(); // dipasang setelah layar pembuka agar animasinya tidak terlewat
});
