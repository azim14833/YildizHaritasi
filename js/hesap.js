/* ============================================================
   Yıldız Haritası · hesaplama araçları
   Doğum haritası · Gökyüzü & Ay evresi · Retro takvimi · Dönüşler
   Hesap motoru: js/astro.js
   ============================================================ */

(function () {
  "use strict";

  var A = window.Astro;
  var bolum = document.getElementById("hesapla");
  if (!A || !bolum) return;

  var $ = function (s, k) {
    return (k || document).querySelector(s);
  };
  var $$ = function (s, k) {
    return Array.prototype.slice.call((k || document).querySelectorAll(s));
  };

  function kacis(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (h) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[h];
    });
  }

  /* Sembolleri emoji yerine yazı karakteri olarak göster */
  function sem(s) {
    return s.length <= 2 && !/^[A-Z]/.test(s) ? s + "\uFE0E" : s;
  }

  /* ------------------------------------------------------------
     Yerler
     ------------------------------------------------------------ */

  var ILLER = [
    ["Adana", 37.0, 35.321], ["Adıyaman", 37.764, 38.277], ["Afyonkarahisar", 38.757, 30.538], ["Ağrı", 39.719, 43.051],
    ["Aksaray", 38.369, 34.037], ["Amasya", 40.653, 35.833], ["Ankara", 39.933, 32.86], ["Antalya", 36.897, 30.713],
    ["Ardahan", 41.11, 42.702], ["Artvin", 41.183, 41.818], ["Aydın", 37.848, 27.845], ["Balıkesir", 39.648, 27.882],
    ["Bartın", 41.636, 32.338], ["Batman", 37.881, 41.135], ["Bayburt", 40.255, 40.225], ["Bilecik", 40.142, 29.979],
    ["Bingöl", 38.885, 40.498], ["Bitlis", 38.401, 42.108], ["Bolu", 40.735, 31.606], ["Burdur", 37.72, 30.29],
    ["Bursa", 40.183, 29.067], ["Çanakkale", 40.155, 26.414], ["Çankırı", 40.601, 33.614], ["Çorum", 40.549, 34.953],
    ["Denizli", 37.777, 29.087], ["Diyarbakır", 37.914, 40.23], ["Düzce", 40.844, 31.156], ["Edirne", 41.677, 26.556],
    ["Elazığ", 38.675, 39.223], ["Erzincan", 39.75, 39.491], ["Erzurum", 39.905, 41.266], ["Eskişehir", 39.777, 30.521],
    ["Gaziantep", 37.066, 37.383], ["Giresun", 40.913, 38.39], ["Gümüşhane", 40.46, 39.481], ["Hakkari", 37.574, 43.741],
    ["Hatay (Antakya)", 36.202, 36.16], ["Iğdır", 39.92, 44.045], ["Isparta", 37.764, 30.556], ["İstanbul", 41.008, 28.978],
    ["İzmir", 38.423, 27.143], ["Kahramanmaraş", 37.585, 36.937], ["Karabük", 41.205, 32.627], ["Karaman", 37.181, 33.215],
    ["Kars", 40.602, 43.098], ["Kastamonu", 41.389, 33.783], ["Kayseri", 38.721, 35.487], ["Kırıkkale", 39.847, 33.515],
    ["Kırklareli", 41.735, 27.225], ["Kırşehir", 39.146, 34.161], ["Kilis", 36.716, 37.115], ["Kocaeli (İzmit)", 40.766, 29.917],
    ["Konya", 37.871, 32.485], ["Kütahya", 39.42, 29.983], ["Malatya", 38.355, 38.309], ["Manisa", 38.614, 27.429],
    ["Mardin", 37.313, 40.735], ["Mersin", 36.812, 34.641], ["Muğla", 37.215, 28.364], ["Muş", 38.743, 41.506],
    ["Nevşehir", 38.625, 34.712], ["Niğde", 37.966, 34.683], ["Ordu", 40.984, 37.879], ["Osmaniye", 37.074, 36.247],
    ["Rize", 41.025, 40.517], ["Sakarya (Adapazarı)", 40.776, 30.404], ["Samsun", 41.287, 36.33], ["Siirt", 37.933, 41.945],
    ["Sinop", 42.026, 35.155], ["Sivas", 39.748, 37.017], ["Şanlıurfa", 37.167, 38.796], ["Şırnak", 37.519, 42.454],
    ["Tekirdağ", 40.978, 27.511], ["Tokat", 40.314, 36.554], ["Trabzon", 41.003, 39.717], ["Tunceli", 39.108, 39.548],
    ["Uşak", 38.682, 29.408], ["Van", 38.501, 43.373], ["Yalova", 40.655, 29.277], ["Yozgat", 39.82, 34.808],
    ["Zonguldak", 41.456, 31.799]
  ];

  var DIS = [
    ["Lefkoşa", 35.185, 33.382, "Asia/Nicosia"], ["Bakü", 40.409, 49.867, "Asia/Baku"],
    ["Berlin", 52.52, 13.405, "Europe/Berlin"], ["Köln", 50.938, 6.96, "Europe/Berlin"],
    ["Münih", 48.135, 11.582, "Europe/Berlin"], ["Frankfurt", 50.11, 8.682, "Europe/Berlin"],
    ["Hamburg", 53.551, 9.994, "Europe/Berlin"], ["Viyana", 48.208, 16.374, "Europe/Vienna"],
    ["Amsterdam", 52.368, 4.904, "Europe/Amsterdam"], ["Brüksel", 50.85, 4.352, "Europe/Brussels"],
    ["Paris", 48.857, 2.352, "Europe/Paris"], ["Londra", 51.507, -0.128, "Europe/London"],
    ["Zürih", 47.377, 8.541, "Europe/Zurich"], ["Stockholm", 59.329, 18.069, "Europe/Stockholm"],
    ["Atina", 37.984, 23.728, "Europe/Athens"], ["Sofya", 42.698, 23.322, "Europe/Sofia"],
    ["Üsküp", 41.998, 21.425, "Europe/Skopje"], ["Saraybosna", 43.856, 18.413, "Europe/Sarajevo"],
    ["Moskova", 55.756, 37.617, "Europe/Moscow"], ["Dubai", 25.205, 55.271, "Asia/Dubai"],
    ["New York", 40.713, -74.006, "America/New_York"], ["Toronto", 43.653, -79.383, "America/Toronto"],
    ["Sidney", -33.869, 151.209, "Australia/Sydney"]
  ];

  function yerSecenekleri() {
    var sec = $("#h-yer");
    var html = '<optgroup label="Türkiye">';
    ILLER.forEach(function (il, i) {
      html += '<option value="tr:' + i + '"' + (il[0] === "İstanbul" ? " selected" : "") + ">" + kacis(il[0]) + "</option>";
    });
    html += '</optgroup><optgroup label="Yurt dışı">';
    DIS.forEach(function (y, i) {
      html += '<option value="dis:' + i + '">' + kacis(y[0]) + "</option>";
    });
    html += '</optgroup><optgroup label="Başka bir yer"><option value="koordinat">Koordinatları kendim gireceğim…</option></optgroup>';
    sec.innerHTML = html;

    var utc = $("#h-utc");
    var s = '<option value="auto">Türkiye saati (otomatik)</option>';
    for (var o = -12; o <= 14; o += 0.5) {
      if (o % 1 !== 0 && [-9.5, -3.5, 3.5, 4.5, 5.5, 9.5, 10.5].indexOf(o) < 0) continue;
      var isaret = o < 0 ? "−" : "+";
      var mutlak = Math.abs(o);
      s += '<option value="' + o + '">UTC' + isaret + Math.floor(mutlak) + (mutlak % 1 ? ":30" : "") + "</option>";
    }
    utc.innerHTML = s;
  }

  function yerBilgisi(deger) {
    if (!deger) return null;
    var p = deger.split(":");
    if (p[0] === "tr") {
      var il = ILLER[Number(p[1])];
      return il ? { ad: il[0], enlem: il[1], boylam: il[2], tz: "Europe/Istanbul" } : null;
    }
    if (p[0] === "dis") {
      var y = DIS[Number(p[1])];
      return y ? { ad: y[0], enlem: y[1], boylam: y[2], tz: y[3] } : null;
    }
    return null;
  }

  /* ------------------------------------------------------------
     Saat dilimi: yerel duvar saatini UTC'ye çevir (tarihsel kurallarla)
     ------------------------------------------------------------ */

  function tzFark(tz, utcMs) {
    try {
      var parca = {};
      new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      })
        .formatToParts(new Date(utcMs))
        .forEach(function (x) {
          parca[x.type] = x.value;
        });
      var gibi = Date.UTC(+parca.year, +parca.month - 1, +parca.day, +parca.hour % 24, +parca.minute, +parca.second);
      return gibi - Math.floor(utcMs / 1000) * 1000;
    } catch (e) {
      return 3 * 3600000;
    }
  }

  function yereldenUtc(y, ay, g, sa, dk, tz, sabitFark) {
    var duvar = Date.UTC(y, ay - 1, g, sa, dk);
    if (typeof sabitFark === "number") return new Date(duvar - sabitFark * 3600000);
    var t = duvar - tzFark(tz, duvar);
    t = duvar - tzFark(tz, t);
    return new Date(t);
  }

  function farkYaz(ms) {
    var s = ms / 3600000;
    var isaret = s < 0 ? "−" : "+";
    var m = Math.abs(s);
    return "UTC" + isaret + Math.floor(m) + (m % 1 ? ":" + String(Math.round((m % 1) * 60)).padStart(2, "0") : "");
  }

  /* Tarihleri kullanıcının kendi saatine göre yaz */
  function tarihYaz(t, saatli, tz) {
    var o = { day: "numeric", month: "long", year: "numeric" };
    if (saatli) {
      o.hour = "2-digit";
      o.minute = "2-digit";
    }
    if (tz) o.timeZone = tz;
    try {
      return t.toLocaleString("tr-TR", o);
    } catch (e) {
      return t.toLocaleString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
    }
  }

  function kisaTarih(t) {
    return t.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
  }

  function gunFarki(t) {
    var g = Math.round((t - Date.now()) / 86400000);
    if (g === 0) return "bugün";
    if (g === 1) return "yarın";
    if (g > 0) return g + " gün sonra";
    if (g === -1) return "dün";
    return -g + " gün önce";
  }

  /* ------------------------------------------------------------
     Sekmeler
     ------------------------------------------------------------ */

  var cizildi = {};

  function sekme(ad) {
    $$(".calc-tabs [data-calc]").forEach(function (d) {
      var aktif = d.getAttribute("data-calc") === ad;
      d.setAttribute("aria-selected", aktif);
      d.setAttribute("aria-pressed", aktif);
    });
    $$(".calc-pane").forEach(function (p) {
      var aktif = p.id === "cp-" + ad;
      p.hidden = !aktif;
      p.classList.toggle("is-active", aktif);
    });
    if (!cizildi[ad]) {
      cizildi[ad] = true;
      if (ad === "gokyuzu") gokyuzuGoster();
      if (ad === "retro") retroGoster();
    }
    if (ad === "donus") donusGoster();
  }

  $$(".calc-tabs [data-calc]").forEach(function (d) {
    d.addEventListener("click", function () {
      sekme(d.getAttribute("data-calc"));
    });
  });

  /* ------------------------------------------------------------
     Harita çarkı (SVG)
     ------------------------------------------------------------ */

  var EL_RENK = { Ateş: "#E39B7B", Toprak: "#A9C58F", Hava: "#9DB8E0", Su: "#7FC3C6" };
  var ACI_RENK = { uyum: "#A9C58F", gerilim: "#E39B9B", notr: "#D6B87A" };

  function cark(h, saatVar) {
    var C = 300;
    var R_DIS = 292;
    var R_ZOD = 250;
    var R_EV = 214;
    var R_GEZ = 186;
    var R_IC = 112;
    var asc = saatVar && h.evler ? h.evler.asc : 0;

    function nokta(lon, r) {
      var t = (180 + (lon - asc)) * (Math.PI / 180);
      return [C + r * Math.cos(t), C - r * Math.sin(t)];
    }
    function f(x) {
      return x.toFixed(1);
    }
    function cizgi(l, r1, r2, ek) {
      var a = nokta(l, r1);
      var b = nokta(l, r2);
      return '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '"' + (ek || "") + "/>";
    }
    function dilim(l1, l2, r1, r2) {
      var a = nokta(l1, r2), b = nokta(l2, r2), c = nokta(l2, r1), d = nokta(l1, r1);
      return (
        "M" + f(a[0]) + " " + f(a[1]) + " A" + r2 + " " + r2 + " 0 0 0 " + f(b[0]) + " " + f(b[1]) +
        " L" + f(c[0]) + " " + f(c[1]) + " A" + r1 + " " + r1 + " 0 0 1 " + f(d[0]) + " " + f(d[1]) + "Z"
      );
    }

    var s = '<svg class="chart-wheel" viewBox="-26 -26 652 652" role="img" aria-label="Doğum haritası çizimi">';

    /* zodyak halkası */
    A.BURCLAR.forEach(function (b, i) {
      s += '<path d="' + dilim(i * 30, i * 30 + 30, R_ZOD, R_DIS) + '" fill="' + EL_RENK[b.el] + '" fill-opacity="' + (i % 2 ? 0.07 : 0.11) + '"/>';
      var p = nokta(i * 30 + 15, (R_ZOD + R_DIS) / 2);
      s += '<text class="cw-sign" x="' + f(p[0]) + '" y="' + f(p[1]) + '" fill="' + EL_RENK[b.el] + '">' + sem(b.s) + "</text>";
    });
    s += '<g class="cw-line">';
    s += '<circle cx="300" cy="300" r="' + R_DIS + '"/><circle cx="300" cy="300" r="' + R_ZOD + '"/>';
    s += '<circle cx="300" cy="300" r="' + R_IC + '"/>';
    if (saatVar) s += '<circle cx="300" cy="300" r="' + R_EV + '" class="faint"/>';
    for (var d = 0; d < 360; d += 5) s += cizgi(d, R_ZOD, R_ZOD - (d % 30 === 0 ? 14 : d % 10 === 0 ? 8 : 5));
    s += "</g>";

    /* evler */
    if (saatVar && h.evler) {
      var c = h.evler.cusp;
      s += '<g class="cw-house">';
      for (var e = 1; e <= 12; e++) {
        var acisal = e === 1 || e === 4 || e === 7 || e === 10;
        s += cizgi(c[e], R_IC, R_ZOD, acisal ? ' class="axis"' : "");
        var orta = c[e] + A.norm(c[e === 12 ? 1 : e + 1] - c[e]) / 2;
        var pn = nokta(orta, R_IC + 14);
        s += '<text class="cw-hno" x="' + f(pn[0]) + '" y="' + f(pn[1]) + '">' + e + "</text>";
      }
      s += "</g>";
      var etiket = [["AC", h.evler.asc], ["DC", A.norm(h.evler.asc + 180)], ["MC", h.evler.mc], ["IC", A.norm(h.evler.mc + 180)]];
      etiket.forEach(function (x) {
        var p = nokta(x[1], R_DIS + 14);
        s += '<text class="cw-axis" x="' + f(p[0]) + '" y="' + f(p[1]) + '">' + x[0] + "</text>";
      });
    }

    /* açılar */
    s += '<g class="cw-aspects">';
    h.acilar.forEach(function (a) {
      if (a.aci.aci === 0 || /asc|mc/.test(a.a.id + a.b.id)) return;
      var p1 = nokta(a.a.lon, R_IC - 2);
      var p2 = nokta(a.b.lon, R_IC - 2);
      var guc = Math.max(0.25, 1 - a.sapma / (a.aci.orb + 2));
      s += '<line x1="' + f(p1[0]) + '" y1="' + f(p1[1]) + '" x2="' + f(p2[0]) + '" y2="' + f(p2[1]) +
        '" stroke="' + ACI_RENK[a.aci.tur] + '" stroke-opacity="' + (0.25 + guc * 0.55).toFixed(2) +
        '"' + (a.aci.aci === 60 ? ' stroke-dasharray="4 4"' : "") + "/>";
    });
    s += "</g>";

    /* gezegenler — üst üste binmesin diye aralarını aç */
    var gez = h.noktalar.map(function (n) {
      return { n: n, yer: n.lon };
    });
    gez.sort(function (a, b) {
      return a.yer - b.yer;
    });
    var MIN = 10;
    for (var tur = 0; tur < 80; tur++) {
      var oynadi = false;
      for (var i = 0; i < gez.length; i++) {
        var a = gez[i];
        var b = gez[(i + 1) % gez.length];
        var ara = A.norm(b.yer - a.yer);
        if (gez.length > 1 && ara < MIN) {
          var it = (MIN - ara) / 2;
          a.yer = A.norm(a.yer - it);
          b.yer = A.norm(b.yer + it);
          oynadi = true;
        }
      }
      if (!oynadi) break;
    }
    s += '<g class="cw-planets">';
    gez.forEach(function (g) {
      var n = g.n;
      var p = nokta(g.yer, R_GEZ);
      s += cizgi(n.lon, R_ZOD - 1, R_ZOD - 16, ' class="tick"');
      var u = nokta(n.lon, R_ZOD - 17);
      var y = nokta(g.yer, R_GEZ + 13);
      s += '<line class="lead" x1="' + f(u[0]) + '" y1="' + f(u[1]) + '" x2="' + f(y[0]) + '" y2="' + f(y[1]) + '"/>';
      s += '<g class="cw-p" data-p="' + n.id + '"><title>' + kacis(n.ad + " " + n.konum.burc.ad + " " + A.dereceYaz(n.lon) + (n.retro ? " (retro)" : "")) + "</title>";
      s += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="13"/>';
      s += '<text x="' + f(p[0]) + '" y="' + f(p[1]) + '">' + sem(n.s) + "</text>";
      var dp = nokta(g.yer, R_GEZ - 25);
      s += '<text class="deg" x="' + f(dp[0]) + '" y="' + f(dp[1]) + '">' + n.konum.derece + "°" + (n.retro ? "ℛ" : "") + "</text>";
      s += "</g>";
    });
    s += "</g>";

    s += '<circle cx="300" cy="300" r="4" class="cw-center"/>';
    s += "</svg>";
    return s;
  }

  /* ------------------------------------------------------------
     Doğum haritası
     ------------------------------------------------------------ */

  var sonDogum = null;
  var DEPO = "yildiz-hesap-dogum";

  function burcMetni(ad) {
    var liste = (window.ICERIK && window.ICERIK.burclar) || [];
    for (var i = 0; i < liste.length; i++) if (liste[i].ad === ad) return liste[i];
    return null;
  }

  function haritaFormuOku() {
    var hata = $("#harita-hata");
    hata.textContent = "";
    var t = $("#h-tarih").value;
    if (!t) {
      hata.textContent = "Doğum tarihini seç.";
      $("#h-tarih").focus();
      return null;
    }
    var tp = t.split("-").map(Number);
    var saatsiz = $("#h-saatsiz").checked;
    var sa = 12, dk = 0;
    if (!saatsiz) {
      var st = $("#h-saat").value;
      if (!st) {
        hata.textContent = "Doğum saatini yaz ya da “Saatimi bilmiyorum”u işaretle.";
        return null;
      }
      sa = Number(st.split(":")[0]);
      dk = Number(st.split(":")[1]);
    }

    var yerDeger = $("#h-yer").value;
    var yer = yerBilgisi(yerDeger);
    var sabit;
    if (yerDeger === "koordinat") {
      var en = parseFloat(String($("#h-enlem").value).replace(",", "."));
      var bo = parseFloat(String($("#h-boylam").value).replace(",", "."));
      if (!isFinite(en) || !isFinite(bo) || Math.abs(en) > 89 || Math.abs(bo) > 180) {
        hata.textContent = "Geçerli enlem (−89…89) ve boylam (−180…180) yaz.";
        return null;
      }
      var u = $("#h-utc").value;
      yer = { ad: en.toFixed(3) + ", " + bo.toFixed(3), enlem: en, boylam: bo, tz: "Europe/Istanbul" };
      if (u !== "auto") sabit = Number(u);
    }

    var utc = yereldenUtc(tp[0], tp[1], tp[2], sa, dk, yer.tz, sabit);
    var fark = typeof sabit === "number" ? sabit * 3600000 : tzFark(yer.tz, utc.getTime());

    return {
      ad: $("#h-ad").value.trim(),
      tarih: t,
      saat: saatsiz ? "" : $("#h-saat").value,
      saatVar: !saatsiz,
      yerDeger: yerDeger,
      yer: yer,
      utc: utc,
      fark: fark,
      sabit: sabit,
      enlem: yer.enlem,
      boylam: yer.boylam
    };
  }

  function dagilimCubuk(baslik, veri, renk) {
    var top = 0;
    Object.keys(veri).forEach(function (k) {
      top += veri[k];
    });
    var enCok = Object.keys(veri).sort(function (a, b) {
      return veri[b] - veri[a];
    })[0];
    return (
      '<div class="dist"><h4>' + baslik + " <small>baskın: " + enCok + "</small></h4>" +
      Object.keys(veri)
        .map(function (k) {
          var oran = top ? (veri[k] / top) * 100 : 0;
          return (
            '<div class="dist-row"><span>' + k + '</span><span class="dist-bar"><i style="width:' + oran.toFixed(0) +
            "%;background:" + (renk[k] || "var(--gold)") + '"></i></span><b>' + Math.round(oran) + "%</b></div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function haritaGoster(g, kaydir) {
    var h = A.harita(g.utc, g.enlem, g.boylam, g.saatVar);
    var gunes = h.noktalar[0];
    var ay = h.noktalar[1];
    var ascK = g.saatVar ? A.burcu(h.evler.asc) : null;

    var yerelYazi =
      new Date(g.tarih + "T00:00:00").toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) +
      (g.saatVar ? ", " + g.saat : "") + " · " + g.yer.ad + " · " + farkYaz(g.fark);

    function ucluKart(etiket, sembol, konum, not) {
      var b = konum.burc;
      var metin = burcMetni(b.ad);
      return (
        '<article class="big3"><p class="big3-label">' + sembol + " " + etiket + "</p>" +
        '<h4><span class="big3-sign" style="color:' + EL_RENK[b.el] + '">' + sem(b.s) + "</span>" + b.ad + "</h4>" +
        '<p class="big3-deg">' + konum.derece + "°" + String(konum.dakika).padStart(2, "0") + "′ · " + b.el + " · " + b.ni + "</p>" +
        (metin && metin.anahtar ? '<p class="big3-keys">' + kacis(metin.anahtar) + "</p>" : "") +
        (not ? '<p class="big3-note">' + not + "</p>" : "") +
        "</article>"
      );
    }

    var sinir = function (k) {
      return k.ici < 1 || k.ici > 29;
    };

    var html =
      '<div class="chart-head"><div><p class="eyebrow-line">' + (g.ad ? kacis(g.ad) + " · " : "") + "Doğum haritası</p>" +
      "<h3>" + gunes.konum.burc.ad + " Güneş, " + ay.konum.burc.ad + " Ay" + (ascK ? ", " + ascK.burc.ad + " yükselen" : "") + "</h3>" +
      '<p class="chart-meta">' + kacis(yerelYazi) + "</p></div>" +
      '<div class="chart-tools"><button class="link-quiet" type="button" id="h-paylas">Bağlantıyı kopyala</button>' +
      '<button class="link-quiet" type="button" id="h-yazdir">Yazdır</button></div></div>' +

      '<div class="big3-row">' +
      ucluKart("Güneş", "☉", gunes.konum, sinir(gunes.konum) ? "Burç sınırında; saat önemli." : "") +
      ucluKart("Ay", "☽", ay.konum, !g.saatVar ? "Saat bilinmediği için Ay gün içinde burç değiştirmiş olabilir." : sinir(ay.konum) ? "Burç sınırında." : "") +
      (ascK
        ? ucluKart("Yükselen", "AC", ascK, sinir(ascK) ? "Burç sınırında; birkaç dakika fark değiştirebilir." : "")
        : '<article class="big3 is-empty"><p class="big3-label">AC Yükselen</p><h4>?</h4><p class="big3-note">Yükselen burç ve evler için doğum saati gerekir.</p></article>') +
      "</div>" +

      '<div class="chart-grid">' +
      '<div class="chart-wheel-wrap">' + cark(h, g.saatVar) +
      '<p class="chart-legend"><span class="lg uyum">Uyumlu açı</span><span class="lg gerilim">Gergin açı</span>' +
      (g.saatVar ? "<span>Evler: " + h.evler.sistem + "</span>" : "<span>Saat yok · Koç solda</span>") + "</p></div>" +

      '<div class="chart-side">' +
      '<table class="pos-table"><thead><tr><th>Gezegen</th><th>Burç</th><th>Derece</th>' + (g.saatVar ? "<th>Ev</th>" : "") +
      "</tr></thead><tbody>" +
      h.noktalar
        .map(function (n) {
          return (
            '<tr><td><span class="pg">' + sem(n.s) + "</span>" + n.ad + (n.retro ? ' <em class="rx" title="Retro">ℛ</em>' : "") + "</td>" +
            '<td><span style="color:' + EL_RENK[n.konum.burc.el] + '">' + sem(n.konum.burc.s) + "</span> " + n.konum.burc.ad + "</td>" +
            "<td>" + A.dereceYaz(n.lon) + "</td>" + (g.saatVar ? "<td>" + n.ev + "</td>" : "") + "</tr>"
          );
        })
        .join("") +
      (g.saatVar
        ? '<tr class="sep"><td><span class="pg">AC</span>Yükselen</td><td>' + sem(ascK.burc.s) + " " + ascK.burc.ad + "</td><td>" +
          A.dereceYaz(h.evler.asc) + "</td><td>1</td></tr>" +
          '<tr><td><span class="pg">MC</span>Tepe noktası</td><td>' + sem(A.burcu(h.evler.mc).burc.s) + " " + A.burcu(h.evler.mc).burc.ad +
          "</td><td>" + A.dereceYaz(h.evler.mc) + "</td><td>10</td></tr>"
        : "") +
      "</tbody></table>" +

      dagilimCubuk("Elementler", h.dagilim.el, EL_RENK) +
      dagilimCubuk("Nitelikler", h.dagilim.ni, { Öncü: "#D6B87A", Sabit: "#C98E93", Değişken: "#9DB8E0" }) +
      "</div></div>" +

      '<div class="aspect-block"><h4>Açılar <small>' + h.acilar.length + " açı · sıkıdan gevşeğe</small></h4>" +
      (h.acilar.length
        ? '<ul class="aspect-list">' +
          h.acilar
            .map(function (a) {
              return (
                '<li class="' + a.aci.tur + '"><span class="ap">' + sem(a.a.s) + "</span><span class=\"as\">" + sem(a.aci.s) +
                '</span><span class="ap">' + sem(a.b.s) + "</span><span class=\"at\">" + a.a.ad + " " + a.aci.ad.toLocaleLowerCase("tr") +
                " " + a.b.ad + "</span><span class=\"ao\">" + a.sapma.toFixed(1).replace(".", ",") + "°</span></li>"
              );
            })
            .join("") +
          "</ul>"
        : '<p class="calc-muted">Belirgin açı bulunamadı.</p>') +
      "</div>" +

      (g.saatVar
        ? '<details class="house-cusps"><summary>Ev başlangıçları (' + h.evler.sistem + ")</summary><ol>" +
          h.evler.cusp
            .slice(1)
            .map(function (c, i) {
              var k = A.burcu(c);
              return "<li><b>" + (i + 1) + ". ev</b> " + sem(k.burc.s) + " " + k.burc.ad + " " + A.dereceYaz(c) + "</li>";
            })
            .join("") +
          "</ol></details>"
        : "");

    var kap = $("#harita-sonuc");
    kap.innerHTML = html;
    kap.classList.add("is-in");

    $("#h-paylas").addEventListener("click", function () {
      var u = new URL(location.href);
      u.search = "";
      u.hash = "hesapla";
      u.searchParams.set("dt", g.tarih);
      if (g.saatVar) u.searchParams.set("sa", g.saat);
      if (g.yerDeger === "koordinat") {
        u.searchParams.set("k", g.enlem + "," + g.boylam + (typeof g.sabit === "number" ? "," + g.sabit : ""));
      } else u.searchParams.set("y", g.yerDeger);
      if (g.ad) u.searchParams.set("ad", g.ad);
      var dugme = this;
      var yaz = function () {
        dugme.textContent = "Kopyalandı ✓";
        setTimeout(function () {
          dugme.textContent = "Bağlantıyı kopyala";
        }, 2000);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(u.toString()).then(yaz, function () {
        window.prompt("Bağlantı:", u.toString());
      });
      else window.prompt("Bağlantı:", u.toString());
    });

    $("#h-yazdir").addEventListener("click", function () {
      document.body.classList.add("print-chart");
      window.print();
      setTimeout(function () {
        document.body.classList.remove("print-chart");
      }, 500);
    });

    if (kaydir) kap.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("#h-yer").addEventListener("change", function () {
    $("#h-koordinat").hidden = this.value !== "koordinat";
  });

  $("#h-saatsiz").addEventListener("change", function () {
    $("#h-saat").disabled = this.checked;
  });

  $("#harita-form").addEventListener("submit", function (olay) {
    olay.preventDefault();
    var g = haritaFormuOku();
    if (!g) return;
    sonDogum = g;
    try {
      localStorage.setItem(
        DEPO,
        JSON.stringify({ ad: g.ad, dt: g.tarih, sa: g.saat, saatsiz: !g.saatVar, y: g.yerDeger, en: g.enlem, bo: g.boylam, u: $("#h-utc").value })
      );
    } catch (e) {}
    haritaGoster(g, true);
    cizildi.donus = false;
  });

  function formuDoldur(v) {
    if (v.ad) $("#h-ad").value = v.ad;
    if (v.dt) $("#h-tarih").value = v.dt;
    if (v.sa) $("#h-saat").value = v.sa;
    $("#h-saatsiz").checked = !!v.saatsiz;
    $("#h-saat").disabled = !!v.saatsiz;
    if (v.y) {
      $("#h-yer").value = v.y;
      if ($("#h-yer").value !== v.y) $("#h-yer").value = "tr:39";
    }
    $("#h-koordinat").hidden = $("#h-yer").value !== "koordinat";
    if (v.en != null) $("#h-enlem").value = v.en;
    if (v.bo != null) $("#h-boylam").value = v.bo;
    if (v.u) $("#h-utc").value = v.u;
  }

  /* ------------------------------------------------------------
     Gökyüzü & Ay evresi
     ------------------------------------------------------------ */

  function ayCiz(evre) {
    /* aydınlık kısım: sağdan (büyüyen) ya da soldan (küçülen) */
    var r = 70;
    var k = Math.cos(evre.uzama * (Math.PI / 180)); /* 1 yeni ay, -1 dolunay */
    var rx = Math.abs(k) * r;
    var buyuyen = evre.buyuyen;
    var dis = buyuyen ? 1 : 0; /* aydınlık yarım dairenin tarafı */
    var path =
      "M100 " + (100 - r) +
      " A" + r + " " + r + " 0 0 " + dis + " 100 " + (100 + r) +
      " A" + rx.toFixed(2) + " " + r + " 0 0 " + (k > 0 ? 1 - dis : dis) + " 100 " + (100 - r) + "Z";
    return (
      '<svg class="moon" viewBox="0 0 200 200" role="img" aria-label="' + kacis(evre.ad) + '">' +
      '<defs><radialGradient id="mg" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#FBF4E4"/><stop offset="1" stop-color="#D9CBAE"/></radialGradient>' +
      '<radialGradient id="mh" cx="50%" cy="50%" r="50%"><stop offset=".6" stop-color="#E8D1A0" stop-opacity=".18"/><stop offset="1" stop-color="#E8D1A0" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="100" cy="100" r="98" fill="url(#mh)"/>' +
      '<circle cx="100" cy="100" r="' + r + '" fill="#141c36" stroke="rgba(242,233,216,.15)"/>' +
      '<path d="' + path + '" fill="url(#mg)"/>' +
      '<g fill="#000" opacity=".07"><circle cx="82" cy="78" r="11"/><circle cx="118" cy="112" r="8"/><circle cx="95" cy="130" r="6"/><circle cx="122" cy="80" r="5"/></g>' +
      "</svg>"
    );
  }

  function gokFormuSimdi() {
    var n = new Date();
    $("#g-tarih").value = n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0");
    $("#g-saat").value = String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0");
  }

  function gokyuzuGoster() {
    if (!$("#g-tarih").value) gokFormuSimdi();
    var p = $("#g-tarih").value.split("-").map(Number);
    var s = ($("#g-saat").value || "12:00").split(":").map(Number);
    var t = new Date(p[0], p[1] - 1, p[2], s[0], s[1]);
    if (isNaN(t)) return;

    var evre = A.ayEvresi(t);
    var yeni = A.sonrakiEvre(t, 0);
    var ilk = A.sonrakiEvre(t, 90);
    var dol = A.sonrakiEvre(t, 180);
    var son = A.sonrakiEvre(t, 270);
    var h = A.harita(t, 41, 29, false);

    var siradaki = [
      ["Yeni Ay", yeni, 0],
      ["İlk Dördün", ilk, 90],
      ["Dolunay", dol, 180],
      ["Son Dördün", son, 270]
    ]
      .filter(function (x) {
        return x[1];
      })
      .sort(function (a, b) {
        return a[1] - b[1];
      });

    var retrolar = h.noktalar.filter(function (n) {
      return n.retro;
    });

    var html =
      '<div class="sky-grid">' +
      '<div class="moon-card">' + ayCiz(evre) +
      '<div><p class="eyebrow-line">Ay evresi</p><h3>' + evre.ad + "</h3>" +
      '<p class="moon-stats"><span><b>%' + Math.round(evre.aydinlik * 100) + "</b> aydınlık</span>" +
      "<span><b>" + evre.yas.toFixed(1).replace(".", ",") + "</b> günlük</span>" +
      "<span><b>" + sem(evre.ayBurcu.burc.s) + " " + evre.ayBurcu.burc.ad + "</b> burcunda</span></p>" +
      '<ul class="phase-list">' +
      siradaki
        .map(function (x) {
          var m = A.ayEvresi(new Date(x[1].getTime() + 60000));
          return (
            "<li><span class=\"ph-ico ph-" + x[2] + '"></span><span><b>' + x[0] + "</b> · " + tarihYaz(x[1], true) +
            "</span><em>" + gunFarki(x[1]) + " · " + sem(m.ayBurcu.burc.s) + " " + m.ayBurcu.burc.ad + "</em></li>"
          );
        })
        .join("") +
      "</ul></div></div>" +

      '<div class="sky-planets"><p class="eyebrow-line">Gezegenler · ' + tarihYaz(t, true) + "</p>" +
      '<ul class="planet-chips">' +
      h.noktalar
        .map(function (n) {
          return (
            '<li class="' + (n.retro ? "is-rx" : "") + '"><span class="pg">' + sem(n.s) + "</span><span><b>" + n.ad + "</b>" +
            sem(n.konum.burc.s) + " " + n.konum.burc.ad + " " + A.dereceYaz(n.lon) + "</span>" +
            (n.retro ? '<em title="Retro">ℛ retro</em>' : "") + "</li>"
          );
        })
        .join("") +
      "</ul>" +
      '<p class="calc-muted">' +
      (retrolar.length
        ? "Şu an retro: " + retrolar.map(function (n) { return n.ad; }).join(", ") + "."
        : "Bu anda retro hareket eden gezegen yok.") +
      " Saatler senin saat dilimine göre.</p></div></div>";

    $("#gok-sonuc").innerHTML = html;
  }

  $("#gok-form").addEventListener("submit", function (o) {
    o.preventDefault();
    gokyuzuGoster();
  });
  $("#g-simdi").addEventListener("click", function () {
    gokFormuSimdi();
    gokyuzuGoster();
  });

  /* ------------------------------------------------------------
     Retro takvimi
     ------------------------------------------------------------ */

  var RETRO_GEZ = ["merkur", "venus", "mars", "jupiter", "saturn", "uranus", "neptun", "pluton"];

  function retroGoster() {
    var yil = parseInt($("#r-yil").value, 10);
    if (!(yil >= 1900 && yil <= 2099)) {
      yil = new Date().getFullYear();
      $("#r-yil").value = yil;
    }
    var bas = new Date(yil, 0, 1);
    var son = new Date(yil, 11, 31, 23, 59);
    var simdi = Date.now();
    var yilMs = son - bas;

    var satirlar = RETRO_GEZ.map(function (id) {
      var g = A.GEZEGENLER.filter(function (x) {
        return x.id === id;
      })[0];
      var donem = A.retroDonemleri(id, bas, son);
      var serit = donem
        .map(function (d) {
          var x1 = Math.max(0, (d.bas - bas) / yilMs) * 100;
          var x2 = Math.min(1, (d.son - bas) / yilMs) * 100;
          return '<i style="left:' + x1.toFixed(2) + "%;width:" + Math.max(0.6, x2 - x1).toFixed(2) + '%"></i>';
        })
        .join("");
      var liste = donem.length
        ? donem
            .map(function (d) {
              var su = simdi >= d.bas && simdi <= d.son;
              var b1 = A.burcu(d.basLon), b2 = A.burcu(d.sonLon);
              return (
                '<li class="' + (su ? "is-now" : "") + '"><b>' + tarihYaz(d.bas) + " → " + tarihYaz(d.son) + "</b>" +
                "<span>" + sem(b1.burc.s) + " " + b1.burc.ad + " " + b1.derece + "° → " + sem(b2.burc.s) + " " + b2.burc.ad + " " + b2.derece + "°" +
                (su ? " · <em>şu an sürüyor</em>" : "") + "</span></li>"
              );
            })
            .join("")
        : '<li class="calc-muted">Bu yıl retro dönemi yok.</li>';
      return (
        '<div class="rx-row"><div class="rx-name"><span class="pg">' + sem(g.s) + "</span>" + g.ad + "</div>" +
        '<div class="rx-track" aria-hidden="true">' + serit + "</div>" +
        '<ul class="rx-list">' + liste + "</ul></div>"
      );
    });

    var aylar = ["O", "Ş", "M", "N", "M", "H", "T", "A", "E", "E", "K", "A"];
    var bugunX = simdi >= bas && simdi <= son ? ((simdi - bas) / yilMs) * 100 : null;

    $("#retro-sonuc").innerHTML =
      '<div class="rx-head"><div class="rx-name"></div><div class="rx-months">' +
      aylar.map(function (a) { return "<span>" + a + "</span>"; }).join("") +
      (bugunX != null ? '<b class="rx-today" style="left:' + bugunX.toFixed(2) + '%">bugün</b>' : "") +
      "</div><div></div></div>" + satirlar.join("") +
      '<p class="calc-muted">Tarihler istasyon (durma) anlarıdır, senin saat dilimine göre. Gölge dönemleri dahil değildir.</p>';
  }

  $("#retro-form").addEventListener("submit", function (o) {
    o.preventDefault();
    retroGoster();
  });

  /* ------------------------------------------------------------
     Gezegen dönüşleri
     ------------------------------------------------------------ */

  function donusGoster() {
    var kap = $("#donus-sonuc");
    if (!sonDogum) {
      kap.innerHTML =
        '<div class="calc-empty"><p>Dönüşleri hesaplamak için önce doğum bilgilerini gir.</p>' +
        '<button class="btn btn-primary" type="button" id="donus-git">Doğum haritası sekmesine git</button></div>';
      $("#donus-git").addEventListener("click", function () {
        sekme("harita");
        $("#h-tarih").focus();
      });
      return;
    }
    if (cizildi.donusIcin === sonDogum) return;
    cizildi.donusIcin = sonDogum;

    var g = sonDogum;
    var dogum = g.utc;
    var buYil = new Date().getFullYear();
    var tz = g.yerDeger === "koordinat" && typeof g.sabit === "number" ? null : g.yer.tz;

    function yas(t) {
      return Math.floor((t - dogum) / (365.2425 * 86400000));
    }

    function donusBlok(id, ad, sembol, yilSayisi, aciklama) {
      var d = A.donusler(id, dogum, yilSayisi, 400);
      var hedef = A.burcu(d.hedef);
      return (
        '<div class="ret-block"><div class="ret-head"><span class="pg big">' + sem(sembol) + "</span><div><h4>" + ad + " dönüşleri</h4>" +
        '<p class="calc-muted">Doğumdaki konum: ' + sem(hedef.burc.s) + " " + hedef.burc.ad + " " + A.dereceYaz(d.hedef) + ". " + aciklama + "</p></div></div>" +
        '<ol class="ret-list">' +
        d.gruplar
          .map(function (grup, i) {
            var gecmis = grup[grup.length - 1] < Date.now();
            var simdi = grup[0] <= Date.now() + 60 * 86400000 && grup[grup.length - 1] >= Date.now() - 60 * 86400000;
            return (
              '<li class="' + (simdi ? "is-now" : gecmis ? "is-past" : "") + '"><span class="ret-no">' + (i + 1) + ".</span>" +
              "<span><b>" + tarihYaz(grup[0]) + "</b>" +
              (grup.length > 1
                ? '<small>Retro nedeniyle ' + grup.length + " temas: " + grup.map(function (t) { return kisaTarih(t) + " " + t.getFullYear(); }).join(" · ") + "</small>"
                : "") +
              "</span><em>" + yas(grup[0]) + " yaş" + (simdi ? " · şimdi" : "") + "</em></li>"
            );
          })
          .join("") +
        "</ol></div>"
      );
    }

    var yilSec = '<select id="gd-yil">';
    for (var y = buYil - 5; y <= buYil + 10; y++) yilSec += '<option value="' + y + '"' + (y === buYil ? " selected" : "") + ">" + y + "</option>";
    yilSec += "</select>";

    kap.innerHTML =
      '<p class="calc-muted">' + (g.ad ? kacis(g.ad) + " · " : "") + new Date(g.tarih + "T00:00:00").toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) +
      (g.saatVar ? ", " + g.saat : "") + " · " + kacis(g.yer.ad) + "</p>" +
      '<div class="ret-block solar"><div class="ret-head"><span class="pg big">' + sem("☉") + "</span><div><h4>Güneş dönüşü (doğum günü haritası)</h4>" +
      '<p class="calc-muted">Güneş’in her yıl doğduğun andaki derecesine döndüğü kesin an. O yılın teması bu andan çıkarılan haritayla okunur.</p></div></div>' +
      '<div class="solar-row"><label>Yıl ' + yilSec + '</label><div id="gd-sonuc"></div></div></div>' +
      donusBlok("saturn", "Satürn", "♄", 95, "Yaklaşık 29,5 yılda bir; olgunlaşma ve sorumluluk eşikleri.") +
      donusBlok("jupiter", "Jüpiter", "♃", 90, "Yaklaşık 12 yılda bir; büyüme ve yeni fırsat döngüleri.");

    function gd() {
      var yil = Number($("#gd-yil").value);
      var t = A.gunesDonusu(dogum, yil);
      $("#gd-sonuc").innerHTML =
        "<b>" + tarihYaz(t, true, tz || undefined) + "</b><span>" + (tz ? "doğum yerinin saatiyle" : "girdiğin saat dilimiyle") +
        " · " + gunFarki(t) + "</span>";
    }
    $("#gd-yil").addEventListener("change", gd);
    gd();
  }

  /* ------------------------------------------------------------
     Açılış
     ------------------------------------------------------------ */

  yerSecenekleri();
  $("#r-yil").value = new Date().getFullYear();

  var param = new URLSearchParams(location.search);
  var kayit = null;
  try {
    kayit = JSON.parse(localStorage.getItem(DEPO) || "null");
  } catch (e) {}

  if (param.get("dt")) {
    var v = { dt: param.get("dt"), sa: param.get("sa") || "", saatsiz: !param.get("sa"), ad: param.get("ad") || "" };
    if (param.get("k")) {
      var k = param.get("k").split(",");
      v.y = "koordinat";
      v.en = k[0];
      v.bo = k[1];
      v.u = k[2] != null ? k[2] : "auto";
    } else v.y = param.get("y") || "tr:39";
    formuDoldur(v);
    var gp = haritaFormuOku();
    if (gp) {
      sonDogum = gp;
      haritaGoster(gp, false);
    }
  } else if (kayit) {
    formuDoldur(kayit);
  }
})();
