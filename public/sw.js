// Service worker do RamonGuia: deixa o app abrir sem internet.
// - Páginas: tenta a rede primeiro e, sem conexão, usa a última versão salva.
// - Arquivos do app (JS, CSS, imagens, fontes): usa o que já está salvo e atualiza em segundo plano.
// - Mapa: guarda os pedaços do mapa já vistos (até 300).
// - A busca no Google (/api) nunca é salva.
const VERSION = "v2";
const APP_CACHE = `ramonguia-app-${VERSION}`;
const TILE_CACHE = `ramonguia-tiles-${VERSION}`;
const MAX_TILES = 300;
const PRECACHE = ["/", "/manifest.webmanifest", "/brand/wordmark.jpg", "/brand/stamp.jpg", "/brand/monogram.png", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("ramonguia-") && k !== APP_CACHE && k !== TILE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trimCache(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_vercel/")) return;

  // Pedaços do mapa (OpenStreetMap)
  if (url.hostname.endsWith("tile.openstreetmap.org")) {
    event.respondWith(
      caches.open(TILE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok || response.type === "opaque") { cache.put(request, response.clone()); trimCache(TILE_CACHE, MAX_TILES); }
          return response;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Navegação: rede primeiro, cópia salva se estiver sem internet
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // guarda a página principal e as páginas de lugares que a pessoa abrir
          if (response.ok) { const copy = response.clone(); caches.open(APP_CACHE).then((c) => c.put(url.pathname === "/" ? "/" : request, copy)); }
          return response;
        })
        .catch(async () => (await caches.match(request)) || caches.match("/"))
    );
    return;
  }

  // Arquivos do próprio site e fontes do Google
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!sameOrigin && !isFont) return;

  event.respondWith(
    caches.open(APP_CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => { if (response.ok) cache.put(request, response.clone()); return response; })
        .catch(() => cached);
      return cached || network;
    })
  );
});
