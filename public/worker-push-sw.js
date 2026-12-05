const INBOX_PATH = "/worker/inbox";
const FALLBACK_TITLE = "New Sahalak work matches";
const FALLBACK_BODY = "New work may match your preferences. Open your worker inbox to check.";

function getPushMessage(event) {
  if (!event.data) return { title: FALLBACK_TITLE, body: FALLBACK_BODY };

  try {
    const message = event.data.json();
    if (!message || typeof message !== "object" || Array.isArray(message) || message.type !== "worker_matches") {
      return { title: FALLBACK_TITLE, body: FALLBACK_BODY };
    }

    const count = Number.isSafeInteger(message.count) && message.count > 0
      ? Math.min(message.count, 999)
      : 0;
    const body = count === 1
      ? "1 new matching request is available in your worker inbox."
      : count > 1
        ? `${count} new matching requests are available in your worker inbox.`
        : FALLBACK_BODY;

    return { title: FALLBACK_TITLE, body };
  } catch {
    return { title: FALLBACK_TITLE, body: FALLBACK_BODY };
  }
}

self.addEventListener("push", (event) => {
  if (!self.Notification || self.Notification.permission !== "granted") return;

  const message = getPushMessage(event);
  event.waitUntil(self.registration.showNotification(message.title, {
    body: message.body,
    icon: "/favicon.ico",
    tag: "sahalak-worker-matches",
    data: { path: INBOX_PATH },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const inboxUrl = new URL(INBOX_PATH, self.location.origin).href;

  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clientList) => {
    for (const client of clientList) {
      let clientUrl;
      try {
        clientUrl = new URL(client.url);
      } catch {
        continue;
      }
      if (clientUrl.origin !== self.location.origin) continue;

      if (clientUrl.pathname !== INBOX_PATH && typeof client.navigate === "function") {
        const navigatedClient = await client.navigate(inboxUrl);
        if (navigatedClient) return navigatedClient.focus();
      }
      return client.focus();
    }
    return self.clients.openWindow(inboxUrl);
  }));
});
