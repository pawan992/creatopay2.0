const CACHE_NAME = 'sketchstartup-v5-shell';
const SHELL_ASSETS = ['/', '/index.html', '/icon.svg', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

// Network-first strategy for navigation; skip API & third-party requests
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/.netlify/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/index.html'))
    );
  }
});

// Background Push Notification + App Icon Badge Update
self.addEventListener('push', (event) => {
  let payload = {
    title: 'SketchStartup',
    body: 'You have a new community update!',
    link: '/notifications',
    badgeCount: 1,
    tag: 'sketchstartup-alert',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const unreadCount = Number(payload.badgeCount);

  event.waitUntil(
    (async () => {
      // Update installed PWA App Icon Badge even when app is closed
      if (self.navigator && typeof self.navigator.setAppBadge === 'function') {
        try {
          if (Number.isFinite(unreadCount) && unreadCount > 0) {
            await self.navigator.setAppBadge(unreadCount);
          } else {
            await self.navigator.setAppBadge();
          }
        } catch {
          // Ignore unsupported OS/launcher badge errors
        }
      }

      await self.registration.showNotification(payload.title || 'SketchStartup', {
        body: payload.body || 'Tap to view on SketchStartup.',
        icon: '/icon.svg',
        badge: '/icon.svg',
        tag: payload.tag || 'sketchstartup-alert',
        renotify: true,
        vibrate: [120, 60, 120],
        data: {
          link: payload.link || '/notifications',
        },
      });
    })()
  );
});

// Open exact deep link when user taps the notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetPath = event.notification.data?.link || '/notifications';
  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client.focus().then(() => {
            if ('navigate' in client) {
              return client.navigate(targetUrl).catch(() => {});
            }
            return undefined;
          });
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});