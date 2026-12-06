// سرویس‌ورکر داشبورد مدیریت شخصی
// وظیفه: ذخیره فایل‌های اصلی برنامه (پوسته اپ) در حافظه پنهان مرورگر تا سامانه
// پس از اولین بارگذاری، حتی بدون اینترنت هم کاملاً باز شود و کار کند.
// توجه: این فایل فقط فایل‌های خودِ برنامه را کش می‌کند، نه اطلاعات شخصی کاربر
// (آن‌ها در IndexedDB هستند و اصلاً به این فایل ربطی ندارند).

const CACHE_NAME = 'pmd-shell-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.bundle.js',
  './vendor.bundle.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
    )),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // فقط درخواست‌های GET همین سامانه را مدیریت کن؛ به درخواست‌های دیگر دست نزن
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    }),
  );
});
