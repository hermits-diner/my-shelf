// 내 서재 서비스 워커
// - 화면(페이지)은 늘 인터넷에서 새로 받는다. 기록은 데이터베이스에만 있으므로 화면을 저장해 둘 필요가 없다.
// - 인터넷이 끊겨 페이지를 받지 못하면 미리 저장해 둔 '연결되면 다시 열어 주세요' 화면을 보여 준다.
// - 데이터베이스(Supabase) 요청과 로그인 정보는 저장하지 않는다.

// offline.html을 고치면 이 이름의 숫자를 올린다(휴대폰에 저장된 옛 화면을 바꾸기 위해).
const CACHE = "my-shelf-offline-v2";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith((async () => {
    try {
      const preloaded = await event.preloadResponse;
      if (preloaded) return preloaded;
      return await fetch(event.request);
    } catch {
      const cache = await caches.open(CACHE);
      return (await cache.match(OFFLINE_URL)) || new Response("연결되면 다시 열어 주세요", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  })());
});
