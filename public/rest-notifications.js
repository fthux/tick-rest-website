// The page runs the timer. This worker only displays and handles browser notifications.
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type:'window', includeUncontrolled:true });
    const exact = windows.find(client => client.url === event.notification.data?.url);
    const demo = exact || windows.find(client => /^\/(?:zh-CN\/)?demo(?:\/|$)/.test(new URL(client.url).pathname));
    if (demo) await demo.focus();
  })());
});
