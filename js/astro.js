/* ============================================================
   Yıldız Haritası · gökyüzü hesap motoru

   Tropikal zodyak, günün ekinoksuna göre. Gezegenler için
   P. Schlyter'in yörünge öğeleri + pertürbasyon terimleri,
   evler için Placidus (kutup bölgelerinde Eşit ev).
   Doğruluk: Güneş/Ay ~1′, gezegenler birkaç yay dakikası —
   burç ve ev yerleşimi için fazlasıyla yeterli.
   ============================================================ */

(function (kok) {
  "use strict";

  var RAD = Math.PI / 180;
  var DEG = 180 / Math.PI;

  function norm(a) {
    a %= 360;
    return a < 0 ? a + 360 : a;
  }
  function sind(a) {
    return Math.sin(a * RAD);
  }
  function cosd(a) {
    return Math.cos(a * RAD);
  }
  function tand(a) {
    return Math.tan(a * RAD);
  }
  function atan2d(y, x) {
    return Math.atan2(y, x) * DEG;
  }
  function asind(x) {
    return Math.asin(Math.max(-1, Math.min(1, x))) * DEG;
  }

  /* --------- zaman --------- */

  function jd(tarih) {
    return tarih.getTime() / 86400000 + 2440587.5;
  }
  function jdTarih(j) {
    return new Date((j - 2440587.5) * 86400000);
  }

  /* --------- yörünge öğeleri (d: 2000 Oca 0.0 UT'den gün) --------- */

  var OGELER = {
    gunes: function (d) {
      return { N: 0, i: 0, w: 282.9404 + 4.70935e-5 * d, a: 1, e: 0.016709 - 1.151e-9 * d, M: 356.047 + 0.9856002585 * d };
    },
    ay: function (d) {
      return { N: 125.1228 - 0.0529538083 * d, i: 5.1454, w: 318.0634 + 0.1643573223 * d, a: 60.2666, e: 0.0549, M: 115.3654 + 13.0649929509 * d };
    },
    merkur: function (d) {
      return { N: 48.3313 + 3.24587e-5 * d, i: 7.0047 + 5.0e-8 * d, w: 29.1241 + 1.01444e-5 * d, a: 0.387098, e: 0.205635 + 5.59e-10 * d, M: 168.6562 + 4.0923344368 * d };
    },
    venus: function (d) {
      return { N: 76.6799 + 2.4659e-5 * d, i: 3.3946 + 2.75e-8 * d, w: 54.891 + 1.38374e-5 * d, a: 0.72333, e: 0.006773 - 1.302e-9 * d, M: 48.0052 + 1.6021302244 * d };
    },
    mars: function (d) {
      return { N: 49.5574 + 2.11081e-5 * d, i: 1.8497 - 1.78e-8 * d, w: 286.5016 + 2.92961e-5 * d, a: 1.523688, e: 0.093405 + 2.516e-9 * d, M: 18.6021 + 0.5240207766 * d };
    },
    jupiter: function (d) {
      return { N: 100.4542 + 2.76854e-5 * d, i: 1.303 - 1.557e-7 * d, w: 273.8777 + 1.64505e-5 * d, a: 5.20256, e: 0.048498 + 4.469e-9 * d, M: 19.895 + 0.0830853001 * d };
    },
    saturn: function (d) {
      return { N: 113.6634 + 2.3898e-5 * d, i: 2.4886 - 1.081e-7 * d, w: 339.3939 + 2.97661e-5 * d, a: 9.55475, e: 0.055546 - 9.499e-9 * d, M: 316.967 + 0.0334442282 * d };
    },
    uranus: function (d) {
      return { N: 74.0005 + 1.3978e-5 * d, i: 0.7733 + 1.9e-8 * d, w: 96.6612 + 3.0565e-5 * d, a: 19.18171 - 1.55e-8 * d, e: 0.047318 + 7.45e-9 * d, M: 142.5905 + 0.011725806 * d };
    },
    neptun: function (d) {
      return { N: 131.7806 + 3.0173e-5 * d, i: 1.77 - 2.55e-7 * d, w: 272.8461 - 6.027e-6 * d, a: 30.05826 + 3.313e-8 * d, e: 0.008606 + 2.15e-9 * d, M: 260.2471 + 0.005995147 * d };
    }
  };

  function kepler(M, e) {
    var E = M + e * DEG * sind(M) * (1 + e * cosd(M));
    for (var k = 0; k < 12; k++) {
      var dE = (E - e * DEG * sind(E) - M) / (1 - e * cosd(E));
      E -= dE;
      if (Math.abs(dE) < 1e-7) break;
    }
    return E;
  }

  /* Yörüngeden ekliptik konum: boylam, enlem, uzaklık */
  function yorungeKonum(o) {
    var M = norm(o.M);
    var E = kepler(M, o.e);
    var xv = o.a * (cosd(E) - o.e);
    var yv = o.a * Math.sqrt(1 - o.e * o.e) * sind(E);
    var v = atan2d(yv, xv);
    var r = Math.sqrt(xv * xv + yv * yv);
    var vw = v + o.w;
    var x = r * (cosd(o.N) * cosd(vw) - sind(o.N) * sind(vw) * cosd(o.i));
    var y = r * (sind(o.N) * cosd(vw) + cosd(o.N) * sind(vw) * cosd(o.i));
    var z = r * sind(vw) * sind(o.i);
    return { lon: norm(atan2d(y, x)), lat: atan2d(z, Math.sqrt(x * x + y * y)), r: r };
  }

  function gunesGeo(d) {
    var o = OGELER.gunes(d);
    var M = norm(o.M);
    var E = kepler(M, o.e);
    var xv = cosd(E) - o.e;
    var yv = Math.sqrt(1 - o.e * o.e) * sind(E);
    return { lon: norm(atan2d(yv, xv) + o.w), lat: 0, r: Math.sqrt(xv * xv + yv * yv), M: M, L: norm(M + o.w) };
  }

  function ayGeo(d, gunes) {
    var o = OGELER.ay(d);
    var p = yorungeKonum(o);
    var Mm = norm(o.M);
    var Ms = gunes.M;
    var Lm = norm(o.N + o.w + o.M);
    var D = norm(Lm - gunes.L);
    var F = norm(Lm - o.N);
    var dl =
      -1.274 * sind(Mm - 2 * D) + 0.658 * sind(2 * D) - 0.186 * sind(Ms) - 0.059 * sind(2 * Mm - 2 * D) -
      0.057 * sind(Mm - 2 * D + Ms) + 0.053 * sind(Mm + 2 * D) + 0.046 * sind(2 * D - Ms) + 0.041 * sind(Mm - Ms) -
      0.035 * sind(D) - 0.031 * sind(Mm + Ms) - 0.015 * sind(2 * F - 2 * D) + 0.011 * sind(Mm - 4 * D);
    var db =
      -0.173 * sind(F - 2 * D) - 0.055 * sind(Mm - F - 2 * D) - 0.046 * sind(Mm + F - 2 * D) + 0.033 * sind(F + 2 * D) +
      0.017 * sind(2 * Mm + F);
    var dr = -0.58 * cosd(Mm - 2 * D) - 0.46 * cosd(2 * D);
    return { lon: norm(p.lon + dl), lat: p.lat + db, r: p.r + dr };
  }

  function pluto(d) {
    var S = 50.03 + 0.033459652 * d;
    var P = 238.95 + 0.003968789 * d;
    var lon =
      238.9508 + 0.00400703 * d - 19.799 * sind(P) + 19.848 * cosd(P) + 0.897 * sind(2 * P) - 4.956 * cosd(2 * P) +
      0.61 * sind(3 * P) + 1.211 * cosd(3 * P) - 0.341 * sind(4 * P) - 0.19 * cosd(4 * P) + 0.128 * sind(5 * P) -
      0.034 * cosd(5 * P) - 0.038 * sind(6 * P) + 0.031 * cosd(6 * P) + 0.02 * sind(S - P) - 0.01 * cosd(S - P);
    var lat =
      -3.9082 - 5.453 * sind(P) - 14.975 * cosd(P) + 3.527 * sind(2 * P) + 1.673 * cosd(2 * P) - 1.051 * sind(3 * P) +
      0.328 * cosd(3 * P) + 0.179 * sind(4 * P) - 0.292 * cosd(4 * P) + 0.019 * sind(5 * P) + 0.1 * cosd(5 * P) -
      0.031 * sind(6 * P) - 0.026 * cosd(6 * P) + 0.011 * cosd(S - P);
    var r = 40.72 + 6.68 * sind(P) + 6.9 * cosd(P) - 1.18 * sind(2 * P) - 0.03 * cosd(2 * P) + 0.15 * sind(3 * P) - 0.14 * cosd(3 * P);
    /* Bu seri doğrudan günün ekinoksuna göredir (Swiss Ephemeris ile doğrulandı). */
    return { lon: norm(lon), lat: lat, r: r };
  }

  function helyo(ad, d) {
    if (ad === "pluton") return pluto(d);
    var p = yorungeKonum(OGELER[ad](d));
    var Mj = norm(OGELER.jupiter(d).M);
    var Ms = norm(OGELER.saturn(d).M);
    var Mu = norm(OGELER.uranus(d).M);
    if (ad === "jupiter") {
      p.lon +=
        -0.332 * sind(2 * Mj - 5 * Ms - 67.6) - 0.056 * sind(2 * Mj - 2 * Ms + 21) + 0.042 * sind(3 * Mj - 5 * Ms + 21) -
        0.036 * sind(Mj - 2 * Ms) + 0.022 * cosd(Mj - Ms) + 0.023 * sind(2 * Mj - 3 * Ms + 52) - 0.016 * sind(Mj - 5 * Ms - 69);
    } else if (ad === "saturn") {
      p.lon +=
        0.812 * sind(2 * Mj - 5 * Ms - 67.6) - 0.229 * cosd(2 * Mj - 4 * Ms - 2) + 0.119 * sind(Mj - 2 * Ms - 3) +
        0.046 * sind(2 * Mj - 6 * Ms - 69) + 0.014 * sind(Mj - 3 * Ms + 32);
      p.lat += -0.02 * cosd(2 * Mj - 4 * Ms - 2) + 0.018 * sind(2 * Mj - 6 * Ms - 49);
    } else if (ad === "uranus") {
      p.lon += 0.04 * sind(Ms - 2 * Mu + 6) + 0.035 * sind(Ms - 3 * Mu + 33) - 0.015 * sind(Mj - Mu + 20);
    }
    p.lon = norm(p.lon);
    return p;
  }

  /* Gök cisminin yer merkezli ekliptik boylamı (derece) */
  function boylamD(ad, d) {
    var g = gunesGeo(d);
    if (ad === "gunes") return g.lon;
    if (ad === "ay") return ayGeo(d, g).lon;
    if (ad === "dugum") return norm(OGELER.ay(d).N);
    var h = helyo(ad, d);
    var x = h.r * cosd(h.lon) * cosd(h.lat) + g.r * cosd(g.lon);
    var y = h.r * sind(h.lon) * cosd(h.lat) + g.r * sind(g.lon);
    return norm(atan2d(y, x));
  }

  function dGun(j) {
    return j - 2451543.5;
  }

  function boylam(ad, j) {
    return boylamD(ad, dGun(j));
  }

  /* Günlük hız (derece/gün); eksiyse geri hareket (retro) */
  function hiz(ad, j) {
    var a = boylam(ad, j - 0.25);
    var b = boylam(ad, j + 0.25);
    var f = b - a;
    if (f > 180) f -= 360;
    if (f < -180) f += 360;
    return f * 2;
  }

  /* --------- açılar ve evler --------- */

  function egiklik(j) {
    var T = (j - 2451545) / 36525;
    return 23.4392911 - 0.0130042 * T - 1.64e-7 * T * T + 5.04e-7 * T * T * T;
  }

  function gmst(j) {
    var T = (j - 2451545) / 36525;
    return norm(280.46061837 + 360.98564736629 * (j - 2451545) + 0.000387933 * T * T - (T * T * T) / 38710000);
  }

  function ekliptikRA(ra, eps) {
    return norm(atan2d(sind(ra), cosd(ra) * cosd(eps)));
  }

  function evler(j, enlem, boylamDogu) {
    var eps = egiklik(j);
    var ramc = norm(gmst(j) + boylamDogu);
    var mc = ekliptikRA(ramc, eps);
    var asc = norm(atan2d(cosd(ramc), -(sind(ramc) * cosd(eps) + tand(enlem) * sind(eps))));

    var cusp = new Array(13);
    cusp[1] = asc;
    cusp[10] = mc;
    var sistem = "Placidus";

    function placidus(ofset, kesir, alt) {
      /* alt=false: ufuk üstü (11,12); alt=true: ufuk altı (2,3) */
      var ra = ramc + ofset;
      var l = ekliptikRA(ra, eps);
      for (var k = 0; k < 60; k++) {
        var dec = asind(sind(eps) * sind(l));
        var x = tand(enlem) * tand(dec);
        if (Math.abs(x) >= 1) return null;
        var ad = asind(x);
        var yeniRa = alt ? ramc + 90 + ad + (90 - ad) * kesir : ramc + (90 + ad) * kesir;
        var yeni = ekliptikRA(yeniRa, eps);
        var fark = Math.abs(((yeni - l + 540) % 360) - 180);
        l = yeni;
        if (fark < 1e-6) break;
      }
      return l;
    }

    var c11 = Math.abs(enlem) < 66 ? placidus(30, 1 / 3, false) : null;
    var c12 = c11 != null ? placidus(60, 2 / 3, false) : null;
    var c2 = c12 != null ? placidus(120, 1 / 3, true) : null;
    var c3 = c2 != null ? placidus(150, 2 / 3, true) : null;

    if (c11 == null || c12 == null || c2 == null || c3 == null) {
      sistem = "Eşit ev";
      for (var e = 1; e <= 12; e++) cusp[e] = norm(asc + (e - 1) * 30);
    } else {
      cusp[11] = c11;
      cusp[12] = c12;
      cusp[2] = c2;
      cusp[3] = c3;
      cusp[4] = norm(mc + 180);
      cusp[5] = norm(c11 + 180);
      cusp[6] = norm(c12 + 180);
      cusp[7] = norm(asc + 180);
      cusp[8] = norm(c2 + 180);
      cusp[9] = norm(c3 + 180);
    }
    return { asc: asc, mc: mc, cusp: cusp, sistem: sistem, ramc: ramc, eps: eps };
  }

  function evBul(lon, cusp) {
    for (var e = 1; e <= 12; e++) {
      var bas = cusp[e];
      var son = cusp[e === 12 ? 1 : e + 1];
      var genislik = norm(son - bas);
      if (norm(lon - bas) < genislik) return e;
    }
    return 1;
  }

  /* --------- tanımlar --------- */

  var BURCLAR = [
    { ad: "Koç", s: "♈", el: "Ateş", ni: "Öncü" },
    { ad: "Boğa", s: "♉", el: "Toprak", ni: "Sabit" },
    { ad: "İkizler", s: "♊", el: "Hava", ni: "Değişken" },
    { ad: "Yengeç", s: "♋", el: "Su", ni: "Öncü" },
    { ad: "Aslan", s: "♌", el: "Ateş", ni: "Sabit" },
    { ad: "Başak", s: "♍", el: "Toprak", ni: "Değişken" },
    { ad: "Terazi", s: "♎", el: "Hava", ni: "Öncü" },
    { ad: "Akrep", s: "♏", el: "Su", ni: "Sabit" },
    { ad: "Yay", s: "♐", el: "Ateş", ni: "Değişken" },
    { ad: "Oğlak", s: "♑", el: "Toprak", ni: "Öncü" },
    { ad: "Kova", s: "♒", el: "Hava", ni: "Sabit" },
    { ad: "Balık", s: "♓", el: "Su", ni: "Değişken" }
  ];

  var GEZEGENLER = [
    { id: "gunes", ad: "Güneş", s: "☉" },
    { id: "ay", ad: "Ay", s: "☽" },
    { id: "merkur", ad: "Merkür", s: "☿" },
    { id: "venus", ad: "Venüs", s: "♀" },
    { id: "mars", ad: "Mars", s: "♂" },
    { id: "jupiter", ad: "Jüpiter", s: "♃" },
    { id: "saturn", ad: "Satürn", s: "♄" },
    { id: "uranus", ad: "Uranüs", s: "♅" },
    { id: "neptun", ad: "Neptün", s: "♆" },
    { id: "pluton", ad: "Plüton", s: "♇" },
    { id: "dugum", ad: "Kuzey Ay Düğümü", s: "☊" }
  ];

  var ACILAR = [
    { ad: "Kavuşum", s: "☌", aci: 0, orb: 8, tur: "notr" },
    { ad: "Sekstil", s: "⚹", aci: 60, orb: 4, tur: "uyum" },
    { ad: "Kare", s: "□", aci: 90, orb: 7, tur: "gerilim" },
    { ad: "Üçgen", s: "△", aci: 120, orb: 7, tur: "uyum" },
    { ad: "Karşıt", s: "☍", aci: 180, orb: 8, tur: "gerilim" }
  ];

  function burcu(lon) {
    var i = Math.floor(norm(lon) / 30);
    var ici = norm(lon) - i * 30;
    var derece = Math.floor(ici);
    var dakika = Math.floor((ici - derece) * 60);
    return { indeks: i, burc: BURCLAR[i], derece: derece, dakika: dakika, ici: ici };
  }

  function dereceYaz(lon) {
    var b = burcu(lon);
    return b.derece + "°" + String(b.dakika).padStart(2, "0") + "′";
  }

  /* --------- doğum haritası --------- */

  function harita(tarihUtc, enlem, boylamDogu, saatVar) {
    var j = jd(tarihUtc);
    var ev = saatVar === false ? null : evler(j, enlem, boylamDogu);

    var noktalar = GEZEGENLER.map(function (g) {
      var lon = boylam(g.id, j);
      var v = g.id === "dugum" ? -0.053 : hiz(g.id, j);
      return {
        id: g.id,
        ad: g.ad,
        s: g.s,
        lon: lon,
        hiz: v,
        retro: g.id !== "gunes" && g.id !== "ay" && g.id !== "dugum" && v < 0,
        konum: burcu(lon),
        ev: ev ? evBul(lon, ev.cusp) : null
      };
    });

    var acilar = [];
    var ana = noktalar.filter(function (n) {
      return n.id !== "dugum";
    });
    if (ev) {
      ana = ana.concat([
        { id: "asc", ad: "Yükselen", s: "AC", lon: ev.asc },
        { id: "mc", ad: "Tepe Noktası", s: "MC", lon: ev.mc }
      ]);
    }
    for (var a = 0; a < ana.length; a++) {
      for (var b = a + 1; b < ana.length; b++) {
        if ((ana[a].id === "asc" && ana[b].id === "mc") || (ana[a].id === "mc" && ana[b].id === "asc")) continue;
        var fark = Math.abs(((ana[a].lon - ana[b].lon + 540) % 360) - 180);
        for (var k = 0; k < ACILAR.length; k++) {
          var A = ACILAR[k];
          var orb = A.orb;
          if (ana[a].id === "gunes" || ana[a].id === "ay" || ana[b].id === "gunes" || ana[b].id === "ay") orb += 2;
          if (/asc|mc/.test(ana[a].id + ana[b].id)) orb = Math.min(orb, 6);
          var sapma = Math.abs(fark - A.aci);
          if (sapma <= orb) {
            acilar.push({ a: ana[a], b: ana[b], aci: A, sapma: sapma });
            break;
          }
        }
      }
    }
    acilar.sort(function (x, y) {
      return x.sapma - y.sapma;
    });

    /* Element ve nitelik dağılımı (Güneş–Plüton + Yükselen) */
    var dagilim = { el: { Ateş: 0, Toprak: 0, Hava: 0, Su: 0 }, ni: { Öncü: 0, Sabit: 0, Değişken: 0 } };
    var agirlik = { gunes: 2, ay: 2, merkur: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1, uranus: 0.5, neptun: 0.5, pluton: 0.5 };
    noktalar.forEach(function (n) {
      if (!agirlik[n.id]) return;
      dagilim.el[n.konum.burc.el] += agirlik[n.id];
      dagilim.ni[n.konum.burc.ni] += agirlik[n.id];
    });
    if (ev) {
      var ab = burcu(ev.asc).burc;
      dagilim.el[ab.el] += 2;
      dagilim.ni[ab.ni] += 2;
    }

    return { jd: j, noktalar: noktalar, evler: ev, acilar: acilar, dagilim: dagilim };
  }

  /* --------- Ay evresi --------- */

  function ayEvresi(tarih) {
    var j = jd(tarih);
    var d = dGun(j);
    var g = gunesGeo(d);
    var a = ayGeo(d, g);
    var uzama = norm(a.lon - g.lon);
    var aydinlik = (1 - cosd(uzama)) / 2;
    var adlar = [
      [0, "Yeni Ay"],
      [22.5, "Hilal (büyüyen)"],
      [67.5, "İlk Dördün"],
      [112.5, "Şişkin Ay (büyüyen)"],
      [157.5, "Dolunay"],
      [202.5, "Şişkin Ay (küçülen)"],
      [247.5, "Son Dördün"],
      [292.5, "Hilal (küçülen)"],
      [337.5, "Yeni Ay"]
    ];
    var ad = adlar[0][1];
    for (var i = 0; i < adlar.length; i++) if (uzama >= adlar[i][0]) ad = adlar[i][1];
    return {
      uzama: uzama,
      aydinlik: aydinlik,
      ad: ad,
      buyuyen: uzama < 180,
      yas: (uzama / 360) * 29.530588,
      ayBurcu: burcu(a.lon)
    };
  }

  /* Ay–Güneş açısının hedef değere ulaştığı sonraki an */
  function sonrakiEvre(tarih, hedef) {
    var j = jd(tarih);
    function f(x) {
      var d = dGun(x);
      var g = gunesGeo(d);
      return ((norm(ayGeo(d, g).lon - g.lon - hedef) + 180) % 360) - 180;
    }
    var adim = 0.5;
    var a = j;
    var fa = f(a);
    for (var k = 0; k < 80; k++) {
      var b = a + adim;
      var fb = f(b);
      if (fa < 0 && fb >= 0 && fb - fa < 90) {
        for (var n = 0; n < 40; n++) {
          var m = (a + b) / 2;
          var fm = f(m);
          if (fm < 0) {
            a = m;
            fa = fm;
          } else b = m;
        }
        return jdTarih((a + b) / 2);
      }
      a = b;
      fa = fb;
    }
    return null;
  }

  /* --------- retro dönemleri --------- */

  function istasyon(ad, j1, j2) {
    /* hız işaretinin değiştiği anı ikiye bölerek bul */
    var h1 = hiz(ad, j1);
    for (var n = 0; n < 30; n++) {
      var m = (j1 + j2) / 2;
      var hm = hiz(ad, m);
      if (hm < 0 === h1 < 0) {
        j1 = m;
        h1 = hm;
      } else j2 = m;
    }
    return (j1 + j2) / 2;
  }

  function retroDonemleri(ad, bas, son) {
    var j = jd(bas);
    var jSon = jd(son);
    var adim = ad === "merkur" || ad === "venus" || ad === "mars" ? 1 : 3;
    var donemler = [];
    var onceki = hiz(ad, j - 120);
    var acik = null;
    /* Dönem başlangıçtan önce başlamış olabilir: geriden tara */
    for (var x = j - 120; x <= jSon + adim; x += adim) {
      var h = hiz(ad, x);
      if (onceki >= 0 && h < 0) acik = { bas: istasyon(ad, x - adim, x) };
      if (onceki < 0 && h >= 0 && acik) {
        acik.son = istasyon(ad, x - adim, x);
        donemler.push(acik);
        acik = null;
      }
      onceki = h;
    }
    if (acik) {
      /* yıl sonunda hâlâ retro: bitişi ileride ara */
      for (var y = jSon; y < jSon + 400; y += adim) {
        if (hiz(ad, y) >= 0) {
          acik.son = istasyon(ad, y - adim, y);
          break;
        }
      }
      donemler.push(acik);
    }
    return donemler
      .filter(function (dn) {
        return dn.son >= j && dn.bas <= jSon;
      })
      .map(function (dn) {
        return {
          bas: jdTarih(dn.bas),
          son: jdTarih(dn.son),
          basLon: boylam(ad, dn.bas),
          sonLon: boylam(ad, dn.son)
        };
      });
  }

  /* --------- dönüşler (transit gezegenin doğum konumuna gelmesi) --------- */

  function gecisler(ad, hedefLon, basJ, sonJ, adim) {
    function f(x) {
      return ((norm(boylam(ad, x) - hedefLon) + 180) % 360) - 180;
    }
    var sonuc = [];
    var a = basJ;
    var fa = f(a);
    for (var b = basJ + adim; b <= sonJ; b += adim) {
      var fb = f(b);
      if ((fa < 0) !== (fb < 0) && Math.abs(fb - fa) < 90) {
        var x0 = a;
        var x1 = b;
        var f0 = fa;
        for (var n = 0; n < 40; n++) {
          var m = (x0 + x1) / 2;
          var fm = f(m);
          if (fm < 0 === f0 < 0) {
            x0 = m;
            f0 = fm;
          } else x1 = m;
        }
        sonuc.push(jdTarih((x0 + x1) / 2));
      }
      a = b;
      fa = fb;
    }
    return sonuc;
  }

  /* Birbirine yakın geçişleri (retro ile 3 temas) tek dönüşte topla */
  function donusler(ad, dogumUtc, yilSayisi, aralikGun) {
    var j0 = jd(dogumUtc);
    var hedef = boylam(ad, j0);
    var adim = ad === "gunes" ? 2 : ad === "jupiter" ? 3 : 5;
    var DONEM = { gunes: 1, ay: 0.0748, merkur: 1, venus: 1, mars: 1.88, jupiter: 11.86, saturn: 29.46, uranus: 84.0, neptun: 164.8, pluton: 248 };
    /* Doğumdan hemen sonraki retro geri geçişleri dönüş sayılmaz. */
    var ilk = j0 + 0.75 * (DONEM[ad] || 1) * 365.25;
    var tumu = gecisler(ad, hedef, ilk, j0 + yilSayisi * 365.25, adim);
    var gruplar = [];
    tumu.forEach(function (t) {
      var son = gruplar[gruplar.length - 1];
      if (son && t - son[son.length - 1] < aralikGun * 86400000) son.push(t);
      else gruplar.push([t]);
    });
    return { hedef: hedef, gruplar: gruplar };
  }

  /* Güneş dönüşü: belli bir yıl içinde Güneş'in doğumdaki boylama döndüğü an */
  function gunesDonusu(dogumUtc, yil) {
    var hedef = boylam("gunes", jd(dogumUtc));
    var tahmin = new Date(Date.UTC(yil, dogumUtc.getUTCMonth(), dogumUtc.getUTCDate(), 12));
    var j = jd(tahmin);
    for (var k = 0; k < 8; k++) {
      var f = ((norm(boylam("gunes", j) - hedef) + 180) % 360) - 180;
      j -= f / 0.9856;
      if (Math.abs(f) < 1e-6) break;
    }
    return jdTarih(j);
  }

  kok.Astro = {
    jd: jd,
    boylam: boylam,
    hiz: hiz,
    evler: evler,
    harita: harita,
    burcu: burcu,
    dereceYaz: dereceYaz,
    ayEvresi: ayEvresi,
    sonrakiEvre: sonrakiEvre,
    retroDonemleri: retroDonemleri,
    donusler: donusler,
    gunesDonusu: gunesDonusu,
    BURCLAR: BURCLAR,
    GEZEGENLER: GEZEGENLER,
    ACILAR: ACILAR,
    norm: norm
  };
})(typeof window !== "undefined" ? window : globalThis);
