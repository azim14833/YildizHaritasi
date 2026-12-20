/* ============================================================
   Yıldız Haritası · yönetim paneli

   İki kipte çalışır:
   1) SUNUCU  — "node server.js" ile açıldığında. Giriş, yükleme ve
      kayıt yerel Node sunucusunun /api/... uçlarıyla yapılır.
   2) GITHUB  — GitHub Pages gibi sunucusuz bir yerde açıldığında.
      Değişiklikler GitHub API ile doğrudan depoya yazılır (tek commit).
      GitHub erişim anahtarı bu cihazda, panel şifresiyle AES-GCM ile
      şifrelenip saklanır; sonraki girişlerde yalnızca şifre istenir.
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

  /* Bu oturumda yüklenen ama henüz yayına çıkmamış dosyaların önizlemesi. */
  var yerelOnizleme = {};

  /* Panel /admin/ altında açılır; içerikteki göreli yollar site köküne göredir. */
  function onizlemeYolu(yol) {
    if (!yol) return "";
    if (yerelOnizleme[yol]) return yerelOnizleme[yol];
    if (/^(https?:|data:|blob:)?\/\//i.test(yol) || /^(data|blob):/i.test(yol) || yol.charAt(0) === "/") return yol;
    return "../" + yol;
  }

  function videoMu(yol) {
    return /\.(mp4|webm|ogv|ogg|mov|m4v)(\?|#|$)/i.test(yol || "");
  }

  function bekle(ms) {
    return new Promise(function (coz) {
      window.setTimeout(coz, ms);
    });
  }

  /* ------------------------------------------------------------
     Durum
     ------------------------------------------------------------ */

  var icerik = null;
  var kirli = false;
  var girisVar = false;
  var bekleyenYukleme = 0;
  var MOD = null; /* "sunucu" | "github" */

  function durumYaz(mesaj, tur) {
    var kutu = $("#save-state");
    var onceki = kutu.textContent;
    kutu.textContent = mesaj || "";
    kutu.className = "save-state" + (tur ? " " + tur : "");
    kutu.title = mesaj || "";
    $("#kaydet").classList.toggle("is-dirty", !!kirli);
    if (mesaj && (tur === "ok" || tur === "err") && mesaj !== onceki && typeof bildir === "function") {
      bildir(mesaj, tur);
    }
  }

  function kirliIsaretle() {
    kirli = true;
    durumYaz("Kaydedilmedi");
  }

  function metinler() {
    if (!icerik.site) icerik.site = {};
    if (!icerik.site.metinler) icerik.site.metinler = {};
    return icerik.site.metinler;
  }

  function icerikHazirla(veri) {
    icerik = veri && typeof veri === "object" ? veri : {};
    if (!Array.isArray(icerik.videolar)) icerik.videolar = [];
    if (!Array.isArray(icerik.galeri)) icerik.galeri = [];
    if (!Array.isArray(icerik.burclar)) icerik.burclar = [];
    if (!icerik.site) icerik.site = {};
  }

  /* ============================================================
     ARKA UÇ 1 — YEREL NODE SUNUCUSU
     ============================================================ */

  function jsonIstek(yontem, adres, govde) {
    return fetch(adres, {
      method: yontem,
      cache: "no-store",
      credentials: "same-origin",
      headers: govde ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
      body: govde ? JSON.stringify(govde) : undefined
    }).then(function (yanit) {
      return yanit
        .json()
        .catch(function () {
          return {};
        })
        .then(function (veri) {
          if (!yanit.ok) {
            var hata = new Error(veri.hata || "İstek başarısız (" + yanit.status + ").");
            hata.durum = yanit.status;
            throw hata;
          }
          return veri;
        });
    });
  }

  var Sunucu = {
    oturum: function () {
      return jsonIstek("GET", "../api/oturum").then(function (v) {
        return !!v.giris;
      });
    },
    giris: function (sifre) {
      return jsonIstek("POST", "../api/giris", { sifre: sifre });
    },
    cikis: function () {
      return jsonIstek("POST", "../api/cikis").catch(function () {});
    },
    yukle: function () {
      return jsonIstek("GET", "../api/icerik");
    },
    kaydet: function (veri) {
      return jsonIstek("PUT", "../api/icerik", veri).then(function () {
        return { mesaj: "Kaydedildi. Site güncel." };
      });
    },
    sifreDegistir: function (mevcut, yeni) {
      return jsonIstek("POST", "../api/sifre", { mevcut: mevcut, yeni: yeni });
    },
    dosyaGonder: function (dosya, ilerleme) {
      return new Promise(function (coz, reddet) {
        var istek = new XMLHttpRequest();
        istek.open("POST", "../api/yukle?ad=" + encodeURIComponent(dosya.name), true);
        istek.setRequestHeader("Content-Type", "application/octet-stream");
        istek.upload.addEventListener("progress", function (olay) {
          if (olay.lengthComputable) ilerleme(olay.loaded / olay.total);
        });
        istek.addEventListener("load", function () {
          var yanit = {};
          try {
            yanit = JSON.parse(istek.responseText || "{}");
          } catch (e) {}
          if (istek.status !== 200) {
            reddet(new Error(yanit.hata || "Yükleme başarısız."));
            return;
          }
          coz({ yol: yanit.yol, tur: yanit.tur });
        });
        istek.addEventListener("error", function () {
          reddet(new Error("Yükleme sırasında bağlantı koptu."));
        });
        istek.send(dosya);
      });
    }
  };

  /* ============================================================
     ARKA UÇ 2 — GITHUB (GitHub Pages için)
     ============================================================ */

  var KASA_ANAHTARI = "yildiz-panel-kasa-v1";
  var OTURUM_ANAHTARI = "yildiz-panel-oturum-v1";
  var API = "https://api.github.com";

  var gh = {
    jeton: "",
    sahip: "",
    depo: "",
    dal: "",
    bekleyenBloblar: {} /* yol -> blob sha; bir sonraki kayıtta commit'e girer */
  };

  function depoTahmin() {
    var sonuc = { sahip: "", depo: "" };
    var host = location.hostname.toLowerCase();
    var m = host.match(/^([a-z0-9-]+)\.github\.io$/);
    if (!m) return sonuc;
    sonuc.sahip = m[1];
    var parcalar = location.pathname.split("/").filter(Boolean);
    /* /DepoAdi/admin/ → DepoAdi ; /admin/ → kullanıcı sitesi (sahip.github.io) */
    sonuc.depo = parcalar.length > 1 ? decodeURIComponent(parcalar[0]) : host;
    return sonuc;
  }

  function depoYolu(ek) {
    return "/repos/" + encodeURIComponent(gh.sahip) + "/" + encodeURIComponent(gh.depo) + (ek || "");
  }

  function ghHata(durum, veri) {
    var ileti = (veri && veri.message) || "";
    if (durum === 401) return "GitHub anahtarı geçersiz ya da süresi dolmuş. Yeni anahtarla bağlan.";
    if (durum === 403 && /rate limit/i.test(ileti)) return "GitHub istek sınırına ulaşıldı. Birkaç dakika sonra tekrar dene.";
    if (durum === 403 || (durum === 404 && /Resource not accessible/i.test(ileti)))
      return "Anahtarın bu depoya yazma izni yok. Anahtarda Contents → Read and write seçili olmalı.";
    if (durum === 404) return "Depo bulunamadı ya da anahtar bu depoya erişemiyor (" + gh.sahip + "/" + gh.depo + ").";
    if (durum === 409) return "Depo boş ya da dal bulunamadı.";
    if (durum === 422) return "GitHub isteği reddetti: " + ileti;
    return "GitHub hatası (" + durum + ")" + (ileti ? ": " + ileti : ".");
  }

  function ghIstek(yontem, yol, govde, ek) {
    ek = ek || {};
    var basliklar = {
      Accept: ek.accept || "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (gh.jeton) basliklar.Authorization = "Bearer " + gh.jeton;
    if (govde) basliklar["Content-Type"] = "application/json";

    return fetch(API + yol, {
      method: yontem,
      cache: "no-store",
      headers: basliklar,
      body: govde ? JSON.stringify(govde) : undefined
    }).then(function (yanit) {
      if (ek.ham && yanit.ok) return yanit.text();
      return yanit
        .json()
        .catch(function () {
          return {};
        })
        .then(function (veri) {
          if (!yanit.ok) {
            var hata = new Error(ghHata(yanit.status, veri));
            hata.durum = yanit.status;
            throw hata;
          }
          return veri;
        });
    });
  }

  /* --- Kasa: anahtarı panel şifresiyle şifrele (PBKDF2 + AES-GCM) --- */

  function b64(bayt) {
    var s = "";
    var dizi = new Uint8Array(bayt);
    for (var i = 0; i < dizi.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, dizi.subarray(i, i + 0x8000));
    }
    return btoa(s);
  }

  function b64Coz(metin) {
    var s = atob(metin);
    var dizi = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) dizi[i] = s.charCodeAt(i);
    return dizi;
  }

  function sifreAnahtari(sifre, tuz) {
    var enc = new TextEncoder();
    return crypto.subtle
      .importKey("raw", enc.encode(sifre), "PBKDF2", false, ["deriveKey"])
      .then(function (ham) {
        return crypto.subtle.deriveKey(
          { name: "PBKDF2", salt: tuz, iterations: 310000, hash: "SHA-256" },
          ham,
          { name: "AES-GCM", length: 256 },
          false,
          ["encrypt", "decrypt"]
        );
      });
  }

  function kasaOku() {
    try {
      var k = JSON.parse(localStorage.getItem(KASA_ANAHTARI) || "null");
      return k && k.veri ? k : null;
    } catch (e) {
      return null;
    }
  }

  function kasaYaz(sifre, jeton, ayar) {
    var tuz = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return sifreAnahtari(sifre, tuz)
      .then(function (anahtar) {
        return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, anahtar, new TextEncoder().encode(jeton));
      })
      .then(function (sifreli) {
        localStorage.setItem(
          KASA_ANAHTARI,
          JSON.stringify({
            tuz: b64(tuz),
            iv: b64(iv),
            veri: b64(sifreli),
            sahip: ayar.sahip,
            depo: ayar.depo,
            dal: ayar.dal || ""
          })
        );
      });
  }

  function kasaAc(sifre) {
    var k = kasaOku();
    if (!k) return Promise.reject(new Error("Bu cihazda kayıtlı bağlantı yok."));
    return sifreAnahtari(sifre, b64Coz(k.tuz))
      .then(function (anahtar) {
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64Coz(k.iv) }, anahtar, b64Coz(k.veri));
      })
      .then(
        function (acik) {
          return { jeton: new TextDecoder().decode(acik), sahip: k.sahip, depo: k.depo, dal: k.dal };
        },
        function () {
          throw new Error("Şifre yanlış.");
        }
      );
  }

  function oturumSakla() {
    /* Sekme açık kaldığı sürece sayfa yenilense de tekrar şifre sorma. */
    try {
      sessionStorage.setItem(
        OTURUM_ANAHTARI,
        JSON.stringify({ jeton: gh.jeton, sahip: gh.sahip, depo: gh.depo, dal: gh.dal })
      );
    } catch (e) {}
  }

  function oturumAl() {
    try {
      return JSON.parse(sessionStorage.getItem(OTURUM_ANAHTARI) || "null");
    } catch (e) {
      return null;
    }
  }

  function oturumSil() {
    try {
      sessionStorage.removeItem(OTURUM_ANAHTARI);
    } catch (e) {}
  }

  /* --- İçerik dönüşümleri --- */

  function contentJsUret(veri) {
    return (
      "/* ============================================================\n" +
      "   SİTE İÇERİĞİ\n" +
      "   ------------------------------------------------------------\n" +
      "   Bu dosya yönetim panelinden otomatik yazılır; elle düzenlemen\n" +
      "   gerekmez. Aynı içerik data/content.json dosyasında da durur.\n" +
      "   ============================================================ */\n\n" +
      "window.ICERIK = " + JSON.stringify(veri, null, 2) + ";\n"
    );
  }

  function contentJsCoz(metin) {
    var bas = metin.indexOf("{");
    var son = metin.lastIndexOf("}");
    if (bas < 0 || son < bas) throw new Error("content.js okunamadı.");
    return JSON.parse(metin.slice(bas, son + 1));
  }

  function ghDosyaOku(yol) {
    return ghIstek(
      "GET",
      depoYolu("/contents/" + yol.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(gh.dal)),
      null,
      { accept: "application/vnd.github.raw+json", ham: true }
    );
  }

  var GitHub = {
    baglan: function (jeton, ayar) {
      gh.jeton = jeton;
      gh.sahip = ayar.sahip;
      gh.depo = ayar.depo;
      gh.dal = ayar.dal || "";
      return ghIstek("GET", depoYolu()).then(function (bilgi) {
        if (!gh.dal) gh.dal = bilgi.default_branch || "main";
        if (bilgi.permissions && bilgi.permissions.push === false) {
          throw new Error("Bu GitHub hesabının depoya yazma yetkisi yok.");
        }
        return bilgi;
      });
    },

    yukle: function () {
      return ghDosyaOku("data/content.json")
        .then(function (metin) {
          return JSON.parse(metin);
        })
        .catch(function (hata) {
          if (hata.durum !== 404) throw hata;
          return ghDosyaOku("js/content.js").then(contentJsCoz);
        });
    },

    kaydet: function (veri) {
      var metin = JSON.stringify(veri);
      var agac = [
        { path: "data/content.json", mode: "100644", type: "blob", content: JSON.stringify(veri, null, 2) + "\n" },
        { path: "js/content.js", mode: "100644", type: "blob", content: contentJsUret(veri) }
      ];
      Object.keys(gh.bekleyenBloblar).forEach(function (yol) {
        /* Yüklenip sonra içerikten çıkarılan dosyaları depoya ekleme. */
        if (metin.indexOf(JSON.stringify(yol).slice(1, -1)) >= 0) {
          agac.push({ path: yol, mode: "100644", type: "blob", sha: gh.bekleyenBloblar[yol] });
        }
      });

      var refYolu = depoYolu("/git/ref/heads/" + gh.dal.split("/").map(encodeURIComponent).join("/"));
      var refsYolu = depoYolu("/git/refs/heads/" + gh.dal.split("/").map(encodeURIComponent).join("/"));
      var dosyaSayisi = agac.length - 2;

      function dene(kalan) {
        var ustSha;
        return ghIstek("GET", refYolu)
          .then(function (ref) {
            ustSha = ref.object.sha;
            return ghIstek("GET", depoYolu("/git/commits/" + ustSha));
          })
          .then(function (ust) {
            return ghIstek("POST", depoYolu("/git/trees"), { base_tree: ust.tree.sha, tree: agac });
          })
          .then(function (yeniAgac) {
            return ghIstek("POST", depoYolu("/git/commits"), {
              message:
                "Panelden içerik güncellendi" + (dosyaSayisi ? " (+" + dosyaSayisi + " dosya)" : ""),
              tree: yeniAgac.sha,
              parents: [ustSha]
            });
          })
          .then(function (commit) {
            return ghIstek("PATCH", refsYolu, { sha: commit.sha }).then(function () {
              return commit.sha;
            });
          })
          .catch(function (hata) {
            /* Aynı anda başka bir commit geldiyse bir kez daha dene. */
            if (kalan > 0 && (hata.durum === 422 || hata.durum === 409)) return bekle(800).then(function () {
              return dene(kalan - 1);
            });
            throw hata;
          });
      }

      return dene(2).then(function (sha) {
        gh.bekleyenBloblar = {};
        yayinIzle(sha);
        return { mesaj: "GitHub'a kaydedildi. Site 1–2 dakika içinde güncellenir." };
      });
    },

    dosyaGonder: function (dosya, ilerleme, hedefYol) {
      return dosyaBase64(dosya, function (oran) {
        ilerleme(oran * 0.25);
      }).then(function (veri64) {
        return new Promise(function (coz, reddet) {
          var istek = new XMLHttpRequest();
          istek.open("POST", API + depoYolu("/git/blobs"), true);
          istek.setRequestHeader("Authorization", "Bearer " + gh.jeton);
          istek.setRequestHeader("Accept", "application/vnd.github+json");
          istek.setRequestHeader("X-GitHub-Api-Version", "2022-11-28");
          istek.setRequestHeader("Content-Type", "application/json");
          istek.upload.addEventListener("progress", function (olay) {
            if (olay.lengthComputable) ilerleme(0.25 + (olay.loaded / olay.total) * 0.75);
          });
          istek.addEventListener("load", function () {
            var yanit = {};
            try {
              yanit = JSON.parse(istek.responseText || "{}");
            } catch (e) {}
            if (istek.status !== 201) {
              reddet(new Error(ghHata(istek.status, yanit)));
              return;
            }
            gh.bekleyenBloblar[hedefYol] = yanit.sha;
            coz({ yol: hedefYol });
          });
          istek.addEventListener("error", function () {
            reddet(new Error("GitHub'a bağlanılamadı. İnternet bağlantını kontrol et."));
          });
          istek.send(JSON.stringify({ content: veri64, encoding: "base64" }));
        });
      });
    },

    sifreDegistir: function (mevcut, yeni) {
      return kasaAc(mevcut).then(function (acik) {
        return kasaYaz(yeni, acik.jeton, { sahip: gh.sahip, depo: gh.depo, dal: gh.dal });
      });
    }
  };

  function dosyaBase64(dosya, ilerleme) {
    return new Promise(function (coz, reddet) {
      var okuyucu = new FileReader();
      okuyucu.onprogress = function (olay) {
        if (olay.lengthComputable) ilerleme(olay.loaded / olay.total);
      };
      okuyucu.onload = function () {
        var s = String(okuyucu.result);
        coz(s.slice(s.indexOf(",") + 1));
      };
      okuyucu.onerror = function () {
        reddet(new Error("Dosya okunamadı."));
      };
      okuyucu.readAsDataURL(dosya);
    });
  }

  /* Kayıttan sonra yayını izle. Site GitHub Actions ile yayınlanıyorsa o işi,
     klasik Pages derlemesiyle yayınlanıyorsa onu takip eder. İzin yoksa sessizce
     birkaç dakika sonra genel bir mesaj bırakır. */
  var yayinZamanlayici = null;
  function yayinIzle(sha) {
    window.clearTimeout(yayinZamanlayici);
    var baslangic = Date.now();

    function bitti(ok, mesaj) {
      durumYaz(mesaj, ok ? "ok" : "err");
      if (ok) {
        window.setTimeout(function () {
          if (!kirli) durumYaz("");
        }, 5000);
      }
    }

    function actionsKontrol() {
      return ghIstek("GET", depoYolu("/actions/runs?head_sha=" + encodeURIComponent(sha) + "&per_page=10")).then(function (v) {
        var isler = (v && v.workflow_runs) || [];
        if (!isler.length) return null;
        if (isler.some(function (r) { return r.status === "completed" && r.conclusion === "success"; })) return "built";
        if (isler.every(function (r) { return r.status === "completed"; })) return "errored";
        return "building";
      });
    }

    function pagesKontrol() {
      return ghIstek("GET", depoYolu("/pages/builds/latest")).then(function (insa) {
        if (insa.commit !== sha) return null;
        return insa.status === "built" ? "built" : insa.status === "errored" ? "errored" : "building";
      });
    }

    function kontrol() {
      actionsKontrol()
        .catch(function () {
          return null;
        })
        .then(function (d) {
          return d || pagesKontrol().catch(function () {
            return null;
          });
        })
        .then(function (durum) {
          if (durum === "built") return bitti(true, "Yayında ✓ Site güncellendi.");
          if (durum === "errored")
            return bitti(false, "Kaydedildi ama yayın hata verdi. GitHub'da deponun Actions sekmesine bak.");
          if (Date.now() - baslangic > 6 * 60 * 1000) {
            if (!kirli) bitti(true, "Kaydedildi. Site birkaç dakika içinde güncellenir.");
            return;
          }
          if (!kirli) durumYaz("Kaydedildi · yayına hazırlanıyor…", "ok");
          yayinZamanlayici = window.setTimeout(kontrol, 8000);
        });
    }

    yayinZamanlayici = window.setTimeout(kontrol, 6000);
  }

  /* Arka ucu seç */
  function Arka() {
    return MOD === "sunucu" ? Sunucu : GitHub;
  }

  /* ------------------------------------------------------------
     Giriş ekranı
     ------------------------------------------------------------ */

  function panelGoster() {
    girisVar = true;
    $("#login").hidden = true;
    $("#panel").hidden = false;
    gokyuzu.durdur();
    baglantiKartiCiz();
    $("#side-mode").innerHTML =
      MOD === "sunucu"
        ? "<b>Yerel sunucu</b><br>Bu bilgisayardan yayında"
        : "<b>GitHub</b><br>" + kacis(gh.sahip + "/" + gh.depo);
    var hedef = (location.hash || "").slice(1);
    sekmeAc($('.pane[data-pane="' + hedef + '"]') ? hedef : "genel", false);
  }

  function panelGizle() {
    girisVar = false;
    $("#panel").hidden = true;
    $("#login").hidden = false;
    gokyuzu.baslat();
    $("#sifre").value = "";
    girisEkraniKur();
  }

  function girisEkraniKur() {
    var not = $("#login-note");
    var rozet = $("#mode-badge");
    var dugme = $("#login-submit");
    var tahmin = depoTahmin();

    $("#login-error").textContent = "";
    dugme.disabled = false;
    rozet.hidden = false;

    if (MOD === "sunucu") {
      rozet.textContent = "YEREL SUNUCU";
      not.textContent = "Devam etmek için şifreni gir.";
      $("#alan-sifre").hidden = false;
      $("#gh-kurulum").hidden = true;
      $("#gh-sifirla").hidden = true;
      dugme.textContent = "Giriş yap";
      $("#sifre").focus();
      return;
    }

    rozet.textContent = "GITHUB";
    if (!window.crypto || !crypto.subtle) {
      not.textContent = "Bu tarayıcı güvenli şifrelemeyi desteklemiyor. Paneli https:// adresinden aç.";
      dugme.disabled = true;
      return;
    }

    var kasa = kasaOku();
    if (kasa) {
      not.textContent = "Bu cihaz " + kasa.sahip + "/" + kasa.depo + " deposuna bağlı. Şifreni gir.";
      $("#alan-sifre").hidden = false;
      $("#gh-kurulum").hidden = true;
      $("#gh-sifirla").hidden = false;
      dugme.textContent = "Giriş yap";
      $("#sifre").focus();
    } else {
      not.textContent =
        "Bu cihazda ilk giriş. Değişikliklerin sitene yazılabilmesi için bir kez GitHub anahtarını ekle.";
      $("#alan-sifre").hidden = true;
      $("#gh-kurulum").hidden = false;
      $("#gh-sifirla").hidden = true;
      $("#gh-sahip").value = $("#gh-sahip").value || tahmin.sahip;
      $("#gh-depo").value = $("#gh-depo").value || tahmin.depo;
      $("#howto-repo").textContent = tahmin.depo || "sitenin deposu";
      if (!tahmin.sahip) $("#gh-depo-detay").open = true;
      dugme.textContent = "Bağlan ve gir";
      $("#gh-token").focus();
    }
  }

  $("#gh-sifirla").addEventListener("click", function () {
    if (!window.confirm("Bu cihazdaki kayıtlı GitHub bağlantısı silinecek. Yeni anahtarla bağlanacaksın. Devam edilsin mi?")) return;
    localStorage.removeItem(KASA_ANAHTARI);
    oturumSil();
    girisEkraniKur();
  });

  $("#login-form").addEventListener("submit", function (olay) {
    olay.preventDefault();

    var hata = $("#login-error");
    var dugme = $("#login-submit");
    var eskiMetin = dugme.textContent;
    hata.textContent = "";

    var is;

    if (MOD === "sunucu") {
      var sifre = $("#sifre").value;
      if (!sifre) {
        hata.textContent = "Şifreni yaz.";
        return;
      }
      is = Sunucu.giris(sifre);
    } else if (kasaOku()) {
      var gs = $("#sifre").value;
      if (!gs) {
        hata.textContent = "Şifreni yaz.";
        return;
      }
      is = kasaAc(gs).then(function (acik) {
        return GitHub.baglan(acik.jeton, acik);
      });
    } else {
      var jeton = $("#gh-token").value.trim();
      var yeniSifre = $("#gh-sifre-yeni").value;
      var ayar = {
        sahip: $("#gh-sahip").value.trim(),
        depo: $("#gh-depo").value.trim(),
        dal: $("#gh-dal").value.trim()
      };
      if (!jeton) {
        hata.textContent = "GitHub erişim anahtarını yapıştır.";
        return;
      }
      if (!/^(github_pat_|ghp_|gho_|ghu_)/.test(jeton)) {
        hata.textContent = "Bu bir GitHub anahtarına benzemiyor (github_pat_… ile başlamalı).";
        return;
      }
      if (yeniSifre.length < 6) {
        hata.textContent = "Panel şifresi en az 6 karakter olmalı.";
        return;
      }
      if (!ayar.sahip || !ayar.depo) {
        $("#gh-depo-detay").open = true;
        hata.textContent = "Kullanıcı ve depo adını yaz.";
        return;
      }
      is = GitHub.baglan(jeton, ayar).then(function () {
        return kasaYaz(yeniSifre, jeton, { sahip: gh.sahip, depo: gh.depo, dal: ayar.dal });
      });
    }

    dugme.disabled = true;
    dugme.textContent = "Kontrol ediliyor…";

    is.then(function () {
      if (MOD === "github") oturumSakla();
      return icerikYukle();
    })
      .then(panelGoster)
      .catch(function (h) {
        hata.textContent = (h && h.message) || "Giriş yapılamadı.";
        var kart = $("#login-form");
        kart.classList.remove("shake");
        void kart.offsetWidth;
        kart.classList.add("shake");
      })
      .then(function () {
        dugme.disabled = false;
        dugme.textContent = eskiMetin;
        $("#gh-token").value = "";
        $("#gh-sifre-yeni").value = "";
        $("#sifre").value = "";
      });
  });

  $("#cikis").addEventListener("click", function () {
    if ((kirli || bekleyenYukleme) && !window.confirm("Kaydedilmemiş değişiklikler kaybolacak. Çıkılsın mı?")) {
      return;
    }
    var is = MOD === "sunucu" ? Sunucu.cikis() : Promise.resolve();
    oturumSil();
    gh.jeton = "";
    is.then(function () {
      kirli = false;
      panelGizle();
    });
  });

  /* ------------------------------------------------------------
     İçerik
     ------------------------------------------------------------ */

  function hepsiniCiz() {
    genelCiz();
    dersleriCiz();
    galeriyiCiz();
    burclariCiz();
    metinleriCiz();
    ayarlariCiz();
  }

  function icerikYukle() {
    return Arka()
      .yukle()
      .catch(function (hata) {
        /* Son çare: sayfaya gömülü content.js. */
        if (window.ICERIK) return JSON.parse(JSON.stringify(window.ICERIK));
        throw hata;
      })
      .then(function (veri) {
        icerikHazirla(veri);
        hepsiniCiz();
        kirli = false;
        durumYaz("");
      });
  }

  function kaydet() {
    var dugme = $("#kaydet");
    if (dugme.disabled) return;

    if (bekleyenYukleme) {
      durumYaz("Yükleme bitmeden kaydedilemez. Biraz bekle.", "err");
      return;
    }

    dugme.disabled = true;
    durumYaz(MOD === "github" ? "GitHub'a kaydediliyor…" : "Kaydediliyor…");

    ayarlardanOku();

    Arka()
      .kaydet(icerik)
      .then(function (sonuc) {
        kirli = false;
        durumYaz(sonuc.mesaj, "ok");
        if (MOD === "sunucu") {
          window.setTimeout(function () {
            if (!kirli) durumYaz("");
          }, 2600);
        }
      })
      .catch(function (hata) {
        durumYaz((hata && hata.message) || "Kaydedilemedi.", "err");
        if (hata && hata.durum === 401) {
          window.setTimeout(function () {
            alert("Oturumun düştü. Lütfen tekrar giriş yap; değişikliklerin bu sekmede duruyor.");
          }, 50);
        }
      })
      .then(function () {
        dugme.disabled = false;
      });
  }

  $("#kaydet").addEventListener("click", kaydet);

  document.addEventListener("keydown", function (olay) {
    if ((olay.ctrlKey || olay.metaKey) && (olay.key === "s" || olay.key === "S") && girisVar) {
      olay.preventDefault();
      kaydet();
    }
  });

  window.addEventListener("beforeunload", function (olay) {
    if (!kirli && !bekleyenYukleme) return;
    olay.preventDefault();
    olay.returnValue = "";
  });

  /* ------------------------------------------------------------
     Sekmeler (yan menü, alt çubuk ve kısayollar ortak)
     ------------------------------------------------------------ */

  function sekmeAc(ad, kaydirma) {
    var pane = $('.pane[data-pane="' + ad + '"]');
    if (!pane) return;
    $$("[data-tab]").forEach(function (d) {
      d.classList.toggle("is-active", d.getAttribute("data-tab") === ad && !d.classList.contains("text-btn"));
    });
    $$(".pane").forEach(function (p) {
      p.classList.toggle("is-active", p === pane);
    });
    $("#bolum-ust").textContent = pane.getAttribute("data-ust") || "Panel";
    $("#bolum-baslik").textContent = pane.getAttribute("data-baslik") || "";
    try {
      history.replaceState(null, "", "#" + ad);
    } catch (e) {}
    if (kaydirma !== false) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.addEventListener("click", function (olay) {
    var d = olay.target.closest("[data-tab]");
    if (d && !d.classList.contains("pane")) sekmeAc(d.getAttribute("data-tab"));
  });

  /* ------------------------------------------------------------
     Bildirimler
     ------------------------------------------------------------ */

  function bildir(mesaj, tur) {
    var kap = $("#toasts");
    var ayni = Array.prototype.filter.call(kap.children, function (t) {
      return t.textContent === mesaj && !t.classList.contains("out");
    });
    if (ayni.length) return;
    var el = document.createElement("div");
    el.className = "toast" + (tur ? " " + tur : "");
    el.setAttribute("role", tur === "err" ? "alert" : "status");
    el.textContent = mesaj;
    kap.appendChild(el);
    while (kap.children.length > 3) kap.removeChild(kap.firstChild);
    window.setTimeout(function () {
      el.classList.add("out");
      window.setTimeout(function () {
        el.remove();
      }, 320);
    }, tur === "err" ? 6500 : 3600);
  }

  /* ------------------------------------------------------------
     Simgeler
     ------------------------------------------------------------ */

  function ikon(yol, ek) {
    return '<svg viewBox="0 0 20 20" aria-hidden="true"' + (ek || "") + ">" + yol + "</svg>";
  }

  var CIZGI = ' fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
  var IKON_YUKARI = ikon('<path d="M10 14V5m0 0L6 9m4-4 4 4"' + CIZGI + "/>");
  var IKON_SIL = ikon('<path d="M4 6h12M8 6V4.5h4V6M6.5 6l.6 9.5h5.8L13.5 6"' + CIZGI + "/>");
  var IKON_YUKARI_OK = ikon('<path d="M10 15V5m0 0L6 9m4-4 4 4"' + CIZGI + "/>");
  var IKON_ASAGI = ikon('<path d="M10 5v10m0 0 4-4m-4 4-4-4"' + CIZGI + "/>");
  var IKON_KOPYALA = ikon(
    '<rect x="7" y="7" width="9" height="9" rx="1.6"' + CIZGI + '/><path d="M13 4.6V4a1.4 1.4 0 0 0-1.4-1.4H5.4A1.4 1.4 0 0 0 4 4v6.2a1.4 1.4 0 0 0 1.4 1.4h.6"' + CIZGI + "/>"
  );
  var IKON_OK = ikon('<path d="m5 8 5 5 5-5"' + CIZGI + "/>", ' class="item-chev"');

  /* ------------------------------------------------------------
     Medya kutusu
     ------------------------------------------------------------ */

  function medyaBlogu(koleksiyon, indeks, alan, deger, tur) {
    var yol = onizlemeYolu(deger);
    var onizleme = "";
    if (deger) {
      onizleme =
        tur === "video" || videoMu(deger)
          ? '<video src="' + kacis(yol) + '" muted playsinline preload="metadata" controls></video>'
          : '<img src="' + kacis(yol) + '" alt="" loading="lazy">';
    }

    return (
      '<div class="media" data-media="' + alan + '" data-drop="' + alan + '" data-koleksiyon="' + koleksiyon +
      '" data-indeks="' + indeks + '" data-tur="' + tur + '">' +
      '<div class="media-wrap">' +
      '<div class="media-preview' + (deger ? "" : " is-empty") + (tur === "video" ? " is-video" : "") + '">' +
      onizleme + "</div>" +
      "</div>" +
      '<div class="media-actions">' +
      '<button class="btn btn-line" type="button" data-yukle="' + alan + '" data-koleksiyon="' +
      koleksiyon + '" data-indeks="' + indeks + '" data-tur="' + tur + '">' +
      IKON_YUKARI + (deger ? " Değiştir" : tur === "video" ? " Video yükle" : " Görsel yükle") + "</button>" +
      (deger
        ? '<button class="btn btn-quiet" type="button" data-temizle="' + alan + '" data-koleksiyon="' +
          koleksiyon + '" data-indeks="' + indeks + '" title="Dosyayı kaldır" aria-label="Dosyayı kaldır">' +
          IKON_SIL + "</button>"
        : "") +
      "</div>" +
      '<div class="upload-progress" hidden><span></span></div>' +
      '<input class="file-path" type="text" value="' + kacis(deger) + '" ' +
      'data-f="' + alan + '" data-koleksiyon="' + koleksiyon + '" data-indeks="' + indeks + '" data-yol="1" ' +
      'spellcheck="false" autocapitalize="off" aria-label="Dosya yolu ya da bağlantı" ' +
      'placeholder="' + (tur === "video" ? "ya da .mp4 bağlantısı yapıştır" : "ya da görsel bağlantısı yapıştır") + '">' +
      '<input type="file" hidden data-dosya="' + alan + '" data-koleksiyon="' + koleksiyon +
      '" data-indeks="' + indeks + '" data-tur="' + tur + '" accept="' +
      (tur === "video"
        ? "video/mp4,video/webm,video/ogg,video/quicktime"
        : "image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml") +
      '">' +
      "</div>"
    );
  }

  /* Açık/kapalı durumunu kayıt nesnesine bağla; yeniden çizimde korunur. */
  var acikKayitlar = typeof WeakSet === "function" ? new WeakSet() : null;

  function acikMi(kayit) {
    return !!(acikKayitlar && acikKayitlar.has(kayit));
  }

  function acikAyarla(kayit, acik) {
    if (!acikKayitlar) return;
    if (acik) acikKayitlar.add(kayit);
    else acikKayitlar.delete(kayit);
  }

  function siraTuslari(koleksiyon, i, uzunluk, kopya) {
    return (
      '<div class="item-tools">' +
      '<button class="icon-btn opt" type="button" data-tasi="yukari" data-koleksiyon="' + koleksiyon +
      '" data-indeks="' + i + '" aria-label="Yukarı taşı" title="Yukarı taşı"' + (i === 0 ? " disabled" : "") + ">" +
      IKON_YUKARI_OK + "</button>" +
      '<button class="icon-btn opt" type="button" data-tasi="asagi" data-koleksiyon="' + koleksiyon +
      '" data-indeks="' + i + '" aria-label="Aşağı taşı" title="Aşağı taşı"' + (i === uzunluk - 1 ? " disabled" : "") +
      ">" + IKON_ASAGI + "</button>" +
      (kopya
        ? '<button class="icon-btn opt" type="button" data-kopyala="' + koleksiyon + '" data-indeks="' + i +
          '" aria-label="Kopyala" title="Kopyala">' + IKON_KOPYALA + "</button>"
        : "") +
      '<button class="icon-btn danger" type="button" data-sil="' + koleksiyon + '" data-indeks="' + i +
      '" aria-label="Sil" title="Sil">' + IKON_SIL + "</button>" +
      "</div>"
    );
  }

  /* ------------------------------------------------------------
     Dersler
     ------------------------------------------------------------ */

  var dersArama = "";
  var dersDurum = "hepsi";

  function dersDurumu(ders) {
    if (ders.yakinda) return { sinif: "yakinda", ad: "Yakında" };
    if (!ders.youtube && !ders.src) return { sinif: "eksik", ad: "Video yok" };
    return { sinif: "yayinda", ad: "Yayında" };
  }

  function dersKaynak(ders) {
    if (ders.youtube) return "YouTube";
    if (ders.src) return "Video dosyası";
    return "";
  }

  function dersMeta(ders, i) {
    var durum = dersDurumu(ders);
    var kaynak = dersKaynak(ders);
    return (
      '<span class="item-no">' + String(i + 1).padStart(2, "0") + "</span>" +
      '<span class="chip ' + durum.sinif + '">' + durum.ad + "</span>" +
      (ders.kategori ? '<span class="chip plain">' + kacis(ders.kategori) + "</span>" : "") +
      (ders.sure ? "<span>" + kacis(ders.sure) + "</span>" : "") +
      (kaynak ? "<span>· " + kaynak + "</span>" : "")
    );
  }

  function dersleriCiz() {
    var kap = $("#ders-listesi");

    if (!icerik.videolar.length) {
      kap.innerHTML = '<p class="empty-note">Henüz ders yok. “Yeni ders” ile başla.</p>';
      sayaclariGuncelle();
      return;
    }

    kap.innerHTML = icerik.videolar
      .map(function (ders, i) {
        var acik = acikMi(ders);

        return (
          '<article class="item' + (acik ? " is-open" : "") + '" data-ders="' + i + '">' +
          '<div class="item-summary">' +
          '<button class="item-toggle" type="button" data-ac="videolar" data-indeks="' + i + '" aria-expanded="' + acik + '">' +
          '<span class="item-thumb">' +
          (ders.kapak ? '<img src="' + kacis(onizlemeYolu(ders.kapak)) + '" alt="" loading="lazy">' : "") +
          "</span>" +
          '<span class="item-text">' +
          '<strong data-baslik-onizleme="' + i + '">' + kacis(ders.baslik || "Adsız ders") + "</strong>" +
          '<span class="item-meta" data-meta="' + i + '">' + dersMeta(ders, i) + "</span></span>" +
          IKON_OK +
          "</button>" +
          siraTuslari("videolar", i, icerik.videolar.length, true) +
          "</div>" +

          (acik
            ? '<div class="item-body">' +
              '<div class="field"><span>Kapak görseli</span>' + medyaBlogu("videolar", i, "kapak", ders.kapak || "", "gorsel") + "</div>" +

              '<div class="fields">' +
              '<label class="field wide"><span>Ders adı</span><input type="text" data-koleksiyon="videolar" ' +
              'data-indeks="' + i + '" data-f="baslik" value="' + kacis(ders.baslik) + '"></label>' +

              '<label class="field wide"><span>Açıklama</span><textarea rows="3" data-koleksiyon="videolar" data-indeks="' +
              i + '" data-f="aciklama">' + kacis(ders.aciklama) + "</textarea></label>" +

              '<label class="field"><span>Konu</span><input type="text" list="kategori-listesi" ' +
              'data-koleksiyon="videolar" data-indeks="' + i + '" data-f="kategori" value="' +
              kacis(ders.kategori) + '"></label>' +

              '<label class="field"><span>Süre</span><input type="text" data-koleksiyon="videolar" data-indeks="' +
              i + '" data-f="sure" value="' + kacis(ders.sure) + '" placeholder="12 dk"></label>' +

              '<label class="field wide"><span>YouTube bağlantısı</span><input type="url" inputmode="url" data-koleksiyon="videolar" ' +
              'data-indeks="' + i + '" data-f="youtube" value="' + kacis(ders.youtube) +
              '" placeholder="https://youtu.be/..."></label>' +

              '<div class="field wide"><span>ya da video dosyası</span>' +
              medyaBlogu("videolar", i, "src", ders.src || "", "video") +
              '<p class="field-hint">YouTube bağlantısı varsa dosya gerekmez. İkisi de varsa YouTube kullanılır.</p>' +
              "</div>" +

              '<label class="switch wide"><input type="checkbox" data-koleksiyon="videolar" data-indeks="' + i +
              '" data-f="yakinda"' + (ders.yakinda ? " checked" : "") + "><i></i> Henüz yayında değil (sitede “Yakında” görünür)</label>" +
              "</div>" +
              "</div>"
            : "") +
          "</article>"
        );
      })
      .join("");

    kategorilerListesi();
    dersSuz();
    sayaclariGuncelle();
  }

  function ozetTazele(i) {
    var ders = icerik.videolar[i];
    var meta = $('[data-meta="' + i + '"]');
    if (ders && meta) meta.innerHTML = dersMeta(ders, i);
    var kapak = $('#ders-listesi .item[data-ders="' + i + '"] .item-thumb');
    if (ders && kapak) kapak.innerHTML = ders.kapak ? '<img src="' + kacis(onizlemeYolu(ders.kapak)) + '" alt="">' : "";
  }

  function dersSuz() {
    var aranan = dersArama.toLocaleLowerCase("tr");
    var gorunen = 0;
    $$("#ders-listesi .item").forEach(function (el) {
      var ders = icerik.videolar[Number(el.getAttribute("data-ders"))];
      if (!ders) return;
      var metin = [ders.baslik, ders.aciklama, ders.kategori].join(" ").toLocaleLowerCase("tr");
      var durum = dersDurumu(ders).sinif;
      var uygun =
        (!aranan || metin.indexOf(aranan) >= 0) &&
        (dersDurum === "hepsi" || (dersDurum === "yayinda" ? durum === "yayinda" : durum !== "yayinda"));
      el.hidden = !uygun;
      if (uygun) gorunen++;
    });
    var eski = $("#ders-listesi .no-match");
    if (eski) eski.remove();
    if (!gorunen && icerik.videolar.length) {
      var p = document.createElement("p");
      p.className = "no-match";
      p.textContent = "Bu aramaya uyan ders yok.";
      $("#ders-listesi").appendChild(p);
    }
  }

  $("#ders-ara").addEventListener("input", function () {
    dersArama = this.value.trim();
    dersSuz();
  });

  $$("#ders-filtre button").forEach(function (d) {
    d.addEventListener("click", function () {
      dersDurum = d.getAttribute("data-durum");
      $$("#ders-filtre button").forEach(function (x) {
        x.classList.toggle("is-active", x === d);
      });
      dersSuz();
    });
  });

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

  function yeniDers() {
    var ders = {
      id: "ders-" + Date.now().toString(36),
      baslik: "Yeni ders",
      aciklama: "",
      kategori: "Temeller",
      sure: "",
      kapak: "assets/gorseller/kapak-1.svg",
      youtube: "",
      src: "",
      yakinda: true
    };
    icerik.videolar.push(ders);
    acikAyarla(ders, true);
    dersArama = "";
    $("#ders-ara").value = "";
    dersDurum = "hepsi";
    $$("#ders-filtre button").forEach(function (x) {
      x.classList.toggle("is-active", x.getAttribute("data-durum") === "hepsi");
    });
    sekmeAc("dersler", false);
    dersleriCiz();
    kirliIsaretle();

    var son = $("#ders-listesi .item:last-of-type");
    if (son) {
      son.scrollIntoView({ behavior: "smooth", block: "start" });
      var girdi = son.querySelector("input[data-f='baslik']");
      if (girdi) {
        girdi.focus({ preventScroll: true });
        girdi.select();
      }
    }
  }

  $("#ders-ekle").addEventListener("click", yeniDers);

  /* ------------------------------------------------------------
     Galeri
     ------------------------------------------------------------ */

  function galeriyiCiz() {
    var kap = $("#galeri-listesi");

    if (!icerik.galeri.length) {
      kap.innerHTML =
        '<p class="empty-note">Henüz görsel yok. “Görsel ekle” ile seç ya da görselleri buraya sürükle.</p>';
      sayaclariGuncelle();
      return;
    }

    kap.innerHTML = icerik.galeri
      .map(function (gorsel, i) {
        return (
          '<article class="g-card">' +
          medyaBlogu("galeri", i, "src", gorsel.src || "", "gorsel") +
          '<div class="g-head"><span class="item-no">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<div class="g-tools">' +
          '<button class="icon-btn" type="button" data-tasi="yukari" data-koleksiyon="galeri" data-indeks="' + i +
          '" aria-label="Öne al" title="Öne al"' + (i === 0 ? " disabled" : "") + ">" + IKON_YUKARI_OK + "</button>" +
          '<button class="icon-btn" type="button" data-tasi="asagi" data-koleksiyon="galeri" data-indeks="' + i +
          '" aria-label="Geri al" title="Geri al"' + (i === icerik.galeri.length - 1 ? " disabled" : "") + ">" +
          IKON_ASAGI + "</button>" +
          '<button class="icon-btn danger" type="button" data-sil="galeri" data-indeks="' + i +
          '" aria-label="Sil" title="Sil">' + IKON_SIL + "</button>" +
          "</div></div>" +
          '<div class="g-fields">' +
          '<label class="field"><span>Başlık</span><input type="text" data-koleksiyon="galeri" ' +
          'data-indeks="' + i + '" data-f="baslik" value="' + kacis(gorsel.baslik) + '"></label>' +
          '<label class="field"><span>Kısa not</span><input type="text" data-koleksiyon="galeri" ' +
          'data-indeks="' + i + '" data-f="aciklama" value="' + kacis(gorsel.aciklama) + '"></label>' +
          '<label class="field"><span>Alt metin (görme engelliler için)</span>' +
          '<input type="text" data-koleksiyon="galeri" data-indeks="' + i + '" data-f="alt" value="' +
          kacis(gorsel.alt) + '"></label>' +
          "</div></article>"
        );
      })
      .join("");

    sayaclariGuncelle();
  }

  $("#gorsel-ekle").addEventListener("click", function () {
    $("#gorsel-coklu").click();
  });

  $("#gorsel-coklu").addEventListener("change", function () {
    var dosyalar = Array.prototype.slice.call(this.files || []);
    this.value = "";
    galeriyeDosyaEkle(dosyalar);
  });

  function galeriyeDosyaEkle(dosyalar) {
    dosyalar = dosyalar.filter(function (d) {
      return /^image\//.test(d.type);
    });
    if (!dosyalar.length) return;

    var ilk = icerik.galeri.length;
    dosyalar.forEach(function (dosya) {
      icerik.galeri.push({
        src: "",
        alt: "",
        baslik: dosya.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
        aciklama: "",
        genislik: 1200,
        yukseklik: 800
      });
    });
    sekmeAc("galeri", false);
    galeriyiCiz();
    kirliIsaretle();

    dosyalar.forEach(function (dosya, n) {
      dosyaIsle(dosya, "galeri", ilk + n, "src", "gorsel");
    });
  }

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
        var acik = acikMi(burc);
        return (
          '<article class="item' + (acik ? " is-open" : "") + '">' +
          '<div class="item-summary">' +
          '<button class="item-toggle" type="button" data-ac="burclar" data-indeks="' + i + '" aria-expanded="' + acik + '">' +
          '<span class="item-thumb glyph">' + kacis((burc.sembol || "✦") + "\uFE0E") + "</span>" +
          '<span class="item-text"><strong>' + kacis(burc.ad) + "</strong>" +
          '<span class="item-meta"><span>' + kacis(burc.tarih) + "</span>" +
          '<span class="chip plain">' + kacis(burc.element) + "</span>" +
          (burc.yonetici ? "<span>· " + kacis(burc.yonetici) + "</span>" : "") +
          "</span></span>" +
          IKON_OK +
          "</button></div>" +

          (acik
            ? '<div class="item-body single"><div class="fields">' +
              '<label class="field"><span>Ad</span><input type="text" data-koleksiyon="burclar" data-indeks="' +
              i + '" data-f="ad" value="' + kacis(burc.ad) + '"></label>' +

              '<label class="field"><span>Görünen tarih aralığı</span><input type="text" data-koleksiyon="burclar" ' +
              'data-indeks="' + i + '" data-f="tarih" value="' + kacis(burc.tarih) + '"></label>' +

              '<label class="field"><span>Başlangıç (AA-GG)</span><input type="text" inputmode="numeric" data-koleksiyon="burclar" ' +
              'data-indeks="' + i + '" data-f="baslangic" value="' + kacis(burc.baslangic) + '" placeholder="03-21"></label>' +

              '<label class="field"><span>Bitiş (AA-GG)</span><input type="text" inputmode="numeric" data-koleksiyon="burclar" ' +
              'data-indeks="' + i + '" data-f="bitis" value="' + kacis(burc.bitis) + '" placeholder="04-19"></label>' +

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
              "</div></div>"
            : "") +
          "</article>"
        );
      })
      .join("");
  }

  /* Liste ögesini aç/kapat */
  document.addEventListener("click", function (olay) {
    var d = olay.target.closest("[data-ac]");
    if (!d) return;
    var k = d.getAttribute("data-ac");
    var kayit = icerik[k] && icerik[k][Number(d.getAttribute("data-indeks"))];
    if (!kayit) return;
    acikAyarla(kayit, !acikMi(kayit));
    yeniden(k);
  });

  function yeniden(koleksiyon) {
    if (koleksiyon === "videolar") dersleriCiz();
    else if (koleksiyon === "galeri") galeriyiCiz();
    else if (koleksiyon === "burclar") burclariCiz();
    genelCiz();
  }

  /* ------------------------------------------------------------
     Metinler
     ------------------------------------------------------------ */

  var METIN_GRUPLARI = [
    {
      baslik: "Duyuru",
      alanlar: [
        { alan: "duyuru", etiket: "Üst duyuru şeridi", ipucu: "Boş bırakırsan şerit görünmez. Örnek: Yeni dönem kayıtları açıldı.", tur: "tek" }
      ]
    },
    {
      baslik: "Ana sayfa girişi",
      alanlar: [
        { alan: "ustBaslik", etiket: "Üst başlık", tur: "tek" },
        { alan: "baslik", etiket: "Ana başlık (düz)", tur: "tek" },
        { alan: "baslikVurgu", etiket: "Ana başlık (italik alt satır)", tur: "tek" },
        { alan: "giris", etiket: "Giriş paragrafı", tur: "cok" }
      ]
    },
    {
      baslik: "Hakkında",
      alanlar: [
        { alan: "hakkimdaBaslik", etiket: "Başlık", tur: "tek" },
        { alan: "hakkimdaMetin", etiket: "Metin", ipucu: "Paragrafları boş satırla ayır.", tur: "cok" }
      ]
    },
    {
      baslik: "İletişim",
      alanlar: [
        { alan: "iletisimBaslik", etiket: "Başlık", tur: "tek" },
        { alan: "iletisimMetin", etiket: "Metin", tur: "tek" }
      ]
    }
  ];

  function metinleriCiz() {
    var m = metinler();

    $("#metin-listesi").innerHTML = METIN_GRUPLARI.map(function (grup) {
      return (
        '<div class="card text-group"><h3>' + kacis(grup.baslik) + '</h3><div class="fields">' +
        grup.alanlar
          .map(function (alan) {
            var deger = m[alan.alan] || "";
            var girdi =
              alan.tur === "cok"
                ? '<textarea data-metin="' + alan.alan + '" rows="6">' + kacis(deger) + "</textarea>"
                : '<input type="text" data-metin="' + alan.alan + '" value="' + kacis(deger) + '">';
            return (
              '<label class="field wide"><span>' + kacis(alan.etiket) + "</span>" + girdi +
              (alan.ipucu ? '<span class="field-hint">' + kacis(alan.ipucu) + "</span>" : "") +
              "</label>"
            );
          })
          .join("") +
        "</div></div>"
      );
    }).join("");
  }

  /* ------------------------------------------------------------
     Genel bakış ve sayaçlar
     ------------------------------------------------------------ */

  function sayaclariGuncelle() {
    if (!icerik) return;
    var say = { dersler: icerik.videolar.length, galeri: icerik.galeri.length, burclar: icerik.burclar.length };
    $$("[data-sayac]").forEach(function (el) {
      var n = say[el.getAttribute("data-sayac")];
      el.textContent = n ? String(n) : "";
    });
  }

  var IKON_DERS = '<svg aria-hidden="true"><use href="#i-dersler"/></svg>';

  function genelCiz() {
    if (!icerik) return;
    var dersler = icerik.videolar;
    var yayinda = dersler.filter(function (d) {
      return dersDurumu(d).sinif === "yayinda";
    }).length;
    var eksik = dersler.filter(function (d) {
      return !d.yakinda && !d.youtube && !d.src;
    }).length;

    var saat = new Date().getHours();
    $("#karsilama").textContent =
      saat < 6 ? "İyi geceler." : saat < 12 ? "Günaydın." : saat < 18 ? "İyi günler." : "İyi akşamlar.";

    $("#istatistik").innerHTML =
      '<button class="stat" type="button" data-tab="dersler">' + IKON_DERS + "<b>" + dersler.length + "</b><span>ders</span></button>" +
      '<button class="stat" type="button" data-tab="dersler"><svg aria-hidden="true"><use href="#i-kaydet"/></svg><b>' + yayinda +
      "</b><span>yayında</span></button>" +
      '<button class="stat" type="button" data-tab="dersler"><svg aria-hidden="true"><use href="#i-burclar"/></svg><b>' +
      (dersler.length - yayinda) + "</b><span>yakında" + (eksik ? " · " + eksik + " videosuz" : "") + "</span></button>" +
      '<button class="stat" type="button" data-tab="galeri"><svg aria-hidden="true"><use href="#i-galeri"/></svg><b>' +
      icerik.galeri.length + "</b><span>görsel</span></button>";

    $("#ders-ozet").innerHTML = dersler.length
      ? dersler
          .slice(0, 6)
          .map(function (d, i) {
            var durum = dersDurumu(d);
            return (
              '<li><button type="button" data-ozet-ders="' + i + '">' +
              (d.kapak ? '<img src="' + kacis(onizlemeYolu(d.kapak)) + '" alt="" loading="lazy">' : "<img alt=\"\">") +
              '<span class="t">' + kacis(d.baslik || "Adsız ders") + "</span>" +
              '<span class="chip ' + durum.sinif + '">' + durum.ad + "</span></button></li>"
            );
          })
          .join("")
      : '<li class="field-hint">Henüz ders yok.</li>';

    var son = icerik.galeri.slice(-6).reverse();
    $("#galeri-ozet").innerHTML = son.length
      ? son
          .map(function (g) {
            return (
              '<button type="button" data-tab="galeri" title="' + kacis(g.baslik) + '">' +
              (g.src ? '<img src="' + kacis(onizlemeYolu(g.src)) + '" alt="" loading="lazy">' : "") +
              "</button>"
            );
          })
          .join("")
      : '<p class="field-hint">Henüz görsel yok.</p>';
  }

  document.addEventListener("click", function (olay) {
    var d = olay.target.closest("[data-ozet-ders]");
    if (d) {
      var ders = icerik.videolar[Number(d.getAttribute("data-ozet-ders"))];
      if (ders) acikAyarla(ders, true);
      sekmeAc("dersler", false);
      dersleriCiz();
      var el = $('#ders-listesi .item[data-ders="' + d.getAttribute("data-ozet-ders") + '"]');
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    var h = olay.target.closest("[data-hizli]");
    if (h) {
      if (h.getAttribute("data-hizli") === "ders") yeniDers();
      else $("#gorsel-coklu").click();
    }
  });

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

  ["#ayar-eposta", "#ayar-instagram", "#ayar-youtube"].forEach(function (secici) {
    $(secici).addEventListener("input", kirliIsaretle);
  });

  function baglantiKartiCiz() {
    var bilgi = $("#baglanti-bilgi");
    var eylem = $("#baglanti-eylem");

    if (MOD === "sunucu") {
      bilgi.innerHTML =
        "Panel bu bilgisayardaki <b>Node sunucusuna</b> bağlı. Kaydettiğin her şey <code>data/content.json</code> dosyasına yazılır.";
      eylem.hidden = true;
      $("#sifre-aciklama").textContent = "Sunucunun giriş şifresi.";
    } else {
      bilgi.innerHTML =
        "Panel <b>" + kacis(gh.sahip + "/" + gh.depo) + "</b> deposunun <b>" + kacis(gh.dal) +
        "</b> dalına bağlı. Her kayıt depoya tek bir commit olarak gider; GitHub Pages siteyi 1–2 dakikada yeniler.";
      $("#depo-link").href = "https://github.com/" + encodeURIComponent(gh.sahip) + "/" + encodeURIComponent(gh.depo);
      eylem.hidden = false;
      $("#sifre-aciklama").textContent =
        "Bu cihazdaki panel şifresi. GitHub anahtarın bu şifreyle şifreli saklanır; GitHub hesabının şifresi değişmez.";
    }
  }

  $("#cihazdan-sil").addEventListener("click", function () {
    if (!window.confirm("Bu cihazdaki GitHub anahtarı silinecek ve çıkış yapılacak. Tekrar girmek için anahtarı yeniden yapıştırman gerekecek. Devam edilsin mi?")) {
      return;
    }
    localStorage.removeItem(KASA_ANAHTARI);
    oturumSil();
    gh.jeton = "";
    kirli = false;
    panelGizle();
  });

  $("#sifre-form").addEventListener("submit", function (olay) {
    olay.preventDefault();

    var not = $("#sifre-not");
    var mevcut = $("#sifre-mevcut").value;
    var yeni = $("#sifre-yeni").value;

    not.className = "form-note";
    not.style.color = "";

    if (yeni.length < 6) {
      not.style.color = "var(--danger)";
      not.textContent = "Yeni şifre en az 6 karakter olmalı.";
      return;
    }

    not.textContent = "Güncelleniyor…";

    Arka()
      .sifreDegistir(mevcut, yeni)
      .then(function () {
        not.className = "form-note ok";
        not.textContent = "Şifre güncellendi.";
        $("#sifre-form").reset();
      })
      .catch(function (hata) {
        not.style.color = "var(--danger)";
        not.textContent = (hata && hata.message) || "Şifre değiştirilemedi.";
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
      kayit[alanAdi] = alan.hasAttribute("data-yol") ? alan.value.trim() : alan.value;
    }

    if (koleksiyon === "videolar" && /^(youtube|kategori|sure|kapak|src)$/.test(alanAdi)) {
      ozetTazele(indeks);
    }

    if (alanAdi === "baslik" && koleksiyon === "videolar") {
      var onizleme = $("[data-baslik-onizleme='" + indeks + "']");
      if (onizleme) onizleme.textContent = alan.value || "Adsız ders";
    }

    kirliIsaretle();
  });

  document.addEventListener("change", function (olay) {
    var alan = olay.target;

    /* Yol/bağlantı elle değiştirildiyse yalnızca o medya kutusunu tazele. */
    if (alan.hasAttribute("data-yol")) {
      var mk = alan.getAttribute("data-koleksiyon");
      var mi = Number(alan.getAttribute("data-indeks"));
      var mf = alan.getAttribute("data-f");
      var kutu = alan.closest(".media");
      var mkayit = icerik[mk] && icerik[mk][mi];
      if (kutu && mkayit) {
        kutu.outerHTML = medyaBlogu(mk, mi, mf, mkayit[mf] || "", kutu.getAttribute("data-tur"));
      }
      if (mk === "videolar") ozetTazele(mi);
      genelCiz();
      return;
    }

    if (alan.type !== "checkbox" || !alan.hasAttribute("data-koleksiyon")) return;

    var koleksiyon = alan.getAttribute("data-koleksiyon");
    var indeks = Number(alan.getAttribute("data-indeks"));
    var kayit = icerik[koleksiyon] && icerik[koleksiyon][indeks];
    if (kayit) kayit[alan.getAttribute("data-f")] = alan.checked;
    kirliIsaretle();
    yeniden(koleksiyon);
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
        yeniden(k);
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
        yeniden(ks);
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
        yeniden(kt);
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
     Dosya yükleme (seçerek ya da sürükleyerek)
     ------------------------------------------------------------ */

  var SINIR = {
    sunucu: { gorsel: 30, video: 800 },
    github: { gorsel: 20, video: 95 }
  };

  var TR_HARF = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u" };

  function guvenliAd(ad) {
    var uzanti = (ad.match(/\.([a-z0-9]{1,5})$/i) || ["", "bin"])[1].toLowerCase();
    var govde = ad
      .replace(/\.[^.]+$/, "")
      .replace(/[çğıİöşüÇĞÖŞÜ]/g, function (h) {
        return TR_HARF[h] || h;
      })
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "dosya";
    var ek = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    return "assets/uploads/" + govde + "-" + ek + "." + uzanti;
  }

  function sureYaz(saniye) {
    if (!isFinite(saniye) || saniye <= 0) return "";
    return Math.max(1, Math.round(saniye / 60)) + " dk";
  }

  function medyaKutusuBul(koleksiyon, indeks, alan) {
    return $(
      '.media[data-koleksiyon="' + koleksiyon + '"][data-indeks="' + indeks + '"][data-media="' + alan + '"]'
    );
  }

  function dosyaIsle(dosya, koleksiyon, indeks, alan, tur) {
    var kayit = icerik[koleksiyon] && icerik[koleksiyon][indeks];
    if (!kayit || !dosya) return;

    var videoDosyasi = /^video\//.test(dosya.type);
    var gorselDosyasi = /^image\//.test(dosya.type);

    if (tur === "video" && !videoDosyasi) {
      durumYaz("Bu alana bir video dosyası (MP4/WebM) seçmelisin.", "err");
      return;
    }
    if (tur === "gorsel" && !gorselDosyasi) {
      durumYaz("Bu alana bir görsel dosyası seçmelisin.", "err");
      return;
    }

    var sinirMb = SINIR[MOD][videoDosyasi ? "video" : "gorsel"];
    if (dosya.size > sinirMb * 1024 * 1024) {
      durumYaz(
        dosya.name + " çok büyük (" + Math.round(dosya.size / 1048576) + " MB). Sınır " + sinirMb + " MB." +
          (MOD === "github" && videoDosyasi ? " Uzun videoları YouTube'a yükleyip bağlantısını ekle." : ""),
        "err"
      );
      return;
    }

    var hedefYol = guvenliAd(dosya.name);
    var yerelUrl = URL.createObjectURL(dosya);

    function cubukGuncelle(oran) {
      var kutu = medyaKutusuBul(koleksiyon, indeks, alan);
      if (!kutu) return;
      var cubuk = kutu.querySelector(".upload-progress");
      cubuk.hidden = false;
      cubuk.querySelector("span").style.width = Math.round(oran * 100) + "%";
    }

    bekleyenYukleme++;
    cubukGuncelle(0.02);
    durumYaz("Yükleniyor: " + dosya.name);

    Arka()
      .dosyaGonder(dosya, cubukGuncelle, hedefYol)
      .then(function (sonuc) {
        var yol = sonuc.yol || hedefYol;
        yerelOnizleme[yol] = yerelUrl;
        kayit[alan] = yol;

        if (videoDosyasi && alan === "src") {
          kayit.yakinda = false;
          /* Süre boşsa videodan oku. */
          if (!kayit.sure) {
            var v = document.createElement("video");
            v.preload = "metadata";
            v.onloadedmetadata = function () {
              var s = sureYaz(v.duration);
              if (s && !kayit.sure) {
                kayit.sure = s;
                yeniden(koleksiyon);
              }
            };
            v.src = yerelUrl;
          }
        }

        if (gorselDosyasi && koleksiyon === "galeri") {
          var olcek = new Image();
          olcek.onload = function () {
            if (olcek.naturalWidth) {
              kayit.genislik = olcek.naturalWidth;
              kayit.yukseklik = olcek.naturalHeight;
            }
          };
          olcek.src = yerelUrl;
        }

        kirliIsaretle();
        durumYaz(
          "Yüklendi: " + dosya.name + (MOD === "github" ? " · yayına çıkması için Kaydet'e bas." : " · Kaydet'e basmayı unutma."),
          "ok"
        );
      })
      .catch(function (hata) {
        URL.revokeObjectURL(yerelUrl);
        durumYaz((hata && hata.message) || "Yükleme başarısız.", "err");
      })
      .then(function () {
        bekleyenYukleme--;
        yeniden(koleksiyon);
      });
  }

  document.addEventListener("change", function (olay) {
    var girdi = olay.target;
    if (girdi.type !== "file" || !girdi.hasAttribute("data-dosya")) return;

    var dosya = girdi.files && girdi.files[0];
    girdi.value = "";
    if (!dosya) return;

    dosyaIsle(
      dosya,
      girdi.getAttribute("data-koleksiyon"),
      Number(girdi.getAttribute("data-indeks")),
      girdi.getAttribute("data-dosya"),
      girdi.getAttribute("data-tur")
    );
  });

  /* Sürükle-bırak: bir medya kutusuna ya da galeri listesine. */
  function surukleDosyaVar(olay) {
    var t = olay.dataTransfer && olay.dataTransfer.types;
    return t && Array.prototype.indexOf.call(t, "Files") >= 0;
  }

  document.addEventListener("dragover", function (olay) {
    if (!surukleDosyaVar(olay)) return;
    var hedef = olay.target.closest && (olay.target.closest("[data-drop]") || olay.target.closest("#galeri-listesi"));
    $$(".is-drop").forEach(function (el) {
      if (el !== hedef) el.classList.remove("is-drop");
    });
    if (!hedef) return;
    olay.preventDefault();
    hedef.classList.add("is-drop");
  });

  document.addEventListener("dragleave", function (olay) {
    var el = olay.target.closest && olay.target.closest(".is-drop");
    if (el && !el.contains(olay.relatedTarget)) el.classList.remove("is-drop");
  });

  document.addEventListener("drop", function (olay) {
    if (!surukleDosyaVar(olay)) return;
    $$(".is-drop").forEach(function (el) {
      el.classList.remove("is-drop");
    });

    var kutu = olay.target.closest && olay.target.closest("[data-drop]");
    var galeri = olay.target.closest && olay.target.closest("#galeri-listesi");
    if (!kutu && !galeri) return;
    olay.preventDefault();

    var dosyalar = Array.prototype.slice.call(olay.dataTransfer.files || []);
    if (!dosyalar.length) return;

    if (kutu) {
      dosyaIsle(
        dosyalar[0],
        kutu.getAttribute("data-koleksiyon"),
        Number(kutu.getAttribute("data-indeks")),
        kutu.getAttribute("data-drop"),
        kutu.getAttribute("data-tur")
      );
    } else {
      galeriyeDosyaEkle(dosyalar);
    }
  });

  /* Sayfanın kendisine bırakılan dosya tarayıcıda açılmasın. */
  window.addEventListener("dragover", function (olay) {
    if (surukleDosyaVar(olay)) olay.preventDefault();
  });
  window.addEventListener("drop", function (olay) {
    if (surukleDosyaVar(olay)) olay.preventDefault();
  });

  /* ------------------------------------------------------------
     Görsel süs: gökyüzü, burç çarkı, şifre göster
     ------------------------------------------------------------ */

  var gokyuzu = (function () {
    var tuval = $("#gokyuzu");
    var ctx = tuval && tuval.getContext ? tuval.getContext("2d") : null;
    var yildizlar = [];
    var kare = 0;
    var calisiyor = false;
    var azHareket = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function boyutla() {
      if (!ctx) return;
      var oran = Math.min(window.devicePixelRatio || 1, 2);
      var w = window.innerWidth;
      var h = window.innerHeight;
      tuval.width = Math.round(w * oran);
      tuval.height = Math.round(h * oran);
      ctx.setTransform(oran, 0, 0, oran, 0, 0);
      var adet = Math.round((w * h) / 5200);
      yildizlar = [];
      for (var i = 0; i < adet; i++) {
        yildizlar.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() < 0.08 ? 1.3 + Math.random() * 0.8 : 0.35 + Math.random() * 0.8,
          f: Math.random() * Math.PI * 2,
          h: 0.4 + Math.random() * 1.4,
          a: 0.25 + Math.random() * 0.6
        });
      }
      ciz(0);
    }

    function ciz(t) {
      var w = window.innerWidth;
      var h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < yildizlar.length; i++) {
        var y = yildizlar[i];
        var parlak = y.a * (0.65 + 0.35 * Math.sin(t * 0.001 * y.h + y.f));
        ctx.globalAlpha = parlak;
        ctx.fillStyle = y.r > 1.2 ? "#EBD4A2" : "#F2E9D8";
        ctx.beginPath();
        ctx.arc(y.x, y.y, y.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function dongu(t) {
      if (!calisiyor) return;
      ciz(t);
      kare = window.requestAnimationFrame(dongu);
    }

    if (ctx) {
      boyutla();
      window.addEventListener("resize", boyutla);
    }

    return {
      baslat: function () {
        if (!ctx) return;
        tuval.hidden = false;
        if (calisiyor || azHareket) return;
        calisiyor = true;
        kare = window.requestAnimationFrame(dongu);
      },
      durdur: function () {
        calisiyor = false;
        window.cancelAnimationFrame(kare);
        if (ctx) ciz(0);
      }
    };
  })();

  (function burcCarki() {
    var NS = "http://www.w3.org/2000/svg";
    var isaretler = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
    var kollar = $("#wheel-spokes");
    var semboller = $("#wheel-glyphs");
    var acilar = $("#wheel-aspects");
    if (!kollar) return;
    for (var i = 0; i < 12; i++) {
      var a = (i * 30 - 90) * (Math.PI / 180);
      var c = document.createElementNS(NS, "line");
      c.setAttribute("x1", 200 + Math.cos(a) * 158);
      c.setAttribute("y1", 200 + Math.sin(a) * 158);
      c.setAttribute("x2", 200 + Math.cos(a) * 190);
      c.setAttribute("y2", 200 + Math.sin(a) * 190);
      kollar.appendChild(c);
      var ic = document.createElementNS(NS, "line");
      ic.setAttribute("x1", 200 + Math.cos(a) * 40);
      ic.setAttribute("y1", 200 + Math.sin(a) * 40);
      ic.setAttribute("x2", 200 + Math.cos(a) * 96);
      ic.setAttribute("y2", 200 + Math.sin(a) * 96);
      kollar.appendChild(ic);
      var ao = a + (15 * Math.PI) / 180;
      var t = document.createElementNS(NS, "text");
      t.setAttribute("x", (200 + Math.cos(ao) * 174).toFixed(1));
      t.setAttribute("y", (200 + Math.sin(ao) * 174).toFixed(1));
      t.textContent = isaretler[i] + "\uFE0E";
      semboller.appendChild(t);
    }
    /* Birkaç "açı" çizgisi — sembolik bir harita görüntüsü */
    var noktalar = [18, 77, 131, 196, 242, 305, 338].map(function (d) {
      var r = (d - 90) * (Math.PI / 180);
      return [200 + Math.cos(r) * 130, 200 + Math.sin(r) * 130];
    });
    [[0, 3], [1, 4], [2, 5], [3, 6], [0, 4], [1, 5]].forEach(function (cift) {
      var l = document.createElementNS(NS, "line");
      l.setAttribute("x1", noktalar[cift[0]][0]);
      l.setAttribute("y1", noktalar[cift[0]][1]);
      l.setAttribute("x2", noktalar[cift[1]][0]);
      l.setAttribute("y2", noktalar[cift[1]][1]);
      acilar.appendChild(l);
    });
    noktalar.forEach(function (n) {
      var d = document.createElementNS(NS, "circle");
      d.setAttribute("cx", n[0]);
      d.setAttribute("cy", n[1]);
      d.setAttribute("r", 3);
      d.setAttribute("fill", "currentColor");
      d.setAttribute("stroke", "none");
      d.setAttribute("opacity", ".7");
      acilar.appendChild(d);
    });
  })();

  document.addEventListener("click", function (olay) {
    var d = olay.target.closest("[data-goz]");
    if (!d) return;
    var girdi = document.getElementById(d.getAttribute("data-goz"));
    if (!girdi) return;
    var goster = girdi.type === "password";
    girdi.type = goster ? "text" : "password";
    d.classList.toggle("is-on", goster);
    d.setAttribute("aria-label", goster ? "Gizle" : "Göster");
    girdi.focus();
  });

  gokyuzu.baslat();

  /* ------------------------------------------------------------
     Açılış: hangi kipte olduğumuzu bul
     ------------------------------------------------------------ */

  function kipBul() {
    if (location.protocol === "file:" || /\.github\.io$/i.test(location.hostname)) {
      /* GitHub Pages'te yerel sunucu olamaz; boşuna sorgu yapma. */
      return Promise.resolve({ kip: "github" });
    }

    var zamanAsimi = new Promise(function (coz) {
      window.setTimeout(function () {
        coz(null);
      }, 4000);
    });

    var sorgu = fetch("../api/oturum", { cache: "no-store", credentials: "same-origin" })
      .then(function (yanit) {
        if (!yanit.ok) return null;
        return yanit.json().then(function (v) {
          return v && typeof v.giris === "boolean" ? { kip: "sunucu", giris: v.giris } : null;
        });
      })
      .catch(function () {
        return null;
      });

    return Promise.race([sorgu, zamanAsimi]).then(function (s) {
      return s || { kip: "github" };
    });
  }

  kipBul()
    .then(function (sonuc) {
      MOD = sonuc.kip;

      if (MOD === "sunucu" && sonuc.giris) {
        return icerikYukle().then(panelGoster);
      }

      if (MOD === "github") {
        var o = oturumAl();
        if (o && o.jeton) {
          return GitHub.baglan(o.jeton, o)
            .then(icerikYukle)
            .then(panelGoster)
            .catch(function () {
              oturumSil();
            });
        }
      }
    })
    .catch(function (hata) {
      $("#login-error").textContent = (hata && hata.message) || "Panel açılamadı.";
    })
    .then(function () {
      if (!girisVar) girisEkraniKur();
    });
})();
