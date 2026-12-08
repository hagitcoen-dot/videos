/* הקדרה שלי · מנוע המשחק. חגית כהן CBT | טיפול חברתי */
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
  function fresh() { return { done: S.map(function () { return false; }), stars: S.map(function () { return 0; }), bonus: S.map(function () { return false; }), best: 0, badges: [], lines: [], practice: "", g: "", color: "teal", secret: false, setup: false, brewed: false }; }
  var save = fresh();
  try { var raw = localStorage.getItem(STORE); if (raw) save = Object.assign(fresh(), JSON.parse(raw)); } catch (e) {}
  var myName = ""; /* השם לא נשמר בין משחקים */
  var streak = 0;
  function persist() { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch (e) {} }
  function doneCount() { return save.done.filter(Boolean).length; }
  function nextStation() { for (var i = 0; i < N; i++) if (!save.done[i]) return i; return -1; }
  function totalStars() { return save.stars.reduce(function (a, b) { return a + b; }, 0); }
  function addBadge(b) { if (!save.badges.some(function (x) { return x.name === b.name; })) save.badges.push(b); }
  function isM() { return save.g === "m"; }
  function gw(m, f) { return isM() ? m : f; }
  function col() { return G.COLORS.filter(function (c) { return c.id === save.color; })[0] || G.COLORS[0]; }
  function applyColor() { var c = col(), r = document.documentElement.style; r.setProperty("--p1", c.a); r.setProperty("--p2", c.b); r.setProperty("--p3", c.c); }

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
    $("hudIng").innerHTML = S.map(function (s, i) { return '<span class="' + (save.done[i] ? "on" : "") + '">' + s.ingredient.icon + "</span>"; }).join("");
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

  /* ---------- intro ---------- */
  function intro() {
    var w = screen();
    w.appendChild(el("p", "kicker", "MY CAULDRON · חלק 1 מתוך 2"));
    w.appendChild(el("h1", "", "הקדרה שלי"));
    w.appendChild(el("img", "hero-img")).src = "img/cauldron_copper.webp";
    w.lastChild.alt = "קדרה מבעבעת על אש קסומה";
    w.appendChild(el("p", "lead", "משחק קוסמים על <b>ערך עצמי</b>, בהשראת וירג׳יניה סאטיר. מבשלים שיקוי, אוספים מרכיבים, ומגלים מה ממלא ומה מרוקן."));
    var ch = el("div", "chips"); ["🏰 3 חדרים במגדל", "🌀 מערבבים את הקדרה", "⭐ כוכבים ותגים", "🤫 יש סוד"].forEach(function (t) { ch.appendChild(el("span", "chip", t)); }); w.appendChild(ch);
    if (save.setup) action("ממשיכים במגדל ▶", map, { alt: ["↺ מהתחלה", function () { save = fresh(); persist(); streak = 0; applyColor(); hud(); story(0); }] });
    else action("להיכנס למגדל ✨", function () { story(0); });
  }
  function story(i) {
    var w = screen();
    var say = el("div", "say"); say.innerHTML = '<img src="img/ember.webp" alt="">' + "<span>" + (i === 0 ? "אני <b>אמבר</b>, עוף החול שמחמם את הקדרה. בואו נתחיל." : "אמבר מספרת:") + "</span>";
    w.appendChild(say);
    w.innerHTML += cauldronSVG(i < 2 ? 0.55 : (i === 2 ? 0.25 : 0.85), { cls: "big", label: "קדרה" });
    if (i === 2) w.innerHTML += cauldronSVG(0.95, { cls: "mini", label: "קדרה מלאה" });
    var p = el("p", "story", G.story[i]); w.appendChild(p);
    w.appendChild(el("div", "dots", G.story.map(function (_, k) { return '<i class="' + (k <= i ? "on" : "") + '"></i>'; }).join("")));
    SFX.bubble();
    action(i < G.story.length - 1 ? "הבא ←" : "לבחור קוסם/ת ←", function () { if (i < G.story.length - 1) story(i + 1); else setup(); }, i ? { alt: ["→", function () { story(i - 1); }] } : {});
  }
  function setup() {
    var w = screen();
    w.appendChild(el("h2", "", "מי נכנס למגדל?"));
    var pk = el("div", "pick");
    [["f", "girl", "קוסמת"], ["m", "boy", "קוסם"]].forEach(function (o) {
      var b = el("button", "who" + (save.g === o[0] ? " on" : ""), '<img src="img/' + o[1] + '.webp" alt=""><span>' + o[2] + "</span>"); b.type = "button";
      b.setAttribute("aria-pressed", save.g === o[0]);
      b.onclick = function () { save.g = o[0]; persist(); SFX.star(o[0] === "m" ? 0 : 1); sparks(b, 14); Array.prototype.forEach.call(pk.children, function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); }); b.classList.add("on"); b.setAttribute("aria-pressed", "true"); upd(); };
      pk.appendChild(b);
    });
    w.appendChild(pk);
    w.appendChild(el("p", "label", "באיזה צבע השיקוי שלך?"));
    var sws = el("div", "swatches");
    G.COLORS.forEach(function (c) {
      var b = el("button", "sw" + (save.color === c.id ? " on" : "")); b.type = "button"; b.title = c.name; b.setAttribute("aria-label", "שיקוי " + c.name);
      b.style.background = "radial-gradient(circle at 35% 35%," + c.a + "," + c.b + " 60%," + c.c + ")";
      b.onclick = function () { save.color = c.id; persist(); applyColor(); SFX.bubble(); sparks(b, 10); Array.prototype.forEach.call(sws.children, function (x) { x.classList.remove("on"); }); b.classList.add("on"); pv.innerHTML = cauldronSVG(0.6, { cls: "mini", name: myName }); };
      sws.appendChild(b);
    });
    w.appendChild(sws);
    var pv = el("div", "mini-wrap", cauldronSVG(0.6, { cls: "mini", name: myName })); w.appendChild(pv);
    w.appendChild(el("p", "label", "איזה שם לחרוט על הקדרה? (לא חובה)"));
    var inp = el("input", "txt"); inp.maxLength = 14; inp.autocomplete = "off"; inp.placeholder = "השם שלי"; inp.value = myName; inp.setAttribute("aria-label", "שם לחריטה");
    inp.oninput = function () { myName = inp.value.trim(); pv.innerHTML = cauldronSVG(0.6, { cls: "mini", name: myName }); };
    w.appendChild(inp);
    function upd() { action(save.g ? "לחרוט ולהתחיל ✨" : "בחרו קוסם או קוסמת ☝️", save.g ? function () { save.setup = true; persist(); SFX.shimmer(); map(); } : null, { disabled: !save.g }); }
    upd();
  }

  /* ---------- map: the tower ---------- */
  var SPOTS = [{ x: 49, y: 64 }, { x: 49, y: 49 }, { x: 49, y: 34 }], TOP = { x: 49, y: 23 };
  function map() {
    var w = screen();
    var nx = nextStation();
    w.appendChild(el("h2", "", "מגדל הקוסמים"));
    var t = el("div", "tower"); t.innerHTML = '<img class="bg" src="img/map.webp" alt="מגדל קוסמים בלילה עם שלושה חלונות מוארים"><div class="veil"></div>';
    S.forEach(function (s, i) {
      var b = el("button", "spot" + (save.done[i] ? " done" : "") + (i === nx ? " next" : ""), '<span class="ring">' + (save.done[i] ? s.ingredient.icon : s.icon) + '</span><span class="nm">' + s.title + (save.done[i] ? " ✔" : "") + "</span>");
      b.type = "button"; b.style.left = SPOTS[i].x + "%"; b.style.top = SPOTS[i].y + "%"; b.style.transform = "translate(-50%,-50%)";
      b.onclick = function () { SFX.bubble(); play(i, false); };
      t.appendChild(b);
    });
    var all = nx === -1;
    var tb = el("button", "spot top" + (all ? " next" : " locked") + (save.brewed ? " done" : ""), '<span class="ring">' + (all ? "🧪" : "🔒") + '</span><span class="nm">פסגת המגדל</span>');
    tb.type = "button"; tb.style.left = TOP.x + "%"; tb.style.top = TOP.y + "%"; tb.style.transform = "translate(-50%,-50%)";
    tb.onclick = function () { if (all) { SFX.shimmer(); finale(); } else { SFX.soft(); toast("הפסגה נפתחת אחרי שלושת החדרים 🔒"); } };
    t.appendChild(tb);
    var em = el("button", "ember-btn" + (save.secret ? " gold" : ""), '<img src="img/ember.webp" alt="אמבר">'); em.type = "button"; em.setAttribute("aria-label", "אמבר, עוף החול");
    var taps = 0; em.onclick = function () { taps++; SFX.star(taps % 3); restart(em, "wiggle"); sparks(em, 8, { pal: ["#ffb648", "#ffd36a", "#ff8a2a"] }); if (taps >= 5) { taps = 0; secret(); } };
    t.appendChild(em);
    w.appendChild(t);
    var shelf = el("div", "shelf");
    S.forEach(function (s, i) { shelf.appendChild(el("div", "slot" + (save.done[i] ? " on" : ""), "<b>" + s.ingredient.icon + "</b>" + s.ingredient.name)); });
    w.appendChild(el("p", "label", "מדף המרכיבים"));
    w.appendChild(shelf);
    if (save.badges.length) { var bl = el("div", "badges"); save.badges.forEach(function (b) { bl.appendChild(el("span", "bdg", b.icon + " " + b.name)); }); w.appendChild(bl); }
    if (all) action(save.brewed ? "לשיקוי שלי 🧪" : "לפסגה: לבשל את השיקוי הגדול 🧪", finale);
    else action("לחדר: " + S[nx].icon + " " + S[nx].title + " ←", function () { SFX.bubble(); play(nx, false); });
    hud();
  }

  /* ---------- play ---------- */
  var run = null;
  function play(si, bonus) { var s = S[si], list = bonus ? s.bonus : s.cards; run = { si: si, bonus: bonus, list: list, i: 0, right: 0, qs: list.filter(function (c) { return c.t !== "learn"; }).length }; card(); }
  function artFor(key) {
    switch (key) {
      case "pot": return cauldronSVG(0.6, { name: myName });
      case "potmove": return '<div class="pick"><div>' + cauldronSVG(0.95, { cls: "mini" }) + '<p class="q">⬆ מתמלא</p></div><div>' + cauldronSVG(0.12, { cls: "mini" }) + '<p class="q">⬇ מתרוקן</p></div></div>';
      case "unique": return '<div class="center" style="font-size:3.6rem">🪞💎</div>';
      case "keep": return '<div class="pick"><div class="center" style="font-size:2.6rem">📖<p class="q">שומר/ת</p></div><div class="center" style="font-size:2.6rem">🍃<p class="q">משחרר/ת</p></div></div>';
      case "likes": return '<div class="center" style="font-size:2.4rem">❤️ 💯 👍 ⚖️</div>';
    }
    return "";
  }
  function card() {
    var s = S[run.si], c = run.list[run.i];
    var w = screen("room" + (run.si + 1));
    var top = el("div", "prog");
    top.innerHTML = '<span>' + (run.bonus ? "✨ לחש מתקדם · " : s.icon + " ") + s.title + '</span><span class="bar"><i style="width:' + Math.round(run.i / run.list.length * 100) + '%"></i></span><span>' + (run.i + 1) + "/" + run.list.length + "</span>";
    w.appendChild(top);
    var box = el("div", "card " + c.t); w.appendChild(box);
    if (c.t === "learn") {
      box.innerHTML = artFor(c.art) + "<h2>" + c.title + "</h2>" + (c.en ? '<p class="en">' + c.en + "</p>" : "") + '<p class="body">' + c.body + "</p>";
      action(run.i === run.list.length - 1 ? "סיום ←" : "הבנתי ←", next);
      return;
    }
    var mini = el("div", "mini-wrap", cauldronSVG(0.35 + 0.65 * (run.right / Math.max(1, run.qs)), { cls: "mini", label: "הקדרה שלך" }));
    if (c.t === "sort") {
      box.innerHTML = '<p class="q">' + c.q + '</p><div class="bottle' + (s.id === "me" ? " vellum" : "") + '" id="bottle">' + c.item + "</div>";
      var row = el("div", c.set.length === 2 ? "opts two" : "opts");
      shuffle(c.set).forEach(function (o) { var b = el("button", "opt", o[1]); b.type = "button"; b.dataset.k = o[0]; b.onclick = function () { answer(b, o[0] === c.ans, c.why, row, o[0]); }; row.appendChild(b); });
      box.appendChild(row);
    } else {
      box.innerHTML = s.id === "me" ? '<div class="bottle vellum">' + c.q + "</div>" : '<p class="q">' + c.q + "</p>";
      var colm = el("div", "opts");
      shuffle(c.opts).forEach(function (o) { var b = el("button", "opt", o.x); b.type = "button"; if (o.ok) b.dataset.ok = "1"; b.onclick = function () { answer(b, !!o.ok, c.exp, colm, null); }; colm.appendChild(b); });
      box.appendChild(colm);
    }
    w.appendChild(mini);
    action("בחרו תשובה ☝️", null, { disabled: true });
  }
  var MOVE = { fill: "fly", drain: "mist", keep: "book", go: "leaf", check: "book", free: "fly", cond: "chain", yes: "book", no: "mist" };
  function answer(btn, ok, why, group, key) {
    var c = run.list[run.i];
    Array.prototype.forEach.call(group.children, function (b) { b.disabled = true; });
    var rightBtn = Array.prototype.filter.call(group.children, function (b) { return b.dataset.ok === "1" || (c.ans && b.dataset.k === c.ans); })[0];
    var fb = el("div", "fb " + (ok ? "good" : "bad"));
    var mini = stage.querySelector(".mini-wrap");
    if (ok) {
      run.right++; streak++; if (streak > save.best) save.best = streak;
      SFX.right(); setTimeout(function () { SFX.combo(streak); }, 120);
      floater(btn, (run.bonus ? "+2⭐ " : "+1⭐ ") + pick(G.BURST)); sparks(btn, 16);
      var bt = $("bottle");
      if (bt && key && MOVE[key]) { var r = bt.getBoundingClientRect(), gh = bt.cloneNode(true); gh.removeAttribute("id"); gh.className = "bottle ghost " + MOVE[key]; gh.style.left = r.left + "px"; gh.style.top = r.top + "px"; gh.style.width = r.width + "px"; document.body.appendChild(gh); setTimeout(function () { gh.remove(); }, 1200); bt.classList.add("used"); }
      setTimeout(function () { if (!mini) return; mini.innerHTML = cauldronSVG(0.35 + 0.65 * (run.right / Math.max(1, run.qs)), { cls: "mini boil", label: "הקדרה שלך" }); sparks(mini, 22, { up: 3 }); SFX.bubble(); }, 650);
      if (streak === 3 || streak === 5 || streak === 8 || streak === 12) { setTimeout(function () { shower(false); SFX.shimmer(); }, 500); toast("🔥 רצף של " + streak + "!"); }
      fb.innerHTML = '<p class="fb-h">✨ ' + pick(G.BURST) + "</p><p>" + why + "</p>";
    } else {
      streak = 0; SFX.soft(); btn.classList.add("wrong"); restart(btn, "shake");
      var rt = rightBtn ? strip(rightBtn.innerHTML) : "";
      fb.innerHTML = '<p class="fb-h">💡 בואו נבדוק. התשובה כאן: <b>' + rt + "</b></p><p>" + why + "</p>";
    }
    if (rightBtn) rightBtn.classList.add("right");
    Array.prototype.forEach.call(group.children, function (b) { if (b !== btn && b !== rightBtn) b.classList.add("gone"); });
    group.parentNode.appendChild(fb);
    setTimeout(function () { fb.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 200);
    persist(); hud(ok ? "hudStars" : null);
    action(run.i === run.list.length - 1 ? (run.bonus ? "סיום הלחש ✨" : "לערבב את הקדרה 🌀") : "הבא ←", next);
  }
  function next() { run.i++; if (run.i >= run.list.length) { if (run.bonus || save.done[run.si]) stationDone(); else stir(run.si); } else card(); }

  /* ---------- stir ritual ---------- */
  function stir(si, finalBrew) {
    var s = si != null ? S[si] : null;
    var w = screen(si != null ? "room" + (si + 1) : null);
    w.appendChild(el("h2", "", finalBrew ? "השיקוי הגדול" : "מוסיפים: " + s.ingredient.name));
    var ing = el("div", "ing-float", finalBrew ? S.map(function (x) { return x.ingredient.icon; }).join(" ") : s.ingredient.icon); w.appendChild(ing);
    var box = el("div", "stirbox"); box.setAttribute("role", "img"); box.setAttribute("aria-label", "קדרה לערבוב");
    var lvl = finalBrew ? 0.9 : potLevel();
    box.innerHTML = cauldronSVG(lvl, { name: myName }) + '<div class="wand"><i></i></div>';
    w.appendChild(box);
    var bar = el("div", "ringp", "<i></i>"); w.appendChild(bar);
    var hint = el("p", "lead", "גררו את האצבע בעיגולים סביב הקדרה. 3 סיבובים ✨"); w.appendChild(hint);
    var GOAL = Math.PI * 6, total = 0, last = null, quarter = 0, doneFlag = false, rot = 0;
    var wand = box.querySelector(".wand i");
    function angle(e) { var r = box.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height * 0.33), e.clientX - (r.left + r.width / 2)); }
    function advance(d) {
      if (doneFlag) return;
      total += Math.abs(d); rot += d * 180 / Math.PI;
      place();
      var sw = box.querySelector(".swirl"); if (sw) sw.style.transform = "scaleY(.22) rotate(" + rot + "deg)";
      bar.firstChild.style.width = Math.min(100, total / GOAL * 100) + "%";
      var q = Math.floor(total / (Math.PI / 2)); if (q > quarter) { quarter = q; SFX.swish(q); if (q % 4 === 0) { sparks(box, 14, { up: 3 }); SFX.bubble(); toast("סיבוב " + q / 4 + " ✨"); } }
      if (total >= GOAL) finish();
    }
    box.addEventListener("pointerdown", function (e) { last = angle(e); try { box.setPointerCapture(e.pointerId); } catch (x) {} });
    box.addEventListener("pointermove", function (e) { if (last == null) return; var a = angle(e), d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = a; if (Math.abs(d) < 0.6) advance(d); });
    function up() { last = null; } box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    function place() { var W = box.clientWidth, th = rot * Math.PI / 180, x = W * 0.5 + Math.cos(th) * W * 0.24, y = W * (76 / 240) + Math.sin(th) * W * 0.05; wand.style.left = x + "px"; wand.style.top = (y - box.clientHeight * 0.38) + "px"; wand.style.transform = "rotate(" + (Math.cos(th) * 14) + "deg)"; }
    place();
    action("🌀 לערבב בלחיצה", function () { advance(Math.PI / 2); }, { cls: "magic" });
    function finish() {
      doneFlag = true; ing.classList.add("drop");
      setTimeout(function () {
        if (!finalBrew) { save.done[si] = true; persist(); }
        box.innerHTML = cauldronSVG(finalBrew ? 1 : potLevel(), { cls: "boil", name: myName });
        SFX.brew(); sparks(box, 50, { up: 4, speed: 6, life: 70 }); shower(true); hud("hudIng");
        hint.innerHTML = finalBrew ? "השיקוי מוכן! 🧪" : "<b>" + s.ingredient.line + "</b>";
        action(finalBrew ? "לראות את הלחש שלי 📜" : "המשך ←", finalBrew ? spellView : stationDone, { cls: "primary" });
      }, 650);
    }
  }

  /* ---------- station done ---------- */
  function stationDone() {
    var si = run.si, s = S[si], bonus = run.bonus, stars = bonus ? run.right * 2 : run.right;
    if (bonus) { save.bonus[si] = true; save.stars[si] += stars; addBadge(s.bonusBadge); }
    else { save.stars[si] = Math.max(save.stars[si], stars); save.done[si] = true; addBadge(s.badge); }
    persist(); hud("hudStars");
    var b = bonus ? s.bonusBadge : s.badge, w = screen("room" + (si + 1));
    w.appendChild(el("div", "badge-big", b.icon));
    w.appendChild(el("h2", "", "תג חדש: " + b.name));
    w.appendChild(el("p", "lead", "⭐ " + stars + " כוכבים" + (bonus ? " (כפול!)" : "") + " · " + run.right + " מתוך " + run.qs + " נכונות"));
    if (!bonus) w.appendChild(el("p", "lead", "על המדף: " + s.ingredient.icon + " <b>" + s.ingredient.name + "</b>"));
    SFX.fanfare(); setTimeout(function () { shower(true); }, 300);
    if (!bonus && !save.bonus[si] && s.bonus && s.bonus.length) {
      var off = el("div", "stretch");
      off.innerHTML = "<p><b>✨ לחש מתקדם?</b> " + s.bonus.length + " שאלות קשות יותר, <b>כוכבים כפולים</b>. לא חובה, ובלי שום הפסד.</p>";
      var yes = el("button", "btn magic", "כן, ללחש המתקדם ✨"); yes.type = "button"; yes.onclick = function () { SFX.shimmer(); play(si, true); };
      off.appendChild(yes); w.appendChild(off);
      action("לא תודה, למגדל 🏰", map);
    } else action(nextStation() === -1 ? "לפסגת המגדל 🧪" : "למגדל 🏰", map);
  }

  /* ---------- secret ---------- */
  function secret() {
    var first = !save.secret; save.secret = true; addBadge({ icon: "🔎", name: "מגלה סודות" }); persist();
    $("secretArt").innerHTML = '<img src="img/ember.webp" alt="">';
    $("secret").hidden = false; SFX.shimmer(); shower(true);
    $("secretClose").onclick = function () { $("secret").hidden = true; map(); }; $("secretClose").focus();
    if (!first) toast("כבר גילית את הסוד 😉");
  }

  /* ---------- finale: spell lines → final brew → spell scroll → certificate ---------- */
  function finale() { if (save.brewed) spellView(); else spellPick(); }
  function spellPick() {
    var w = screen();
    w.appendChild(el("h2", "", "📜 הלחש שלי: ״אני זה אני״"));
    w.appendChild(el("p", "lead", "בחרו עד 4 משפטים ללחש, או משפט לתרגול 🌱. אותם נערבב לתוך השיקוי הגדול."));
    var g = el("div", "gtoggle");
    [["f", "בלשון נקבה"], ["m", "בלשון זכר"]].forEach(function (o) { var b = el("button", "gbtn" + (save.g === o[0] ? " on" : ""), o[1]); b.type = "button"; b.onclick = function () { save.g = o[0]; persist(); spellPick(); }; g.appendChild(b); });
    w.appendChild(g);
    var list = el("div", "lines"), PR = -1;
    G.CARD_LINES.forEach(function (pair, i) {
      var on = save.lines.indexOf(i) >= 0, b = el("button", "line" + (on ? " on" : ""), pair[isM() ? 0 : 1]); b.type = "button"; b.setAttribute("aria-pressed", on);
      b.onclick = function () { var k = save.lines.indexOf(i); if (k >= 0) save.lines.splice(k, 1); else { if (save.lines.length >= 4) { toast("עד 4 משפטים 🙂"); return; } save.lines.push(i); SFX.star(save.lines.length % 3); sparks(b, 8); } persist(); b.classList.toggle("on"); b.setAttribute("aria-pressed", b.classList.contains("on")); upd(); };
      list.appendChild(b);
    });
    var pb = el("button", "line" + (save.lines.indexOf(PR) >= 0 ? " on" : ""), "🌱 " + G.PRACTICE); pb.type = "button";
    var pin = el("input", "txt"); pin.maxLength = 60; pin.autocomplete = "off"; pin.placeholder = gw("כתוב כאן את המשפט שלך", "כתבי כאן את המשפט שלך"); pin.value = save.practice || ""; pin.hidden = save.lines.indexOf(PR) < 0; pin.setAttribute("aria-label", "משפט לתרגול");
    pin.oninput = function () { save.practice = pin.value.trim(); persist(); upd(); };
    pb.onclick = function () { var k = save.lines.indexOf(PR); if (k >= 0) { save.lines.splice(k, 1); pin.hidden = true; } else { if (save.lines.length >= 4) { toast("עד 4 משפטים 🙂"); return; } save.lines.push(PR); pin.hidden = false; pin.focus(); SFX.star(1); } persist(); pb.classList.toggle("on"); upd(); };
    list.appendChild(pb); w.appendChild(list); w.appendChild(pin);
    function ready() { return save.lines.filter(function (i) { return i !== PR || (save.practice || "").length; }).length; }
    function upd() { var n = ready(); action(n ? "לבשל את השיקוי הגדול 🌀" : "בחרו לפחות משפט אחד", n ? function () { stir(null, true); } : null, { disabled: !n, cls: n ? "magic" : "primary" }); }
    upd();
  }
  function spellView() {
    save.brewed = true; persist();
    var w = screen();
    var c = el("div", "scroll-card");
    c.innerHTML = '<p class="kicker" style="color:#8a6a3a">I AM ME</p><h2>' + gw("הלחש של הקוסם", "הלחש של הקוסמת") + "</h2>" + cauldronSVG(1, { cls: "mini", name: myName }) + "<ul>" +
      save.lines.filter(function (i) { return i >= 0; }).map(function (i) { return "<li>✦ " + G.CARD_LINES[i][isM() ? 0 : 1] + "</li>"; }).join("") +
      (save.lines.indexOf(-1) >= 0 && save.practice ? "<li>✦ " + esc(save.practice) + "<small>🌱 משפט לתרגול</small></li>" : "") + '</ul><p class="foot">בהשראת וירג׳יניה סאטיר · חגית כהן CBT | טיפול חברתי</p>';
    w.appendChild(c);
    w.appendChild(el("div", "mission", "🧪 <b>" + G.MISSION + "</b>"));
    w.appendChild(el("p", "lead", "📸 אפשר לצלם מסך ולשמור"));
    SFX.fanfare(); shower(false);
    action("לתעודת הקוסמים 📜", cert, { alt: ["✏️ לשנות", spellPick] });
  }
  function cert() {
    var w = screen();
    var inp = el("input", "txt"); inp.maxLength = 24; inp.placeholder = "השם שלי לתעודה"; inp.value = myName; inp.autocomplete = "off"; inp.setAttribute("aria-label", "שם לתעודה");
    w.appendChild(inp);
    var c = el("div", "scroll-card");
    c.innerHTML = '<p class="kicker" style="color:#8a6a3a">CERTIFICATE · MY CAULDRON</p><h2>📜 תעודת ' + gw("קוסם", "קוסמת") + " הקדרה</h2>" +
      '<p class="cname" id="certName">' + (esc(myName) || "_____") + "</p>" +
      "<p class=\"meta\">" + gw("עברת", "עברת") + " את שלושת חדרי המגדל ובישלת את שיקוי ״אני זה אני״. הערך שלך לא תלוי בציון או בלייק 💛</p>" +
      '<p class="meta">' + S.map(function (s) { return s.ingredient.icon; }).join(" ") + " · ⭐ " + totalStars() + " · " + save.badges.map(function (b) { return b.icon; }).join(" ") + "</p>" +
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
  applyColor(); soundBtn(); hud();
  window.__game = { map: map, play: play, stir: stir, finale: finale, cert: cert, spellView: spellView, save: function () { return save; } };
  intro();
})();
