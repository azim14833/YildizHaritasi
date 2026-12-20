/* Yıldız Haritası · çevrimdışı önbellek
   Sayfa ve içerik: önce ağ, yoksa önbellek (güncel içerik hep öncelikli).
   Görsel/stil/betik: önbellekten hızlı aç, arkada tazele.
   Yönetim paneli ve GitHub API'si hiç önbelleğe alınmaz. */

var SURUM = "yh-v4";
var TEMEL = [
  "./",
  "index.html",
  "css/style.css",
  "js/content.js",
  "js/main.js",
  "js/astro.js",
  "js/hesap.js",
  "js/app.js",
  "manifest.webmanifest",
  "assets/app/icon.svg",
  "assets/app/icon-192.png",
  "assets/app/icon-512.png",
  "assets/gorseller/favicon.svg",
  "assets/gorseller/portre.svg",
  "assets/gorseller/kapak-1.svg",
  "assets/gorseller/kapak-2.svg",
  "assets/gorseller/kapak-3.svg",
  "assets/gorseller/galeri-01.svg",
  "assets/gorseller/galeri-02.svg",
  "assets/gorseller/galeri-03.svg",
  "assets/gorseller/galeri-04.svg",
  "assets/gorseller/galeri-05.svg",
  "assets/gorseller/galeri-06.svg"
];

self.addEventListener("install", function (olay) {
  olay.waitUntil(
    caches
      .open(SURUM)
      .then(function (c) {
        return Promise.all(
          TEMEL.map(function (u) {
            return c.add(new Request(u, { cache: "reload" })).catch(function () {});
          })
        );
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (olay) {
  olay.waitUntil(
    caches
      .keys()
      .then(function (adlar) {
        return Promise.all(
          adlar
            .filter(function (a) {
              return a.indexOf("yh-") === 0 && a !== SURUM;
            })
            .map(function (a) {
              return caches.delete(a);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

function agOnce(istek) {
  return fetch(istek)
    .then(function (yanit) {
      if (yanit && yanit.ok) {
        var kopya = yanit.clone();
        caches.open(SURUM).then(function (c) {
          c.put(istek, kopya);
        });
      }
      return yanit;
    })
    .catch(function () {
      return caches.match(istek, { ignoreSearch: true }).then(function (k) {
        return k || caches.match("index.html");
      });
    });
}

function onbellekOnce(istek) {
  return caches.match(istek).then(function (k) {
    var ag = fetch(istek)
      .then(function (yanit) {
        if (yanit && yanit.ok) {
          var kopya = yanit.clone();
          caches.open(SURUM).then(function (c) {
            c.put(istek, kopya);
          });
        }
        return yanit;
      })
      .catch(function () {
        return k;
      });
    return k || ag;
  });
}

self.addEventListener("fetch", function (olay) {
  var istek = olay.request;
  if (istek.method !== "GET") return;
  var url = new URL(istek.url);
  if (url.origin !== self.location.origin) return;
  if (/\/admin\//.test(url.pathname) || /\/api\//.test(url.pathname)) return;
  if (/\.(mp4|webm|mov|m4v)$/i.test(url.pathname)) return;

  if (istek.mode === "navigate" || /\.html$/.test(url.pathname) || /content\.js$/.test(url.pathname)) {
    olay.respondWith(agOnce(istek));
    return;
  }
  olay.respondWith(onbellekOnce(istek));
});
