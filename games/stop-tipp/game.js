/* עוצרים את הסערה · מסע המגדלור. מנוע המשחק. חגית כהן CBT | טיפול חברתי */
(function () {
  "use strict";
  var D = window.GAME_DATA;
  var $ = function (id) { return document.getElementById(id); };
  var SCREENS = ["screen-intro", "screen-setup", "screen-story", "screen-map", "screen-howto", "screen-play", "screen-ritual", "screen-done", "screen-plan", "screen-final"];
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STORE = "storm-lighthouse-v1";
  var N = D.STAGES.length;

  /* ---------- helpers ---------- */
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function btn(cls, html, fn) { var b = el("button", cls, html); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
  function center(node) { var r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function restart(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function show(id) { stopVoice(); SCREENS.forEach(function (s) { $(s).hidden = s !== id; }); window.scrollTo(0, 0); }
  function theme(t) { document.body.className = "t-" + t + (save.lit ? " lit" : ""); }
  function scrollToNode(node, pad) {
    requestAnimationFrame(function () {
      var r = node.getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight - 8) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - (pad || 70)), behavior: reduceMotion ? "auto" : "smooth" });
    });
  }
  function ask(msg, yes, onYes) {
    var bg = el("div", "modal-bg"), m = el("div", "modal card");
    m.appendChild(el("p", null, msg));
    var row = el("div", "row-actions");
    row.appendChild(btn("btn ghost", "ביטול", function () { SFX.tap(); bg.remove(); }));
    row.appendChild(btn("btn primary", yes, function () { bg.remove(); onYes(); }));
    m.appendChild(row); bg.appendChild(m); document.body.appendChild(bg);
    bg.addEventListener("click", function (e) { if (e.target === bg) bg.remove(); });
  }
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("show"); }, 1700); }

  /* ---------- save ---------- */
  function fresh() { return { stars: D.STAGES.map(function () { return 0; }), scores: D.STAGES.map(function () { return 0; }), best: 0, g: "", color: "teal", boat: "", setup: false, story: false, plan: { signs: [], line: "", tipp: [], people: [] }, lit: false, name: "" }; }
  var save = fresh();
  try { var raw = localStorage.getItem(STORE); if (raw) { var sv = JSON.parse(raw); if (sv && sv.stars && sv.stars.length === N) save = Object.assign(fresh(), sv); } } catch (e) {}
  function persist() { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch (e) {} }
  function doneCount() { var n = 0; while (n < N && save.stars[n] > 0) n++; return n; }
  function totalStars() { return save.stars.reduce(function (a, b) { return a + b; }, 0); }
  function totalScore() { return save.scores.reduce(function (a, b) { return a + b; }, 0); }
  function isM() { return save.g === "m"; }
  var TOK = { "את/ה": ["אתה", "את"], "הקברניט/ית": ["הקברניט", "הקברניטית"], "קברניט/ית": ["קברניט", "קברניטית"] };
  function tok(s) { return String(s).replace(/\{([^}]+)\}/g, function (m, k) { var t = TOK[k]; return t ? (isM() ? t[0] : t[1]) : k; }); }

  /* ---------- storm level (1 = full storm, 0 = calm) ---------- */
  function setStorm(v) { v = Math.max(0, Math.min(1, v)); document.documentElement.style.setProperty("--storm", v.toFixed(3)); }
  function worldStorm() { return save.lit ? 0 : 1 - doneCount() / (N + 1); }

  /* ---------- art ---------- */
  function boatCol() { return D.BOATS[save.color] || D.BOATS.teal; }
  var HULLS = [
    { x1: 72, x2: 168, top: 128, bot: 148, fs: 11 },
    { x1: 40, x2: 200, top: 124, bot: 150, fs: 14 },
    { x1: 26, x2: 214, top: 118, bot: 150, fs: 15 },
    { x1: 10, x2: 230, top: 112, bot: 152, fs: 16 }
  ];
  function oldTriSail(x, base, h, w, cls) { return '<path class="sail ' + (cls || "") + '" d="M' + x + " " + (base - h) + " L" + x + " " + base + " L" + (x + w) + " " + base + ' Z" fill="#fbf7ee" stroke="#d9d2c2" stroke-width="1.2"/>'; }
  function triSail(x,base,h,w,cls){
    return '<g transform="translate('+x+' '+base+') scale('+w/100+' '+h/100+')"><path class="sail '+(cls||'')+'" d="M0 -100 Q79 -61 100 0 Q54 -12 0 0Z" stroke="#cfab7b" fill="#fff2d8"/><path d="M1 -99 Q47 -36 1 -1 Q55 -13 99 -1 Q53 -34 1 -99" fill="#ac7541" opacity=".16"/><path d="M0 -28 Q40 -36 88 -26 L92 -19 Q44 -29 0 -21Z" fill="#177987"/></g>'
  }
  function sqSail(x, y, w, h) { return '<path class="sail" d="M' + (x - w / 2) + " " + y + " Q" + x + " " + (y + 5) + " " + (x + w / 2) + " " + y + " L" + (x + w / 2 - 3) + " " + (y + h) + " Q" + x + " " + (y + h + 6) + " " + (x - w / 2 + 3) + " " + (y + h) + ' Z" fill="#fbf7ee" stroke="#d9d2c2" stroke-width="1.2"/>'; }
  function mast(x, top, base) { return '<rect x="' + (x - 2.2) + '" y="' + top + '" width="4.4" height="' + (base - top) + '" rx="2" fill="#5b4632"/>'; }
  /* lv: 0 small boat, 1 sailing boat, 2 ship, 3 big ship */
  function boatSVG(o) {
    o = o || {}; var c = o.color || boatCol(), lv = o.lv != null ? o.lv : Math.min(doneCount(), 3), H = HULLS[lv], id = "hull" + (o.id || "") + lv;
    var name = o.name != null ? o.name : save.boat, sail = o.sail != null ? o.sail : 1, base = H.top - 2, s = "";
    var label = (D.VESSELS[lv] || {}).n || "הסירה";
    s += '<svg class="boat lv' + lv + " " + (o.cls || "") + '" viewBox="0 0 240 180" role="img" aria-label="' + label + (name ? " " + esc(name) : "") + '">';
    s += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient></defs><g class="rocker">';
    var topY=[46,40,28,16][lv], poleX=[118,118,150,118][lv];
    s+='<defs><linearGradient id="'+id+'cloth"><stop stop-color="#96bfce"/><stop offset=".31" stop-color="#fff8dd"/><stop offset="1" stop-color="#eac28f"/></linearGradient></defs>';
    s+='<path d="M'+H.x1+' '+H.top+'L'+poleX+' '+topY+'L'+H.x2+' '+H.top+'" stroke="#6a8b96" fill="none" stroke-width=".9"/>';
    if(lv<3)s+='<path d="M'+poleX+' '+topY+'q14 -5 29 6l-29 5Z" fill="#ff9847"/>';
    if (lv === 0) { s += mast(118, 46, base) + triSail(121, base - 3, 70 * Math.max(sail, .6), 47) + '<path d="M114 66 Q88 89 76 121 Q99 116 114 122Z" fill="#c3dce0"/>'; }
    if (lv === 1) {
      s += mast(118, 40, base) + triSail(122, base - 4, 78 * sail, 62 * sail, "main") + '<path class="sail" d="M114 52 L114 ' + (base - 4) + " L68 " + (base - 4) + ' Z" fill="#f1ebdd" stroke="#d9d2c2" stroke-width="1.2"/>';
    }
    if (lv === 2) {
      s += mast(92, 44, base) + mast(150, 28, base);
      s += triSail(96, base - 4, 66, 46) + triSail(154, base - 4, 84, 56);
      s += '<path d="M96 ' + (base - 34) + " L96 " + (base - 24) + " L" + (96 + 46 * 0.63) + " " + (base - 24) + ' Z" fill="' + c[0] + '" opacity=".8"/>';
      s += '<path d="M154 ' + (base - 42) + " L154 " + (base - 30) + " L" + (154 + 56 * 0.64) + " " + (base - 30) + ' Z" fill="' + c[0] + '" opacity=".8"/>';
      s += '<path class="sail" d="M88 56 L88 ' + (base - 4) + " L40 " + (base - 4) + ' Z" fill="#f1ebdd" stroke="#d9d2c2" stroke-width="1.2"/>';
    }
    if (lv === 3) {
      s += '<path d="M14 114 L-4 98" stroke="#5b4632" stroke-width="3"/>';
      s += '<rect x="182" y="94" width="44" height="20" rx="3" fill="' + c[1] + '" stroke="rgba(0,0,0,.25)"/>';
      [[62, 34], [118, 16], [172, 40]].forEach(function (m, i) { s += mast(m[0], m[1], base); var w = [44, 54, 40][i]; s += sqSail(m[0], m[1] + 10, w, 30) + sqSail(m[0], m[1] + 46, w + 8, 30); });
      s += '<rect x="108" y="66" width="20" height="10" rx="3" fill="' + c[0] + '" opacity=".85"/>';
      s += '<path d="M14 112 L62 42" stroke="#9a8b74" stroke-width="1"/><path class="sail" d="M18 110 L56 52 L56 106 Z" fill="#f1ebdd" stroke="#d9d2c2" stroke-width="1.2"/>';
      s += '<path class="pennant" d="M118 16 L146 22 L118 28 Z" fill="#ffcf5a"/><circle cx="128" cy="22" r="3" fill="#0b1f3a"/>';
    }
    s += '<path d="M' + H.x1 + " " + H.top + " L" + H.x2 + " " + H.top + " L" + (H.x2 - 20) + " " + H.bot + " Q" + ((H.x1 + H.x2) / 2) + " " + (H.bot + 8) + " " + (H.x1 + 20) + " " + H.bot + ' Z" fill="url(#' + id + ')" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>';
    s += '<path d="M' + (H.x1 + 6) + " " + (H.top + 6) + " L" + (H.x2 - 6) + " " + (H.top + 6) + '" stroke="rgba(255,255,255,.55)" stroke-width="2"/>';
    if (lv >= 2) { var n = lv === 3 ? 6 : 3, sx = lv === 3 ? 150 : 150; for (var i = 0; i < n; i++) s += '<circle cx="' + (lv === 3 ? 40 + i * 26 : 150 + i * 18) + '" cy="' + (H.top + 14) + '" r="3.4" fill="#fff3c4" stroke="rgba(0,0,0,.3)"/>'; }
    s+='<path d="M'+H.x1+' '+H.top+'h'+(H.x2-H.x1)+'" stroke="#ffc581" stroke-width="3" stroke-linecap="round"/>';
    s+='<path d="M'+(H.x1+11)+' '+(H.bot+2)+'q26 -4 49 0t56 0l-34 4Z" fill="#8cdadf" opacity=".85"/>';
    if (name) s += '<text x="' + (lv >= 2 ? (lv === 3 ? 120 : 84) : (H.x1 + H.x2) / 2) + '" y="' + (H.top + (lv === 3 ? 32 : 20)) + '" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="700" font-size="' + H.fs + '" fill="#fff" direction="rtl">' + esc(name) + "</text>";
    if (lv >= 1) {
      var ax = H.x1 + 12;
      if (o.anchorDown) s += '<path d="M' + ax + " " + (H.top + 6) + " L" + ax + ' 170" stroke="#2c2c2c" stroke-width="1.6" stroke-dasharray="3 2"/><g transform="translate(' + ax + ' 172)">' + anchorPath("#ffcf5a") + "</g>";
      else s += '<g transform="translate(' + (H.x2 - 30) + " " + (H.top - 8) + ') scale(.6)">' + anchorPath("#ffcf5a") + "</g>";
    }
    s += "</g></svg>";
    return s.replaceAll('fill="#fbf7ee"', 'fill="url(#'+id+'cloth)"').replaceAll('fill="#fff2d8"', 'fill="url(#'+id+'cloth)"');
  }
  function anchorPath(col) {
    return '<g fill="none" stroke="' + col + '" stroke-width="3.2" stroke-linecap="round"><circle cx="0" cy="-12" r="3.4"/><path d="M0 -8.5 L0 10"/><path d="M-7 -3 L7 -3"/><path d="M-10 4 Q-8 12 0 12 Q8 12 10 4"/></g>';
  }
  function birdSVG(cls) {
    return '<svg class="bird ' + (cls || "") + '" viewBox="0 0 140 70" aria-hidden="true">' +
      '<g class="wing-l"><path d="M64 34 C50 20 28 12 2 16 C14 20 22 22 30 26 C40 30 50 34 60 38 Z" fill="#e9eef3"/><path d="M2 16 C12 19 20 21 28 25 L34 22 C24 17 14 15 2 16 Z" fill="#3a4656"/></g>' +
      '<g class="wing-r"><path d="M76 34 C90 20 112 12 138 16 C126 20 118 22 110 26 C100 30 90 34 80 38 Z" fill="#dfe6ec"/><path d="M138 16 C128 19 120 21 112 25 L106 22 C116 17 126 15 138 16 Z" fill="#3a4656"/></g>' +
      '<ellipse cx="70" cy="38" rx="18" ry="7.5" fill="#fbfdff"/><path d="M52 38 L42 35 L44 41 Z" fill="#c9d3dc"/>' +
      '<circle cx="86" cy="35" r="6.4" fill="#fbfdff"/><path d="M91 34.5 L103 37 L91 39 Z" fill="#f0b847"/><circle cx="88" cy="33.6" r="1.2" fill="#1d2633"/>' +
      '<path d="M84 31.5 Q87.5 30.5 90 32" stroke="#9aa7b4" stroke-width="1" fill="none"/></svg>';
  }
  function lighthouseSVG(lit, parts, cls) {
    parts = parts == null ? (lit ? 4 : 0) : parts;
    var on = function (i) { return parts > i ? " on" : ""; };
    return '<svg class="lh ' + (lit ? "lit " : "") + (cls || "") + '" viewBox="0 0 160 240" role="img" aria-label="' + (lit ? "המגדלור דולק" : "המגדלור") + '">' +
      '<g class="beams"><path d="M80 52 L-160 10 L-160 96 Z" fill="url(#beamG)"/><path d="M80 52 L320 10 L320 96 Z" fill="url(#beamG2)"/></g>' +
      '<defs><linearGradient id="beamG" x1="1" x2="0"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></linearGradient><linearGradient id="beamG2" x1="0" x2="1"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></linearGradient><radialGradient id="glowG"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient></defs>' +
      '<path d="M18 236 Q30 206 58 204 L106 204 Q132 206 142 236 Z" fill="#3b4a5c"/><path d="M30 236 Q40 214 62 212 L98 212 Q122 214 130 236 Z" fill="#4f6175"/>' +
      '<path class="seg s1' + on(0) + '" d="M56 204 L104 204 L100 168 L60 168 Z"/>' +
      '<path class="seg s2' + on(1) + '" d="M60 168 L100 168 L96 132 L64 132 Z"/>' +
      '<path class="seg s3' + on(2) + '" d="M64 132 L96 132 L92 98 L68 98 Z"/>' +
      '<path class="seg s4' + on(3) + '" d="M68 98 L92 98 L90 74 L70 74 Z"/>' +
      '<rect x="62" y="70" width="36" height="6" rx="2" fill="#20303f"/>' +
      '<rect class="lamp" x="68" y="40" width="24" height="30" rx="3"/>' +
      '<path d="M64 40 L96 40 L80 24 Z" fill="#20303f"/><circle cx="80" cy="21" r="3" fill="#20303f"/>' +
      '<circle class="glow" cx="80" cy="55" r="34" fill="url(#glowG)"/>' +
      '<rect x="77" y="150" width="6" height="10" rx="3" fill="#20303f" opacity=".6"/><rect x="77" y="112" width="6" height="9" rx="3" fill="#20303f" opacity=".6"/>' +
      "</svg>";
  }
  function compassSVG(angle) {
    var t = "";
    for (var i = 0; i < 16; i++) { var a = i * 22.5, l = i % 4 === 0 ? 14 : 7; t += '<line x1="100" y1="' + (24) + '" x2="100" y2="' + (24 + l) + '" transform="rotate(' + a + ' 100 100)" stroke="#c9a85a" stroke-width="' + (i % 4 === 0 ? 3 : 1.5) + '"/>'; }
    return '<svg class="compass" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" fill="#10263f" stroke="#c9a85a" stroke-width="6"/><circle cx="100" cy="100" r="74" fill="none" stroke="rgba(201,168,90,.35)" stroke-width="1.5"/>' + t +
      '<g class="needle" style="transform:rotate(' + (angle || 0) + 'deg)"><path d="M100 30 L110 100 L100 108 L90 100 Z" fill="#ff6b5b"/><path d="M100 170 L110 100 L100 92 L90 100 Z" fill="#dfe6ee"/></g><circle cx="100" cy="100" r="7" fill="#c9a85a"/><text x="100" y="20" text-anchor="middle" font-size="14" fill="#ffcf5a">🗼</text></svg>';
  }

  /* ---------- the sea background ---------- */
  function wavePath(w, h, amp, len, phase) {
    var d = "M0 " + h, x;
    for (x = 0; x <= w; x += 10) d += " L" + x + " " + (h * 0.45 + Math.sin((x / len) * Math.PI * 2 + phase) * amp).toFixed(1);
    return d + " L" + w + " " + h + " Z";
  }
  function buildSea() {
    var sea = $("sea");
    sea.innerHTML = '<div class="sky"></div><div class="stars"></div><div class="moon"></div>' +
      '<div class="clouds c1"></div><div class="clouds c2"></div><div class="clouds c3"></div><div class="rain"></div>' +
      '<div class="far-lh">' + lighthouseSVG(false, 0, "far") + "</div>" +
      '<div class="waves"><svg class="w w1" viewBox="0 0 2400 200" preserveAspectRatio="none"><path d="' + wavePath(2400, 200, 22, 300, 0) + '"/></svg>' +
      '<svg class="w w2" viewBox="0 0 2400 200" preserveAspectRatio="none"><path d="' + wavePath(2400, 200, 28, 400, 1.3) + '"/></svg>' +
      '<svg class="w w3" viewBox="0 0 2400 200" preserveAspectRatio="none"><path d="' + wavePath(2400, 200, 34, 480, 2.1) + '"/></svg></div>';
  }
  function refreshFarLH() { var f = document.querySelector("#sea .far-lh"); if (f) f.innerHTML = lighthouseSVG(save.lit, save.lit ? 4 : 0, "far"); }
  var lightningT = null;
  function lightningLoop() {
    clearTimeout(lightningT);
    lightningT = setTimeout(function () {
      var st = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--storm")) || 0;
      if (!reduceMotion && st > 0.45 && !document.hidden) { restart($("flash"), "on"); if (st > 0.7) SFX.thunder(); }
      lightningLoop();
    }, 6000 + Math.random() * 9000);
  }

  /* ---------- sound ---------- */
  var soundOn = true;
  try { soundOn = localStorage.getItem(STORE + "-sound") !== "off"; } catch (e) {}
  var actx = null, master = null;
  function ac() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = 0.55; master.connect(actx.destination); } catch (e) { actx = null; } }
    if (actx && actx.state === "suspended") actx.resume();
    return actx;
  }
  function note(f, t, dur, type, vol, glideTo) {
    var a = ac(); if (!a || !soundOn) return;
    var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + (t || 0);
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t, dur, freq, vol, type) {
    var a = ac(); if (!a || !soundOn) return;
    var len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + (t || 0);
    src.buffer = buf; f.type = type || "bandpass"; f.frequency.value = freq || 1200; f.Q.value = 0.9; g.gain.value = vol || 0.3;
    src.connect(f); f.connect(g); g.connect(master); src.start(t0);
  }
  function bell(f, t, v) { note(f, t, 0.9, "sine", v || 0.11); note(f * 2.76, t, 0.45, "sine", (v || 0.11) * 0.22); }
  var SFX = {
    tap: function () { note(900, 0, 0.05, "triangle", 0.07); },
    soft: function () { note(330, 0, 0.18, "sine", 0.12, 250); note(262, 0.12, 0.22, "sine", 0.09, 220); },
    wave: function () { noise(0, 0.9, 500, 0.16, "lowpass"); },
    splash: function () { noise(0, 0.35, 2200, 0.22); note(700, 0, 0.2, "sine", 0.06, 1400); },
    thunder: function () { noise(0, 1.6, 120, 0.35, "lowpass"); noise(0.05, 0.4, 400, 0.12, "lowpass"); },
    right: function () { SFX.splash(); bell(988, 0.05, 0.1); bell(1319, 0.13, 0.09); bell(1568, 0.21, 0.07); },
    combo: function (n) { bell(784 * Math.pow(1.059, Math.min(n, 12)), 0.28, 0.06); },
    learn: function () { bell(660, 0, 0.09); bell(990, 0.08, 0.08); },
    slot: function (i) { bell([523, 659, 784, 1047][i] || 1047, 0, 0.11); },
    gull: function () { note(1500, 0, 0.18, "triangle", 0.05, 1100); note(1600, 0.22, 0.22, "triangle", 0.05, 1050); },
    chain: function () { for (var i = 0; i < 7; i++) noise(i * 0.06, 0.04, 3200 - i * 150, 0.18); note(110, 0.45, 0.4, "sine", 0.3, 60); },
    sail: function () { noise(0, 0.5, 900, 0.18); note(392, 0.1, 0.5, "sine", 0.07, 587); },
    star: function (i) { bell([784, 988, 1319][i] || 1319, 0, 0.12); },
    fanfare: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { bell(f, i * 0.12, 0.11); }); [523, 784, 1047].forEach(function (f) { note(f, 0.7, 1.4, "triangle", 0.05); }); },
    light: function () { note(220, 0, 1.6, "sine", 0.08, 880); [1047, 1319, 1568, 2093].forEach(function (f, i) { bell(f, 0.9 + i * 0.1, 0.07); }); }
  };
  const seaSounds = {
    wave:new Audio("audio/music-4s-ddbd537c42c0.wav"),
    brass:new Audio("audio/music-3s-f8564111253d.wav"),
    chain:new Audio("audio/music-2s-aee31699547e.wav"),
    sail:new Audio("audio/music-2s-d033090ad121.wav")
  };
  function playSea(key,volume,rate=1){
    if(!soundOn || document.hidden)return;
    const clip=seaSounds[key];
    clip.volume=speech.paused?volume:volume*.18;
    clip.preservesPitch=false;
    clip.playbackRate=rate;
    clip.currentTime=key==="brass"?.11:0;
    clip.play().catch(()=>{});
  }
  function silenceSea(){Object.values(seaSounds).forEach(c=>c.pause())}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)silenceSea()});
  Object.assign(SFX,{
    wave:()=>playSea("wave",.38),
    chain:()=>playSea("chain",.45,.88),
    sail:()=>playSea("sail",.34,.9+Math.random()*.18),
    right:()=>playSea("brass",.16,1.15),
    learn:()=>playSea("sail",.22,1.25),
    fanfare:()=>{playSea("wave",.32);playSea("brass",.27,.77)},
    light:()=>{playSea("sail",.28,.79);playSea("brass",.26,.92)},
    tap:()=>{noise(0,.043,970,.055,"lowpass");note(360,0,.075,"sine",.05,140)},
    soft:()=>{noise(0,.34,660,.07,"lowpass");note(205,0,.28,"sine",.04,160)},
    combo:()=>{},
    star:i=>note(470+i*100,0,.5,"sine",.045),
    gull:()=>playSea("wave",.26,1.1)
  });
  $("quick").addEventListener("click",SFX.wave);
  $("deck").addEventListener("click",e=>{if(e.target.closest("button"))SFX.tap()});
  new MutationObserver(()=>{
    if($("deck").open && $("deck").querySelector(".recap")) SFX.right();
  }).observe($("deck"),{childList:true});

  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  const readings=[['stop','stop-s','stop-t','stop-o','stop-p'],['meter','tipp','tipp-t','tipp-i','tipp-p1','tipp-p2'],['combine']];
  const speech=new Audio();
  let control=null;
  function stopVoice(){
    speech.pause();
    if(control)control.textContent='▶ האזנה';
    control=null;
  }
  speech.onended=stopVoice;
  function speak(id,b){
    stopVoice();
    if(!soundOn||document.hidden)return;
    silenceSea();
    speech.src='voice/'+id+'.wav';
    control=b;
    if(b)b.textContent='◼ עצירת הקריינות';
    speech.play().catch(()=>{if(control===b&&speech.paused)stopVoice()})
  }
  function narrate(parent,id){
    const b=btn('voice-control','▶ האזנה',()=>{
      if(control===b){stopVoice();return}
      if(!soundOn)setSound(true);
      speak(id,b)
    });
    parent.appendChild(b);
    speak(id,b);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});

  function setSound(on) {
    soundOn = on; if(!on){silenceSea();stopVoice()} if(master)master.gain.value=on?.55:0; var b = $("soundBtn");
    b.textContent = on ? "🔊" : "🔇"; b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "השתקת צלילים" : "הפעלת צלילים");
    try { localStorage.setItem(STORE + "-sound", on ? "on" : "off"); } catch (e) {}
  }
  $("soundBtn").addEventListener("click", function () { setSound(!soundOn); if (soundOn) SFX.learn(); });
  setSound(soundOn);
  document.addEventListener("pointerdown", function () { if (soundOn) ac(); }, { passive: true });

  /* ---------- particles ---------- */
  var cv = $("fx"), cx = cv.getContext("2d"), parts = [], running = false, dpr = 1;
  function sizeCanvas() { dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  sizeCanvas(); window.addEventListener("resize", sizeCanvas);
  var COLS = ["#ffcf5a", "#7ff0e0", "#ffffff", "#8fd3ff", "#ff9b85"];
  function spawn(x, y, n, opt) {
    if (reduceMotion) n = Math.ceil(n / 4); opt = opt || {};
    for (var i = 0; i < n && parts.length < 420; i++) {
      var ang = opt.up ? (-Math.PI / 2 + (Math.random() - 0.5) * (opt.spread || 1.2)) : Math.random() * Math.PI * 2, sp = (opt.speed || 6) * (0.4 + Math.random() * 0.8);
      parts.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: opt.g == null ? 0.16 : opt.g, life: 0, max: (opt.life || 60) * (0.7 + Math.random() * 0.6), s: (opt.size || 6) * (0.6 + Math.random() * 0.8), r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: pick(opt.colors || COLS), shape: opt.shape || pick(["drop", "circle", "star"]), drag: opt.drag || 0.985 });
    }
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function starPath(c, r) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); }
  function tick() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.life++; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      var k = 1 - p.life / p.max; if (k <= 0 || p.y > innerHeight + 40) { parts.splice(i, 1); continue; }
      cx.save(); cx.globalAlpha = Math.min(1, k * 1.6); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
      if (p.shape === "drop") { cx.beginPath(); cx.moveTo(0, -p.s * 0.7); cx.quadraticCurveTo(p.s * 0.5, 0, 0, p.s * 0.45); cx.quadraticCurveTo(-p.s * 0.5, 0, 0, -p.s * 0.7); cx.fill(); }
      else if (p.shape === "circle") { cx.beginPath(); cx.arc(0, 0, p.s / 2, 0, 6.29); cx.fill(); }
      else { starPath(cx, p.s * 0.7); cx.fill(); }
      cx.restore();
    }
    if (parts.length) requestAnimationFrame(tick); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function sparks(node, n, opt) { var c = center(node); spawn(c.x, c.y, n || 18, Object.assign({ speed: 5, life: 45, size: 7 }, opt || {})); }
  function confetti(big) {
    var w = innerWidth, h = innerHeight;
    spawn(w * 0.1, h * 0.92, big ? 60 : 28, { up: true, spread: 0.9, speed: big ? 17 : 14, g: 0.3, life: 120, size: 10, drag: 0.99 });
    spawn(w * 0.9, h * 0.92, big ? 60 : 28, { up: true, spread: 0.9, speed: big ? 17 : 14, g: 0.3, life: 120, size: 10, drag: 0.99 });
    if (big) setTimeout(function () { spawn(w / 2, h * 0.35, 50, { speed: 9, life: 90, size: 9, g: 0.1, shape: "star" }); }, 420);
  }
  function floater(node, text) { var c = center(node), f = el("div", "floater", text); f.style.left = c.x + "px"; f.style.top = (c.y - 10) + "px"; $("floaters").appendChild(f); setTimeout(function () { f.remove(); }, 1000); }

  /* ---------- HUD ---------- */
  var run = null;
  function updateHud() {
    $("score").textContent = totalScore() + (run ? run.score : 0);
    $("streak").textContent = run ? run.streak : 0;
    var sp = $("streakPill"); sp.hidden = !run || run.streak < 2; sp.classList.toggle("hot", !!run && run.streak >= 5);
    $("toolsPill").innerHTML = D.STAGES.map(function (s, i) { return '<span class="' + (save.stars[i] ? "on" : "") + '">' + s.reward.icon + "</span>"; }).join("") + '<span class="' + (save.lit ? "on" : "") + '">🗼</span>';
  }
  function addPts(node, pts) { run.score += pts; floater(node, "+" + pts); restart($("scorePill"), "pop"); updateHud(); }
  function calmStrip() {
    if (!run) return;
    var n = run.stage.cards.length, k = run.calm / n;
    var base = 1 - run.si / (N + 1), v = base - k * (1 / (N + 1));
    setStorm(v); $("seaStrip").style.setProperty("--calm", k.toFixed(3));
  }
  function good(node) {
    var first = run.cardMistakes === 0;
    if (first) { run.streak++; if (run.streak > run.bestStreak) run.bestStreak = run.streak; }
    addPts(node, first ? 10 + Math.min(run.streak - 1, 6) * 3 : 5);
    run.calm++; calmStrip();
    sparks(node, 24, { colors: ["#ffcf5a", "#7ff0e0", "#ffffff"] });
    if (run.streak >= 2 && first) { restart($("streakPill"), "pop"); SFX.combo(run.streak); }
    var cheer = first && D.STREAK_CHEERS[run.streak];
    if (cheer) { toast(cheer); setTimeout(function () { confetti(true); }, 150); buzz([20, 40, 20, 40, 60]); }
    else setTimeout(function () { confetti(false); }, 120);
    if (run.streak > save.best) save.best = run.streak;
    var b = document.querySelector("#seaStrip .boat"); if (b) restart(b, "hop");
    updateHud();
  }
  function bad() { run.mistakes++; run.cardMistakes++; run.streak = 0; SFX.soft(); buzz([12, 50, 12]); updateHud(); }

  /* ---------- intro ---------- */
  function openIntro() {
    theme("intro"); setStorm(worldStorm()); $("hud").hidden = true; show("screen-intro");
    $("heroArt").innerHTML = '<div class="hero-bird">' + birdSVG("glide") + '</div><div class="hero-boat">' + boatSVG({ id: "h", lv: 0, name: save.boat }) + "</div>";
    $("continueBtn").hidden = !save.setup;
    $("startBtn").textContent = save.setup ? "מסע חדש ⛵" : "יוצאים לים ⛵";
  }
  $("startBtn").addEventListener("click", function () {
    SFX.wave();
    if (save.setup && !newJourney.ok) { ask("להתחיל מסע חדש? הכוכבים, הכלים והתוכנית יימחקו.", "כן, מסע חדש", function () { newJourney.ok = true; $("startBtn").click(); }); return; }
    newJourney.ok = false;
    var keep = { g: save.g, color: save.color, boat: save.boat };
    save = fresh(); if (keep.g) { save.g = keep.g; save.color = keep.color; save.boat = keep.boat; }
    persist(); openSetup();
  });
  var newJourney = { ok: false };
  $("continueBtn").addEventListener("click", function () { SFX.tap(); openMap(); });

  /* ---------- setup ---------- */
  function openSetup() {
    theme("setup"); show("screen-setup");
    var sw = $("swatches"); sw.innerHTML = "";
    Object.keys(D.BOATS).forEach(function (k) {
      var b = btn("swatch" + (save.color === k ? " on" : ""), "", function () { SFX.tap(); save.color = k; [].forEach.call(sw.children, function (x) { x.classList.remove("on"); }); b.classList.add("on"); prev(); });
      b.style.background = "linear-gradient(160deg," + D.BOATS[k][0] + "," + D.BOATS[k][1] + ")"; b.setAttribute("aria-label", "צבע " + k);
      sw.appendChild(b);
    });
    [].forEach.call($("genderSeg").children, function (b) {
      b.classList.toggle("on", save.g === b.dataset.g);
      b.onclick = function () { SFX.tap(); save.g = b.dataset.g; [].forEach.call($("genderSeg").children, function (x) { x.classList.toggle("on", x === b); }); $("setupGo").disabled = false; };
    });
    $("boatName").value = save.boat || "";
    $("setupGo").disabled = !save.g;
    prev();
  }
  function prev() { $("boatPreview").innerHTML = boatSVG({ id: "p", lv: 0, name: $("boatName").value.trim() }); }
  $("boatName").addEventListener("input", prev);
  $("setupGo").addEventListener("click", function () {
    save.boat = $("boatName").value.trim(); save.setup = true; persist();
    SFX.sail(); sparks($("boatPreview"), 30); openStory();
  });

  /* ---------- story ---------- */
  var storyIdx = 0;
  function storyArt(scene) {
    if (scene === "bird") return '<div class="sa sa-bird">' + birdSVG("glide big") + "</div>";
    if (scene === "light") return '<div class="sa sa-light"><div class="sa-fleet">' + [0, 1, 2, 3].map(function (k) { return '<span class="sf' + k + '">' + boatSVG({ id: "sf" + k, lv: k, name: "" }) + "</span>"; }).join("") + '</div><div class="sa-lh">' + lighthouseSVG(false, 0) + "</div></div>";
    return '<div class="sa sa-' + scene + '"><div class="sa-boat' + (scene === "storm" ? " rough" : "") + '">' + boatSVG({ id: "s", lv: 0 }) + "</div></div>";
  }
  function openStory() { storyIdx = 0; theme("story"); show("screen-story"); renderStory(); }
  function renderStory() {
    var s = D.STORY[storyIdx];
    setStorm(s.scene === "storm" ? 1 : s.scene === "night" ? 0.55 : 0.8);
    if (s.scene === "storm") { restart($("flash"), "on"); SFX.thunder(); } else if (s.scene === "bird") SFX.gull(); else SFX.wave();
    $("storyArt").innerHTML = storyArt(s.scene);
    $("storyText").innerHTML = "<h2>" + tok(s.h) + "</h2>" + s.p.map(function (p) { return "<p>" + tok(p) + "</p>"; }).join("");
    narrate($("storyText"),s.scene==="bird"?"bird-elvis":s.scene);restart($("storyText"), "rise");
    $("storyDots").innerHTML = D.STORY.map(function (x, i) { return '<span class="' + (i === storyIdx ? "on" : "") + '"></span>'; }).join("");
    $("storyNext").textContent = storyIdx === D.STORY.length - 1 ? "למפה! 🗺️" : "הבא";
  }
  $("storyNext").addEventListener("click", function () { SFX.tap(); if (storyIdx < D.STORY.length - 1) { storyIdx++; renderStory(); } else { save.story = true; persist(); openMap(); } });
  $("storySkip").addEventListener("click", function () { SFX.tap(); save.story = true; persist(); openMap(); });

  /* ---------- the voyage (progress: the boat grows until the shore) ---------- */
  var POS = [88, 70, 54, 40, 31];
  var justDone = -1;
  function openMap() {
    if (!save.setup) { openSetup(); return; }
    run = null; theme("map"); setStorm(worldStorm()); $("hud").hidden = false; updateHud(); show("screen-map"); buildMap();
  }
  function buildMap() {
    var open = doneCount(), at = save.lit ? 4 : open, lv = Math.min(open, 3);
    $("mapStars").textContent = totalStars();
    $("mapSub").textContent = save.lit ? "הגעתם לחוף, והמגדלור דולק 🌅" : open >= N ? "יש לכם ספינה גדולה! עכשיו מפליגים אל החוף 🗼" : open === 0 ? "יוצאים לדרך בסירה קטנה. בכל אי היא תגדל ⛵" : "הסירה גדלה! האי הבא מחכה 👇";
    var sc = $("voyage");
    var isles = D.STAGES.map(function (st, i) {
      var x = (POS[i] + POS[i + 1]) / 2, state = i < open ? "done" : i === open ? "cur" : "lock";
      return '<div class="v-isle ' + state + '" style="left:' + x + '%"><span>' + (state === "lock" ? "🔒" : st.reward.icon) + "</span></div>";
    }).join("");
    sc.innerHTML = '<div class="v-shore">' + lighthouseSVG(save.lit, save.lit ? 4 : 0) + "</div>" +
      '<div class="v-path"><i style="width:' + (100 - POS[at]) / (100 - POS[4]) * 100 + '%"></i></div>' + isles +
      '<div class="v-ship lv' + lv + (justDone >= 0 ? " grow" : "") + '" style="left:' + POS[at] + '%">' + boatSVG({ id: "v", name: "", anchorDown: save.lit }) + "</div>" +
      '<div class="v-waves"></div><div class="v-bird">' + birdSVG("glide") + "</div>";
    var fl = $("fleet"); fl.innerHTML = "";
    D.VESSELS.forEach(function (v, k) {
      var got = k <= lv, si = k - 1, st = si >= 0 ? D.STAGES[si] : null;
      var state = got ? "got" : si === open ? "next" : "lock";
      var stars = ""; if (st) for (var j = 0; j < 3; j++) stars += '<i class="' + (j < save.stars[si] ? "on" : "") + '">★</i>';
      var row = btn("fleet-row " + state + (k === lv ? " now" : "") + (justDone >= 0 && k === lv ? " unlocking" : ""),
        '<span class="fr-ship">' + boatSVG({ id: "f" + k, lv: k, name: "" }) + "</span>" +
        '<span class="fr-txt"><b>' + v.n + "</b><small>" + (st ? "אי " + k + " · " + st.place + " · " + st.name : "כאן מתחילים") + "</small>" + (st ? '<span class="fr-stars">' + stars + "</span>" : "") + "</span>" +
        '<span class="fr-go">' + (state === "next" ? "הפליגו ▶" : state === "got" && st ? "↻" : state === "lock" ? "🔒" : "✓") + "</span>",
        function () {
          if (!st) return;
          if (state === "lock") { SFX.soft(); restart(row, "nope"); toast("קודם מפליגים לאי הקודם 😉"); return; }
          SFX.tap(); openHow(si);
        });
      fl.appendChild(row);
    });
    var shoreState = save.lit ? "got" : open >= N ? "next" : "lock";
    var shore = btn("fleet-row shore " + shoreState,
      '<span class="fr-ship">' + lighthouseSVG(save.lit, save.lit ? 4 : 0) + "</span>" +
      '<span class="fr-txt"><b>החוף והמגדלור</b><small>' + (save.lit ? "תוכנית הסערה שלי והתעודה" : "בונים תוכנית סערה ומדליקים את האור") + "</small></span>" +
      '<span class="fr-go">' + (shoreState === "next" ? "לחוף ▶" : shoreState === "got" ? "✓" : "🔒") + "</span>",
      function () {
        if (shoreState === "lock") { SFX.soft(); restart(shore, "nope"); toast("מגיעים לחוף רק עם ספינה גדולה 🗼"); return; }
        SFX.tap(); if (save.lit) openFinal(); else openPlan();
      });
    fl.appendChild(shore);
    var cta = $("mapGo");
    cta.textContent = save.lit ? "התעודה שלי 🏆" : open >= N ? "מפליגים אל החוף 🗼" : "מפליגים אל " + D.STAGES[open].place + " " + D.STAGES[open].reward.icon;
    cta.onclick = function () { SFX.wave(); if (save.lit) openFinal(); else if (open >= N) openPlan(); else openHow(open); };
    if (justDone >= 0) { var sh = sc.querySelector(".v-ship"); setTimeout(function () { sparks(sh, 26); SFX.sail(); }, 500); }
    justDone = -1;
  }
  $("brandBtn").addEventListener("click", function () { SFX.tap(); if (save.setup) openMap(); else openIntro(); });
  $("resetBtn").addEventListener("click", function () {
    ask("להתחיל את המסע מחדש? הכוכבים, הכלים והתוכנית יימחקו.", "כן, מההתחלה", function () {
      var keep = { g: save.g, color: save.color, boat: save.boat }; save = fresh(); Object.assign(save, keep); save.setup = true; save.story = true; persist(); refreshFarLH(); SFX.wave(); openMap();
    });
  });

  /* ---------- how-to ---------- */
  var howStage = 0;
  function openHow(si) {
    howStage = si; var st = D.STAGES[si]; theme(st.theme);
    $("howIcon").textContent = st.reward.icon;
    $("howKicker").textContent = "אי " + (si + 1) + " מתוך " + N + " · " + st.place;
    $("howTitle").textContent = st.name;
    $("howList").innerHTML = st.how.map(function (h) { return "<li>" + h + "</li>"; }).join("");
    $("howSay").textContent = st.say;
    $("howBird").innerHTML = birdSVG("glide");
    show("screen-howto");
  }
  $("howGo").addEventListener("click", function () { SFX.wave(); startStage(howStage); });

  /* ---------- play ---------- */
  function buildStrip() {
    var s = $("seaStrip");
    s.innerHTML = '<svg class="sw" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true"><path d="' + wavePath(1200, 80, 14, 160, 0) + '"/></svg>' +
      '<div class="strip-boat">' + boatSVG({ id: "st", name: "" }) + '</div><div class="strip-bird">' + birdSVG("glide") + "</div>";
  }
  function startStage(si) {
    var st = D.STAGES[si]; theme(st.theme);
    run = { si: si, stage: st, idx: 0, score: 0, streak: 0, bestStreak: 0, mistakes: 0, cardMistakes: 0, calm: 0 };
    $("hud").hidden = false; buildStrip(); calmStrip(); updateHud(); show("screen-play"); renderCard();
  }
  function setTop() {
    var n = run.stage.cards.length;
    $("playLvl").textContent = run.stage.reward.icon + " " + run.stage.place;
    $("playCount").textContent = (run.idx + 1) + "/" + n;
    $("playBar").style.width = Math.round(100 * run.idx / n) + "%";
  }
  function guide(text, mood) {
    var bar = $("guideBar"), p = $("guideSay"); if (!bar) return;
    bar.classList.remove("good", "oops"); void bar.offsetWidth; if (mood) bar.classList.add(mood);
    p.innerHTML = text; restart(p, "say");
  }
  function sitCard(c) {
    var box = el("div", "sit-card");
    if (c.tag) box.appendChild(el("span", "tag", c.tag));
    box.appendChild(el("p", "sit", c.sit));
    if (c.say) box.appendChild(el("p", "selfsay", '<span>🗨️ ' + (c.who || "במילים שלהם") + ":</span>" + c.say));
    return box;
  }
  function guideBar(text) {
    var g = el("div", "guide-bar"); g.id = "guideBar";
    g.innerHTML = '<span class="gb-bird">' + birdSVG() + '</span><p id="guideSay">' + text + "</p>";
    return g;
  }
  function renderCard() { stopVoice();
    var c = run.stage.cards[run.idx], box = $("stage");
    run.cardMistakes = 0; run.lastWrong = null; run.solved = false;
    box.innerHTML = ""; setTop(); window.scrollTo(0, 0);
    ({ learn: renderLearn, choice: renderChoice, order: renderOrder, spot: renderSpot, match: renderMatch, thermo: renderThermo })[c.t](c, box);
    restart(box, "enter");
  }
  function nextCard() {
    SFX.tap();
    if (run.idx < run.stage.cards.length - 1) { run.idx++; renderCard(); } else finishCards();
  }
  function nextLabel() { return run.idx < run.stage.cards.length - 1 ? "הבא ⬅" : "לאתגר האי ⚡"; }

  /* learn */
  function renderLearn(c, box) {
    var card = el("div", "learn-card");
    var head = el("div", "learn-head");
    if (c.letter) head.appendChild(el("span", "letter-badge", c.letter));
    head.appendChild(el("span", "learn-icon", c.icon));
    card.appendChild(head);
    card.appendChild(el("h2", "learn-title", c.title));
    card.appendChild(el("p", "learn-body", c.body)); narrate(card,readings[run.si][run.idx]);
    if (c.extra === "thermo") card.appendChild(meterDisplay());
    if (c.extra === "breath") card.appendChild(breathWidget(3));
    if (c.extra === "squeeze") card.appendChild(squeezeWidget());
    box.appendChild(card);
    if(c.extra==='breath'||(run.si===1 && [2,3].includes(run.idx)))box.appendChild(guideBar(c.tip));
    else {const details=el("details","voice-tip");details.appendChild(el("summary","","טיפ מאלביס"));details.appendChild(guideBar(c.tip));box.appendChild(details);}
    var b = btn("btn primary big", "הבנתי! ✓", function () {
      if (b.dataset.done) return; b.dataset.done = "1";
      stopVoice(); SFX.learn(); addPts(b, 5); sparks(b, 14, { colors: ["#8fd3ff", "#ffffff", "#ffcf5a"] });
      restart(card, "solved"); setTimeout(nextCard, reduceMotion ? 100 : 600);
    });
    var row = el("div", "learn-actions"); row.appendChild(b); box.appendChild(row);
  }
  function meterDisplay() {
    var w = el("div", "meter-show");
    D.ZONES.forEach(function (z) { w.appendChild(el("div", "zone-label z-" + z.k, '<span class="zs">' + z.sea + "</span><b>" + z.n + " · " + z.name + "</b><span>" + z.act + "</span>")); });
    return w;
  }
  function breathWidget(cycles, onDone) {
    var w = el("div", "breath");
    var ring = el("div", "breath-ring", '<span class="breath-txt">מוכנים?</span>');
    var b = btn("btn small breath-btn", "▶ נסו " + cycles + " נשימות");
    var timers = [];
    function stop() { timers.forEach(clearTimeout); timers = []; ring.className = "breath-ring"; }
    b.addEventListener("click", function () {
      stop(); SFX.tap(); b.disabled = true; var t = 0;
      for (var i = 0; i < cycles; i++) (function (i) {
        timers.push(setTimeout(function () { if (!document.body.contains(ring)) return stop(); ring.className = "breath-ring inhale"; ring.firstChild.textContent = "שואפים… " + (i + 1) + "/" + cycles; speak("inhale"); }, t)); t += 4000;
        timers.push(setTimeout(function () { if (!document.body.contains(ring)) return stop(); ring.className = "breath-ring exhale"; ring.firstChild.textContent = "נושפים לאט…"; speak("exhale"); if (w.onCycle) w.onCycle(i + 1); }, t)); t += 6000;
      })(i);
      timers.push(setTimeout(function () { ring.className = "breath-ring"; ring.firstChild.textContent = "יופי 😌"; b.disabled = false; b.textContent = "↻ עוד פעם"; sparks(ring, 20, { colors: ["#8fd3ff", "#ffffff"] }); SFX.learn(); if (onDone) onDone(); }, t));
    });
    w.appendChild(ring); w.appendChild(b);
    return w;
  }
  function squeezeWidget(onHold) {
    var w = el("div", "squeeze");
    var b = btn("squeeze-btn", '<span class="fist">✊</span><span class="sq-txt">לחצו והחזיקו = מכווצים<br>עזבו = משחררים</span>');
    var t0 = 0;
    function down(e) { e.preventDefault(); t0 = Date.now(); b.classList.add("tense"); b.classList.remove("relaxed"); note(180, 0, 0.6, "sawtooth", 0.02, 260); b.querySelector(".fist").textContent = "✊"; }
    function up() {
      if (!b.classList.contains("tense")) return; b.classList.remove("tense"); b.classList.add("relaxed");
      b.querySelector(".fist").textContent = "🖐️"; note(392, 0, 0.5, "sine", 0.1, 262);
      if (Date.now() - t0 > 1800) { b.querySelector(".sq-txt").innerHTML = "אהה… מרגישים את ההבדל? 😌"; sparks(b, 14, { colors: ["#7ff0e0", "#ffffff"] }); if (onHold) onHold(); }
      else b.querySelector(".sq-txt").innerHTML = "נסו להחזיק קצת יותר, בערך 3 שניות 💪";
    }
    b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up); b.addEventListener("pointercancel", up);
    b.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(e); });
    b.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") up(); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    w.appendChild(b); return w;
  }

  /* shared answer flow */
  function wrongAnswer(b, text) { b.classList.add("wrong"); b.disabled = true; restart(b, "shake"); bad(); guide("🤔 " + text + " <b>נסו שוב 💪</b>", "oops"); }
  function solve(b, yes, others, opts) {
    run.solved = true; opts = opts || {};
    if (b) b.classList.add("right");
    good(b || $("stage")); SFX.right();
    var g = $("guideBar"); if (g) g.hidden = true;
    var sc = document.querySelector("#stage .sit-card"); if (sc) restart(sc, "solved");
    if (opts.collapse) opts.collapse();
    var why = el("div", "why-big");
    why.appendChild(el("p", "why-cheer", '<span class="wc-bird">' + birdSVG() + "</span> " + pick(D.GOOD)));
    why.appendChild(el("h3", null, "💡 למה זה עוזר?"));
    why.appendChild(el("p", "why-yes", yes));
    if (others.length) {
      var o = others[0], less = el("div", "why-less");
      less.appendChild(el("h4", null, "🤔 " + (o.title || "ולמה האפשרות האחרת פחות עוזרת?")));
      less.appendChild(el("p", null, o.text)); why.appendChild(less);
      if (others.length > 1) {
        var det = el("details", "why-more"); det.appendChild(el("summary", null, "ומה עם שאר האפשרויות? 👀"));
        others.slice(1).forEach(function (x) { det.appendChild(el("p", null, "<b>" + x.label + ":</b> " + x.text)); });
        why.appendChild(det);
      }
    }
    why.appendChild(btn("btn primary big", nextLabel(), nextCard));
    $("stage").appendChild(why);
    setTimeout(function () { scrollToNode(why, 70); }, opts.collapse ? 380 : 60);
  }
  function lessList(pickedWrong, all) {
    var arr = all.slice();
    if (pickedWrong != null) arr.sort(function (a, b) { return (a.key === pickedWrong ? -1 : 0) - (b.key === pickedWrong ? -1 : 0); });
    return arr.map(function (x, i) { return { label: x.label, text: x.text, title: i === 0 ? (x.key === pickedWrong ? "ולמה מה שבחרתם קודם פחות עוזר?" : "ולמה לא ״" + x.label + "״?") : null }; });
  }
  function collapseOthers(container, keep) {
    return function () {
      [].forEach.call(container.children, function (ch) { if (ch !== keep) ch.classList.add("gone"); });
      setTimeout(function () { [].forEach.call(container.children, function (ch) { if (ch !== keep) ch.hidden = true; }); container.classList.add("collapsed"); }, reduceMotion ? 0 : 320);
    };
  }
  function renderChoice(c, box) {
    box.appendChild(sitCard(c)); box.appendChild(el("p", "ask", c.ask));
    var list = el("div", "options");
    shuffle(c.opts.map(function (o, i) { return { o: o, i: i }; })).forEach(function (it) {
      var b = btn("opt", it.o.x, function () {
        if (run.solved || b.disabled) return;
        if (it.o.ok) {
          var all = c.opts.map(function (o, i) { return { key: i, label: o.x, text: o.no, ok: o.ok }; }).filter(function (x) { return !x.ok; });
          [].forEach.call(list.children, function (x) { x.disabled = true; });
          solve(b, it.o.yes, lessList(run.lastWrong, all), { collapse: collapseOthers(list, b) });
        } else { run.lastWrong = it.i; wrongAnswer(b, it.o.no); }
      });
      list.appendChild(b);
    });
    box.appendChild(list); box.appendChild(guideBar("מה הייתם עושים? 🤔"));
  }
  function renderSpot(c, box) {
    box.appendChild(sitCard(c)); box.appendChild(el("p", "ask", c.ask));
    var grid = el("div", "letter-grid");
    D.STOP.forEach(function (s) {
      var b = btn("letter-tile", "<b>" + s.l + "</b><span>" + s.he + "</span><small>" + s.en + "</small>", function () {
        if (run.solved || b.disabled) return;
        if (s.l === c.ans) {
          var all = D.STOP.filter(function (x) { return x.l !== c.ans; }).map(function (x) { return { key: x.l, label: x.l + " · " + x.he, text: c.no[x.l] }; });
          [].forEach.call(grid.children, function (x) { x.disabled = true; });
          solve(b, c.yes, lessList(run.lastWrong, all));
        } else { run.lastWrong = s.l; wrongAnswer(b, c.no[s.l]); }
      });
      grid.appendChild(b);
    });
    box.appendChild(grid); box.appendChild(guideBar("S, T, O או P? 🔍"));
  }
  function renderMatch(c, box) {
    box.appendChild(sitCard(c)); box.appendChild(el("p", "ask", c.ask));
    var grid = el("div", "skill-grid");
    D.TIPP.forEach(function (s) {
      var b = btn("skill-tile", '<span class="sk-icon">' + s.icon + "</span><b>" + s.l + " · " + s.he + "</b><small>" + s.en + "</small>", function () {
        if (run.solved || b.disabled) return;
        var alt = c.also && c.also[s.k];
        if (s.k === c.ans || alt) {
          var all = D.TIPP.filter(function (x) { return x.k !== s.k && !(c.also && c.also[x.k]); }).map(function (x) { return { key: x.k, label: x.icon + " " + x.he, text: x.k === c.ans ? "גם זו בחירה טובה כאן." : c.no[x.k] }; });
          [].forEach.call(grid.children, function (x) { x.disabled = true; });
          solve(b, alt || c.yes, lessList(run.lastWrong, all), { collapse: collapseOthers(grid, b) });
        } else { run.lastWrong = s.k; wrongAnswer(b, c.no[s.k]); }
      });
      grid.appendChild(b);
    });
    box.appendChild(grid); box.appendChild(guideBar("איזה כלי הכי מתאים למקום ולרגע? 🧰"));
  }
  function renderThermo(c, box) {
    box.appendChild(sitCard(c)); box.appendChild(el("p", "ask", c.ask));
    var zones = el("div", "meter-play");
    D.ZONES.forEach(function (z) {
      var b = btn("zone-btn z-" + z.k, '<span class="zs">' + z.sea + "</span><b>" + z.n + " · " + z.name + "</b><span>" + z.act + "</span>", function () {
        if (run.solved || b.disabled) return;
        if (z.k === c.ans) {
          var all = D.ZONES.filter(function (x) { return x.k !== c.ans; }).map(function (x) { return { key: x.k, label: x.sea + " " + x.name, text: c.no[x.k] }; });
          [].forEach.call(zones.children, function (x) { x.disabled = true; });
          if (z.k === "r") { restart($("flash"), "on"); }
          solve(b, c.yes, lessList(run.lastWrong, all));
        } else { run.lastWrong = z.k; wrongAnswer(b, c.no[z.k]); }
      });
      zones.appendChild(b);
    });
    box.appendChild(zones); box.appendChild(guideBar("רק מי שמרגיש יודע כמה חזק זה. הקשיבו למה שאמרו 👂"));
  }
  function renderOrder(c, box) {
    box.appendChild(sitCard(c)); box.appendChild(el("p", "ask", c.ask));
    var slots = el("ol", "slots");
    c.items.forEach(function (it, i) { slots.appendChild(el("li", "slot", '<span class="sl-n">' + (i + 1) + '</span><span class="sl-x">?</span>')); });
    slots.children[0].classList.add("current");
    box.appendChild(slots);
    var pool = el("div", "chips"), next = 0;
    shuffle(c.items.map(function (it, i) { return { it: it, i: i }; })).forEach(function (o) {
      var b = btn("chip", o.it.x, function () {
        if (run.solved || b.disabled) return;
        if (o.i === next) {
          var slot = slots.children[next];
          slot.classList.remove("current"); slot.classList.add("filled");
          slot.innerHTML = '<span class="sl-n sl-l">' + o.it.l + '</span><span class="sl-x">' + o.it.x + "</span>";
          b.classList.add("used"); b.disabled = true;
          SFX.slot(next); sparks(slot, 12, { colors: ["#ffcf5a", "#ffffff", "#7ff0e0"] });
          guide(["יפה! מה בא אחר כך? 👀", "נכון! ועכשיו? ⬇️", "כמעט שם! עוד אחד 💪"][next] || "", "good");
          next++;
          if (next < c.items.length) slots.children[next].classList.add("current");
          else { pool.hidden = true; restart(slots, "solved"); solve(null, c.yes, [{ title: "ולמה הסדר חשוב?", text: c.no }]); }
        } else {
          restart(b, "shake"); bad();
          guide("🤔 עוד לא. איזה צעד בא <b>עכשיו</b>, בשלב " + (next + 1) + "? רמז: " + hintFor(c, next), "oops");
        }
      });
      pool.appendChild(b);
    });
    box.appendChild(pool); box.appendChild(guideBar("הקישו על הצעדים לפי הסדר: מה קודם? 🧩"));
  }
  function hintFor(c, i) {
    if (c.letters) return ["קודם עוצרים", "בודקים כמה חזק", "מורידים חום אם צריך", "רק בסוף בוחרים"][i];
    return ["קודם כל עוצרים ✋", "מתרחקים קצת ↩️", "שמים לב מה מרגישים 👀", "רק בסוף בוחרים מה לעשות 🧭"][i];
  }

  /* ---------- island challenges (rituals) ---------- */
  function finishCards() { stopVoice(); $("playBar").style.width = "100%"; ({ stop: ritualAnchor, tipp: ritualSail, life: ritualCompass })[run.stage.id](); }
  function ritualShell(title, sub) {
    show("screen-ritual"); var r = $("ritual"); r.innerHTML = "";
    r.appendChild(el("p", "kicker", "⚡ אתגר האי · " + run.stage.place));
    r.appendChild(el("h2", null, title));
    r.appendChild(el("p", "soft", sub));
    return r;
  }
  function holdButton(label, ms, onDone) {
    var b = btn("hold-btn", '<span class="hb-fill"></span><span class="hb-txt">' + label + "</span>");
    var t0 = 0, raf = 0, done = false;
    function step() { var k = Math.min(1, (Date.now() - t0) / ms); b.style.setProperty("--k", k); if (k >= 1) { done = true; b.classList.add("done"); b.classList.remove("holding"); onDone(); return; } raf = requestAnimationFrame(step); }
    function down(e) { if (done) return; e.preventDefault(); t0 = Date.now(); b.classList.add("holding"); note(140, 0, ms / 1000, "triangle", 0.04, 280); raf = requestAnimationFrame(step); }
    function up() { if (done) return; cancelAnimationFrame(raf); b.classList.remove("holding"); b.style.setProperty("--k", 0); }
    b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up); b.addEventListener("pointercancel", up);
    b.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(e); });
    b.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") up(); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    return b;
  }
  function ritualAnchor() {
    var r = ritualShell("מטילים עוגן, מרימים עוגן ⚓", "הסירה נסחפת אל הסלעים. עשו STOP: מטילים עוגן כדי לעצור, ומרימים אותו רק כשמוכנים להמשיך.");
    var art = el("div", "rit-art drift", boatSVG({ id: "ra", lv: 1 }) + '<div class="rocks">🪨🪨</div>'); r.appendChild(art);
    var letters = el("div", "rit-letters"); D.STOP.forEach(function (s) { letters.appendChild(el("span", "rl", s.l)); }); r.appendChild(letters);
    var area = el("div", "rit-area"); r.appendChild(area);
    var steps = D.STOP.slice(1);
    function light(i) { var x = letters.children[i]; x.classList.add("on"); sparks(x, 14); SFX.slot(i); }
    area.appendChild(el("p", "rit-say", "<b>S · עוצרים:</b> מטילים עוגן! לחצו והחזיקו עד שהעוגן נוחת."));
    area.appendChild(holdButton("✋ לחצו והחזיקו", 1600, function () {
      SFX.chain(); art.classList.remove("drift"); art.classList.add("still");
      art.innerHTML = boatSVG({ id: "ra2", lv: 1, anchorDown: true }) + '<div class="rocks">🪨🪨</div>';
      light(0); setTimeout(stepT, 700);
    }));
    function stepT() { nextStep(0); }
    function nextStep(i) {
      area.innerHTML = "";
      if (i >= steps.length) {
        area.appendChild(el("p", "rit-say", "<b>P · ממשיכים בתבונה:</b> בחרתם צעד. עכשיו מרימים עוגן וממשיכים לשוט. לחצו והחזיקו."));
        area.appendChild(holdButton("⚓ מרימים עוגן", 1600, function () {
          SFX.chain(); SFX.sail(); art.classList.add("sail-on");
          art.innerHTML = boatSVG({ id: "ra3", lv: 1 }) + '<div class="rocks">🪨🪨</div>';
          area.innerHTML = "";
          area.appendChild(el("p", "rit-say big", "מטילים עוגן כדי לעצור, ומרימים אותו כשבחרנו לאן להמשיך. זה STOP 🙌"));
          area.appendChild(btn("btn primary big", "קחו את העוגן ⚓", function () { SFX.tap(); stageDone(); })); confetti(false);
        }));
        return;
      }
      var s = steps[i];
      area.appendChild(el("p", "rit-say", "<b>" + s.l + " · " + s.he + "</b>: " + s.line));
      var opts = shuffle(steps.map(function (x, j) { return { x: x, j: j }; }).filter(function (o) { return o.j >= i; }));
      var row = el("div", "rit-row");
      opts.forEach(function (o) {
        var b = btn("rit-chip", o.x.icon + " " + o.x.he, function () {
          if (o.j === i) { light(i + 1); sparks(b, 16); setTimeout(function () { nextStep(i + 1); }, 450); }
          else { SFX.soft(); restart(b, "shake"); toast("קודם " + s.he + " 😉"); }
        });
        row.appendChild(b);
      });
      area.appendChild(el("p", "tiny", "הקישו על הצעד שמתאים לשורה:"));
      area.appendChild(row);
    }
  }
  function ritualSail() {
    var r = ritualShell("מרימים את מפרש הנשימה ⛵", "מתרגלים באמת, עם הגוף. בחרו כלי אחד ונסו אותו עכשיו.");
    var art = el("div", "rit-art", boatSVG({ id: "rs", lv: 1, sail: 0.3 })); r.appendChild(art);
    var area = el("div", "rit-area"); r.appendChild(area);
    var lvl = 0;
    function raise(k) { lvl = k; art.innerHTML = k >= 3 ? boatSVG({ id: "rs3", lv: 2, cls: "hop" }) : boatSVG({ id: "rs" + k, lv: 1, sail: 0.3 + 0.7 * (k / 3) }); SFX.sail(); sparks(art, 10, { colors: ["#ffffff", "#8fd3ff"] }); if (k >= 3) finish(); }
    function finish() {
      setTimeout(function () {
        area.innerHTML = "";
        area.appendChild(el("p", "rit-say big", "המפרש למעלה! 🙌 ככה מתאמנים: גם ברגע רגוע, כדי שבסערה הגוף כבר יכיר את זה."));
        area.appendChild(el("p", "tiny", "את T (מים קרים) ו-I (תנועה) אפשר לנסות בבית: מתיזים מים קרים מהברז, או עולים ויורדים במדרגות דקה אחת."));
        area.appendChild(btn("btn primary big", "קחו את המפרש ⛵", function () { SFX.tap(); stageDone(); }));
        confetti(false);
      }, 500);
    }
    var row = el("div", "rit-row big");
    row.appendChild(btn("rit-chip big", "🌬️ נשימה קצובה<br><small>3 נשימות: שאיפה 4, נשיפה 6</small>", function () {
      SFX.tap(); area.innerHTML = ""; var w = breathWidget(3, function () { if (lvl < 3) raise(3); }); w.onCycle = function (k) { raise(k); }; area.appendChild(w);
      area.appendChild(btn("linkbtn", "אי אפשר לנשום עכשיו? דלגו", function () { raise(3); }));
    }));
    row.appendChild(btn("rit-chip big", "💪 כיווץ ושחרור<br><small>3 פעמים: מחזיקים 3 שניות ומשחררים</small>", function () {
      SFX.tap(); area.innerHTML = ""; var c = 0;
      area.appendChild(squeezeWidget(function () { c++; raise(Math.min(3, c)); }));
      area.appendChild(btn("linkbtn", "דלגו", function () { raise(3); }));
    }));
    area.appendChild(row);
  }
  function ritualCompass() {
    var r = ritualShell("מכוונים את המצפן 🧭", "הסערה הגדולה. המצפן מסתובב. כוונו אותו לפי המתכון לרגע סוער, צעד אחרי צעד.");
    var art = el("div", "rit-art compass-wrap spin", compassSVG(0)); r.appendChild(art);
    var recipe = D.STAGES[2].cards[D.STAGES[2].cards.length - 1].items;
    var slots = el("ol", "slots small"); recipe.forEach(function (it, i) { slots.appendChild(el("li", "slot" + (i ? "" : " current"), '<span class="sl-n">' + (i + 1) + '</span><span class="sl-x">?</span>')); });
    r.appendChild(slots);
    var pool = el("div", "chips"), next = 0, angles = [-120, -60, -20, 0];
    shuffle(recipe.map(function (it, i) { return { it: it, i: i }; })).forEach(function (o) {
      var b = btn("chip", o.it.x, function () {
        if (b.disabled) return;
        if (o.i === next) {
          var slot = slots.children[next]; slot.classList.remove("current"); slot.classList.add("filled"); slot.innerHTML = '<span class="sl-n sl-l">' + o.it.l + '</span><span class="sl-x">' + o.it.x + "</span>";
          b.disabled = true; b.classList.add("used"); SFX.slot(next);
          art.classList.remove("spin"); art.querySelector(".needle").style.transform = "rotate(" + angles[next] + "deg)";
          next++;
          if (next < recipe.length) slots.children[next].classList.add("current");
          else {
            pool.hidden = true; art.classList.add("locked"); SFX.light(); sparks(art, 30);
            var a = el("div", "rit-area");
            a.appendChild(el("p", "rit-say big", "המצפן מצביע על המגדלור 🗼 עכשיו אתם יודעים לאן לשוט, גם בסערה."));
            a.appendChild(btn("btn primary big", "קחו את המצפן 🧭", function () { SFX.tap(); stageDone(); }));
            r.appendChild(a); scrollToNode(a); confetti(false);
          }
        } else { SFX.soft(); restart(b, "shake"); toast("עוד לא. מה בא בשלב " + (next + 1) + "?"); }
      });
      pool.appendChild(b);
    });
    r.appendChild(pool);
  }

  /* ---------- island done ---------- */
  function stageDone() {
    var si = run.si, m = run.mistakes, stars = m <= 2 ? 3 : m <= 5 ? 2 : 1, firstTime = save.stars[si] === 0;
    save.stars[si] = Math.max(save.stars[si], stars); save.scores[si] = Math.max(save.scores[si], run.score); persist();
    if (firstTime) justDone = si;
    var st = run.stage;
    $("doneKicker").textContent = "אי " + (si + 1) + " · " + st.place;
    $("doneTitle").textContent = "הסירה גדלה! עכשיו יש לכם " + D.VESSELS[si + 1].n;
    $("reward").innerHTML = '<div class="rw-old">' + boatSVG({ id: "dO", lv: si, name: "" }) + '</div><span class="rw-arrow">⬅</span><div class="rw-boat">' + boatSVG({ id: "d", lv: si + 1 }) + '</div><span class="rw-icon">' + st.reward.icon + "</span>";
    $("rewardLine").innerHTML = "קיבלתם את <b>" + st.reward.name + "</b>. " + st.reward.line;
    $("doneScore").textContent = run.score; $("doneStreak").textContent = run.bestStreak;
    var last = doneCount() >= N && !save.lit;
    $("doneBtn").textContent = last ? "אל החוף 🗼" : "ממשיכים במסע ⬅";
    var ss = $("bigStars").children; [].forEach.call(ss, function (s) { s.classList.remove("on"); });
    run = null; updateHud(); setStorm(worldStorm());
    theme("done"); show("screen-done");
    for (var i = 0; i < stars; i++) (function (i) { setTimeout(function () { ss[i].classList.add("on"); SFX.star(i); sparks(ss[i], 16); }, 700 + i * 380); })(i);
    setTimeout(function () { confetti(true); SFX.fanfare(); }, 250);
  }
  $("doneBtn").addEventListener("click", function () { SFX.tap(); openMap(); });

  /* ---------- lighthouse: my storm plan ---------- */
  var planStep = 0;
  function openPlan() { planStep = 0; theme("plan"); $("hud").hidden = false; updateHud(); show("screen-plan"); renderPlan(); }
  function planParts() { return planStep; }
  function chipSet(list, chosen, max, onChange) {
    var w = el("div", "pchips");
    list.forEach(function (x) {
      var b = btn("pchip" + (chosen.indexOf(x) >= 0 ? " on" : ""), x, function () {
        var i = chosen.indexOf(x);
        if (i >= 0) chosen.splice(i, 1);
        else { if (max === 1) chosen.length = 0; else if (chosen.length >= max) { toast("אפשר לבחור עד " + max); return; } chosen.push(x); }
        SFX.tap(); [].forEach.call(w.children, function (c) { c.classList.toggle("on", chosen.indexOf(c.textContent) >= 0); }); onChange();
      });
      w.appendChild(b);
    });
    return w;
  }
  function renderPlan() {
    var P = save.plan, r = $("plan"); r.innerHTML = "";
    r.appendChild(el("p", "kicker", "🗼 המגדלור · תוכנית הסערה שלי"));
    var top = el("div", "plan-top"); top.innerHTML = lighthouseSVG(false, planParts()) + '<div class="plan-bird">' + birdSVG("glide") + "</div>"; r.appendChild(top);
    var steps = [
      { h: "1 · הסימנים שלי שהסערה עולה", p: "מה קורה אצלכם בגוף כשהרגש מתחזק? בחרו עד 4.", build: function (go) { return chipSet(D.PLAN.signs, P.signs, 4, function () { go.disabled = !P.signs.length; }); }, ok: function () { return P.signs.length; } },
      { h: "2 · המשפט שלי לעצירה (S)", p: "מה תגידו לעצמכם, או לאחרים, כדי לעצור? בחרו או כתבו.", build: function (go) {
          var w = el("div"), list = D.PLAN.stopLines.slice(), ch = P.line && list.indexOf(P.line) >= 0 ? [P.line] : [];
          var cs = chipSet(list, ch, 1, function () { P.line = ch[0] || ""; inp.value = ""; go.disabled = !P.line; });
          var inp = el("input"); inp.type = "text"; inp.maxLength = 50; inp.placeholder = "או כתבו משפט משלכם ✍️"; if (P.line && list.indexOf(P.line) < 0) inp.value = P.line;
          inp.addEventListener("input", function () { if (inp.value.trim()) { ch.length = 0; [].forEach.call(cs.children, function (c) { c.classList.remove("on"); }); } P.line = inp.value.trim() || ch[0] || ""; go.disabled = !P.line; });
          w.appendChild(cs); w.appendChild(inp); return w; }, ok: function () { return P.line; } },
      { h: "3 · כלי ה-TIPP שלי", p: "איזה כלי הכי מתאים לכם? בחרו 1 או 2.", build: function (go) { return chipSet(D.TIPP.map(function (t) { return t.icon + " " + t.he; }), P.tipp, 2, function () { go.disabled = !P.tipp.length; }); }, ok: function () { return P.tipp.length; } },
      { h: "4 · מי יכול/ה לעזור לי", p: "לבקש עזרה זו חוכמה. למי אפשר לפנות? בחרו או כתבו.", build: function (go) {
          var w = el("div"), extra = P.people.filter(function (x) { return D.PLAN.people.indexOf(x) < 0; });
          var cs = chipSet(D.PLAN.people, P.people, 3, function () { go.disabled = !P.people.length; });
          var inp = el("input"); inp.type = "text"; inp.maxLength = 24; inp.placeholder = "או כתבו שם ✍️"; inp.value = extra[0] || "";
          inp.addEventListener("change", function () { P.people = P.people.filter(function (x) { return D.PLAN.people.indexOf(x) >= 0; }); if (inp.value.trim()) P.people.push(inp.value.trim()); go.disabled = !P.people.length; });
          w.appendChild(cs); w.appendChild(inp); return w; }, ok: function () { return P.people.length; } }
    ];
    if (planStep < steps.length) {
      var s = steps[planStep], box = el("div", "plan-step");
      box.appendChild(el("h2", null, s.h)); box.appendChild(el("p", "soft", s.p));
      var go = btn("btn primary big", planStep === steps.length - 1 ? "סיימתי ✓" : "הבא ⬅", function () {
        if (!s.ok()) return; persist(); planStep++; SFX.slot(planStep - 1);
        renderPlan(); var seg = document.querySelector("#plan .seg.s" + planStep); if (seg) { restart(seg, "pop"); sparks(seg, 18, { colors: ["#ffcf5a", "#ffffff"] }); }
      });
      box.appendChild(s.build(go)); go.disabled = !s.ok();
      var row = el("div", "row-actions");
      if (planStep > 0) row.appendChild(btn("btn ghost", "חזרה", function () { SFX.tap(); planStep--; renderPlan(); }));
      row.appendChild(go); box.appendChild(row);
      r.appendChild(box);
    } else {
      var fin = el("div", "plan-step");
      fin.appendChild(el("h2", null, "מדליקים את המגדלור 🗼"));
      fin.appendChild(el("p", "soft", "התוכנית שלכם מוכנה. לחצו והחזיקו כדי להדליק את האור."));
      fin.appendChild(holdButton("🔥 לחצו והחזיקו", 2000, lightUp));
      r.appendChild(fin);
    }
  }
  function lightUp() {
    save.lit = true; persist(); SFX.light(); refreshFarLH();
    document.body.classList.add("lit"); setStorm(0);
    var top = document.querySelector("#plan .plan-top"); if (top) top.innerHTML = lighthouseSVG(true, 4) + '<div class="plan-bird">' + birdSVG("glide") + "</div>";
    confetti(true); setTimeout(function () { confetti(true); SFX.fanfare(); }, 900);
    setTimeout(openFinal, reduceMotion ? 600 : 2600);
  }

  /* ---------- certificate ---------- */
  function openFinal() {
    run = null; theme("final"); setStorm(0); $("hud").hidden = false; updateHud(); show("screen-final");
    var P = save.plan, c = $("cert");
    c.innerHTML =
      '<div class="cert-art">' + lighthouseSVG(true, 4) + '<div class="cert-boat">' + boatSVG({ id: "c", lv: 3, anchorDown: true }) + "</div></div>" +
      '<p class="kicker">' + (isM() ? "הקברניט" : "הקברניטית") + " הדליק" + (isM() ? "" : "ה") + " את המגדלור!</p>" +
      "<h2>תעודת ניווט בסערה</h2>" +
      '<label class="name-field"><span class="sr">השם שלך</span><input id="nameInput" type="text" maxlength="24" placeholder="כתבו כאן את השם ✍️" autocomplete="off"></label>' +
      '<p class="fin-line">⭐ ' + totalScore() + " נקודות · " + totalStars() + " / 9 כוכבים · רצף שיא " + save.best + " 🔥</p>" +
      '<div class="tools-row">' + D.STAGES.map(function (s) { return '<span><b>' + s.reward.icon + "</b>" + s.reward.name + "</span>"; }).join("") + '<span><b>🗼</b>המגדלור</span></div>' +
      '<div class="summary"><p class="sum-title">תוכנית הסערה שלי 🧭</p>' +
      '<div class="sum-block"><p class="sum-h">⚠️ הסימנים שלי</p><p>' + (P.signs.join(" · ") || "-") + "</p></div>" +
      '<div class="sum-block"><p class="sum-h">✋ המשפט שלי לעצירה</p><p>' + esc(P.line || "-") + "</p></div>" +
      '<div class="sum-block"><p class="sum-h">🧊 כלי ה-TIPP שלי</p><p>' + (P.tipp.join(" · ") || "-") + "</p></div>" +
      '<div class="sum-block"><p class="sum-h">🤝 מי יכול/ה לעזור לי</p><p>' + (P.people.map(esc).join(" · ") || "-") + "</p></div>" +
      '<div class="sum-block"><p class="sum-h">🌡️ מד הסערה</p><ul>' + D.ZONES.map(function (z) { return '<li class="z-' + z.k + '"><b>' + z.sea + " " + z.n + " " + z.name + ":</b> " + z.act + "</li>"; }).join("") + "</ul></div>" +
      '<div class="sum-block"><p class="sum-h">⚓ STOP</p><ul>' + D.STOP.map(function (s) { return "<li><b>" + s.l + " · " + s.he + "</b> " + s.line + "</li>"; }).join("") + "</ul></div>" +
      '<div class="mission"><b>🎯 המשימה לשבוע</b><p>' + D.PLAN.mission + "</p></div>" +
      '<p class="sum-note">זה לא יעבוד מושלם בכל פעם, וזה בסדר. כל ניסיון הוא אימון 💪</p></div>' +
      '<p class="soft shot-tip">📸 צלמו מסך, או <button type="button" class="linkbtn" id="printBtn">🖨️ הדפיסו או שמרו כ-PDF</button></p>' +
      '<div class="cert-sign"><span class="cs-bird">' + birdSVG() + "</span><span>חתום: אלביס, האלבטרוס</span></div>" +
      '<div class="row-actions"><button class="btn ghost" id="planEdit" type="button">לשנות את התוכנית</button><button class="btn ghost" id="mapAgainBtn" type="button">למפה</button><button class="btn primary" id="againBtn" type="button">מסע חדש 🔄</button></div>' +
      '<p class="foot"><img src="hagit-logo-sm.png" alt="" width="22" height="22"><span>חגית כהן CBT | טיפול חברתי · ' + new Date().toLocaleDateString("he-IL") + "</span></p>";
    const closing=el("div","closing");closing.appendChild(el("p","",D.closing));c.querySelector("h2").after(closing);narrate(closing,"final");var ni = $("nameInput"); ni.value = save.name || ""; ni.addEventListener("input", function () { save.name = ni.value; persist(); });
    var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
    if (framed) $("printBtn").parentNode.innerHTML = "📸 צלמו מסך של התעודה, ושמרו אותה";
    else $("printBtn").onclick = function () { window.print(); };
    $("planEdit").onclick = function () { SFX.tap(); planStep = 0; theme("plan"); show("screen-plan"); renderPlan(); };
    $("mapAgainBtn").onclick = function () { SFX.tap(); openMap(); };
    $("againBtn").onclick = function () { ask("להתחיל מסע חדש? הכוכבים, הכלים והתוכנית יימחקו.", "כן, מסע חדש", function () { newJourney.ok = true; $("startBtn").click(); }); };
    setTimeout(function () { confetti(true); }, 200); setTimeout(function () { confetti(false); }, 1500);
  }

  /* ---------- entry ---------- */
  buildSea(); refreshFarLH(); setStorm(worldStorm()); lightningLoop();
  openIntro();
  window.__game = { boat: boatSVG, lh: lighthouseSVG, save: function () { return save; }, openMap: openMap, openPlan: openPlan, openFinal: openFinal, startStage: startStage,
    jump: function (si, idx) { startStage(si); run.idx = idx; renderCard(); }, ritual: function (si) { startStage(si); finishCards(); },
    setAll: function () { save.setup = true; save.g = save.g || "f"; save.stars = [3, 2, 3]; save.scores = [200, 180, 150]; persist(); } };
})();
