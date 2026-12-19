/* Custom Push event handlers layered onto the Workbox-generated service worker. */
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; }
  catch { payload = { body: event.data?.text() || 'У вас новое уведомление.' }; }

  const title = payload.title || 'Momento';
  const options = {
    body: payload.body || 'У вас есть важная дата.',
    icon: '/momento/pwa-192x192.png',
    badge: '/momento/favicon.svg',
    data: { url: payload.url || '/momento/' },
    tag: payload.tag || 'momento-push',
    renotify: false,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url || '/momento/', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if ('focus' in client && client.url.startsWith(targetUrl)) return client.focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
  })());
});
