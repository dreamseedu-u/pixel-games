// 오프라인 플레이용: 인터넷이 되면 최신 버전, 안 되거나 3초 넘게 느리면 저장된 버전으로 실행
const PREFIX = 'pixel-wings-';
const CACHE = PREFIX + 'v1';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(
    ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, scope = self.registration.scope;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(req, {ignoreSearch: true}) || (req.mode === 'navigate' && await cache.match('./index.html'));
    // 문자 앱이 주소 뒤에 붙이는 ?값이 저장 공간을 늘리지 않도록 물음표 뒤는 떼고 저장한다
    const net = fetch(req, {cache: 'no-cache'}).then(async r => {
      if (r.ok) await cache.put(req.url.split(/[?#]/)[0], r.clone());
      return r;
    });
    e.waitUntil(net.catch(() => {}));
    if (!saved) return net;
    return Promise.race([
      net.then(r => r.ok ? r : saved).catch(() => saved),
      new Promise(done => setTimeout(done, 3000, saved))
    ]);
  })());
});
