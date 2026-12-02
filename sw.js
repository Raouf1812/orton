const CACHE = 'orton-v51';
const SHELL = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
const TAILWIND = 'https://cdn.tailwindcss.com/3.4.17';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap';

async function precache() {
  const c = await caches.open(CACHE);
  // ملفات التطبيق: لو واحد ناقص (زي الأيقونات) مايوقفش الباقي
  await Promise.all(SHELL.map(u => c.add(u).catch(() => {})));
  // Tailwind
  try { await c.put(TAILWIND, await fetch(new Request(TAILWIND, { mode: 'no-cors' }))); } catch (e) {}
  // خط Cairo: ملف الـ CSS + ملفات الخط اللي جواه
  try {
    const r = await fetch(FONT_CSS);
    const css = await r.clone().text();
    await c.put(FONT_CSS, r);
    const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
    await Promise.all(urls.map(u => fetch(u).then(x => x.ok && c.put(u, x)).catch(() => {})));
  } catch (e) {}
}

self.addEventListener('install', e => { e.waitUntil(precache().then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const withTimeout = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(Promise.race([
    fetch(e.request).then(res => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return res; }),
    withTimeout(3000)
  ]).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined))));
});
