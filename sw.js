/* 오프라인 우선 서비스 워커: 앱 셸 전체를 설치 시 미리 캐시한다. 파일을 바꾸면 VERSION을 올린다. */
var VERSION = "dutch-v1";
var ASSETS = [
  "./", "index.html", "style.css", "calc.js", "app.js", "manifest.webmanifest",
  "fonts/PretendardVariable.woff2",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).catch(function () {
      if (req.mode === "navigate") return caches.match("index.html");
      return Response.error();
    });
  }));
});
