import { API_BASE, sleep } from './utils.js';

async function getJson(url) {
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan saat memproses video.');
  return data;
}

export const resolveVideo = (url) => getJson(`${API_BASE}/api/resolve?url=${encodeURIComponent(url)}`);

// YouTube & Instagram: server memproses di latar belakang, kita memantau sampai berkas siap.
export async function prepareFile(href) {
  const { token } = await getJson(href.startsWith('/') ? API_BASE + href : href);
  for (;;) {
    await sleep(1500);
    const s = await getJson(`${API_BASE}/api/status?token=${token}`);
    if (s.state === 'error') throw new Error(s.error || 'Gagal menyiapkan berkas.');
    if (s.state === 'done') return API_BASE + s.file;
  }
}
