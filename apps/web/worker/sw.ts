import {
  BackgroundSyncPlugin,
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  Serwist,
  type PrecacheEntry,
  type SerwistGlobalConfig,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __WB_MANIFEST: (PrecacheEntry | string)[];
  }
}

declare const self: ServiceWorkerGlobalScope;

const OFFLINE_URL = "/waitless/offline";
const LEAVE_TICKET_RE = /\/api\/tickets\/[^/]+$/;

const serwist = new Serwist({
  precacheEntries: self.__WB_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Static hashed Next.js assets never change for a given filename.
    {
      matcher: ({ url }) => url.pathname.startsWith("/waitless/_next/static/"),
      handler: new CacheFirst({
        cacheName: "waitless-static-v1",
        plugins: [new ExpirationPlugin({ maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 30 })],
      }),
    },
    // Board, ticket and card snapshots: fresh when online, quick fallback on weak signal.
    {
      matcher: ({ request, url }) =>
        request.method === "GET" &&
        !url.pathname.startsWith("/api/streams/") &&
        (/^\/api\/queues\/[^/]+\/(board|card)$/.test(url.pathname) || /^\/api\/tickets\/[^/]+$/.test(url.pathname)),
      handler: new NetworkFirst({
        cacheName: "waitless-api-snapshots-v1",
        networkTimeoutSeconds: 3,
        plugins: [new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 60 * 5 })],
      }),
    },
    // Queue and business pages: network-first with 3 s timeout, falling back to cache or offline page.
    {
      matcher: ({ request, url }) =>
        request.mode === "navigate" && url.pathname.startsWith("/waitless"),
      handler: new NetworkFirst({
        cacheName: "waitless-pages-v1",
        networkTimeoutSeconds: 3,
        plugins: [new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 })],
      }),
    },
    // Leaving a line while offline is queued with Background Sync and replayed when signal returns.
    {
      matcher: ({ request, url }) => request.method === "DELETE" && LEAVE_TICKET_RE.test(url.pathname),
      method: "DELETE",
      handler: new NetworkOnly({
        plugins: [
          new BackgroundSyncPlugin("waitless-leave-queue", {
            maxRetentionTime: 60 * 12,
          }),
        ],
      }),
    },
  ],
  fallbacks: {
    entries: [
      {
        url: OFFLINE_URL,
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();

interface PushPayload {
  title?: string;
  body?: string;
  url?: string;
  tag?: string;
}

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data: PushPayload = {};
  try {
    data = event.data.json() as PushPayload;
  } catch {
    data = { body: event.data.text() };
  }
  const title = data.title ?? "Waitless";
  const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body: data.body ?? "",
    icon: "/waitless/icon-192.png",
    badge: "/waitless/icon-192.png",
    tag: data.tag ?? "waitless-turn",
    renotify: true,
    vibrate: [300, 120, 300],
    data: { url: data.url ?? "/waitless" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data as { url?: string } | undefined)?.url ?? "/waitless";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client && client.url.includes(targetUrl)) {
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});
