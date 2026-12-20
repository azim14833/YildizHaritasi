/* ============================================================
   Yıldız Haritası · küçük sunucu
   ------------------------------------------------------------
   Statik siteyi sunar, /admin panelinden şifreli giriş yapılır,
   görsel/video yüklenir ve içerik data/content.json'a yazılır.

   Çalıştırma:  node server.js
   Şifre:       ilk açılışta üretilir, konsolda ve
                data/ilk-sifre.txt içinde görünür.
   Şifre değiştirme (sunucu kapalıyken):
                node server.js --sifre YENI_SIFRE
   ============================================================ */

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const KOK = __dirname;
const DATA = path.join(KOK, "data");
const AUTH_DOSYA = path.join(DATA, "auth.json");
const ICERIK_DOSYA = path.join(DATA, "content.json");
const YUKLEME_DIZIN = path.join(KOK, "assets", "uploads");

const PORT = Number(process.env.PORT || 4173);
const OTURUM_SURESI = 12 * 60 * 60 * 1000; // 12 saat
const MAKS_GORSEL = 30 * 1024 * 1024; // 30 MB
const MAKS_VIDEO = 800 * 1024 * 1024; // 800 MB

const GORSEL_UZANTI = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".svg"];
const VIDEO_UZANTI = [".mp4", ".webm", ".ogv", ".mov", ".m4v"];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ogv": "video/ogg",
  ".mov": "video/quicktime",
  ".m4v": "video/mp4",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8"
};

/* ------------------------------------------------------------
   Klasörler ve şifre
   ------------------------------------------------------------ */

fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(YUKLEME_DIZIN, { recursive: true });

/* Yarım kalan yüklemeleri temizle. */
try {
  fs.readdirSync(YUKLEME_DIZIN)
    .filter((ad) => ad.endsWith(".part"))
    .forEach((ad) => {
      try {
        fs.unlinkSync(path.join(YUKLEME_DIZIN, ad));
      } catch (e) {
        /* yoksa sorun değil */
      }
    });
} catch (e) {
  /* dizin yoksa sorun değil */
}

function sifreHash(sifre) {
  const tuz = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(sifre, tuz, 64).toString("hex");
  return { tuz, hash };
}

function sifreDogrula(sifre, kayit) {
  if (!kayit || !kayit.tuz || !kayit.hash) return false;
  const dene = crypto.scryptSync(sifre, kayit.tuz, 64);
  const gercek = Buffer.from(kayit.hash, "hex");
  if (dene.length !== gercek.length) return false;
  return crypto.timingSafeEqual(dene, gercek);
}

function authOku() {
  try {
    return JSON.parse(fs.readFileSync(AUTH_DOSYA, "utf8"));
  } catch (hata) {
    return null;
  }
}

function authYaz(kayit) {
  fs.writeFileSync(AUTH_DOSYA, JSON.stringify(kayit, null, 2), "utf8");
}

function authHazirla() {
  const kayit = authOku();
  if (kayit && kayit.hash) return kayit;

  const sifre =
    process.env.ADMIN_PASSWORD ||
    crypto.randomBytes(9).toString("base64url");

  const yeni = { ...sifreHash(sifre), olusturma: new Date().toISOString() };
  authYaz(yeni);

  fs.writeFileSync(
    path.join(DATA, "ilk-sifre.txt"),
    "Yıldız Haritası yönetim şifresi: " + sifre + "\n\n" +
      "Bu dosyayı okuduktan sonra silebilirsin.\n" +
      "Şifreyi değiştirmek için: node server.js --sifre YENI_SIFRE\n",
    "utf8"
  );

  /* Gizli olmayan varsayılan bir şifre olmadığından emin ol. */
  if (!process.env.ADMIN_PASSWORD) {
    console.log("\n==============================================");
    console.log("  Yönetim şifresi: " + sifre);
    console.log("  Panel: http://localhost:" + PORT + "/admin/");
    console.log("  (data/ilk-sifre.txt dosyasında da yazılı)");
    console.log("==============================================\n");
  }

  return yeni;
}

/* Komut satırından şifre değiştirme */
const sifreArg = process.argv.indexOf("--sifre");
if (sifreArg > -1 && process.argv[sifreArg + 1]) {
  const yeni = process.argv[sifreArg + 1];
  if (yeni.length < 6) {
    console.error("Şifre en az 6 karakter olmalı.");
    process.exit(1);
  }
  authYaz({ ...sifreHash(yeni), olusturma: new Date().toISOString() });
  try {
    fs.unlinkSync(path.join(DATA, "ilk-sifre.txt"));
  } catch (hata) {
    /* yoksa sorun değil */
  }
  console.log("Şifre güncellendi.");
  process.exit(0);
}

let AUTH = authHazirla();

/* ------------------------------------------------------------
   Oturumlar
   ------------------------------------------------------------ */

const oturumlar = new Map();

function oturumOlustur() {
  const jeton = crypto.randomBytes(32).toString("hex");
  oturumlar.set(jeton, { bitis: Date.now() + OTURUM_SURESI });
  return jeton;
}

function oturumGecerli(jeton) {
  if (!jeton) return false;
  const kayit = oturumlar.get(jeton);
  if (!kayit) return false;
  if (kayit.bitis < Date.now()) {
    oturumlar.delete(jeton);
    return false;
  }
  return true;
}

setInterval(() => {
  const simdi = Date.now();
  for (const [jeton, kayit] of oturumlar) {
    if (kayit.bitis < simdi) oturumlar.delete(jeton);
  }
}, 10 * 60 * 1000).unref();

function cerezOku(istek) {
  const ham = istek.headers.cookie || "";
  const parcalar = {};
  ham.split(";").forEach((parca) => {
    const i = parca.indexOf("=");
    if (i < 0) return;
    parcalar[parca.slice(0, i).trim()] = decodeURIComponent(parca.slice(i + 1).trim());
  });
  return parcalar;
}

function oturumJetonu(istek) {
  return cerezOku(istek).yildiz_oturum || "";
}

function oturumCerezi(jeton, sil) {
  const temel = "Path=/; HttpOnly; SameSite=Strict";
  return sil
    ? "yildiz_oturum=; Max-Age=0; " + temel
    : "yildiz_oturum=" + jeton + "; Max-Age=" + Math.floor(OTURUM_SURESI / 1000) + "; " + temel;
}

/* ------------------------------------------------------------
   Giriş denemesi sınırı
   ------------------------------------------------------------ */

const denemeler = new Map();
const SINIR = 6;
const SINIR_PENCERE = 15 * 60 * 1000;

function denemeIzinVar(ip) {
  const kayit = denemeler.get(ip);
  if (!kayit) return true;
  if (Date.now() - kayit.baslangic > SINIR_PENCERE) {
    denemeler.delete(ip);
    return true;
  }
  return kayit.sayi < SINIR;
}

function denemeEkle(ip) {
  const kayit = denemeler.get(ip);
  if (!kayit || Date.now() - kayit.baslangic > SINIR_PENCERE) {
    denemeler.set(ip, { sayi: 1, baslangic: Date.now() });
  } else {
    kayit.sayi += 1;
  }
}

/* ------------------------------------------------------------
   Yardımcılar
   ------------------------------------------------------------ */

function json(yanit, kod, veri) {
  const govde = JSON.stringify(veri);
  yanit.writeHead(kod, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(govde)
  });
  yanit.end(govde);
}

function icerikOku() {
  try {
    return JSON.parse(fs.readFileSync(ICERIK_DOSYA, "utf8"));
  } catch (hata) {
    return { site: {}, videolar: [], galeri: [], burclar: [] };
  }
}

function icerikYaz(veri) {
  const gecici = ICERIK_DOSYA + ".tmp";
  fs.writeFileSync(gecici, JSON.stringify(veri, null, 2) + "\n", "utf8");
  fs.renameSync(gecici, ICERIK_DOSYA);

  /* GitHub Pages gibi sunucusuz yayınlar js/content.js dosyasını okur;
     onu da güncel tut ki depoya yüklenen site panelde yapılanı göstersin. */
  const jsDosya = path.join(KOK, "js", "content.js");
  const jsGecici = jsDosya + ".tmp";
  const govde =
    "/* ============================================================\n" +
    "   SİTE İÇERİĞİ\n" +
    "   ------------------------------------------------------------\n" +
    "   Bu dosya yönetim panelinden otomatik yazılır; elle düzenlemen\n" +
    "   gerekmez. Aynı içerik data/content.json dosyasında da durur.\n" +
    "   ============================================================ */\n\n" +
    "window.ICERIK = " + JSON.stringify(veri, null, 2) + ";\n";
  try {
    fs.writeFileSync(jsGecici, govde, "utf8");
    fs.renameSync(jsGecici, jsDosya);
  } catch (hata) {
    console.warn("  js/content.js güncellenemedi:", hata.message);
  }
}

function govdeOku(istek, sinir) {
  return new Promise((coz, reddet) => {
    const parcalar = [];
    let boyut = 0;

    istek.on("data", (parca) => {
      boyut += parca.length;
      if (boyut > sinir) {
        reddet(new Error("Dosya çok büyük."));
        istek.destroy();
        return;
      }
      parcalar.push(parca);
    });

    istek.on("end", () => coz(Buffer.concat(parcalar)));
    istek.on("error", reddet);
  });
}

function jsonGovde(istek, sinir) {
  return govdeOku(istek, sinir || 4 * 1024 * 1024).then((tampon) => {
    if (!tampon.length) return {};
    return JSON.parse(tampon.toString("utf8"));
  });
}

function guvenliYol(urlYolu) {
  let cozulen;
  try {
    cozulen = path.resolve(KOK, "." + decodeURIComponent(urlYolu.split("?")[0]));
  } catch (hata) {
    return null;
  }
  if (!cozulen.startsWith(KOK + path.sep) && cozulen !== KOK) return null;
  const goreli = path.relative(KOK, cozulen).replace(/\\/g, "/");
  if (goreli.startsWith("data/") || goreli.startsWith("node_modules/") || goreli.startsWith(".")) {
    return null;
  }

  /* Sunucu kodunu ve yapılandırmayı dışarıya verme. */
  if (goreli === "server.js" || goreli === "baslat.bat" || /^data(\/|$)/.test(goreli)) {
    return null;
  }

  /* Yalnızca web için anlamlı dosya türlerini sun. */
  const izinli = [
    ".html", ".css", ".js", ".json", ".svg", ".png", ".jpg", ".jpeg",
    ".webp", ".avif", ".gif", ".ico", ".mp4", ".webm", ".ogv", ".mov",
    ".m4v", ".woff2", ".txt"
  ];
  if (izinli.indexOf(path.extname(cozulen).toLowerCase()) === -1) return null;

  return cozulen;
}

function mimeBul(dosya) {
  return MIME[path.extname(dosya).toLowerCase()] || "application/octet-stream";
}

function yuklemeAdi(uzanti) {
  return Date.now().toString(36) + "-" + crypto.randomBytes(5).toString("hex") + uzanti;
}

function istemciIp(istek) {
  return (istek.socket.remoteAddress || "bilinmeyen").replace(/^::ffff:/, "");
}

/* ------------------------------------------------------------
   Statik dosya sunumu (video için range desteğiyle)
   ------------------------------------------------------------ */

function dosyaSun(istek, yanit, dosya, durumKodu) {
  let istatistik;
  try {
    istatistik = fs.statSync(dosya);
  } catch (hata) {
    yanit.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    yanit.end("Bulunamadı");
    return;
  }

  if (!istatistik.isFile()) {
    yanit.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    yanit.end("Bulunamadı");
    return;
  }

  const tip = mimeBul(dosya);
  const aralik = istek.headers.range;
  const onbellek = /\/assets\/uploads\//.test(dosya.replace(/\\/g, "/"))
    ? "public, max-age=31536000, immutable"
    : "no-cache";

  if (aralik) {
    const eslesme = /bytes=(\d*)-(\d*)/.exec(aralik);
    if (eslesme) {
      const bas = eslesme[1] ? parseInt(eslesme[1], 10) : 0;
      const son = eslesme[2]
        ? Math.min(parseInt(eslesme[2], 10), istatistik.size - 1)
        : istatistik.size - 1;

      if (bas >= istatistik.size || son >= istatistik.size || bas > son) {
        yanit.writeHead(416, { "Content-Range": "bytes */" + istatistik.size });
        yanit.end();
        return;
      }

      yanit.writeHead(206, {
        "Content-Type": tip,
        "Content-Length": son - bas + 1,
        "Content-Range": "bytes " + bas + "-" + son + "/" + istatistik.size,
        "Accept-Ranges": "bytes",
        "Cache-Control": onbellek
      });

      if (istek.method === "HEAD") {
        yanit.end();
        return;
      }

      fs.createReadStream(dosya, { start: bas, end: son }).pipe(yanit);
      return;
    }
  }

  yanit.writeHead(durumKodu || 200, {
    "Content-Type": tip,
    "Content-Length": istatistik.size,
    "Accept-Ranges": "bytes",
    "Cache-Control": onbellek
  });

  if (istek.method === "HEAD") {
    yanit.end();
    return;
  }

  fs.createReadStream(dosya).pipe(yanit);
}

/* ------------------------------------------------------------
   İstek yönlendirme
   ------------------------------------------------------------ */

const sunucu = http.createServer(async (istek, yanit) => {
  const adres = new URL(istek.url, "http://" + (istek.headers.host || "localhost"));
  const yol = adres.pathname;
  const ip = istemciIp(istek);

  try {
    /* ---- yönetim paneli ---- */
    if (yol === "/admin") {
      yanit.writeHead(302, { Location: "/admin/" });
      yanit.end();
      return;
    }

    if (yol === "/admin/") {
      dosyaSun(istek, yanit, path.join(KOK, "admin", "index.html"));
      return;
    }

    /* ---- içerik: statik content.js yerine canlı veri ---- */
    if (yol === "/js/content.js") {
      const icerik = icerikOku();
      const govde = "window.ICERIK = " + JSON.stringify(icerik) + ";\n";
      yanit.writeHead(200, {
        "Content-Type": MIME[".js"],
        "Cache-Control": "no-store",
        "Content-Length": Buffer.byteLength(govde)
      });
      yanit.end(govde);
      return;
    }

    /* ---- oturum durumu ---- */
    if (yol === "/api/oturum") {
      json(yanit, 200, { giris: oturumGecerli(oturumJetonu(istek)) });
      return;
    }

    /* ---- giriş ---- */
    if (yol === "/api/giris" && istek.method === "POST") {
      if (!denemeIzinVar(ip)) {
        json(yanit, 429, {
          hata: "Çok fazla deneme. 15 dakika sonra tekrar dene."
        });
        return;
      }

      let veri;
      try {
        veri = await jsonGovde(istek, 8 * 1024);
      } catch (hata) {
        json(yanit, 400, { hata: "İstek okunamadı." });
        return;
      }

      if (!veri.sifre || !sifreDogrula(String(veri.sifre), AUTH)) {
        denemeEkle(ip);
        json(yanit, 401, { hata: "Şifre yanlış." });
        return;
      }

      denemeler.delete(ip);
      const jeton = oturumOlustur();
      yanit.setHeader("Set-Cookie", oturumCerezi(jeton));
      json(yanit, 200, { tamam: true });
      return;
    }

    /* ---- çıkış ---- */
    if (yol === "/api/cikis" && istek.method === "POST") {
      oturumlar.delete(oturumJetonu(istek));
      yanit.setHeader("Set-Cookie", oturumCerezi("", true));
      json(yanit, 200, { tamam: true });
      return;
    }

    /* ---- şifre değiştirme ---- */
    if (yol === "/api/sifre" && istek.method === "POST") {
      if (!oturumGecerli(oturumJetonu(istek))) {
        json(yanit, 401, { hata: "Oturum gerekli." });
        return;
      }

      const veri = await jsonGovde(istek, 8 * 1024);
      if (!sifreDogrula(String(veri.mevcut || ""), AUTH)) {
        json(yanit, 403, { hata: "Mevcut şifre yanlış." });
        return;
      }
      const yeni = String(veri.yeni || "");
      if (yeni.length < 6) {
        json(yanit, 400, { hata: "Yeni şifre en az 6 karakter olmalı." });
        return;
      }

      AUTH = { ...sifreHash(yeni), olusturma: new Date().toISOString() };
      authYaz(AUTH);
      try {
        fs.unlinkSync(path.join(DATA, "ilk-sifre.txt"));
      } catch (hata) {
        /* dosya yoksa sorun değil */
      }
      json(yanit, 200, { tamam: true });
      return;
    }

    /* ---- içerik okuma / yazma ---- */
    if (yol === "/api/icerik") {
      if (istek.method === "GET") {
        json(yanit, 200, icerikOku());
        return;
      }

      if (istek.method === "PUT") {
        if (!oturumGecerli(oturumJetonu(istek))) {
          json(yanit, 401, { hata: "Oturum gerekli." });
          return;
        }

        let veri;
        try {
          veri = await jsonGovde(istek, 4 * 1024 * 1024);
        } catch (hata) {
          json(yanit, 400, { hata: "İçerik okunamadı." });
          return;
        }

        if (!veri || typeof veri !== "object" || Array.isArray(veri)) {
          json(yanit, 400, { hata: "Geçersiz içerik." });
          return;
        }

        if (!Array.isArray(veri.videolar)) veri.videolar = [];
        if (!Array.isArray(veri.galeri)) veri.galeri = [];
        if (!Array.isArray(veri.burclar)) veri.burclar = [];
        if (!veri.site || typeof veri.site !== "object") veri.site = {};

        icerikYaz(veri);
        json(yanit, 200, { tamam: true });
        return;
      }

      json(yanit, 405, { hata: "Desteklenmeyen yöntem." });
      return;
    }

    /* ---- dosya yükleme (ham gövde) ---- */
    if (yol === "/api/yukle" && istek.method === "POST") {
      if (!oturumGecerli(oturumJetonu(istek))) {
        json(yanit, 401, { hata: "Oturum gerekli." });
        return;
      }

      const istenen = String(adres.searchParams.get("ad") || "dosya");
      const uzanti = path.extname(istenen).toLowerCase();
      const gorselMi = GORSEL_UZANTI.indexOf(uzanti) > -1;
      const videoMu = VIDEO_UZANTI.indexOf(uzanti) > -1;

      if (!gorselMi && !videoMu) {
        json(yanit, 400, {
          hata: "Desteklenmeyen dosya türü. Görsel: JPG, PNG, WebP, GIF, AVIF, SVG. Video: MP4, WebM, MOV."
        });
        return;
      }

      const sinir = videoMu ? MAKS_VIDEO : MAKS_GORSEL;
      const bildirilen = Number(istek.headers["content-length"] || 0);
      if (bildirilen > sinir) {
        json(yanit, 413, { hata: videoMu ? "Video 800 MB'dan büyük olamaz." : "Görsel 30 MB'dan büyük olamaz." });
        return;
      }

      const ad = yuklemeAdi(uzanti);
      const hedefDosya = path.join(YUKLEME_DIZIN, ad);
      const geçiciDosya = hedefDosya + ".part";

      /* Dosyayı belleğe almadan doğrudan diske akıt. */
      const yazma = fs.createWriteStream(geçiciDosya);
      let boyut = 0;
      let asim = false;

      try {
        await new Promise((coz, reddet) => {
          istek.on("data", (parca) => {
            boyut += parca.length;
            if (boyut > sinir) {
              asim = true;
              istek.destroy();
              yazma.destroy();
              reddet(new Error("sinir"));
              return;
            }
            yazma.write(parca);
          });

          istek.on("end", () => {
            yazma.end(() => coz());
          });

          istek.on("error", () => {
            yazma.destroy();
            reddet(new Error("akis"));
          });

          yazma.on("error", () => reddet(new Error("yazma")));
        });
      } catch (hata) {
        try {
          fs.unlinkSync(geçiciDosya);
        } catch (e) {
          /* yoksa sorun değil */
        }
        if (!yanit.headersSent) {
          json(yanit, asim ? 413 : 400, {
            hata: asim ? "Dosya izin verilenden büyük." : "Yükleme tamamlanamadı."
          });
        }
        return;
      }

      if (!boyut) {
        try {
          fs.unlinkSync(geçiciDosya);
        } catch (e) {
          /* yoksa sorun değil */
        }
        json(yanit, 400, { hata: "Boş dosya." });
        return;
      }

      fs.renameSync(geçiciDosya, hedefDosya);

      json(yanit, 200, {
        yol: "assets/uploads/" + ad,
        ad: istenen,
        tur: videoMu ? "video" : "gorsel",
        boyut: boyut
      });
      return;
    }

    /* ---- yüklenen dosyayı sil ---- */
    if (yol === "/api/sil" && istek.method === "POST") {
      if (!oturumGecerli(oturumJetonu(istek))) {
        json(yanit, 401, { hata: "Oturum gerekli." });
        return;
      }

      const veri = await jsonGovde(istek, 8 * 1024);
      const hedef = String(veri.yol || "");
      if (!/^assets\/uploads\/[A-Za-z0-9._-]+$/.test(hedef)) {
        json(yanit, 400, { hata: "Geçersiz yol." });
        return;
      }

      try {
        fs.unlinkSync(path.join(KOK, hedef));
      } catch (hata) {
        /* zaten yoksa sorun değil */
      }
      json(yanit, 200, { tamam: true });
      return;
    }

    /* ---- statik dosyalar ---- */
    if (istek.method !== "GET" && istek.method !== "HEAD") {
      json(yanit, 405, { hata: "Desteklenmeyen yöntem." });
      return;
    }

    let dosya = guvenliYol(yol === "/" ? "/index.html" : yol);
    if (!dosya) {
      yanit.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      yanit.end("Erişim reddedildi.");
      return;
    }

    if (fs.existsSync(dosya) && fs.statSync(dosya).isDirectory()) {
      dosya = path.join(dosya, "index.html");
    }

    dosyaSun(istek, yanit, dosya);
  } catch (hata) {
    console.error("Sunucu hatası:", hata);
    if (!yanit.headersSent) {
      json(yanit, 500, { hata: "Sunucu hatası." });
    } else {
      yanit.end();
    }
  }
});

sunucu.listen(PORT, () => {
  console.log("");
  console.log("  Yıldız Haritası çalışıyor");
  console.log("  Site : http://localhost:" + PORT + "/");
  console.log("  Panel: http://localhost:" + PORT + "/admin/");
  console.log("");
});
