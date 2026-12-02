/* TikiDown backend - Node.js 18+, tanpa dependensi npm.
   TikTok  : API TikWM (tanpa watermark)
   YouTube : yt-dlp + ffmpeg (harus terpasang)
   Instagram: yt-dlp + ffmpeg (konten publik; untuk konten yang meminta login set YTDLP_COOKIES) */
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { spawn } = require('child_process'), { Readable } = require('stream');
const PORT = process.env.PORT || 3000, YTDLP = process.env.YTDLP_PATH || 'yt-dlp', COOKIES = process.env.YTDLP_COOKIES || '';
const FFMPEG = process.env.FFMPEG_PATH || '', MAX_JOBS = +process.env.MAX_JOBS || 2; // FFMPEG_PATH: file ffmpeg atau foldernya
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
const PLATFORMS = {
  tiktok: /^https?:\/\/((www|m|vm|vt)\.)?tiktok\.com\/\S+/i,
  youtube: /^https?:\/\/((www|m|music)\.)?(youtube\.com\/(watch\?|shorts\/|live\/)|youtu\.be\/)\S+/i,
  instagram: /^https?:\/\/(www\.)?instagram\.com\/(p|reel|reels|tv)\/[\w-]+/i
};
const detect = (u) => Object.keys(PLATFORMS).find((k) => PLATFORMS[k].test(u));
const HOSTS = ['tikwm.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokv.com', 'tiktokv.us', 'ibytedtos.com', 'byteoversea.com', 'ytimg.com', 'cdninstagram.com', 'fbcdn.net'];
const DIST = path.join(__dirname, 'dist'); // hasil `npm run build`
const MIME = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg' };

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};
const abs = (u) => (u && !/^https?:/i.test(u) ? 'https://www.tikwm.com' + u : u);
const safe = (s, n = 80) => String(s || 'tikidown').replace(/[^\w.\-]+/g, '_').slice(0, n);
const dl = (src, name) => (src ? `/api/download?src=${encodeURIComponent(src)}&name=${encodeURIComponent(name)}` : null);
const fail = (message, status) => Object.assign(new Error(message), { status });

/* ---------- TikTok (TikWM) ---------- */
async function viaTikwm(url) {
  let j;
  try {
    const r = await fetch('https://www.tikwm.com/api/?hd=1&url=' + encodeURIComponent(url), { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
    j = await r.json();
  } catch { throw fail('Layanan sumber tidak merespons. Coba lagi beberapa saat lagi.', 502); }
  if (j.code !== 0 || !j.data) {
    const limited = /limit/i.test(j.msg || '');
    throw fail(limited ? 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.' : 'Video tidak ditemukan, privat, atau sudah dihapus.', limited ? 429 : 422);
  }
  const d = j.data, a = d.author || {}, b = 'tikidown_tiktok_' + d.id, cover = abs(d.origin_cover || d.cover);
  return { platform: 'tiktok', id: d.id, title: d.title || '', author: a.nickname || '', username: a.unique_id || '', avatar: abs(a.avatar), duration: d.duration, prepare: false,
    preview: { type: 'video', src: abs(d.play), poster: cover },
    links: { hd: dl(abs(d.hdplay || d.play), b + '_hd.mp4'), sd: dl(abs(d.play), b + '.mp4'), mp3: dl(abs(d.music), b + '.mp3'), thumb: dl(cover, b + '.jpg') } };
}

/* ---------- YouTube & Instagram (yt-dlp) ---------- */
const friendly = (e) =>
  /ffmpeg|ffprobe/i.test(e) ? 'ffmpeg belum terpasang di server.' :
  /login|cookies|private|sign in|age-restricted|confirm your age/i.test(e) ? 'Konten ini privat, dibatasi umur, atau meminta login. Coba video publik atau gunakan cookies (YTDLP_COOKIES).' :
  /no video|unsupported url|no formats/i.test(e) ? 'Tautan ini tidak berisi video yang dapat diunduh.' :
  'Video tidak dapat diproses. Pastikan tautan bersifat publik.';

function runYtdlp(args, ms) {
  return new Promise((ok, no) => {
    const p = spawn(YTDLP, ['--no-playlist', '--no-warnings', ...(COOKIES ? ['--cookies', COOKIES] : []), ...(FFMPEG ? ['--ffmpeg-location', FFMPEG] : []), ...args]);
    let out = '', err = '';
    const t = setTimeout(() => p.kill(), ms);
    p.stdout.setEncoding('utf8'); p.stdout.on('data', (c) => (out += c)); p.stderr.on('data', (c) => (err += c));
    p.on('error', (e) => { clearTimeout(t); no(fail(e.code === 'ENOENT' ? 'yt-dlp belum terpasang di server.' : e.code === 'EACCES' ? 'yt-dlp tidak bisa dijalankan. Atur izin file ke 755.' : e.message, 503)); });
    p.on('close', (code) => { clearTimeout(t); code === 0 ? ok(out) : no(fail(friendly(err), 422)); });
  });
}

async function viaYtdlp(platform, url) {
  const i = JSON.parse(await runYtdlp(['-J', url], 45000));
  const b = `tikidown_${platform}_${i.id}`;
  const link = (q) => `/api/prepare?q=${q}&name=${encodeURIComponent(b)}&url=${encodeURIComponent(url)}`;
  return { platform, id: i.id, title: i.title || '', author: i.uploader || i.channel || '', username: i.uploader_id || '', avatar: null, duration: i.duration, prepare: true,
    preview: platform === 'youtube' ? { type: 'embed', src: `https://www.youtube-nocookie.com/embed/${i.id}` } : { type: 'video', src: i.url || '', poster: i.thumbnail },
    links: { hd: link('hd'), sd: link('sd'), mp3: link('mp3'), thumb: dl(i.thumbnail, b + '.jpg') } };
}

async function resolve(res, q) {
  const url = (q.get('url') || '').trim(), platform = detect(url);
  if (!platform) return json(res, 400, { error: 'Tautan tidak valid. Gunakan tautan video TikTok, YouTube, atau Instagram.' });
  try { json(res, 200, await (platform === 'tiktok' ? viaTikwm(url) : viaYtdlp(platform, url))); }
  catch (e) { json(res, e.status || 502, { error: e.message || 'Terjadi kesalahan saat memproses video.' }); }
}

/* Pekerjaan yt-dlp berjalan di latar belakang (aman dari timeout proxy hosting).
   Alur: /api/prepare -> token, /api/status (polling) -> selesai, /api/file -> unduh. Folder sementara mengikuti TMPDIR. */
const jobs = new Map(); let busy = 0;
setInterval(() => { for (const [k, j] of jobs) if (j.exp < Date.now()) { if (j.file) fs.unlink(j.file, () => {}); jobs.delete(k); } }, 60000).unref();

function prepare(res, q) {
  const url = q.get('url') || '', kind = q.get('q'), platform = detect(url);
  if (!platform || platform === 'tiktok' || !['hd', 'sd', 'mp3'].includes(kind)) return json(res, 400, { error: 'Permintaan tidak valid.' });
  if (busy >= MAX_JOBS) return json(res, 429, { error: 'Server sedang sibuk. Coba lagi sebentar.' });
  const token = crypto.randomBytes(12).toString('hex'), prefix = 'tikidown_' + token, tmp = os.tmpdir();
  const sort = { hd: 'vcodec:h264,res,acodec:m4a', sd: 'res:720,vcodec:h264,acodec:m4a' }[kind];
  const args = ['-o', path.join(tmp, prefix + '.%(ext)s'),
    ...(kind === 'mp3' ? ['-f', 'ba/b', '-x', '--audio-format', 'mp3', '--audio-quality', '0'] : ['-f', 'bv*+ba/b', '-S', sort, '--merge-output-format', 'mp4']), url];
  busy++;
  jobs.set(token, { state: 'working', exp: Date.now() + 30 * 60000 });
  json(res, 202, { token });
  runYtdlp(args, 15 * 60000).then(() => {
    const f = fs.readdirSync(tmp).find((n) => n.startsWith(prefix + '.') && !n.endsWith('.part'));
    if (!f) throw fail('Berkas tidak ditemukan.', 500);
    jobs.set(token, { state: 'done', file: path.join(tmp, f), name: safe(q.get('name')) + (kind === 'hd' ? '_hd' : '') + path.extname(f), exp: Date.now() + 10 * 60000 });
  }).catch((e) => {
    fs.readdirSync(tmp).filter((n) => n.startsWith(prefix)).forEach((n) => fs.unlink(path.join(tmp, n), () => {}));
    jobs.set(token, { state: 'error', error: e.message, exp: Date.now() + 5 * 60000 });
  }).finally(() => busy--);
}

function status(res, q) {
  const token = q.get('token'), j = jobs.get(token);
  if (!j) return json(res, 404, { error: 'Proses tidak ditemukan atau sudah kedaluwarsa. Silakan ulangi.' });
  json(res, 200, { state: j.state, error: j.error, file: j.state === 'done' ? '/api/file?token=' + token : undefined });
}

function sendFile(res, q) {
  const token = q.get('token'), job = jobs.get(token);
  if (!job || job.state !== 'done') return json(res, 404, { error: 'Berkas kedaluwarsa. Silakan ulangi.' });
  fs.stat(job.file, (err, st) => {
    if (err) return json(res, 404, { error: 'Berkas tidak ditemukan.' });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(job.file)] || 'application/octet-stream', 'Content-Length': st.size, 'Content-Disposition': `attachment; filename="${job.name}"` });
    fs.createReadStream(job.file).pipe(res);
    res.on('close', () => { fs.unlink(job.file, () => {}); jobs.delete(token); });
  });
}

/* Cek instalasi: buka /api/health setelah deploy untuk memastikan yt-dlp & ffmpeg terbaca */
const probe = (cmd, args) => new Promise((ok) => {
  try {
    const p = spawn(cmd, args); let o = '';
    p.stdout.on('data', (c) => (o += c));
    p.on('error', (e) => ok(e.code === 'ENOENT' ? 'tidak ditemukan' : e.code === 'EACCES' ? 'tidak bisa dijalankan (chmod 755)' : 'gagal: ' + e.message));
    p.on('close', (c) => ok(c === 0 ? o.split('\n')[0].trim() : 'gagal (kode ' + c + ')'));
  } catch (e) { ok('gagal: ' + e.message); }
});
async function health(res) {
  const ff = FFMPEG && fs.existsSync(FFMPEG) && fs.statSync(FFMPEG).isDirectory() ? path.join(FFMPEG, 'ffmpeg') : FFMPEG || 'ffmpeg';
  json(res, 200, { node: process.version, tmpdir: os.tmpdir(), ytdlp: await probe(YTDLP, ['--version']), ffmpeg: await probe(ff, ['-version']) });
}

/* Proxy unduhan langsung (TikTok & thumbnail), host dibatasi whitelist */
async function download(res, q) {
  let u;
  try { u = new URL(q.get('src')); } catch { return json(res, 400, { error: 'Sumber tidak valid.' }); }
  if (u.protocol !== 'https:' || !HOSTS.some((h) => u.hostname === h || u.hostname.endsWith('.' + h))) return json(res, 400, { error: 'Sumber tidak diizinkan.' });
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA, Referer: 'https://www.tiktok.com/' } });
    if (!r.ok || !r.body) throw new Error();
    const h = { 'Content-Type': r.headers.get('content-type') || 'application/octet-stream', 'Content-Disposition': `attachment; filename="${safe(q.get('name'))}"` };
    if (r.headers.get('content-length')) h['Content-Length'] = r.headers.get('content-length');
    res.writeHead(200, h);
    Readable.fromWeb(r.body).pipe(res);
  } catch { if (!res.headersSent) json(res, 502, { error: 'Gagal mengunduh berkas.' }); }
}

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost'), routes = { '/api/resolve': resolve, '/api/prepare': prepare, '/api/status': status, '/api/file': sendFile, '/api/health': health, '/api/download': download };
  if (routes[u.pathname]) return routes[u.pathname](res, u.searchParams);
  let rel;
  try { rel = decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname); } catch { res.writeHead(400); return res.end('Bad request'); }
  const file = path.join(DIST, rel);
  if (!file.startsWith(DIST + path.sep)) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end(fs.existsSync(DIST) ? 'Not found' : 'Folder dist/ belum ada. Jalankan "npm run build" lalu unggah folder dist.'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': rel.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
    res.end(buf);
  });
}).listen(PORT, () => console.log(`TikiDown berjalan di http://localhost:${PORT}`));
