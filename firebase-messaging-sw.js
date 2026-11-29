/* Service worker: shows study reminders sent by Firebase Cloud Messaging, even when the web is closed */
self.window = self;
importScripts('firebase-config.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
if (self.FIREBASE_CONFIG && self.FIREBASE_CONFIG.apiKey) {
  firebase.initializeApp(self.FIREBASE_CONFIG);
  const messaging = firebase.messaging();
  messaging.onBackgroundMessage(p => {
    if (p.notification) return; // shown automatically
    const d = p.data || {};
    self.registration.showNotification(d.title || 'Học GMAT & HSK', { body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'remind', renotify: true, vibrate: [200, 100, 200], data: { url: d.url || self.registration.scope } });
  });
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && (e.notification.data.url || (e.notification.data.FCM_MSG && e.notification.data.FCM_MSG.notification && e.notification.data.FCM_MSG.notification.click_action))) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus(); return self.clients.openWindow(url); }));
});
