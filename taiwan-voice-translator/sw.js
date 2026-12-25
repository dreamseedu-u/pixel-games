/* 대만 번체 번역기 — Service Worker
 * 앱 셸은 캐시 우선(오프라인에서도 열리고 자주 쓰는 말 사용 가능),
 * 번역 API 등 외부 요청은 그대로 네트워크로 보냄(네트워크 우선).
 */
const CACHE = 'taiwan-voice-translator-v6';
// 글자 인식 파일(약 28MB)은 앱을 고쳐도 다시 받지 않게 따로 둠. 파일을 바꿀 때만 이름을 올릴 것
const OCR_CACHE = 'taiwan-voice-translator-ocr-1';
const OCR_FILES = /\/ocr\/(det\.onnx|rec\.onnx|keys\.txt|ort[^/]*)$/;
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './vendor/pinyin-pro.js',
  './vendor/trad2simp.js',
  './menu.js',
  './ocr/ocr.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE && k !== OCR_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // 외부 도메인(번역 API 등)은 서비스 워커가 가로채지 않고 네트워크로 보냄
  if (url.origin !== self.location.origin) return;

  // 페이지 이동 요청: 캐시 우선, 없으면 네트워크, 오프라인이면 index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) => {
        const fresh = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        }).catch(() => cached || caches.match('./'));
        return cached || fresh;
      })
    );
    return;
  }

  // 글자 인식 파일: 한 번 받으면 계속 그대로 씀
  if (OCR_FILES.test(url.pathname)) {
    event.respondWith(
      caches.open(OCR_CACHE).then((c) => c.match(req).then((cached) => cached || fetch(req).then((res) => {
        if (res.status === 200) event.waitUntil(c.put(req, res.clone()).catch(() => {}));
        return res;
      })))
    );
    return;
  }

  // 같은 출처 정적 파일: 캐시 우선 후 네트워크(캐시 갱신)
  event.respondWith(
    caches.match(req).then((cached) => {
      const fresh = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});
