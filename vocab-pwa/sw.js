// 智慧單字簿 — Service Worker
// 版本號更新即可強制重新快取
const CACHE = 'vocab-pwa-v1';
const STATIC = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  'https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&display=swap',
];

// 安裝：快取靜態資源
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(STATIC)).then(() => self.skipWaiting())
  );
});

// 啟動：清除舊快取
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 攔截請求：靜態資源走快取優先，API 走網路優先
self.addEventListener('fetch', e => {
  const { request } = e;
  const url = new URL(request.url);

  // Anthropic API & Firebase → 純網路，不快取
  if (
    url.hostname.includes('anthropic.com') ||
    url.hostname.includes('firebaseapp.com') ||
    url.hostname.includes('googleapis.com') && url.pathname.includes('firestore') ||
    url.hostname.includes('gstatic.com') && url.pathname.includes('firebase')
  ) {
    e.respondWith(fetch(request).catch(() => new Response('', { status: 503 })));
    return;
  }

  // Google Fonts CSS → Stale-while-revalidate
  if (url.hostname === 'fonts.googleapis.com') {
    e.respondWith(
      caches.open(CACHE).then(cache =>
        cache.match(request).then(cached => {
          const fresh = fetch(request).then(res => { cache.put(request, res.clone()); return res; });
          return cached || fresh;
        })
      )
    );
    return;
  }

  // 其餘靜態資源 → Cache first
  e.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(res => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(cache => cache.put(request, clone));
        }
        return res;
      }).catch(() => {
        // 離線時回傳主頁
        if (request.destination === 'document') return caches.match('/index.html');
        return new Response('', { status: 503 });
      });
    })
  );
});

// 背景同步（當網路恢復時）
self.addEventListener('sync', e => {
  if (e.tag === 'vocab-sync') {
    e.waitUntil(
      self.clients.matchAll().then(clients =>
        clients.forEach(c => c.postMessage({ type: 'SYNC_REQUESTED' }))
      )
    );
  }
});

// 推播通知（每日提醒）
self.addEventListener('push', e => {
  const data = e.data ? e.data.json() : { title: '每日單字提醒', body: '今天還沒練習！來抽考幾題吧 📚' };
  e.waitUntil(
    self.registration.showNotification(data.title || '智慧單字簿', {
      body: data.body || '點擊開始今日測驗',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'daily-reminder',
      renotify: true,
      data: { url: '/?tab=quiz' }
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = e.notification.data?.url || '/';
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(clients => {
      const existing = clients.find(c => c.url.includes(self.location.origin));
      if (existing) { existing.focus(); existing.navigate(target); }
      else self.clients.openWindow(target);
    })
  );
});
