// Service worker for Người Bảo Hộ: shows push notifications while the app is closed and opens the right screen on tap.
// It does not cache anything, so the app always loads the latest version from the network.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (e) => {
  let d
  try { d = e.data.json() } catch { d = { title: 'Người Bảo Hộ', body: e.data ? e.data.text() : '' } }
  e.waitUntil(self.registration.showNotification(d.title || 'Người Bảo Hộ', {
    body: d.body || '',
    icon: '/icons/icon-192.png',
    tag: d.tag,
    renotify: true,
    // Urgent alerts stay until tapped and vibrate long (Android; iPhone uses its own sound/vibration).
    requireInteraction: !!d.urgent,
    vibrate: d.urgent ? [600, 200, 600, 200, 900, 300, 900] : [200, 100, 200],
    data: { url: d.url || '/' },
  }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const target = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin)
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    // Same room and role already open: bring it to the front.
    for (const w of wins) if (new URL(w.url).search === target.search && 'focus' in w) return w.focus()
    for (const w of wins) if ('navigate' in w) { const n = await w.navigate(target.href); return (n || w).focus() }
    return self.clients.openWindow(target.href)
  })())
})
