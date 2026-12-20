(function () {
  "use strict";

  var data = window.ICERIK || {};
  var videolar = Array.isArray(data.videolar) ? data.videolar : [];
  var galeri = Array.isArray(data.galeri) ? data.galeri : [];
  var site = data.site || {};

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  /* ------------------------------------------------------------
     Yıldız alanı
     ------------------------------------------------------------ */
  var canvas = $("#yildizlar");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");

    var drawStars = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      /* CSS boyutu %100 olduğu için gerçek yerleşim genişliğini buradan okuyoruz. */
      var w = canvas.clientWidth || document.documentElement.clientWidth;
      var h = canvas.clientHeight || document.documentElement.clientHeight;

      if (canvas.width === Math.floor(w * dpr) && canvas.height === Math.floor(h * dpr)) {
        return;
      }

      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var seed = 987654321;
      var rand = function () {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      var count = Math.min(320, Math.round((w * h) / 7800));

      for (var i = 0; i < count; i++) {
        var x = rand() * w;
        var y = rand() * h;
        var r = rand() * 1.15 + 0.25;
        var alpha = rand() * 0.5 + 0.1;

        if (r > 1.18) {
          ctx.beginPath();
          ctx.fillStyle = "rgba(214, 184, 122, 0.07)";
          ctx.arc(x, y, r * 7, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.strokeStyle = "rgba(242, 233, 216, " + alpha * 0.45 + ")";
          ctx.lineWidth = 0.7;
          ctx.moveTo(x - r * 4, y);
          ctx.lineTo(x + r * 4, y);
          ctx.moveTo(x, y - r * 4);
          ctx.lineTo(x, y + r * 4);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.fillStyle = "rgba(242, 233, 216, " + alpha + ")";
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    drawStars();

    var resizeTimer;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(drawStars, 180);
    });
  }

  /* ------------------------------------------------------------
     Hero: örnek doğum haritası
     ------------------------------------------------------------ */
  var wheelEl = $("#chart-wheel");

  function buildWheel() {
    if (!wheelEl) return;

    var c = 360;
    var glyphs = "♈♉♊♋♌♍♎♏♐♑♒♓".split("");

    function pos(angle, radius) {
      var rad = (angle * Math.PI) / 180;
      return [c + Math.cos(rad) * radius, c + Math.sin(rad) * radius];
    }

    function line(a1, r1, a2, r2, extra) {
      var p1 = pos(a1, r1);
      var p2 = pos(a2, r2);
      return (
        '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) +
        '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) +
        '" ' + (extra || "") + "/>"
      );
    }

    var zodiac = "";

    for (var t = 0; t < 72; t++) {
      var tickAngle = t * 5;
      var major = t % 6 === 0;
      zodiac += line(
        tickAngle,
        306,
        tickAngle,
        major ? 322 : 315,
        'stroke="#D6B87A" stroke-opacity="' + (major ? 0.6 : 0.28) + '" stroke-width="' + (major ? 1.3 : 0.7) + '"'
      );
    }

    for (var s = 0; s < 12; s++) {
      zodiac += line(
        s * 30 - 90,
        250,
        s * 30 - 90,
        322,
        'stroke="#D6B87A" stroke-opacity="0.22" stroke-width="0.8"'
      );
    }

    glyphs.forEach(function (glyph, index) {
      var angle = -90 + index * 30 + 15;
      var p = pos(angle, 287);
      zodiac +=
        '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 7).toFixed(1) +
        '" text-anchor="middle" font-size="21" fill="#F2E9D8" fill-opacity="0.72" ' +
        'font-family="Segoe UI Symbol, Noto Sans Symbols, serif">' + glyph + "</text>";
    });

    var houses = "";
    for (var h = 0; h < 12; h++) {
      var houseAngle = -82 + h * 30;
      houses += line(
        houseAngle,
        84,
        houseAngle,
        238,
        'stroke="#D6B87A" stroke-opacity="' + (h % 3 === 0 ? "0.3" : "0.13") +
          '" stroke-width="' + (h % 3 === 0 ? "1" : "0.7") + '"'
      );
      var hp = pos(houseAngle + 14, 253);
      houses +=
        '<text x="' + hp[0].toFixed(1) + '" y="' + (hp[1] + 3).toFixed(1) +
        '" text-anchor="middle" font-size="9" fill="#F2E9D8" fill-opacity="0.36" ' +
        'font-family="Karla, sans-serif">' + (h + 1) + "</text>";
    }

    var planets = [
      { glyph: "☉", angle: 118, size: 0.62 },
      { glyph: "☽", angle: 298, size: 0.8 },
      { glyph: "☿", angle: 138, size: 0.44 },
      { glyph: "♀", angle: 96, size: 0.53 },
      { glyph: "♂", angle: 212, size: 0.7 },
      { glyph: "♃", angle: 252, size: 0.58 },
      { glyph: "♄", angle: 332, size: 0.66 },
      { glyph: "♅", angle: 42, size: 0.48 },
      { glyph: "♆", angle: 274, size: 0.4 },
      { glyph: "♇", angle: 228, size: 0.86 }
    ];

    planets.forEach(function (planet) {
      planet.radius = 112 + planet.size * 108;
      planet.point = pos(planet.angle, planet.radius);
    });

    var aspects = [
      [0, 1, "#C98E93", 0.3],
      [0, 6, "#D6B87A", 0.18],
      [1, 4, "#D6B87A", 0.16],
      [2, 3, "#D6B87A", 0.2],
      [5, 8, "#C98E93", 0.18],
      [6, 9, "#D6B87A", 0.16]
    ].map(function (aspect) {
      var a = planets[aspect[0]].point;
      var b = planets[aspect[1]].point;
      return (
        '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) +
        '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) +
        '" stroke="' + aspect[2] + '" stroke-opacity="' + aspect[3] + '" stroke-width="1"/>'
      );
    }).join("");

    var planetNames = {
      "☉": ["Güneş", "irade, kimlik, yön"],
      "☽": ["Ay", "duygu, ihtiyaç, alışkanlık"],
      "☿": ["Merkür", "düşünce, dil, öğrenme"],
      "♀": ["Venüs", "değer, ilişki, güzellik"],
      "♂": ["Mars", "istek, cesaret, mücadele"],
      "♃": ["Jüpiter", "büyüme, anlam, şans"],
      "♄": ["Satürn", "sınır, sorumluluk, zaman"],
      "♅": ["Uranüs", "özgürlük, kırılma, yenilik"],
      "♆": ["Neptün", "hayal, sezgi, erime"],
      "♇": ["Plüton", "dönüşüm, güç, derinlik"]
    };

    var planetMarkup = planets.map(function (planet) {
      var p = planet.point;
      var outer = pos(planet.angle, planet.radius + 17);
      var outer2 = pos(planet.angle, planet.radius + 25);
      var info = planetNames[planet.glyph] || ["Gezegen", ""];
      return (
        '<g class="wheel-planet" tabindex="0" data-ad="' + info[0] + '" data-not="' + info[1] +
        '" aria-label="' + info[0] + ', ' + info[1] + '">' +
        '<circle class="halo" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) +
        '" r="25" fill="#D6B87A"/>' +
        '<line x1="' + outer[0].toFixed(1) + '" y1="' + outer[1].toFixed(1) +
        '" x2="' + outer2[0].toFixed(1) + '" y2="' + outer2[1].toFixed(1) +
        '" stroke="#D6B87A" stroke-opacity="0.4"/>' +
        '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) +
        '" r="14" fill="#0C142B" stroke="#D6B87A" stroke-opacity="0.55"/>' +
        '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 5.5).toFixed(1) +
        '" text-anchor="middle" font-size="17" fill="#F2E9D8" ' +
        'font-family="Segoe UI Symbol, Noto Sans Symbols, serif">' + planet.glyph + "</text>" +
        "</g>"
      );
    }).join("");

    var svg =
      '<svg class="wheel-svg" viewBox="0 0 720 720" role="group" ' +
      'aria-label="Örnek doğum haritası. Gezegen simgelerine gelerek neyi temsil ettiklerini okuyabilirsin.">' +
      "<defs>" +
      '<radialGradient id="wheelFill" cx="50%" cy="46%" r="55%">' +
      '<stop offset="0" stop-color="#141E3B" stop-opacity="0.75"/>' +
      '<stop offset="0.68" stop-color="#0C142B" stop-opacity="0.5"/>' +
      '<stop offset="1" stop-color="#0A1024" stop-opacity="0"/>' +
      "</radialGradient>" +
      "</defs>" +
      '<circle cx="360" cy="360" r="332" fill="url(#wheelFill)"/>' +
      '<circle cx="360" cy="360" r="332" fill="none" stroke="#D6B87A" stroke-opacity="0.2" stroke-dasharray="1 9"/>' +
      '<g class="wheel-rotor">' +
      '<circle cx="360" cy="360" r="322" fill="none" stroke="#D6B87A" stroke-opacity="0.45" stroke-width="1.1"/>' +
      '<circle cx="360" cy="360" r="306" fill="none" stroke="#D6B87A" stroke-opacity="0.3"/>' +
      '<circle cx="360" cy="360" r="250" fill="none" stroke="#D6B87A" stroke-opacity="0.24"/>' +
      zodiac +
      "</g>" +
      '<circle cx="360" cy="360" r="238" fill="none" stroke="#D6B87A" stroke-opacity="0.22"/>' +
      '<circle cx="360" cy="360" r="168" fill="none" stroke="#D6B87A" stroke-opacity="0.14"/>' +
      '<circle cx="360" cy="360" r="76" fill="none" stroke="#D6B87A" stroke-opacity="0.28"/>' +
      houses +
      aspects +
      planetMarkup +
      '<circle cx="360" cy="360" r="46" fill="none" stroke="#D6B87A" stroke-opacity="0.22" stroke-dasharray="2 6"/>' +
      '<path d="M360 338 364 356 382 360 364 364 360 382 356 364 338 360 356 356Z" fill="#D6B87A" fill-opacity="0.85"/>' +
      '<circle cx="360" cy="360" r="3" fill="#0A1024"/>' +
      "</svg>";

    wheelEl.innerHTML = svg;
  }

  buildWheel();

  /* Çarktaki gezegenlerin üzerine gelince alttaki yazı güncellenir. */
  (function () {
    var caption = $("#art-caption");
    if (!wheelEl || !caption) return;

    var defaultText = caption.textContent;

    function showPlanet(target) {
      var group = target.closest ? target.closest("[data-ad]") : null;
      if (!group) return;
      var name = group.getAttribute("data-ad");
      var note = group.getAttribute("data-not");
      caption.textContent = name + " · " + note;
      caption.classList.add("is-active");
    }

    function resetPlanet() {
      caption.textContent = defaultText;
      caption.classList.remove("is-active");
    }

    wheelEl.addEventListener("pointerover", function (event) {
      showPlanet(event.target);
    });

    wheelEl.addEventListener("pointerleave", resetPlanet);

    wheelEl.addEventListener("focusin", function (event) {
      showPlanet(event.target);
    });

    wheelEl.addEventListener("focusout", function (event) {
      if (!wheelEl.contains(event.relatedTarget)) resetPlanet();
    });
  })();

  /* ------------------------------------------------------------
     Videolar
     ------------------------------------------------------------ */
  var filtersEl = $("#filters");
  var featuredEl = $("#featured-video");
  var playlistEl = $("#playlist");
  var videoCountEl = $("#video-count");

  var activeKategori = "hepsi";
  var aramaMetni = "";
  var activeId = videolar.length ? videolar[0].id : null;

  var PLAY_ICON =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5 15.5 10 7 15.5Z" fill="currentColor"/></svg>';

  function ytId(value) {
    if (!value) return "";
    var input = String(value).trim();
    if (/^[\w-]{11}$/.test(input)) return input;
    var match = input.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/);
    return match ? match[1] : "";
  }

  function coverFor(video) {
    if (video.kapak) return video.kapak;
    var id = ytId(video.youtube);
    if (id) return "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
    return "assets/gorseller/kapak-1.svg";
  }

  function numFor(video) {
    var index = videolar.indexOf(video);
    return pad(index >= 0 ? index + 1 : 1);
  }

  function categories() {
    var seen = [];
    videolar.forEach(function (video) {
      if (video.kategori && seen.indexOf(video.kategori) === -1) {
        seen.push(video.kategori);
      }
    });
    return seen;
  }

  /* İzlenen dersler tarayıcıda saklanır (localStorage). */
  var WATCH_KEY = "yildiz-haritasi:izlenen";
  var progressEl = $("#lesson-progress");
  var progressFill = $("#progress-fill");
  var progressText = $("#progress-text");
  var progressReset = $("#progress-reset");

  function readWatched() {
    try {
      var raw = window.localStorage.getItem(WATCH_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function saveWatched(ids) {
    try {
      window.localStorage.setItem(WATCH_KEY, JSON.stringify(ids));
    } catch (error) {
      /* Depolama kapalıysa işaret yalnızca bu oturumda kalır. */
    }
  }

  var watched = readWatched().filter(function (id) {
    return videolar.some(function (video) { return video.id === id; });
  });

  function isWatched(id) {
    return watched.indexOf(id) !== -1;
  }

  function renderProgress() {
    if (!progressEl) return;

    if (!videolar.length) {
      progressEl.hidden = true;
      return;
    }

    progressEl.hidden = false;

    var percent = Math.round((watched.length / videolar.length) * 100);
    if (progressFill) progressFill.style.width = percent + "%";
    if (progressText) {
      progressText.textContent = watched.length + " / " + videolar.length + " ders izlendi";
    }
    if (progressReset) progressReset.hidden = watched.length === 0;
  }

  function toggleWatch(id, button) {
    var index = watched.indexOf(id);
    var nowWatched = index === -1;

    if (nowWatched) watched.push(id);
    else watched.splice(index, 1);

    saveWatched(watched);

    button.classList.toggle("is-watched", nowWatched);
    button.setAttribute("aria-pressed", nowWatched ? "true" : "false");

    var video = videoById(id);
    button.setAttribute(
      "aria-label",
      (nowWatched ? "İzledi işaretini kaldır: " : "İzledim olarak işaretle: ") +
        (video ? video.baslik : "ders")
    );

    renderProgress();
  }

  function renderFilters() {
    if (!filtersEl) return;
    var list = ["hepsi"].concat(categories());
    filtersEl.innerHTML = list.map(function (category) {
      var label = category === "hepsi" ? "Tümü" : category;
      return (
        '<button type="button" data-filter="' + esc(category) + '" aria-pressed="' +
        (category === activeKategori ? "true" : "false") + '">' + esc(label) + "</button>"
      );
    }).join("");
  }

  function normalize(value) {
    return String(value == null ? "" : value).toLocaleLowerCase("tr");
  }

  function filteredVideos() {
    var query = normalize(aramaMetni.trim());

    return videolar.filter(function (video) {
      if (activeKategori !== "hepsi" && video.kategori !== activeKategori) {
        return false;
      }
      if (!query) return true;
      var haystack = normalize(
        [video.baslik, video.aciklama, video.kategori, video.sure].join(" ")
      );
      return haystack.indexOf(query) !== -1;
    });
  }

  function emptyMarkup() {
    var message = aramaMetni.trim()
      ? "“" + aramaMetni.trim() + "” için bir ders bulunamadı. Başka bir kelime dene ya da filtreyi kaldır."
      : "Bu konuda henüz bir ders yok. Yakında burada olacak.";
    return '<div class="video-empty"><p>' + esc(message) + "</p></div>";
  }

  function featuredMarkup(video) {
    if (!video) return emptyMarkup();

    var cover = coverFor(video);
    var status = video.yakinda
      ? '<span class="badge">Yakında</span>'
      : video.sure
        ? '<span class="badge badge-duration">' + esc(video.sure) + "</span>"
        : "";

    return (
      '<article class="featured">' +
      '<button type="button" class="featured-cover" data-video-id="' + esc(video.id) + '">' +
      '<img src="' + esc(cover) + '" alt="' + esc(video.baslik) + ' dersinin kapak görseli">' +
      '<span class="cover-veil" aria-hidden="true"></span>' +
      '<span class="play" aria-hidden="true">' + PLAY_ICON + "</span>" +
      status +
      "</button>" +
      '<div class="featured-info">' +
      '<div class="lesson-meta"><span>Ders ' + numFor(video) + "</span>" +
      '<span class="lesson-cat">' + esc(video.kategori || "Ders") + "</span></div>" +
      "<h3><button type=\"button\" class=\"title-btn\" data-video-id=\"" + esc(video.id) + '">' +
      esc(video.baslik) + "</button></h3>" +
      "<p>" + esc(video.aciklama || "") + "</p>" +
      "</div>" +
      "</article>"
    );
  }

  function watchIcon() {
    return (
      '<svg viewBox="0 0 20 20" aria-hidden="true">' +
      '<path d="M4 10.5 8.5 15 16 5.5" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round"/></svg>'
    );
  }

  function playlistMarkup(list) {
    return list.map(function (video) {
      var active = video.id === activeId ? " is-active" : "";
      var watched = isWatched(video.id);
      var meta = [video.kategori, video.sure].filter(Boolean).join(" / ");
      return (
        '<li class="playlist-row">' +
        '<button type="button" class="playlist-item' + active + '" data-video-id="' +
        esc(video.id) + '">' +
        '<span class="num">' + numFor(video) + "</span>" +
        '<span class="thumb"><img src="' + esc(coverFor(video)) + '" alt="" loading="lazy"></span>' +
        '<span class="pl-text"><strong>' + esc(video.baslik) + "</strong>" +
        "<span>" + esc(meta) + "</span></span>" +
        "</button>" +
        '<button type="button" class="watch-toggle' + (watched ? " is-watched" : "") +
        '" data-watch-id="' + esc(video.id) + '" aria-pressed="' + (watched ? "true" : "false") +
        '" aria-label="' + (watched ? "İzledi işaretini kaldır: " : "İzledim olarak işaretle: ") +
        esc(video.baslik) + '">' + watchIcon() + "</button>" +
        "</li>"
      );
    }).join("");
  }

  function renderVideos() {
    if (!featuredEl || !playlistEl) return;

    var list = filteredVideos();

    if (!list.some(function (video) { return video.id === activeId; })) {
      activeId = list.length ? list[0].id : null;
    }

    var active = null;
    list.forEach(function (video) {
      if (video.id === activeId) active = video;
    });

    featuredEl.innerHTML = list.length ? featuredMarkup(active) : emptyMarkup();
    playlistEl.innerHTML = list.length
      ? playlistMarkup(list)
      : '<li class="playlist-empty">' +
        esc(aramaMetni.trim() ? "Eşleşen ders yok." : "Bu listede henüz ders yok.") +
        "</li>";

    if (videoCountEl) {
      videoCountEl.textContent =
        list.length === videolar.length
          ? videolar.length + " ders"
          : list.length + " / " + videolar.length + " ders";
    }

    renderProgress();
  }

  function videoById(id) {
    var found = null;
    videolar.forEach(function (video) {
      if (video.id === id) found = video;
    });
    return found;
  }

  function mimeFor(src) {
    if (/\.webm(\?|$)/i.test(src)) return "video/webm";
    if (/\.(ogv|ogg)(\?|$)/i.test(src)) return "video/ogg";
    if (/\.mov(\?|$)/i.test(src)) return "video/quicktime";
    return "video/mp4";
  }

  function mediaMarkup(video) {
    var id = ytId(video.youtube);

    if (id) {
      return (
        '<iframe src="https://www.youtube-nocookie.com/embed/' + id +
        '?autoplay=1&rel=0&modestbranding=1" title="' + esc(video.baslik) +
        '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
        "allowfullscreen></iframe>"
      );
    }

    if (video.src) {
      return (
        '<video controls autoplay playsinline poster="' + esc(coverFor(video)) + '">' +
        '<source src="' + esc(video.src) + '" type="' + mimeFor(video.src) + '">' +
        "Tarayıcın videoyu oynatamıyor." +
        "</video>"
      );
    }

    var message = video.yakinda
      ? "Bu ders henüz yayında değil."
      : "Bu dersin video bağlantısı henüz eklenmedi.";

    return (
      '<div class="video-unavailable" style="background-image:url(&quot;' + esc(coverFor(video)) + '&quot;)">' +
      '<div class="unavailable-inner">' +
      '<span class="unavailable-symbol" aria-hidden="true">✶</span>' +
      "<p>" + esc(message) + "</p>" +
      "<small>Yayına girdiğinde burada izleyebilirsin.</small>" +
      "</div></div>"
    );
  }

  var videoDialog = $("#video-dialog");

  function syncScrollLock() {
    var open = document.querySelector("dialog[open]");
    document.body.classList.toggle("no-scroll", Boolean(open));
  }

  var currentVideo = null;
  var videoPrev = $("#video-prev");
  var videoNext = $("#video-next");
  var videoWatched = $("#video-watched");

  function dialogSteps(video) {
    var list = filteredVideos();
    if (list.length < 2) list = videolar;
    var index = list.indexOf(video);
    return {
      list: list,
      index: index,
      prev: index > 0 ? list[index - 1] : null,
      next: index > -1 && index < list.length - 1 ? list[index + 1] : null
    };
  }

  function updateDialogNav(video) {
    var steps = dialogSteps(video);

    if (videoPrev) {
      videoPrev.disabled = !steps.prev;
      videoPrev.setAttribute(
        "aria-label",
        steps.prev ? "Önceki ders: " + steps.prev.baslik : "Önceki ders yok"
      );
    }

    if (videoNext) {
      videoNext.disabled = !steps.next;
      videoNext.setAttribute(
        "aria-label",
        steps.next ? "Sonraki ders: " + steps.next.baslik : "Sonraki ders yok"
      );
    }

    if (videoWatched) {
      var watchedNow = isWatched(video.id);
      videoWatched.setAttribute("aria-pressed", watchedNow ? "true" : "false");
      videoWatched.innerHTML =
        watchIcon() +
        "<span>" + (watchedNow ? "İzledim" : "İzledim olarak işaretle") + "</span>";
    }
  }

  function goToVideo(video) {
    if (!video) return;
    currentVideo = video;
    activeId = video.id;

    var kicker = $("#video-kicker");
    var title = $("#video-dialog-title");
    var description = $("#video-description");
    var media = $("#video-media");

    if (kicker) kicker.textContent = "Ders " + numFor(video) + " / " + (video.kategori || "Ders");
    if (title) title.textContent = video.baslik;
    if (description) description.textContent = video.aciklama || "";
    if (media) media.innerHTML = mediaMarkup(video);

    updateDialogNav(video);
    renderVideos();
    rememberLesson(video.id);
  }

  function openVideo(video) {
    if (!video || !videoDialog) return;

    currentVideo = video;

    var kicker = $("#video-kicker");
    var title = $("#video-dialog-title");
    var description = $("#video-description");
    var media = $("#video-media");

    if (kicker) kicker.textContent = "Ders " + numFor(video) + " / " + (video.kategori || "Ders");
    if (title) title.textContent = video.baslik;
    if (description) description.textContent = video.aciklama || "";
    if (media) media.innerHTML = mediaMarkup(video);
    updateDialogNav(video);
    rememberLesson(video.id);

    if (typeof videoDialog.showModal === "function") {
      videoDialog.showModal();
    } else {
      videoDialog.setAttribute("open", "");
    }
    syncScrollLock();
  }

  if (videoPrev) {
    videoPrev.addEventListener("click", function () {
      if (currentVideo) goToVideo(dialogSteps(currentVideo).prev);
    });
  }

  if (videoNext) {
    videoNext.addEventListener("click", function () {
      if (currentVideo) goToVideo(dialogSteps(currentVideo).next);
    });
  }

  if (videoWatched) {
    videoWatched.addEventListener("click", function () {
      if (!currentVideo) return;
      var id = currentVideo.id;
      var index = watched.indexOf(id);
      var nowWatched = index === -1;
      if (nowWatched) watched.push(id);
      else watched.splice(index, 1);
      saveWatched(watched);
      renderVideos();
      updateDialogNav(currentVideo);
    });
  }

  if (filtersEl) {
    filtersEl.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-filter]");
      if (!button) return;
      activeKategori = button.getAttribute("data-filter");
      $$("button[data-filter]", filtersEl).forEach(function (item) {
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      });
      renderVideos();
    });
  }

  document.addEventListener("click", function (event) {
    var watchButton = event.target.closest("[data-watch-id]");
    if (watchButton) {
      toggleWatch(watchButton.getAttribute("data-watch-id"), watchButton);
      return;
    }

    var signTrigger = event.target.closest("[data-sign-index]");
    if (signTrigger) {
      openSign(Number(signTrigger.getAttribute("data-sign-index")));
      return;
    }

    var trigger = event.target.closest("[data-video-id]");
    if (!trigger) return;
    var id = trigger.getAttribute("data-video-id");
    var video = videoById(id);
    if (!video) return;
    activeId = id;
    renderVideos();
    openVideo(video);
  });

  if (videoDialog) {
    videoDialog.addEventListener("click", function (event) {
      if (event.target === videoDialog) videoDialog.close();
    });
    videoDialog.addEventListener("close", function () {
      var media = $("#video-media");
      if (media) media.innerHTML = "";
      currentVideo = null;
      rememberLesson(null);
      syncScrollLock();
    });
  }

  var searchInput = $("#ders-ara");

  if (searchInput) {
    var onSearch = function () {
      aramaMetni = searchInput.value;
      renderVideos();
    };
    searchInput.addEventListener("input", onSearch);
    searchInput.addEventListener("search", onSearch);
  }

  if (progressReset) {
    progressReset.addEventListener("click", function () {
      watched = [];
      saveWatched(watched);
      renderVideos();
      renderProgress();
    });
  }

  renderFilters();
  renderVideos();

  /* ------------------------------------------------------------
     Galeri ve ışık kutusu
     ------------------------------------------------------------ */
  var galleryEl = $("#gallery");

  function renderGallery() {
    if (!galleryEl) return;
    galleryEl.innerHTML = galeri.map(function (item, index) {
      return (
        '<figure class="gallery-item">' +
        '<button type="button" class="gallery-btn" data-gallery-index="' + index + '">' +
        '<img src="' + esc(item.src) + '" alt="' + esc(item.alt || item.baslik || "") +
        '" width="' + esc(item.genislik || 1200) + '" height="' + esc(item.yukseklik || 1500) +
        '" loading="lazy" decoding="async">' +
        "</button>" +
        "<figcaption>" +
        '<span class="gallery-title">' + esc(item.baslik || "") + "</span>" +
        '<span class="gallery-desc">' + esc(item.aciklama || "") + "</span>" +
        "</figcaption>" +
        "</figure>"
      );
    }).join("");
  }

  renderGallery();

  var lightbox = $("#lightbox");
  var lightboxImage = $("#lightbox-image");
  var lightboxTitle = $("#lightbox-title");
  var lightboxDescription = $("#lightbox-description");
  var lightboxCounter = $("#lightbox-counter");
  var lightboxPrev = $("#lightbox-prev");
  var lightboxNext = $("#lightbox-next");
  var galleryIndex = 0;

  function updateLightbox() {
    if (!galeri.length) return;
    galleryIndex = (galleryIndex + galeri.length) % galeri.length;
    var item = galeri[galleryIndex];

    if (lightboxImage) {
      lightboxImage.src = item.src;
      lightboxImage.alt = item.alt || item.baslik || "";
    }
    if (lightboxTitle) lightboxTitle.textContent = item.baslik || "";
    if (lightboxDescription) lightboxDescription.textContent = item.aciklama || "";
    if (lightboxCounter) {
      lightboxCounter.textContent = galleryIndex + 1 + " / " + galeri.length;
    }
    if (lightboxPrev) lightboxPrev.hidden = galeri.length < 2;
    if (lightboxNext) lightboxNext.hidden = galeri.length < 2;
  }

  function openLightbox(index) {
    galleryIndex = index;
    updateLightbox();
    if (!lightbox) return;
    if (typeof lightbox.showModal === "function") {
      lightbox.showModal();
    } else {
      lightbox.setAttribute("open", "");
    }
    syncScrollLock();
  }

  if (galleryEl) {
    galleryEl.addEventListener("click", function (event) {
      var button = event.target.closest("[data-gallery-index]");
      if (!button) return;
      openLightbox(Number(button.getAttribute("data-gallery-index")));
    });
  }

  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", function () {
      galleryIndex -= 1;
      updateLightbox();
    });
  }

  if (lightboxNext) {
    lightboxNext.addEventListener("click", function () {
      galleryIndex += 1;
      updateLightbox();
    });
  }

  if (lightbox) {
    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        galleryIndex -= 1;
        updateLightbox();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        galleryIndex += 1;
        updateLightbox();
      }
    });
    lightbox.addEventListener("close", syncScrollLock);
  }

  $$("[data-close-dialog]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (videoDialog) videoDialog.close();
    });
  });

  $$("[data-close-lightbox]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (lightbox) lightbox.close();
    });
  });

  /* ------------------------------------------------------------
     Burçlar
     ------------------------------------------------------------ */
  var burclar = Array.isArray(data.burclar) ? data.burclar : [];
  var ELEMENTLER = ["Ateş", "Toprak", "Hava", "Su"];
  var signFiltersEl = $("#sign-filters");
  var signGridEl = $("#sign-grid");
  var signDialog = $("#sign-dialog");
  var activeElement = "hepsi";

  function renderSignFilters() {
    if (!signFiltersEl) return;
    var list = ["hepsi"].concat(ELEMENTLER);
    signFiltersEl.innerHTML = list
      .map(function (element) {
        var label = element === "hepsi" ? "Tümü" : element;
        return (
          '<button type="button" data-element="' + esc(element) + '" aria-pressed="' +
          (element === activeElement ? "true" : "false") + '">' + esc(label) + "</button>"
        );
      })
      .join("");
  }

  function visibleSigns() {
    return burclar.filter(function (sign) {
      return activeElement === "hepsi" || sign.element === activeElement;
    });
  }

  function glyphText(value) {
    /* Sembolün renkli emoji yerine metin olarak çizilmesi için. */
    return esc(value) + "\uFE0E";
  }

  function renderSignGrid() {
    if (!signGridEl) return;
    signGridEl.innerHTML = visibleSigns()
      .map(function (sign) {
        var index = burclar.indexOf(sign);
        return (
          '<li><button type="button" class="sign-card" data-sign-index="' + index + '">' +
          '<span class="sign-card-glyph" aria-hidden="true">' + glyphText(sign.sembol) + "</span>" +
          '<span class="sign-card-name">' + esc(sign.ad) + "</span>" +
          '<span class="sign-card-dates">' + esc(sign.tarih) + "</span>" +
          '<span class="sign-card-el">' + esc(sign.element) + " elementi</span>" +
          "</button></li>"
        );
      })
      .join("");
  }

  /* "AA-GG" biçimindeki tarihin hangi burca düştüğünü bulur. */
  function signIndexFor(mmdd) {
    for (var i = 0; i < burclar.length; i++) {
      var sign = burclar[i];
      var start = sign.baslangic;
      var end = sign.bitis;
      var inside =
        start <= end
          ? mmdd >= start && mmdd <= end
          : mmdd >= start || mmdd <= end;
      if (inside) return i;
    }
    return -1;
  }

  function setText(selector, value) {
    var el = $(selector);
    if (el) el.textContent = value == null ? "" : value;
  }

  function fillSign(index) {
    var sign = burclar[index];
    if (!sign) return;

    setText("#sign-glyph", sign.sembol + "\uFE0E");
    setText("#sign-kicker", sign.element + " elementi · " + sign.nitelik);
    setText("#sign-title", sign.ad);
    setText("#sign-keywords", sign.anahtar || "");
    setText("#sign-desc", sign.aciklama || "");
    setText("#sign-dates", sign.tarih || "");
    setText("#sign-element", sign.element || "");
    setText("#sign-mode", sign.nitelik || "");
    setText("#sign-ruler", sign.yonetici || "");
    setText("#sign-strength", sign.guc || "");
    setText("#sign-shadow", sign.golge || "");
  }

  function openSign(index) {
    if (!signDialog || !burclar[index]) return;
    fillSign(index);
    if (typeof signDialog.showModal === "function") {
      signDialog.showModal();
    } else {
      signDialog.setAttribute("open", "");
    }
    syncScrollLock();
  }

  if (signFiltersEl) {
    signFiltersEl.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-element]");
      if (!button) return;
      activeElement = button.getAttribute("data-element");
      $$("button[data-element]", signFiltersEl).forEach(function (item) {
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      });
      renderSignGrid();
    });
  }

  if (signDialog) {
    signDialog.addEventListener("click", function (event) {
      if (event.target === signDialog) signDialog.close();
    });
    signDialog.addEventListener("close", syncScrollLock);
  }

  $$("[data-close-sign]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (signDialog) signDialog.close();
    });
  });

  var signFinder = $("#sign-finder");
  var dateInput = $("#dogum-tarihi");
  var signResult = $("#sign-result");

  if (signFinder && dateInput && signResult) {
    signFinder.addEventListener("submit", function (event) {
      event.preventDefault();

      var value = dateInput.value;
      if (!value) {
        signResult.innerHTML =
          '<p class="sign-result-empty">Önce doğum tarihini seç.</p>';
        dateInput.focus();
        return;
      }

      var parts = value.split("-");
      var index = parts.length === 3 ? signIndexFor(parts[1] + "-" + parts[2]) : -1;

      if (index < 0) {
        signResult.innerHTML =
          '<p class="sign-result-empty">Tarih okunamadı, tekrar dene.</p>';
        return;
      }

      var sign = burclar[index];
      signResult.innerHTML =
        '<span class="result-glyph" aria-hidden="true">' + glyphText(sign.sembol) + "</span>" +
        '<div class="result-text">' +
        '<p class="result-name">Güneş burcun: <strong>' + esc(sign.ad) + "</strong></p>" +
        '<p class="result-meta">' + esc(sign.tarih) + " · " + esc(sign.element) +
        " elementi · " + esc(sign.yonetici) + "</p></div>" +
        '<button type="button" class="link-quiet" data-sign-index="' + index +
        '">Ayrıntıları gör</button>';
    });
  }

  renderSignFilters();
  renderSignGrid();

  /* ------------------------------------------------------------
     Ders bağlantısı: ?ders=... ile doğrudan açma + kopyalama
     ------------------------------------------------------------ */
  var COPY_ICON =
    '<svg viewBox="0 0 20 20" aria-hidden="true">' +
    '<rect x="7" y="7" width="9" height="9" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
    '<path d="M13 4.6V4a1.4 1.4 0 0 0-1.4-1.4H5.4A1.4 1.4 0 0 0 4 4v6.2A1.4 1.4 0 0 0 5.4 11.6h.6" ' +
    'fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

  var CHECK_ICON =
    '<svg viewBox="0 0 20 20" aria-hidden="true">' +
    '<path d="M4 10.5 8.5 15 16 5.5" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var copyButton = $("#video-copy");

  function lessonLink(id) {
    var url = new URL(window.location.href);
    url.hash = "";
    if (id) url.searchParams.set("ders", id);
    else url.searchParams.delete("ders");
    return url.toString();
  }

  function rememberLesson(id) {
    if (!window.history || !window.history.replaceState) return;
    try {
      window.history.replaceState(null, "", lessonLink(id));
    } catch (error) {
      /* file:// gibi kısıtlı ortamlarda sessizce geç. */
    }
  }

  function flashCopy(ok) {
    if (!copyButton) return;
    copyButton.innerHTML = ok ? CHECK_ICON : COPY_ICON;
    copyButton.classList.toggle("is-copied", ok);
    copyButton.setAttribute(
      "aria-label",
      ok ? "Dersin bağlantısı kopyalandı" : "Dersin bağlantısını kopyala"
    );
    window.setTimeout(function () {
      copyButton.innerHTML = COPY_ICON;
      copyButton.classList.remove("is-copied");
      copyButton.setAttribute("aria-label", "Dersin bağlantısını kopyala");
    }, 2200);
  }

  if (copyButton) {
    copyButton.innerHTML = COPY_ICON;
    copyButton.addEventListener("click", function () {
      if (!currentVideo) return;
      var link = lessonLink(currentVideo.id);

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(
          function () { flashCopy(true); },
          function () { flashCopy(false); }
        );
        return;
      }

      var field = document.createElement("textarea");
      field.value = link;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      var copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (error) {
        copied = false;
      }
      document.body.removeChild(field);
      flashCopy(copied);
    });
  }

  function lessonFromUrl() {
    var id = "";
    try {
      id = new URL(window.location.href).searchParams.get("ders") || "";
    } catch (error) {
      id = "";
    }
    return id ? videoById(id) : null;
  }

  var linkedVideo = lessonFromUrl();
  if (linkedVideo) {
    window.setTimeout(function () {
      activeId = linkedVideo.id;
      renderVideos();
      openVideo(linkedVideo);
    }, 260);
  }

  /* ------------------------------------------------------------
     Menü ve gezinme
     ------------------------------------------------------------ */
  var header = $("#site-header");
  var menuToggle = $("#menu-toggle");
  var mainNav = $("#ana-menu");

  function closeMenu() {
    if (!menuToggle || !mainNav) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Menüyü aç");
    mainNav.classList.remove("nav-open");
  }

  if (header) {
    var updateHeader = function () {
      header.classList.toggle("scrolled", window.scrollY > 20);
    };
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  if (menuToggle && mainNav) {
    var sonDokunus = 0;
    menuToggle.addEventListener("click", function () {
      /* Bazı cihazlarda tek dokunuş iki tıklama üretir; menü açılıp hemen kapanmasın */
      var simdi = Date.now();
      if (simdi - sonDokunus < 400) return;
      sonDokunus = simdi;
      var isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", isOpen ? "false" : "true");
      menuToggle.setAttribute("aria-label", isOpen ? "Menüyü aç" : "Menüyü kapat");
      mainNav.classList.toggle("nav-open", !isOpen);
    });

    mainNav.addEventListener("click", function (event) {
      if (event.target.tagName === "A") closeMenu();
    });

    document.addEventListener("click", function (event) {
      if (!mainNav.classList.contains("nav-open")) return;
      if (mainNav.contains(event.target) || menuToggle.contains(event.target)) return;
      closeMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) closeMenu();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });
  }

  var navLinks = $$(".main-nav a");
  var sectionLinks = {};
  var observedSections = [];

  navLinks.forEach(function (link) {
    var hash = link.getAttribute("href");
    if (!hash || hash.charAt(0) !== "#") return;
    var id = hash.slice(1);
    var section = document.getElementById(id);
    if (!section) return;
    sectionLinks[id] = link;
    observedSections.push(section);
  });

  if ("IntersectionObserver" in window && observedSections.length) {
    var visible = new Set();

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            visible.add(entry.target.id);
          } else {
            visible.delete(entry.target.id);
          }
        });

        if (!visible.size) return;

        var current = null;
        var closest = Infinity;
        visible.forEach(function (id) {
          var section = document.getElementById(id);
          if (!section) return;
          var distance = Math.abs(section.getBoundingClientRect().top - 120);
          if (distance < closest) {
            closest = distance;
            current = id;
          }
        });

        navLinks.forEach(function (link) {
          link.classList.toggle("is-current", link === sectionLinks[current]);
        });
      },
      { rootMargin: "-20% 0px -55% 0px" }
    );

    observedSections.forEach(function (section) {
      observer.observe(section);
    });
  }

  /* ------------------------------------------------------------
     Hero paralaksı
     ------------------------------------------------------------ */
  var hero = $(".hero");
  var heroArt = $(".hero-art");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  if (hero && heroArt && finePointer && !reduceMotion) {
    hero.addEventListener("mousemove", function (event) {
      var rect = hero.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width - 0.5;
      var py = (event.clientY - rect.top) / rect.height - 0.5;
      heroArt.style.setProperty("--px", px.toFixed(3));
      heroArt.style.setProperty("--py", py.toFixed(3));
    });

    hero.addEventListener("mouseleave", function () {
      heroArt.style.setProperty("--px", "0");
      heroArt.style.setProperty("--py", "0");
    });
  }

  /* ------------------------------------------------------------
     İletişim bağlantıları
     ------------------------------------------------------------ */
  if (site.eposta) {
    var mailLink = $("#iletisim-mail");
    if (mailLink) mailLink.setAttribute("href", "mailto:" + site.eposta);
  }

  if (site.instagram) {
    var instagramLink = $("#iletisim-instagram");
    if (instagramLink) instagramLink.setAttribute("href", site.instagram);
  }

  if (site.youtube) {
    var youtubeLink = $("#iletisim-youtube");
    if (youtubeLink) youtubeLink.setAttribute("href", site.youtube);
  }

  var yearEl = $("#yil");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  var heroCount = $("#hero-ders-sayisi");
  if (heroCount) heroCount.textContent = videolar.length + " ders";

  /* ------------------------------------------------------------
     Panelden düzenlenen metinler
     ------------------------------------------------------------ */
  var metin = (site && site.metinler) || {};

  function yaz(secici, deger) {
    if (deger == null || deger === "") return;
    var el = $(secici);
    if (el) el.textContent = deger;
  }

  yaz("#hero-ust", metin.ustBaslik);
  yaz("#hero-baslik", metin.baslik);
  yaz("#hero-vurgu", metin.baslikVurgu);
  yaz("#hero-giris", metin.giris);
  yaz("#hakkimda-baslik", metin.hakkimdaBaslik);
  yaz("#iletisim-baslik", metin.iletisimBaslik);
  yaz("#iletisim-metin", metin.iletisimMetin);

  /* Paragrafları boş satırla ayırıp yeniden kur. */
  var hakkimdaKutu = $("#hakkimda-metin");
  if (hakkimdaKutu && metin.hakkimdaMetin) {
    var paragraflar = String(metin.hakkimdaMetin)
      .split(/\n\s*\n/)
      .map(function (parca) { return parca.trim(); })
      .filter(Boolean);

    if (paragraflar.length) {
      hakkimdaKutu.innerHTML = "";
      paragraflar.forEach(function (parca) {
        var p = document.createElement("p");
        p.textContent = parca;
        hakkimdaKutu.appendChild(p);
      });
    }
  }

  /* Üst duyuru şeridi */
  var duyuru = $("#duyuru");
  var duyuruMetin = $("#duyuru-metin");
  if (duyuru && duyuruMetin && metin.duyuru) {
    duyuruMetin.textContent = metin.duyuru;
    duyuru.hidden = false;
    document.documentElement.classList.add("duyuru-var");
  }

  /* Sayfa başlığı: ana başlık panelden değiştiyse onu kullan. */
  if (metin.baslik && metin.baslikVurgu) {
    var duz = metin.baslik.replace(/\s+/g, " ").trim();
    var vurgu = metin.baslikVurgu.replace(/\s+/g, " ").trim();
    document.title = duz + " " + vurgu + " — Yıldız Haritası";
  }
})();
