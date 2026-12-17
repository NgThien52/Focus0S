const CACHE_NAME = 'focus-os-auto-update';
const ASSETS = ['./', './index.html', './manifest.json'];
const timerChannel = new BroadcastChannel('lockin_timer_actions');

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('firebaseio.com') || event.request.url.includes('firebasedatabase.app')) return;

  event.respondWith(
    fetch(event.request)
      .then(networkRes => {
        const resClone = networkRes.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, resClone));
        return networkRes;
      })
      .catch(() => caches.match(event.request))
  );
});

// Xử lý khi bấm nút "Tạm dừng / Tiếp tục" hoặc "Lưu & Kết thúc" ngay trên thanh thông báo
self.addEventListener('notificationclick', event => {
  const action = event.action;

  if (action === 'toggle_pause' || action === 'finish_save') {
    timerChannel.postMessage({ action });
    if (action === 'finish_save') {
      event.notification.close();
    }
    return;
  }

  // Bấm vào thân thông báo thì mở lại giao diện app
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('./');
    })
  );
});
