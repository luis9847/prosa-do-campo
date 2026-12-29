/* Dados e páginas: rede primeiro, sem reutilizar o cache HTTP do navegador.
   Offline: última resposta válida da mesma rota, nunca HTML para um JSON. */
var CACHE = "prosa-v2-editorial";
var ROOT = new URL("./", self.location.href);
function cacheKey(r, u, data, nav) {
  if (data || nav) {
    u = new URL(u.href); u.search = ""; u.hash = "";
    if (nav && u.pathname === ROOT.pathname) u.pathname += "index.html";
    return u.href;
  }
  return r;
}
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return /^prosa-v/.test(k) && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== ROOT.origin || u.pathname.indexOf(ROOT.pathname) !== 0) return;
  var data = u.pathname.indexOf(ROOT.pathname + "data/") === 0 && /\.json$/.test(u.pathname);
  var nav = r.mode === "navigate";
  var key = cacheKey(r, u, data, nav);
  var network = fetch(r, data || nav ? { cache: "no-store" } : {}).then(function (res) {
    if (!res.ok && (data || nav)) throw new Error("http");
    if (res.ok) {
      var copy = res.clone();
      return caches.open(CACHE).then(function (c) { return c.put(key, copy); }).catch(function(){}).then(function(){ return res; });
    }
    return res;
  });
  e.respondWith(network.catch(function () {
    return caches.open(CACHE).then(function (c) { return c.match(key); }).then(function (m) {
      if (!m) return Response.error();
      if (!data) return m;
      var headers = new Headers(m.headers); headers.set("X-Prosa-Cache", "offline");
      return new Response(m.body, { status: m.status, statusText: m.statusText, headers: headers });
    });
  }));
});
