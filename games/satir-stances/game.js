/* מסכות הסערה · מנוע המשחק (חלק 2). חגית כהן CBT | טיפול חברתי */
(function () {
  "use strict";
  var G = window.GAME, S = G.stations, N = S.length;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $("stage");
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function center(n) { var r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function restart(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function strip(h) { return String(h).replace(/<[^>]+>/g, ""); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- save ---------- */
  var STORE = G.key;
  function fresh() { return { done: S.map(function () { return false; }), stars: S.map(function () { return 0; }), bonus: S.map(function () { return false; }), best: 0, badges: [], keys: [], spell: {}, g: "", color: "teal", secret: false, setup: false }; }
  var save = fresh();
  try { var raw = localStorage.getItem(STORE); if (raw) save = Object.assign(fresh(), JSON.parse(raw)); } catch (e) {}
  try { var p1 = JSON.parse(localStorage.getItem(G.part1Key) || "null"); if (p1 && !save.g && p1.g) { save.g = p1.g; save.color = p1.color || "teal"; } } catch (e) {}
  var myName = "";
  var streak = 0;
  function persist() { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch (e) {} }
  function doneCount() { return save.done.filter(Boolean).length; }
  function nextStation() { for (var i = 0; i < N; i++) if (!save.done[i]) return i; return -1; }
  function totalStars() { return save.stars.reduce(function (a, b) { return a + b; }, 0); }
  function addBadge(b) { if (!save.badges.some(function (x) { return x.name === b.name; })) save.badges.push(b); }
  function isM() { return save.g === "m"; }
  function gw(m, f) { return isM() ? m : f; }
  var COLORS = { teal: { a: "#7ff7e0", b: "#1fc6a8", c: "#0b7f78" }, rose: { a: "#ffc2df", b: "#ff6fae", c: "#c22f78" }, gold: { a: "#fff0a8", b: "#ffc83a", c: "#d98a00" }, violet: { a: "#e3cbff", b: "#a46bff", c: "#5b2bc4" } };
  function col() { return COLORS[save.color] || COLORS.teal; }
  function applyColor() { var c = col(), r = document.documentElement.style; r.setProperty("--p1", c.a); r.setProperty("--p2", c.b); r.setProperty("--p3", c.c); }
  function storm() { document.body.style.setProperty("--storm", String(Math.max(0, 1 - doneCount() / N))); }

  /* ---------- cauldron SVG (live) ---------- */
  var uid = 0;
  function cauldronSVG(level, o) {
    o = o || {}; var id = "c" + (uid++), c = o.color || col();
    var lv = Math.max(0, Math.min(1, level));
    var sy = 74 + (1 - lv) * 16, rx = 70 - (1 - lv) * 10, ry = 15 - (1 - lv) * 4;
    var glow = 0.25 + lv * 0.75;
    var name = o.name ? '<text x="120" y="150" text-anchor="middle" font-family="Suez One, Rubik, serif" font-size="17" fill="#ffe7b0" opacity=".95" stroke="#3a1606" stroke-width=".8">' + esc(o.name) + "</text>" : "";
    return '<svg class="cauldron ' + (o.cls || "") + '" viewBox="0 0 240 240" role="img" aria-label="' + (o.label || "הקדרה") + '">' +
      '<defs><radialGradient id="' + id + 'g"><stop offset="0" stop-color="' + c.b + '" stop-opacity=".9"/><stop offset="1" stop-color="' + c.b + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'p" cx=".5" cy=".4"><stop offset="0" stop-color="' + c.a + '"/><stop offset=".6" stop-color="' + c.b + '"/><stop offset="1" stop-color="' + c.c + '"/></radialGradient>' +
      '<radialGradient id="' + id + 'b" cx=".35" cy=".3"><stop offset="0" stop-color="#f0b27a"/><stop offset=".45" stop-color="#b8652f"/><stop offset="1" stop-color="#4a1f0e"/></radialGradient>' +
      '<clipPath id="' + id + 'm"><ellipse cx="120" cy="76" rx="74" ry="17"/></clipPath></defs>' +
      '<ellipse cx="120" cy="80" rx="' + (90 + lv * 30) + '" ry="' + (60 + lv * 30) + '" fill="url(#' + id + 'g)" opacity="' + glow + '"/>' +
      (/mini/.test(o.cls || "") ? "" : '<g class="flame"><path d="M120 228 C96 226 92 206 100 192 C104 200 108 202 110 200 C106 188 112 176 120 168 C126 182 140 188 138 204 C142 200 144 196 144 190 C152 204 146 226 120 228Z" fill="#ff8a2a"/><path d="M120 224 C108 222 106 210 112 202 C116 208 120 206 120 200 C126 208 132 212 130 218 C128 222 124 224 120 224Z" fill="#ffe08a"/></g>') +
      '<path d="M70 188 l-10 22 h12 l8 -18Z M170 188 l10 22 h-12 l-8 -18Z" fill="#7a3a18"/>' +
      '<path d="M40 82 C30 140 64 196 120 198 C176 196 210 140 200 82 Z" fill="url(#' + id + 'b)" stroke="#2a1206" stroke-width="3"/>' +
      '<path d="M58 100 C56 130 70 160 92 176" fill="none" stroke="#ffe2b8" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M36 96 q-20 0 -18 18 q2 12 18 8 M204 96 q20 0 18 18 q-2 12 -18 8" fill="none" stroke="#8a4520" stroke-width="7" stroke-linecap="round"/>' +
      name +
      '<ellipse cx="120" cy="78" rx="86" ry="20" fill="#9a5226" stroke="#2a1206" stroke-width="4"/><ellipse cx="120" cy="80" rx="86" ry="20" fill="none" stroke="#e9b06a" stroke-width="1.5" opacity=".7"/>' +
      '<ellipse cx="120" cy="76" rx="74" ry="15" fill="#1a0b05"/>' +
      '<g clip-path="url(#' + id + 'm)"><g class="potion-top" style="transform-origin:120px ' + sy + 'px"><ellipse cx="120" cy="' + sy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#' + id + 'p)" opacity="' + (0.55 + lv * 0.45) + '"/>' +
      '<g class="swirl" style="transform-origin:120px ' + sy + 'px;transform:scaleY(.22) rotate(' + (o.rot || 0) + 'deg)"><path d="M120 ' + sy + ' m0 -40 a40 40 0 1 1 -28 12 m28 4 a24 24 0 1 0 18 7" fill="none" stroke="' + c.a + '" stroke-width="7" stroke-linecap="round" opacity=".75"/></g></g></g>' +
      '<g fill="' + c.a + '"><circle class="bub" cx="96" cy="' + (sy - 2) + '" r="4"/><circle class="bub" cx="138" cy="' + (sy - 4) + '" r="3"/><circle class="bub" cx="118" cy="' + (sy - 2) + '" r="5"/></g>' +
      (lv > 0.5 ? '<g class="steam" fill="none" stroke="' + c.a + '" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"><path d="M96 50 q-8 -10 0 -20"/><path d="M120 46 q8 -10 0 -22"/><path d="M144 50 q-8 -10 0 -20"/></g>' : "") +
      "</svg>";
  }
  function potLevel() { return 0.35 + 0.65 * (doneCount() / N); }

  /* ---------- sound: magic only (bells, chimes, bubbles) ---------- */
  var actx = null, master = null, soundOn = true;
  try { soundOn = localStorage.getItem(STORE + "-sound") !== "off"; } catch (e) {}
  function ac() {
    if (!soundOn) return null;
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = 0.55; master.connect(actx.destination); } catch (e) { return null; } }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function note(f, t, dur, type, vol, glide) {
    var a = ac(); if (!a) return; var t0 = a.currentTime + t;
    var o = a.createOscillator(), g = a.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.1, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function bell(f, t, v) { note(f, t, 0.9, "sine", v || 0.12); note(f * 2.76, t, 0.5, "sine", (v || 0.12) * 0.25); note(f * 5.4, t, 0.25, "sine", (v || 0.12) * 0.1); }
  var SFX = {
    tap: function () { note(1200, 0, 0.06, "sine", 0.06); },
    bubble: function () { note(260, 0, 0.12, "sine", 0.12, 760); note(420, 0.1, 0.1, "sine", 0.08, 980); },
    right: function () { SFX.bubble(); bell(1047, 0.08, 0.1); bell(1568, 0.16, 0.08); },
    soft: function () { note(523, 0, 0.35, "sine", 0.08, 440); note(392, 0.18, 0.4, "sine", 0.06); },
    combo: function (n) { var b = 784 * Math.pow(1.059, Math.min(n, 12)); bell(b, 0.2, 0.06); },
    swish: function (i) { note(500 + (i % 4) * 120, 0, 0.18, "triangle", 0.05, 900 + (i % 4) * 140); },
    shimmer: function () { [1319, 1568, 1760, 2093, 2637, 3136].forEach(function (f, i) { bell(f, i * 0.06, 0.05); }); },
    brew: function () { SFX.bubble(); setTimeout(SFX.bubble, 120); [523, 659, 784, 1047].forEach(function (f, i) { bell(f, 0.2 + i * 0.12, 0.1); }); setTimeout(SFX.shimmer, 700); },
    fanfare: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { bell(f, i * 0.13, 0.11); }); [523, 784, 1047].forEach(function (f) { note(f, 0.8, 1.4, "triangle", 0.05); }); },
    star: function (i) { bell([1047, 1319, 1568][i] || 1568, 0, 0.1); }
  };

  /* ---------- particles ---------- */
  var cv = $("fx"), cx = cv.getContext("2d"), P = [], dpr = 1, running = false;
  function size() { dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  size(); addEventListener("resize", size);
  function spawn(x, y, n, o) {
    o = o || {}; var c = col(), pal = o.pal || [c.a, c.b, "#ffd36a", "#fff6c8"];
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, s = (o.speed || 4) * (0.4 + Math.random());
      P.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up || 1.5), g: o.g == null ? 0.06 : o.g, life: o.life || 50, age: 0, r: (o.size || 6) * (0.5 + Math.random()), c: pick(pal), rot: Math.random() * 6 }); }
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function starPath(r) { cx.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } cx.closePath(); }
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    P = P.filter(function (p) { return p.age < p.life; });
    P.forEach(function (p) { p.age++; p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += 0.1;
      cx.save(); cx.globalAlpha = 1 - p.age / p.life; cx.translate(p.x * dpr, p.y * dpr); cx.rotate(p.rot); cx.fillStyle = p.c; cx.shadowColor = p.c; cx.shadowBlur = 8 * dpr; starPath(p.r * dpr); cx.fill(); cx.restore(); });
    if (P.length) requestAnimationFrame(tick); else { running = false; cx.clearRect(0, 0, cv.width, cv.height); }
  }
  function sparks(n, k, o) { var c = center(n); spawn(c.x, c.y, k || 18, o); }
  function shower(big) { var w = innerWidth; for (var i = 0; i < (big ? 4 : 2); i++) spawn(w * (0.15 + Math.random() * 0.7), innerHeight * 0.3, 22, { speed: 6, life: 80, size: 7 }); }
  function floater(n, text) { var c = center(n), f = el("div", "floater", text); f.style.left = c.x + "px"; f.style.top = c.y + "px"; $("floaters").appendChild(f); setTimeout(function () { f.remove(); }, 1100); }

  /* ---------- shell ---------- */
  function hud(popId) {
    $("hudStars").textContent = "⭐ " + totalStars();
    $("hudStreak").textContent = "🔥 " + streak;
    $("hudIng").innerHTML = S.map(function (s, i) { return '<span class="' + (save.done[i] ? "on" : "") + '">' + s.reward.icon + "</span>"; }).join("");
    if (popId) restart($(popId), "pop");
  }
  function action(label, fn, o) {
    o = o || {}; var go = $("go"), b2 = $("go2");
    go.innerHTML = label; go.disabled = !!o.disabled; go.className = "btn " + (o.cls || "primary");
    go.onclick = fn ? function () { SFX.tap(); fn(); } : null;
    if (o.alt) { b2.hidden = false; b2.innerHTML = o.alt[0]; b2.onclick = function () { SFX.tap(); o.alt[1](); }; } else b2.hidden = true;
  }
  var roombg = el("div", "roombg"); document.body.insertBefore(roombg, document.body.firstChild.nextSibling);
  function screen(room) {
    stage.innerHTML = ""; stage.scrollTop = 0;
    document.body.classList.toggle("room", !!room);
    if (room) { roombg.style.backgroundImage = "url(img/" + room + ".webp)"; roombg.classList.add("on"); } else roombg.classList.remove("on");
    var w = el("div", "wrap"); stage.appendChild(w); restart(w, "enter"); return w;
  }
  function charImg() { return "img/" + (isM() ? "boy" : "girl") + ".webp"; }


  /* ---------- art: crystal triangle + door of five keys ---------- */
  var CRY = [ { k: "me", he: "אני", icon: "💗", c: "#ff8fc0", x: 190, y: 150 }, { k: "other", he: "האחר", icon: "🤝", c: "#7fc8ff", x: 50, y: 150 }, { k: "ctx", he: "המצב", icon: "🧭", c: "#ffd36a", x: 120, y: 34 } ];
  function triSVG(side, o) {
    o = o || {}; side = side || [1, 1, 1];
    var lines = [[0, 1], [1, 2], [2, 0]].map(function (p) { var a = CRY[p[0]], b = CRY[p[1]], on = side[p[0]] && side[p[1]];
      return '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + (on ? "#fff3c4" : "#5a5270") + '" stroke-width="' + (on ? 4 : 2) + '" stroke-dasharray="' + (on ? "0" : "5 6") + '" opacity="' + (on ? 0.9 : 0.6) + '"/>'; }).join("");
    var gems = CRY.map(function (g, i) { var on = side[i];
      return '<g class="gem' + (on ? " on" : "") + '" data-i="' + i + '" transform="translate(' + g.x + " " + g.y + ')">' +
        (on ? '<circle r="30" fill="' + g.c + '" opacity=".28"/>' : "") +
        '<path d="M0 -24 L17 -6 L10 20 L-10 20 L-17 -6 Z" fill="' + (on ? g.c : "#3a3550") + '" stroke="' + (on ? "#fff" : "#6a6288") + '" stroke-width="2.5"/>' +
        '<path d="M0 -24 L5 -6 L0 20 M-17 -6 H17" stroke="#fff" stroke-opacity="' + (on ? 0.55 : 0.15) + '" stroke-width="1.5" fill="none"/>' +
        '<text y="44" text-anchor="middle" font-family="Rubik, sans-serif" font-weight="800" font-size="15" fill="' + (on ? "#fff3c4" : "#8f86ad") + '">' + g.he + "</text></g>"; }).join("");
    return '<svg class="tri ' + (o.cls || "") + '" viewBox="0 0 240 210" role="img" aria-label="גבישים מאירים: ' + CRY.filter(function (g, i) { return side[i]; }).map(function (g) { return g.he; }).join(", ") + '">' + lines + gems + "</svg>";
  }
  var FK = ["see", "say", "feel", "ask", "dare"];
  function doorSVG(lit, open, o) {
    o = o || {};
    var holes = FK.map(function (k, i) { var a = Math.PI * (0.15 + i * 0.175), x = 120 + Math.cos(a) * 62, y = 128 - Math.sin(a) * 62, on = lit.indexOf(k) >= 0, f = G.FREEDOMS[k];
      return '<g class="hole' + (on ? " on" : "") + '" data-k="' + k + '" transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ')">' + (on ? '<circle r="21" fill="#ffd36a" opacity=".35"/>' : "") +
        '<circle r="16" fill="' + (on ? "#fff3c4" : "#2a1a0e") + '" stroke="#e0b25a" stroke-width="3"/><text y="6" text-anchor="middle" font-size="16">' + (on ? f.icon : "🔒") + "</text></g>"; }).join("");
    return '<svg class="door ' + (o.cls || "") + (open ? " open" : "") + '" viewBox="0 0 240 240" role="img" aria-label="דלת עם ' + lit.length + ' מתוך 5 מפתחות">' +
      '<defs><radialGradient id="dl"><stop offset="0" stop-color="#fff6d0"/><stop offset="1" stop-color="#ffb648" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="120" cy="128" r="104" fill="url(#dl)" opacity="' + (open ? 1 : 0.15 + lit.length * 0.08) + '"/>' +
      '<g class="leaf l"><path d="M120 30 A90 90 0 0 0 30 120 V226 H120 Z" fill="#7a4a22" stroke="#3a210c" stroke-width="5"/></g>' +
      '<g class="leaf r"><path d="M120 30 A90 90 0 0 1 210 120 V226 H120 Z" fill="#6c3f1b" stroke="#3a210c" stroke-width="5"/></g>' +
      '<path d="M120 30 V226 M38 170 H202 M38 200 H202" stroke="#e0b25a" stroke-width="3" opacity=".7" class="bands"/>' +
      holes + "</svg>";
  }
  function maskImg(st, cls) { var s = G.ST[st]; return '<img class="mask ' + (cls || "") + '" src="img/' + s.img + '.webp" alt="' + s.mask + '">'; }

  /* ---------- intro ---------- */
  function intro() {
    var w = screen(); storm();
    w.appendChild(el("p", "kicker", "MASKS OF THE STORM · חלק 2 מתוך 2"));
    w.appendChild(el("h1", "", "מסכות הסערה"));
    var ms = el("div", "mask-row"); ms.innerHTML = Object.keys(G.ST).map(function (k) { return maskImg(k, "float"); }).join(""); w.appendChild(ms);
    w.appendChild(el("p", "lead", "בלחץ, כולנו עוטים לפעמים מסכה. משחק קוסמים על <b>4 עמדות התקשורת</b> של וירג׳יניה סאטיר, על <b>הקול התואם</b> ועל <b>חמש החירויות</b>."));
    var ch = el("div", "chips"); ["🎭 4 מסכות", "🔮 3 גבישים", "🗝️ 5 מפתחות", "🤫 יש סוד"].forEach(function (t) { ch.appendChild(el("span", "chip", t)); }); w.appendChild(ch);
    if (save.setup) action("ממשיכים במגדל ▶", map, { alt: ["↺ מהתחלה", function () { var g = save.g, c = save.color; save = fresh(); save.g = g; save.color = c; persist(); streak = 0; hud(); story(0); }] });
    else action("להיכנס לסערה 🌪️", function () { story(0); });
  }
  function story(i) {
    var w = screen();
    var say = el("div", "say"); say.innerHTML = '<img src="img/ember.webp" alt="">' + "<span>" + (i === 0 ? "זה שוב <b>אמבר</b>, עוף החול. הפעם צריך אותך מחוץ לקדרה." : "אמבר מספר:") + "</span>";
    w.appendChild(say);
    var art = el("div", "story-art");
    if (i === 0) art.innerHTML = cauldronSVG(0.85, { cls: "big", label: "הקדרה מחלק 1" });
    else if (i === 1) art.innerHTML = '<div class="mask-row">' + Object.keys(G.ST).map(function (k) { return maskImg(k, "float"); }).join("") + "</div>";
    else if (i === 2) art.innerHTML = triSVG([1, 1, 1], { cls: "big" });
    else art.innerHTML = doorSVG([], false, { cls: "big" });
    w.appendChild(art);
    w.appendChild(el("p", "story", G.story[i]));
    w.appendChild(el("div", "dots", G.story.map(function (_, k) { return '<i class="' + (k <= i ? "on" : "") + '"></i>'; }).join("")));
    SFX.swish(i);
    action(i < G.story.length - 1 ? "הבא ←" : (save.g ? "למגדל ←" : "לבחור קוסם/ת ←"), function () { if (i < G.story.length - 1) story(i + 1); else if (save.g) { save.setup = true; persist(); map(); } else setup(); }, i ? { alt: ["→", function () { story(i - 1); }] } : {});
  }
  function setup() {
    var w = screen();
    w.appendChild(el("h2", "", "מי נכנס לסערה?"));
    var pk = el("div", "pick");
    [["f", "girl", "קוסמת"], ["m", "boy", "קוסם"]].forEach(function (o) {
      var b = el("button", "who" + (save.g === o[0] ? " on" : ""), '<img src="img/' + o[1] + '.webp" alt=""><span>' + o[2] + "</span>"); b.type = "button";
      b.onclick = function () { save.g = o[0]; persist(); SFX.star(1); sparks(b, 14); Array.prototype.forEach.call(pk.children, function (x) { x.classList.remove("on"); }); b.classList.add("on"); upd(); };
      pk.appendChild(b);
    });
    w.appendChild(pk);
    function upd() { action(save.g ? "יוצאים לדרך ✨" : "בחרו קוסם או קוסמת ☝️", save.g ? function () { save.setup = true; persist(); SFX.shimmer(); map(); } : null, { disabled: !save.g }); }
    upd();
  }

  /* ---------- map: the tower in the storm ---------- */
  var SPOTS = [{ x: 48, y: 81 }, { x: 48, y: 54 }, { x: 48, y: 36 }], TOP = { x: 48, y: 23 };
  function map() {
    var w = screen(); storm();
    var nx = nextStation();
    w.appendChild(el("h2", "", doneCount() === N ? "הסערה נרגעה ✨" : "המגדל בסערה"));
    var t = el("div", "tower"); t.innerHTML = '<img class="bg" src="img/map.webp" alt="מגדל קוסמים בסערה קסומה ומסכות מתעופפות סביבו"><div class="veil"></div><div class="swirl-fx"></div>';
    S.forEach(function (s, i) {
      var b = el("button", "spot" + (save.done[i] ? " done" : "") + (i === nx ? " next" : ""), '<span class="ring">' + (save.done[i] ? s.reward.icon : s.icon) + '</span><span class="nm">' + s.title + (save.done[i] ? " ✔" : "") + "</span>");
      b.type = "button"; b.style.left = SPOTS[i].x + "%"; b.style.top = SPOTS[i].y + "%"; b.style.transform = "translate(-50%,-50%)";
      b.onclick = function () { SFX.swish(i); play(i, false); };
      t.appendChild(b);
    });
    var all = nx === -1;
    var tb = el("button", "spot top" + (all ? " next" : " locked"), '<span class="ring">' + (all ? "📜" : "🔒") + '</span><span class="nm">הלחש התואם שלי</span>');
    tb.type = "button"; tb.style.left = TOP.x + "%"; tb.style.top = TOP.y + "%"; tb.style.transform = "translate(-50%,-50%)";
    tb.onclick = function () { if (all) { SFX.shimmer(); spellBuild(); } else { SFX.soft(); toast("נפתח אחרי שלושת החדרים 🔒"); } };
    t.appendChild(tb);
    var em = el("button", "ember-btn" + (save.secret ? " gold" : ""), '<img src="img/ember.webp" alt="">'); em.type = "button"; em.setAttribute("aria-label", "אמבר, עוף החול");
    var taps = 0; em.onclick = function () { taps++; SFX.star(taps % 3); restart(em, "wiggle"); sparks(em, 8, { pal: ["#ffb648", "#ffd36a", "#ff8a2a"] }); if (taps >= 5) { taps = 0; secret(); } };
    t.appendChild(em);
    w.appendChild(t);
    var shelf = el("div", "shelf");
    S.forEach(function (s, i) { shelf.appendChild(el("div", "slot" + (save.done[i] ? " on" : ""), "<b>" + s.reward.icon + "</b>" + s.reward.name)); });
    w.appendChild(shelf);
    if (save.badges.length) { var bl = el("div", "badges"); save.badges.forEach(function (b) { bl.appendChild(el("span", "bdg", b.icon + " " + b.name)); }); w.appendChild(bl); }
    if (all) action("ללחש התואם שלי 📜", spellBuild);
    else action("לחדר: " + S[nx].icon + " " + S[nx].title + " ←", function () { play(nx, false); });
    hud();
  }

  /* ---------- play ---------- */
  var run = null;
  function play(si, bonus) { var s = S[si], list = bonus ? s.bonus : s.cards; run = { si: si, bonus: bonus, list: list, i: 0, right: 0, qs: list.filter(function (c) { return c.t !== "learn"; }).length }; card(); }
  function artFor(key) {
    switch (key) {
      case "responses": return '<div class="mask-row small">' + maskImg("placater") + '<span class="arrow">⟵</span>' + (isM() ? '<img class="who-mini" src="img/boy.webp" alt="">' : '<img class="who-mini" src="img/girl.webp" alt="">') + "</div>";
      case "triangle": return triSVG([1, 1, 1]);
      case "stances": return '<div class="mask-grid">' + Object.keys(G.ST).map(function (k) { var s = G.ST[k]; return "<div>" + maskImg(k) + "<small>" + s.mask + "</small>" + triSVG(s.side, { cls: "micro" }) + "</div>"; }).join("") + "</div>";
      case "congruent": return triSVG([1, 1, 1], { cls: "glow" });
      case "keys": return doorSVG(FK, false);
    }
    return "";
  }
  function topArt() {
    if (S[run.si].id === "free") return doorSVG(save.keys, false, { cls: "mini" });
    if (S[run.si].id === "congruent") return triSVG([0, 0, 0], { cls: "mini" });
    return "";
  }
  function card() {
    var s = S[run.si], c = run.list[run.i];
    var w = screen(s.room);
    var top = el("div", "prog");
    top.innerHTML = '<span>' + (run.bonus ? "✨ לחש מתקדם · " : s.icon + " ") + s.title + '</span><span class="bar"><i style="width:' + Math.round(run.i / run.list.length * 100) + '%"></i></span><span>' + (run.i + 1) + "/" + run.list.length + "</span>";
    w.appendChild(top);
    var box = el("div", "card " + c.t); w.appendChild(box);
    if (c.t === "learn") {
      box.innerHTML = artFor(c.art) + "<h2>" + c.title + "</h2>" + (c.en ? '<p class="en">' + c.en + "</p>" : "") + '<p class="body">' + c.body + "</p>";
      action(run.i === run.list.length - 1 ? "סיום ←" : "הבנתי ←", next);
      return;
    }
    var ta = topArt(); if (ta) { var tw = el("div", "top-art", ta); w.insertBefore(tw, box); }
    if (c.t === "stance") {
      box.innerHTML = '<p class="who-line">' + c.who + '</p><div class="bubble" id="bubble">' + c.line + '</div><p class="q">איזו מסכה מדברת כאן?</p>';
      var grid = el("div", "opts masks");
      shuffle(Object.keys(G.ST)).forEach(function (k) { var st = G.ST[k], b = el("button", "opt mask-opt", maskImg(k) + "<span><b>" + st.mask + "</b><small>" + st.he + "</small></span>"); b.type = "button"; b.dataset.k = k;
        b.onclick = function () { answer(b, k === c.ans, c.why, grid); }; grid.appendChild(b); });
      box.appendChild(grid);
    } else if (c.t === "sort") {
      box.innerHTML = '<p class="q">' + c.q + '</p><div class="bottle vellum" id="bottle">' + c.item + "</div>";
      var row = el("div", "opts two");
      shuffle(c.set).forEach(function (o) { var b = el("button", "opt", o[1]); b.type = "button"; b.dataset.k = o[0]; b.onclick = function () { answer(b, o[0] === c.ans, c.why, row); }; row.appendChild(b); });
      box.appendChild(row);
    } else {
      box.innerHTML = '<p class="q">' + c.q + "</p>";
      var colm = el("div", "opts");
      shuffle(c.opts).forEach(function (o) { var b = el("button", "opt", o.x); b.type = "button"; if (o.ok) b.dataset.ok = "1"; if (o.st) b.dataset.st = o.st; b.onclick = function () { answer(b, !!o.ok, c.exp, colm); }; colm.appendChild(b); });
      box.appendChild(colm);
    }
    action("בחרו תשובה ☝️", null, { disabled: true });
  }
  function answer(btn, ok, why, group) {
    var c = run.list[run.i], s = S[run.si];
    Array.prototype.forEach.call(group.children, function (b) { b.disabled = true; });
    var rightBtn = Array.prototype.filter.call(group.children, function (b) { return b.dataset.ok === "1" || (c.ans && b.dataset.k === c.ans); })[0];
    var fb = el("div", "fb " + (ok ? "good" : "bad")), extra = "";
    if (c.t === "stance") { var st = G.ST[c.ans]; extra = '<div class="fb-tri">' + triSVG(st.side, { cls: "micro" }) + "<p><b>" + st.mask + "</b> " + st.forgets + "</p></div>"; }
    if (ok) {
      run.right++; streak++; if (streak > save.best) save.best = streak;
      SFX.right(); setTimeout(function () { SFX.combo(streak); }, 120);
      floater(btn, (run.bonus ? "+2⭐ " : "+1⭐ ") + pick(G.BURST)); sparks(btn, 16);
      var ta = stage.querySelector(".top-art");
      if (c.t === "stance") { var bub = $("bubble"); if (bub) { var m = el("div", "mask-pop", maskImg(c.ans)); bub.appendChild(m); } }
      if (s.id === "congruent" && ta) { [0, 1, 2].forEach(function (i) { setTimeout(function () { var sd = [0, 0, 0]; for (var k = 0; k <= i; k++) sd[k] = 1; ta.innerHTML = triSVG(sd, { cls: "mini" }); SFX.star(i); }, 250 + i * 260); }); setTimeout(function () { sparks(ta, 24); }, 1050); }
      if (s.id === "free" && c.key && ta) { if (save.keys.indexOf(c.key) < 0) save.keys.push(c.key); setTimeout(function () { ta.innerHTML = doorSVG(save.keys, false, { cls: "mini" }); var h = ta.querySelector('[data-k="' + c.key + '"]'); if (h) sparks(h, 20); SFX.shimmer(); }, 400); }
      if (streak === 3 || streak === 5 || streak === 8 || streak === 12) { setTimeout(function () { shower(false); SFX.shimmer(); }, 500); toast("🔥 רצף של " + streak + "!"); }
      fb.innerHTML = '<p class="fb-h">✨ ' + pick(G.BURST) + "</p><p>" + why + "</p>" + extra;
    } else {
      streak = 0; SFX.soft(); btn.classList.add("wrong"); restart(btn, "shake");
      var rt = rightBtn ? strip(rightBtn.innerHTML.replace(/<small[\s\S]*?<\/small>/, "")) : "";
      var maskNote = btn.dataset.st ? '<div class="fb-tri">' + maskImg(btn.dataset.st, "tiny") + "<p>בתשובה שבחרת יש <b>" + G.ST[btn.dataset.st].mask + "</b> (" + G.ST[btn.dataset.st].he + ").</p></div>" : "";
      fb.innerHTML = '<p class="fb-h">💡 בואו נבדוק. התשובה כאן: <b>' + rt + "</b></p><p>" + why + "</p>" + maskNote + extra;
    }
    if (rightBtn) rightBtn.classList.add("right");
    Array.prototype.forEach.call(group.children, function (b) { if (b !== btn && b !== rightBtn) b.classList.add("gone"); });
    group.parentNode.appendChild(fb);
    setTimeout(function () { fb.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 200);
    persist(); hud(ok ? "hudStars" : null);
    var last = run.i === run.list.length - 1;
    action(last ? (run.bonus || save.done[run.si] ? "סיום ✨" : RIT[s.id][0]) : "הבא ←", next);
  }
  function next() { run.i++; if (run.i >= run.list.length) { if (run.bonus || save.done[run.si]) stationDone(); else RIT[S[run.si].id][1](); } else card(); }

  /* ---------- rituals (a new hand-move for each room) ---------- */
  var RIT = {
    stances: ["להסיר את המסכות 🎭", ritualMasks],
    congruent: ["להדליק את הגבישים 🔮", ritualCrystals],
    free: ["לסובב את המפתחות 🗝️", ritualDoor]
  };
  function ritualMasks() {
    var w = screen("room1");
    w.appendChild(el("h2", "", "מה יש מתחת למסכות?"));
    var stack = el("div", "unmask"); stack.innerHTML = '<img class="me" src="img/' + (isM() ? "boy" : "girl") + '.webp" alt="">';
    var keys = Object.keys(G.ST), left = keys.length;
    keys.forEach(function (k, i) {
      var m = el("button", "mask-btn", maskImg(k)); m.type = "button"; m.style.setProperty("--i", i); m.setAttribute("aria-label", "להסיר את " + G.ST[k].mask);
      var y0 = null;
      function off() { if (m.classList.contains("off")) return; m.classList.add("off"); sparks(m, 20); SFX.swish(i); left--; hint.innerHTML = left ? "עוד " + left + "…" : "<b>מתחת לכל המסכות: " + gw("אתה", "את") + ". עם כל מה שקורה אצלך, ועם מקום גם לאחר.</b>"; if (!left) done(); }
      m.addEventListener("pointerdown", function (e) { y0 = e.clientY; });
      m.addEventListener("pointerup", function (e) { if (y0 != null && y0 - e.clientY > 25) off(); y0 = null; });
      m.onclick = off;
      stack.appendChild(m);
    });
    w.appendChild(stack);
    var hint = el("p", "lead", "החליקו כל מסכה למעלה, או הקישו עליה"); w.appendChild(hint);
    action("הסירו את כל 4 המסכות ☝️", null, { disabled: true });
    function done() { save.done[run.si] = true; persist(); storm(); SFX.brew(); shower(true); hud("hudIng"); stack.classList.add("free"); action("המשך ←", stationDone); }
  }
  function ritualCrystals() {
    var w = screen("room2");
    w.appendChild(el("h2", "", "להדליק את הגבישים"));
    var steps = [{ i: 0, t: "💗 <b>אני</b>: מה קורה אצלי?" }, { i: 1, t: "🤝 <b>האחר</b>: מה קורה אצלו או אצלה?" }, { i: 2, t: "🧭 <b>המצב</b>: מה מתאים עכשיו?" }];
    var side = [0, 0, 0], k = 0;
    var box = el("div", "tri-box", triSVG(side, { cls: "big" })); w.appendChild(box);
    var hint = el("p", "lead", "הקישו על הגבישים לפי הסדר: " + steps[0].t); w.appendChild(hint);
    function bind() { Array.prototype.forEach.call(box.querySelectorAll(".gem"), function (g) { g.style.cursor = "pointer"; g.addEventListener("click", function () { tap(+g.dataset.i); }); }); }
    function tap(i) {
      if (k >= 3) return;
      if (i !== steps[k].i) { SFX.soft(); toast("עכשיו: " + strip(steps[k].t)); return; }
      side[i] = 1; k++; box.innerHTML = triSVG(side, { cls: "big" }); bind(); SFX.star(k - 1); sparks(box.querySelector('.gem[data-i="' + i + '"]'), 18);
      if (k < 3) hint.innerHTML = steps[k].t;
      else { hint.innerHTML = "<b>שלושת הגבישים מאירים: זה הקול התואם ✨</b>"; save.done[run.si] = true; persist(); storm(); SFX.brew(); shower(true); hud("hudIng"); action("המשך ←", stationDone); }
    }
    bind();
    action("🔮 להדליק את הגביש הבא", function () { tap(steps[Math.min(k, 2)].i); }, { cls: "magic" });
  }
  function ritualDoor() {
    var w = screen("room3");
    w.appendChild(el("h2", "", "לסובב את חמשת המפתחות"));
    FK.forEach(function (k) { if (save.keys.indexOf(k) < 0) save.keys.push(k); });
    var turned = [], box = el("div", "door-box", doorSVG(FK, false, { cls: "big" })); w.appendChild(box);
    var hint = el("p", "lead", "הקישו על כל מנעול כדי לסובב את המפתח"); w.appendChild(hint);
    function bind() { Array.prototype.forEach.call(box.querySelectorAll(".hole"), function (h) { h.style.cursor = "pointer"; h.addEventListener("click", function () { turn(h.dataset.k, h); }); }); }
    function turn(k, h) {
      if (turned.indexOf(k) >= 0) return; turned.push(k); h.classList.add("turned"); SFX.star(turned.length % 3); sparks(h, 14);
      hint.innerHTML = G.FREEDOMS[k].icon + " <b>" + G.FREEDOMS[k].he + "</b>" + (turned.length < 5 ? " · עוד " + (5 - turned.length) : "");
      if (turned.length === 5) { setTimeout(function () { box.innerHTML = doorSVG(FK, true, { cls: "big" }); save.done[run.si] = true; persist(); storm(); SFX.brew(); shower(true); hud("hudIng"); hint.innerHTML = "<b>הדלת נפתחה, והסערה נרגעת 🌙</b>"; action("המשך ←", stationDone); }, 400); }
    }
    bind();
    action("🗝️ לסובב מפתח", function () { var k = FK.filter(function (x) { return turned.indexOf(x) < 0; })[0]; if (k) turn(k, box.querySelector('.hole[data-k="' + k + '"]')); }, { cls: "magic" });
  }

  /* ---------- station done ---------- */
  function stationDone() {
    var si = run.si, s = S[si], bonus = run.bonus, stars = bonus ? run.right * 2 : run.right;
    if (bonus) { save.bonus[si] = true; save.stars[si] += stars; addBadge(s.bonusBadge); }
    else { save.stars[si] = Math.max(save.stars[si], stars); save.done[si] = true; addBadge(s.badge); }
    persist(); hud("hudStars"); storm();
    var b = bonus ? s.bonusBadge : s.badge, w = screen(s.room);
    w.appendChild(el("div", "badge-big", b.icon));
    w.appendChild(el("h2", "", "תג חדש: " + b.name));
    w.appendChild(el("p", "lead", "⭐ " + stars + " כוכבים" + (bonus ? " (כפול!)" : "") + " · " + run.right + " מתוך " + run.qs + " נכונות"));
    if (!bonus) w.appendChild(el("p", "lead", "הסערה נחלשת: " + doneCount() + " מתוך " + N + " חדרים 🌪️→🌙"));
    SFX.fanfare(); setTimeout(function () { shower(true); }, 300);
    if (!bonus && !save.bonus[si] && s.bonus && s.bonus.length) {
      var off = el("div", "stretch");
      off.innerHTML = "<p><b>✨ לחש מתקדם?</b> " + s.bonus.length + " שאלות קשות יותר, <b>כוכבים כפולים</b>. לא חובה, ובלי שום הפסד.</p>";
      var yes = el("button", "btn magic", "כן, ללחש המתקדם ✨"); yes.type = "button"; yes.onclick = function () { SFX.shimmer(); play(si, true); };
      off.appendChild(yes); w.appendChild(off);
      action("לא תודה, למגדל 🏰", map);
    } else action(nextStation() === -1 ? "ללחש התואם שלי 📜" : "למגדל 🏰", nextStation() === -1 ? spellBuild : map);
  }

  /* ---------- secret ---------- */
  function secret() {
    var first = !save.secret; save.secret = true; addBadge({ icon: "🤫", name: "מגלה סודות" }); persist();
    $("secretArt").innerHTML = '<img src="img/ember.webp" alt="">';
    $("secret").hidden = false; SFX.shimmer(); shower(true);
    $("secretClose").onclick = function () { $("secret").hidden = true; map(); }; $("secretClose").focus();
    if (!first) toast("כבר גילית את הסוד 😉");
  }

  /* ---------- finale: build my congruent spell → scroll → certificate ---------- */
  function spellBuild() {
    var w = screen(); storm();
    w.appendChild(el("h2", "", "📜 " + G.SPELL.title));
    w.appendChild(el("p", "lead", G.SPELL.sub));
    var tri = el("div", "mini-wrap", triSVG(lit(), { cls: "mini" })); w.appendChild(tri);
    var c = el("div", "card form");
    G.SPELL.fields.forEach(function (f) {
      var l = el("label", "fld", "<span>" + f.icon + " " + f.label + "</span>");
      var t = el("textarea", "txt"); t.rows = 2; t.maxLength = 120; t.placeholder = f.ph; t.value = save.spell[f.k] || "";
      t.oninput = function () { save.spell[f.k] = t.value; persist(); tri.innerHTML = triSVG(lit(), { cls: "mini" }); upd(); };
      l.appendChild(t); c.appendChild(l);
    });
    w.appendChild(c);
    function lit() { var sp = save.spell; return [(sp.me || "").trim() ? 1 : 0, (sp.other || "").trim() ? 1 : 0, (sp.sit || "").trim() ? 1 : 0]; }
    function upd() { var ok = (save.spell.say || "").trim(); action(ok ? "לחתום את הלחש ✨" : "כתבו לפחות את ״מה אגיד״ ✍️", ok ? spellView : null, { disabled: !ok, alt: ["לדלג", cert] }); }
    upd();
  }
  function spellView() {
    var w = screen(); var sp = save.spell;
    var c = el("div", "scroll-card");
    c.innerHTML = '<p class="kicker" style="color:#8a6a3a">MY CONGRUENT SPELL</p><h2>' + G.SPELL.title + "</h2>" + triSVG([1, 1, 1], { cls: "mini" }) +
      "<ul>" + G.SPELL.fields.map(function (f) { var v = (sp[f.k] || "").trim(); return v ? "<li><small>" + f.icon + " " + f.label + "</small>" + esc(v) + "</li>" : ""; }).join("") + '</ul><p class="foot">בהשראת וירג׳יניה סאטיר · חגית כהן CBT | טיפול חברתי</p>';
    w.appendChild(c);
    w.appendChild(el("div", "mission", "🌙 <b>" + G.MISSION + "</b>"));
    w.appendChild(el("p", "lead", "📸 אפשר לצלם מסך ולשמור"));
    SFX.fanfare(); shower(false);
    action("לתעודת הקוסמים 📜", cert, { alt: ["✏️ לשנות", spellBuild] });
  }
  function cert() {
    var w = screen();
    var inp = el("input", "txt"); inp.maxLength = 24; inp.placeholder = "השם שלי לתעודה"; inp.value = myName; inp.autocomplete = "off"; inp.setAttribute("aria-label", "שם לתעודה");
    w.appendChild(inp);
    var c = el("div", "scroll-card");
    c.innerHTML = '<p class="kicker" style="color:#8a6a3a">CERTIFICATE · MASKS OF THE STORM</p><h2>📜 ' + gw("קוסם", "קוסמת") + " הקול התואם</h2>" +
      '<p class="cname" id="certName">' + (esc(myName) || "_____") + "</p>" +
      '<p class="meta">זיהית את 4 המסכות, הדלקת את שלושת הגבישים ופתחת את דלת חמשת המפתחות. אני + האחר + המצב 🤝</p>' +
      '<p class="meta">' + S.map(function (s) { return s.reward.icon; }).join(" ") + " · ⭐ " + totalStars() + " · " + save.badges.map(function (b) { return b.icon; }).join(" ") + "</p>" +
      '<p class="foot"><img src="hagit-logo-sm.png" alt=""><span>חגית כהן CBT | טיפול חברתי · ' + new Date().toLocaleDateString("he-IL") + "</span></p>";
    w.appendChild(c);
    inp.oninput = function () { myName = inp.value.trim(); $("certName").textContent = myName || "_____"; };
    var o = el("div", "other"); o.innerHTML = "<p>" + G.other.line + "</p>"; var a = el("a", "btn magic", G.other.label); a.href = G.other.url; o.appendChild(a); w.appendChild(o);
    if (!cert.cheered) { cert.cheered = true; SFX.fanfare(); setTimeout(function () { shower(true); }, 300); }
    action("🏰 למגדל", map, { alt: ["📜 הלחש", spellView] });
  }

  /* ---------- misc ---------- */
  var toastT = null;
  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 1800); }
  function soundBtn() { $("soundBtn").textContent = soundOn ? "🔊" : "🔇"; $("soundBtn").setAttribute("aria-label", soundOn ? "השתקה" : "הפעלת צליל"); }
  $("soundBtn").onclick = function () { soundOn = !soundOn; try { localStorage.setItem(STORE + "-sound", soundOn ? "on" : "off"); } catch (e) {} soundBtn(); if (soundOn) SFX.tap(); };
  $("brandBtn").onclick = function () { SFX.tap(); if (save.setup) map(); else intro(); };
  applyColor(); soundBtn(); hud(); storm();
  window.__game = { map: map, play: play, ritualMasks: ritualMasks, ritualCrystals: ritualCrystals, ritualDoor: ritualDoor, spellBuild: spellBuild, cert: cert, save: function () { return save; }, run: function (r) { run = r; } };
  intro();
})();
