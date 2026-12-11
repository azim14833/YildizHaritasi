/* ============================================================
   Yıldız Haritası · yönetim paneli
   ============================================================ */

(function () {
  "use strict";

  var $ = function (secici, kok) {
    return (kok || document).querySelector(secici);
  };
  var $$ = function (secici, kok) {
    return Array.prototype.slice.call((kok || document).querySelectorAll(secici));
  };

  function kacis(deger) {
    return String(deger == null ? "" : deger).replace(/[&<>"']/g, function (h) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[h];
    });
  }

  /* Panel /admin/ altında açıldığı için göreli yolları köke sabitle. */
  function onizlemeYolu(yol) {
    if (!yol) return "";
    if (/^(https?:)?\/\//i.test(yol) || yol.charAt(0) === "/") return yol;
    return "/" + yol;
  }

  /* ------------------------------------------------------------
     Durum
     ------------------------------------------------------------ */

  var icerik = null;
  var kirli = false;
  var girisVar = false;

  function durumYaz(mesaj, tur) {
    var kutu = $("#save-state");
    kutu.textContent = mesaj || "";
    kutu.className = "save-state" + (tur ? " " + tur : "");
  }

  function kirliIsaretle() {
    kirli = true;
    durumYaz("Kaydedilmemiş değişiklikler var.");
  }

  function metinler() {
    if (!icerik.site) icerik.site = {};
    if (!icerik.site.metinler) icerik.site.metinler = {};
    return icerik.site.metinler;
  }

  /* ------------------------------------------------------------
     Giriş
     ------------------------------------------------------------ */

  function panelGoster() {
    girisVar = true;
    $("#login").hidden = true;
    $("#panel").hidden = false;
  }

  function panelGizle() {
    girisVar = false;
    $("#panel").hidden = true;
    $("#login").hidden = false;
    $("#sifre").value = "";
    $("#sifre").focus();
  }

  $("#login-form").addEventListener("submit", function (olay) {
    olay.preventDefault();

    var sifre = $("#sifre").value;
    var hata = $("#login-error");
    var dugme = $("#login-submit");

    hata.textContent = "";
    dugme.disabled = true;
    dugme.textContent = "Kontrol ediliyor...";

    fetch("/api/giris", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sifre: sifre })
    })
      .then(function (yanit) {
        return yanit.json().then(function (veri) {
          return { ok: yanit.ok, veri: veri };
        });
      })
      .then(function (sonuc) {
        if (!sonuc.ok) {
          hata.textContent = sonuc.veri.hata || "Giriş yapılamadı.";
          return;
        }
        return icerikYukle().then(panelGoster);
      })
      .catch(function () {
        hata.textContent = "Sunucuya ulaşılamadı.";
      })
      .finally(function () {
        dugme.disabled = false;
        dugme.textContent = "Giriş yap";
      });
  });

  $("#cikis").addEventListener("click", function () {
    if (kirli && !window.confirm("Kaydedilmemiş değişiklikler kaybolacak. Çıkılsın mı?")) {
      return;
    }
    fetch("/api/cikis", { method: "POST" }).finally(function () {
      kirli = false;
      panelGizle();
    });
  });

  /* ------------------------------------------------------------
     İçerik
     ------------------------------------------------------------ */

  function icerikYukle() {
    return fetch("/api/icerik", { headers: { Accept: "application/json" } })
      .then(function (yanit) {
        return yanit.json();
      })
      .then(function (veri) {
        icerik = veri || {};
        if (!Array.isArray(icerik.videolar)) icerik.videolar = [];
        if (!Array.isArray(icerik.galeri)) icerik.galeri = [];
        if (!Array.isArray(icerik.burclar)) icerik.burclar = [];
        if (!icerik.site) icerik.site = {};

        dersleriCiz();
        galeriyiCiz();
        burclariCiz();
        metinleriCiz();
        ayarlariCiz();
        kirli = false;
        durumYaz("");
      });
  }

  $("#kaydet").addEventListener("click", function () {
    var dugme = $("#kaydet");
    dugme.disabled = true;
    durumYaz("Kaydediliyor...");

    ayarlardanOku();

    fetch("/api/icerik", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(icerik)
    })
      .then(function (yanit) {
        return yanit.json().then(function (veri) {
          return { ok: yanit.ok, veri: veri };
        });
      })
      .then(function (sonuc) {
        if (!sonuc.ok) {
          durumYaz(sonuc.veri.hata || "Kaydedilemedi.", "err");
          return;
        }
        kirli = false;
        durumYaz("Kaydedildi. Site güncel.", "ok");
        window.setTimeout(function () {
          durumYaz("");
        }, 2600);
      })
      .catch(function () {
        durumYaz("Sunucuya ulaşılamadı.", "err");
      })
      .finally(function () {
        dugme.disabled = false;
      });
  });

  window.addEventListener("beforeunload", function (olay) {
    if (!kirli) return;
    olay.preventDefault();
    olay.returnValue = "";
  });

  /* ------------------------------------------------------------
     Sekmeler
     ------------------------------------------------------------ */

  $$(".tabs button").forEach(function (dugme) {
    dugme.addEventListener("click", function () {
      var ad = dugme.getAttribute("data-tab");
      $$(".tabs button").forEach(function (d) {
        d.classList.toggle("is-active", d === dugme);
      });
      $$(".pane").forEach(function (pane) {
        pane.classList.toggle("is-active", pane.getAttribute("data-pane") === ad);
      });
    });
  });

  /* ------------------------------------------------------------
     Medya seçici
     ------------------------------------------------------------ */

  var IKON_YUKARI =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 14V5m0 0L6 9m4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  var IKON_YUKARI_ALT =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 6v9m0 0 4-4m-4 4-4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  var IKON_SIL =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4.5h4V6M6.5 6l.6 9.5h5.8L13.5 6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  var IKON_YUKARI_OK =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 15V5m0 0L6 9m4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  var IKON_ASAGI =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 5v10m0 0 4-4m-4 4-4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  var IKON_KOPYALA =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="9" height="9" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M13 4.6V4a1.4 1.4 0 0 0-1.4-1.4H5.4A1.4 1.4 0 0 0 4 4v6.2A1.4 1.4 0 0 0 5.4 11.6h.6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

  function medyaBlogu(koleksiyon, indeks, alan, deger, tur) {
    var onizleme = deger
      ? '<img src="' + kacis(onizlemeYolu(deger)) + '" alt="">'
      : "";

    return (
      '<div class="media" data-media="' + alan + '">' +
      '<div class="media-preview' + (deger ? "" : " is-empty") + '">' + onizleme + "</div>" +
      '<div class="media-actions">' +
      '<button class="btn btn-line" type="button" data-yukle="' + alan + '" data-koleksiyon="' +
      koleksiyon + '" data-indeks="' + indeks + '" data-tur="' + tur + '">' +
      IKON_YUKARI + " Yükle</button>" +
      (deger
        ? '<button class="btn btn-quiet" type="button" data-temizle="' + alan + '" data-koleksiyon="' +
          koleksiyon + '" data-indeks="' + indeks + '" title="Dosyayı kaldır" aria-label="Dosyayı kaldır">' +
          IKON_SIL + "</button>"
        : "") +
      "</div>" +
      '<input class="file-path" type="text" value="' + kacis(deger) + '" readonly ' +
      'data-f="' + alan + '" data-koleksiyon="' + koleksiyon + '" data-indeks="' + indeks + '" ' +
      'placeholder="dosya yolu ya da bağlantı">' +
      '<div class="upload-progress" hidden><span></span></div>' +
      '<input type="file" hidden data-dosya="' + alan + '" data-koleksiyon="' + koleksiyon +
      '" data-indeks="' + indeks + '" accept="' +
      (tur === "video"
        ? "video/mp4,video/webm,video/ogg,video/quicktime"
        : "image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml") +
      '">' +
      "</div>"
    );
  }

  /* ------------------------------------------------------------
     Dersler
     ------------------------------------------------------------ */

  function dersleriCiz() {
    var kap = $("#ders-listesi");

    if (!icerik.videolar.length) {
      kap.innerHTML = '<p class="empty-note">Henüz ders yok. “Yeni ders” ile başla.</p>';
      return;
    }

    kap.innerHTML = icerik.videolar
      .map(function (ders, i) {
        var kategoriler = [];
        icerik.videolar.forEach(function (d) {
          if (d.kategori && kategoriler.indexOf(d.kategori) < 0) kategoriler.push(d.kategori);
        });

        return (
          '<article class="item">' +
          '<div class="item-head">' +
          '<div class="item-title"><span class="item-no">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<span data-baslik-onizleme="' + i + '">' + kacis(ders.baslik || "Adsız ders") + "</span></div>" +
          '<div class="item-tools">' +
          '<button class="icon-btn" type="button" data-tasi="yukari" data-koleksiyon="videolar" data-indeks="' +
          i + '" aria-label="Yukarı taşı"' + (i === 0 ? " disabled" : "") + ">" + IKON_YUKARI_OK + "</button>" +
          '<button class="icon-btn" type="button" data-tasi="asagi" data-koleksiyon="videolar" data-indeks="' +
          i + '" aria-label="Aşağı taşı"' +
          (i === icerik.videolar.length - 1 ? " disabled" : "") + ">" + IKON_ASAGI + "</button>" +
          '<button class="icon-btn" type="button" data-kopyala="videolar" data-indeks="' + i +
          '" aria-label="Kopyala" title="Bu dersi kopyala">' + IKON_KOPYALA + "</button>" +
          '<button class="icon-btn danger" type="button" data-sil="videolar" data-indeks="' + i +
          '" aria-label="Sil">' + IKON_SIL + "</button>" +
          "</div></div>" +

          medyaBlogu("videolar", i, "kapak", ders.kapak || "", "gorsel") +

          '<div class="fields">' +
          '<label class="field wide"><span>Ders adı</span><input type="text" data-koleksiyon="videolar" ' +
          'data-indeks="' + i + '" data-f="baslik" value="' + kacis(ders.baslik) + '"></label>' +

          '<label class="field wide"><span>Açıklama</span><textarea data-koleksiyon="videolar" data-indeks="' +
          i + '" data-f="aciklama">' + kacis(ders.aciklama) + "</textarea></label>" +

          '<label class="field"><span>Konu</span><input type="text" list="kategori-listesi" ' +
          'data-koleksiyon="videolar" data-indeks="' + i + '" data-f="kategori" value="' +
          kacis(ders.kategori) + '"></label>' +

          '<label class="field"><span>Süre</span><input type="text" data-koleksiyon="videolar" data-indeks="' +
          i + '" data-f="sure" value="' + kacis(ders.sure) + '" placeholder="12 dk"></label>' +

          '<label class="field wide"><span>YouTube bağlantısı</span><input type="url" data-koleksiyon="videolar" ' +
          'data-indeks="' + i + '" data-f="youtube" value="' + kacis(ders.youtube) +
          '" placeholder="https://youtu.be/..."></label>' +

          '<div class="field wide">' +
          '<span>Video dosyası</span>' +
          medyaBlogu("videolar", i, "src", ders.src || "", "video") +
          '<p class="field-hint">YouTube bağlantısı varsa dosya gerekmez. Dosya yüklersen yerel oynatıcı kullanılır.</p>' +
          "</div>" +

          '<label class="check wide"><input type="checkbox" data-koleksiyon="videolar" data-indeks="' + i +
          '" data-f="yakinda"' + (ders.yakinda ? " checked" : "") + "> Henüz yayında değil (Yakında etiketi)</label>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    kategorilerListesi();
  }

  function kategorilerListesi() {
    var eski = $("#kategori-listesi");
    if (eski) eski.remove();

    var liste = document.createElement("datalist");
    liste.id = "kategori-listesi";

    var gorulen = [];
    icerik.videolar.forEach(function (ders) {
      if (ders.kategori && gorulen.indexOf(ders.kategori) < 0) gorulen.push(ders.kategori);
    });

    gorulen.forEach(function (kategori) {
      var secenek = document.createElement("option");
      secenek.value = kategori;
      liste.appendChild(secenek);
    });

    document.body.appendChild(liste);
  }

  $("#ders-ekle").addEventListener("click", function () {
    icerik.videolar.push({
      id: "ders-" + Date.now().toString(36),
      baslik: "Yeni ders",
      aciklama: "",
      kategori: "Temeller",
      sure: "",
      kapak: "assets/gorseller/kapak-1.svg",
      youtube: "",
      src: "",
      yakinda: true
    });
    dersleriCiz();
    kirliIsaretle();

    var son = $("#ders-listesi .item:last-child input[data-f='baslik']");
    if (son) {
      son.focus();
      son.select();
    }
  });

  /* ------------------------------------------------------------
     Galeri
     ------------------------------------------------------------ */

  function galeriyiCiz() {
    var kap = $("#galeri-listesi");

    if (!icerik.galeri.length) {
      kap.innerHTML = '<p class="empty-note">Henüz görsel yok. “Görsel ekle” ile başla.</p>';
      return;
    }

    kap.innerHTML = icerik.galeri
      .map(function (gorsel, i) {
        return (
          '<article class="item" style="grid-template-columns:1fr">' +
          '<div class="item-head">' +
          '<div class="item-title"><span class="item-no">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<span>' + kacis(gorsel.baslik || "Adsız görsel") + "</span></div>" +
          '<div class="item-tools">' +
          '<button class="icon-btn" type="button" data-tasi="yukari" data-koleksiyon="galeri" data-indeks="' +
          i + '" aria-label="Yukarı taşı"' + (i === 0 ? " disabled" : "") + ">" + IKON_YUKARI_OK + "</button>" +
          '<button class="icon-btn" type="button" data-tasi="asagi" data-koleksiyon="galeri" data-indeks="' +
          i + '" aria-label="Aşağı taşı"' +
          (i === icerik.galeri.length - 1 ? " disabled" : "") + ">" + IKON_ASAGI + "</button>" +
          '<button class="icon-btn danger" type="button" data-sil="galeri" data-indeks="' + i +
          '" aria-label="Sil">' + IKON_SIL + "</button>" +
          "</div></div>" +

          medyaBlogu("galeri", i, "src", gorsel.src || "", "gorsel") +

          '<div class="fields">' +
          '<label class="field wide"><span>Başlık</span><input type="text" data-koleksiyon="galeri" ' +
          'data-indeks="' + i + '" data-f="baslik" value="' + kacis(gorsel.baslik) + '"></label>' +

          '<label class="field wide"><span>Alt metin (görseli göremeyenler için)</span>' +
          '<input type="text" data-koleksiyon="galeri" data-indeks="' + i + '" data-f="alt" value="' +
          kacis(gorsel.alt) + '"></label>' +

          '<label class="field wide"><span>Kısa not</span><input type="text" data-koleksiyon="galeri" ' +
          'data-indeks="' + i + '" data-f="aciklama" value="' + kacis(gorsel.aciklama) + '"></label>' +
          "</div></article>"
        );
      })
      .join("");
  }

  $("#gorsel-ekle").addEventListener("click", function () {
    icerik.galeri.push({
      src: "",
      alt: "",
      baslik: "Yeni görsel",
      aciklama: "",
      genislik: 1200,
      yukseklik: 800
    });
    galeriyiCiz();
    kirliIsaretle();
  });

  /* ------------------------------------------------------------
     Burçlar
     ------------------------------------------------------------ */

  function burclariCiz() {
    var kap = $("#burc-listesi");

    if (!icerik.burclar.length) {
      kap.innerHTML = '<p class="empty-note">Burç kaydı bulunamadı.</p>';
      return;
    }

    kap.innerHTML = icerik.burclar
      .map(function (burc, i) {
        return (
          '<article class="item" style="grid-template-columns:1fr">' +
          '<div class="item-head">' +
          '<div class="item-title"><span class="item-no">' + String(i + 1).padStart(2, "0") + "</span>" +
          "<span>" + kacis(burc.ad) + " · " + kacis(burc.element) + "</span></div>" +
          "</div>" +

          '<div class="fields">' +
          '<label class="field"><span>Ad</span><input type="text" data-koleksiyon="burclar" data-indeks="' +
          i + '" data-f="ad" value="' + kacis(burc.ad) + '"></label>' +

          '<label class="field"><span>Görünen tarih aralığı</span><input type="text" data-koleksiyon="burclar" ' +
          'data-indeks="' + i + '" data-f="tarih" value="' + kacis(burc.tarih) + '"></label>' +

          '<label class="field"><span>Başlangıç (AA-GG)</span><input type="text" data-koleksiyon="burclar" ' +
          'data-indeks="' + i + '" data-f="baslangic" value="' + kacis(burc.baslangic) +
          '" placeholder="03-21"></label>' +

          '<label class="field"><span>Bitiş (AA-GG)</span><input type="text" data-koleksiyon="burclar" ' +
          'data-indeks="' + i + '" data-f="bitis" value="' + kacis(burc.bitis) +
          '" placeholder="04-19"></label>' +

          '<label class="field"><span>Yönetici gezegen</span><input type="text" data-koleksiyon="burclar" ' +
          'data-indeks="' + i + '" data-f="yonetici" value="' + kacis(burc.yonetici) + '"></label>' +

          '<label class="field"><span>Anahtar kelimeler</span><input type="text" data-koleksiyon="burclar" ' +
          'data-indeks="' + i + '" data-f="anahtar" value="' + kacis(burc.anahtar) + '"></label>' +

          '<label class="field wide"><span>Açıklama</span><textarea data-koleksiyon="burclar" data-indeks="' +
          i + '" data-f="aciklama" rows="4">' + kacis(burc.aciklama) + "</textarea></label>" +

          '<label class="field"><span>Güçlü yanı</span><input type="text" data-koleksiyon="burclar" data-indeks="' +
          i + '" data-f="guc" value="' + kacis(burc.guc) + '"></label>' +

          '<label class="field"><span>Zorlandığı yer</span><input type="text" data-koleksiyon="burclar" ' +
          'data-indeks="' + i + '" data-f="golge" value="' + kacis(burc.golge) + '"></label>' +
          "</div></article>"
        );
      })
      .join("");
  }

  /* ------------------------------------------------------------
     Metinler
     ------------------------------------------------------------ */

  var METIN_ALANLARI = [
    { alan: "duyuru", etiket: "Üst duyuru şeridi", ipucu: "Boş bırakırsan şerit görünmez. Örnek: Yeni dönem kayıtları açıldı.", tur: "tek" },
    { alan: "ustBaslik", etiket: "Ana sayfa üst başlığı", tur: "tek" },
    { alan: "baslik", etiket: "Ana başlık (düz)", tur: "tek" },
    { alan: "baslikVurgu", etiket: "Ana başlık (italik alt satır)", tur: "tek" },
    { alan: "giris", etiket: "Giriş paragrafı", tur: "cok" },
    { alan: "hakkimdaBaslik", etiket: "Hakkında başlığı", tur: "tek" },
    { alan: "hakkimdaMetin", etiket: "Hakkında metni", ipucu: "Paragrafları boş satırla ayır.", tur: "cok" },
    { alan: "iletisimBaslik", etiket: "İletişim başlığı", tur: "tek" },
    { alan: "iletisimMetin", etiket: "İletişim metni", tur: "tek" }
  ];

  function metinleriCiz() {
    var m = metinler();

    $("#metin-listesi").innerHTML =
      '<div class="card"><div class="fields">' +
      METIN_ALANLARI.map(function (alan) {
        var deger = m[alan.alan] || "";
        var girdi =
          alan.tur === "cok"
            ? '<textarea data-metin="' + alan.alan + '" rows="6">' + kacis(deger) + "</textarea>"
            : '<input type="text" data-metin="' + alan.alan + '" value="' + kacis(deger) + '">';

        return (
          '<label class="field wide"><span>' + kacis(alan.etiket) + "</span>" + girdi +
          (alan.ipucu ? '<p class="field-hint">' + kacis(alan.ipucu) + "</p>" : "") +
          "</label>"
        );
      }).join("") +
      "</div></div>" +
      '<p class="field-hint">Bunlar ana sayfadaki metinler. Ders, görsel ve burç içerikleri kendi sekmelerinde.</p>';
  }

  /* ------------------------------------------------------------
     Ayarlar
     ------------------------------------------------------------ */

  function ayarlariCiz() {
    $("#ayar-eposta").value = icerik.site.eposta || "";
    $("#ayar-instagram").value = icerik.site.instagram || "";
    $("#ayar-youtube").value = icerik.site.youtube || "";
  }

  function ayarlardanOku() {
    icerik.site.eposta = $("#ayar-eposta").value.trim();
    icerik.site.instagram = $("#ayar-instagram").value.trim();
    icerik.site.youtube = $("#ayar-youtube").value.trim();
  }

  $("#sifre-form").addEventListener("submit", function (olay) {
    olay.preventDefault();

    var not = $("#sifre-not");
    not.className = "form-note";
    not.textContent = "Güncelleniyor...";

    fetch("/api/sifre", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mevcut: $("#sifre-mevcut").value,
        yeni: $("#sifre-yeni").value
      })
    })
      .then(function (yanit) {
        return yanit.json().then(function (veri) {
          return { ok: yanit.ok, veri: veri };
        });
      })
      .then(function (sonuc) {
        if (!sonuc.ok) {
          not.className = "form-note";
          not.style.color = "var(--danger)";
          not.textContent = sonuc.veri.hata || "Şifre değiştirilemedi.";
          return;
        }
        not.className = "form-note ok";
        not.style.color = "";
        not.textContent = "Şifre güncellendi.";
        $("#sifre-form").reset();
      })
      .catch(function () {
        not.textContent = "Sunucuya ulaşılamadı.";
      });
  });

  /* ------------------------------------------------------------
     Alan düzenleme
     ------------------------------------------------------------ */

  document.addEventListener("input", function (olay) {
    var alan = olay.target;

    if (alan.hasAttribute("data-metin")) {
      metinler()[alan.getAttribute("data-metin")] = alan.value;
      kirliIsaretle();
      return;
    }

    if (!alan.hasAttribute("data-koleksiyon")) return;

    var koleksiyon = alan.getAttribute("data-koleksiyon");
    var indeks = Number(alan.getAttribute("data-indeks"));
    var alanAdi = alan.getAttribute("data-f");
    var kayit = icerik[koleksiyon] && icerik[koleksiyon][indeks];

    if (!kayit || !alanAdi) return;

    if (alan.type === "checkbox") {
      kayit[alanAdi] = alan.checked;
    } else {
      kayit[alanAdi] = alan.value;
    }

    if (alanAdi === "baslik" && koleksiyon === "videolar") {
      var onizleme = $("[data-baslik-onizleme='" + indeks + "']");
      if (onizleme) onizleme.textContent = alan.value || "Adsız ders";
    }

    kirliIsaretle();
  });

  document.addEventListener("change", function (olay) {
    var alan = olay.target;
    if (alan.type !== "checkbox" || !alan.hasAttribute("data-koleksiyon")) return;

    var koleksiyon = alan.getAttribute("data-koleksiyon");
    var indeks = Number(alan.getAttribute("data-indeks"));
    var kayit = icerik[koleksiyon] && icerik[koleksiyon][indeks];
    if (kayit) kayit[alan.getAttribute("data-f")] = alan.checked;
    kirliIsaretle();
  });

  /* ------------------------------------------------------------
     Butonlar
     ------------------------------------------------------------ */

  document.addEventListener("click", function (olay) {
    var hedef = olay.target;

    var yukleDugmesi = hedef.closest("[data-yukle]");
    if (yukleDugmesi) {
      var alan = yukleDugmesi.getAttribute("data-yukle");
      var secici = $(
        'input[type="file"][data-dosya="' + alan + '"][data-koleksiyon="' +
          yukleDugmesi.getAttribute("data-koleksiyon") + '"][data-indeks="' +
          yukleDugmesi.getAttribute("data-indeks") + '"]'
      );
      if (secici) secici.click();
      return;
    }

    var temizleDugmesi = hedef.closest("[data-temizle]");
    if (temizleDugmesi) {
      var k = temizleDugmesi.getAttribute("data-koleksiyon");
      var i = Number(temizleDugmesi.getAttribute("data-indeks"));
      var f = temizleDugmesi.getAttribute("data-temizle");
      if (icerik[k][i]) {
        icerik[k][i][f] = "";
        kirliIsaretle();
        k === "videolar" ? dersleriCiz() : galeriyiCiz();
      }
      return;
    }

    var silDugmesi = hedef.closest("[data-sil]");
    if (silDugmesi) {
      var ks = silDugmesi.getAttribute("data-sil");
      var is = Number(silDugmesi.getAttribute("data-indeks"));
      var kayit = icerik[ks][is];

      if (window.confirm("“" + (kayit.baslik || "Kayıt") + "” silinsin mi?")) {
        icerik[ks].splice(is, 1);
        kirliIsaretle();
        ks === "videolar" ? dersleriCiz() : galeriyiCiz();
      }
      return;
    }

    var tasiDugmesi = hedef.closest("[data-tasi]");
    if (tasiDugmesi) {
      var kt = tasiDugmesi.getAttribute("data-koleksiyon");
      var it = Number(tasiDugmesi.getAttribute("data-indeks"));
      var yon = tasiDugmesi.getAttribute("data-tasi");
      var hedefIndeks = yon === "yukari" ? it - 1 : it + 1;

      if (hedefIndeks >= 0 && hedefIndeks < icerik[kt].length) {
        var gecici = icerik[kt][it];
        icerik[kt][it] = icerik[kt][hedefIndeks];
        icerik[kt][hedefIndeks] = gecici;
        kirliIsaretle();
        kt === "videolar" ? dersleriCiz() : galeriyiCiz();
      }
      return;
    }

    var kopyalaDugmesi = hedef.closest("[data-kopyala]");
    if (kopyalaDugmesi) {
      var kk = kopyalaDugmesi.getAttribute("data-kopyala");
      var ik = Number(kopyalaDugmesi.getAttribute("data-indeks"));
      var kopya = JSON.parse(JSON.stringify(icerik[kk][ik]));
      kopya.id = (kopya.id || "ders") + "-kopya-" + Date.now().toString(36);
      kopya.baslik = (kopya.baslik || "Ders") + " (kopya)";
      icerik[kk].splice(ik + 1, 0, kopya);
      kirliIsaretle();
      dersleriCiz();
      return;
    }
  });

  /* ------------------------------------------------------------
     Dosya yükleme
     ------------------------------------------------------------ */

  document.addEventListener("change", function (olay) {
    var girdi = olay.target;
    if (girdi.type !== "file" || !girdi.hasAttribute("data-dosya")) return;

    var dosya = girdi.files && girdi.files[0];
    if (!dosya) return;

    var alan = girdi.getAttribute("data-dosya");
    var koleksiyon = girdi.getAttribute("data-koleksiyon");
    var indeks = Number(girdi.getAttribute("data-indeks"));
    var kayit = icerik[koleksiyon][indeks];

    var medyaKutusu = girdi.closest(".media");
    var cubuk = medyaKutusu ? medyaKutusu.querySelector(".upload-progress") : null;
    var dolgu = cubuk ? cubuk.querySelector("span") : null;

    if (cubuk) cubuk.hidden = false;
    durumYaz("Yükleniyor: " + dosya.name);

    var istek = new XMLHttpRequest();
    istek.open("POST", "/api/yukle?ad=" + encodeURIComponent(dosya.name), true);
    istek.setRequestHeader("Content-Type", "application/octet-stream");

    istek.upload.addEventListener("progress", function (olay) {
      if (!olay.lengthComputable || !dolgu) return;
      dolgu.style.width = Math.round((olay.loaded / olay.total) * 100) + "%";
    });

    istek.addEventListener("load", function () {
      if (cubuk) cubuk.hidden = true;

      var yanit;
      try {
        yanit = JSON.parse(istek.responseText || "{}");
      } catch (hata) {
        yanit = {};
      }

      if (istek.status !== 200) {
        durumYaz(yanit.hata || "Yükleme başarısız.", "err");
        return;
      }

      kayit[alan] = yanit.yol;

      if (alan === "src" && yanit.tur === "video") {
        kayit.yakinda = false;
      }

      /* Görsel ölçülerini otomatik doldur. */
      if (yanit.tur === "gorsel" && koleksiyon === "galeri") {
        var olcek = new Image();
        olcek.onload = function () {
          kayit.genislik = olcek.naturalWidth;
          kayit.yukseklik = olcek.naturalHeight;
          kirliIsaretle();
        };
        olcek.src = "/" + yanit.yol;
      }

      kirliIsaretle();
      durumYaz("Yüklendi: " + dosya.name, "ok");

      koleksiyon === "videolar" ? dersleriCiz() : galeriyiCiz();
    });

    istek.addEventListener("error", function () {
      if (cubuk) cubuk.hidden = true;
      durumYaz("Yükleme sırasında bağlantı koptu.", "err");
    });

    istek.send(dosya);
    girdi.value = "";
  });

  /* ------------------------------------------------------------
     Açılış
     ------------------------------------------------------------ */

  fetch("/api/oturum")
    .then(function (yanit) {
      return yanit.json();
    })
    .then(function (veri) {
      if (!veri.giris) return;
      return icerikYukle().then(panelGoster);
    })
    .catch(function () {
      $("#login-error").textContent = "Sunucuya ulaşılamadı. Sunucunun çalıştığını kontrol et.";
    })
    .finally(function () {
      if (!girisVar) $("#sifre").focus();
    });
})();
