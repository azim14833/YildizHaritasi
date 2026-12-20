/* Yıldız Haritası · uygulama katmanı
   - Telefona kurulabilir web uygulaması (PWA) ve çevrimdışı önbellek
   - "Uygulamayı yükle" düğmesi
   - Android uygulaması (APK) içinde açıldığını algılama */
(function () {
  "use strict";

  var ua = navigator.userAgent || "";
  var apkIcinde = /YildizHaritasiApp/i.test(ua);
  var kurulu =
    apkIcinde ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;

  var kok = document.documentElement;
  if (apkIcinde) kok.classList.add("is-apk");
  if (kurulu) kok.classList.add("is-installed");

  /* Servis çalışanı (http(s) üzerinde) */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && location.hostname !== "localhost") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  /* Kurulum düğmesi */
  var dugme = document.getElementById("uygulama-yukle");
  var bekleyen = null;

  window.addEventListener("beforeinstallprompt", function (olay) {
    olay.preventDefault();
    if (kurulu || !dugme) return;
    bekleyen = olay;
    dugme.hidden = false;
  });

  if (dugme) {
    dugme.addEventListener("click", function () {
      if (!bekleyen) return;
      bekleyen.prompt();
      bekleyen.userChoice.then(function () {
        bekleyen = null;
        dugme.hidden = true;
      });
    });
  }

  window.addEventListener("appinstalled", function () {
    if (dugme) dugme.hidden = true;
    kok.classList.add("is-installed");
  });
})();
