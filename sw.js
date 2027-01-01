// Работа без интернета: хранит копию страницы, значков и QR-библиотек (игра по Wi‑Fi идёт и без интернета).
// Запуск — сразу из копии, а сама копия тихо сверяется с сайтом: не изменилась — ничего не качается (ETag).
// Проверка обновления (?upd=…) всегда идёт в сеть. Новую сборку страница скачивает и кладёт сюда сама (95-boot);
// переход на неё (?v=…) — из копии, если там уже она, иначе из сети.
// Кэш 'pan-art' — готовые рисунки карт, их кладёт и читает сама игра (43-color); здесь его не трогаем.
const CACHE = 'pan-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'vendor-qr.js', 'vendor-jsqr.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pan-') && k !== CACHE && k !== 'pan-art').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function fromNet(cache, mode) {
  const r = await fetch('./', { cache: mode });
  if (r && r.ok) await cache.put('./', r.clone());
  return r;
}
async function page(e, v) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match('./');
  if (hit && (!v || hit.headers.get('X-Pan-Build') === encodeURIComponent(v))) {
    if (!v) e.waitUntil(fromNet(cache, 'no-cache').catch(() => {}));
    return hit;
  }
  try {
    const r = await fromNet(cache, 'no-store');
    if (r && r.ok) return r;
    throw new Error('bad response');
  } catch (err) {
    if (hit) return hit;
    throw err;
  }
}

// Копию на устройстве стёрли частично (так бывает, когда кончается место) — докачиваем то, чего нет: иначе пропажа
// обнаружилась бы уже без интернета. Страница сюда не входит: её кладут page() и сама игра (95-boot).
let repairing = null;
async function repair() {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.filter((f) => f !== './').map(async (f) => {
    if (await cache.match(f)) return;
    const r = await fetch(f, { cache: 'reload' });
    if (r.status === 200) await cache.put(f, r);
  }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.searchParams.has('upd')) return;
  const scope = new URL('./', self.location.href).pathname;
  if (!url.pathname.startsWith(scope)) return;
  const isPage = req.mode === 'navigate' || url.pathname === scope || url.pathname === scope + 'index.html';
  if (isPage) {
    const answer = page(e, url.searchParams.get('v'));
    e.respondWith(answer);
    // сначала страница, потом проверка копии — открытие её не ждёт
    if (req.mode === 'navigate') e.waitUntil(answer.catch(() => {}).then(() => (repairing = repairing || repair().catch(() => {}).then(() => { repairing = null; }))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => {
    if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return r;
  })));
});
