const CACHE = 'iranGame-v12';
const SHELL = ['./', './index.html', './manifest.json'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    const r = e.request;
    if (r.method !== 'GET') return;
    const url = new URL(r.url);

    // صفحه‌ها: اول اینترنت، اگر نبود نسخه‌ی ذخیره‌شده
    if (r.mode === 'navigate') {
        e.respondWith(
            fetch(r).then(res => {
                const copy = res.clone();
                caches.open(CACHE).then(c => c.put('./index.html', copy));
                return res;
            }).catch(() => caches.match('./index.html'))
        );
        return;
    }

    // بقیه (فونت و ...): اول ذخیره‌شده
    e.respondWith(
        caches.match(r).then(hit => hit || fetch(r).then(res => {
            if (url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net') {
                const copy = res.clone();
                caches.open(CACHE).then(c => c.put(r, copy));
            }
            return res;
        }).catch(() => hit))
    );
});
