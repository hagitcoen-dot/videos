/* סולם האומץ · מנוע המשחק */
(function () {
  "use strict";
  var D = window.D, ART = window.ART;
  var $ = function (id) { return document.getElementById(id); };
  var SCREENS = ["screen-intro", "screen-setup", "screen-path", "screen-story", "screen-map", "screen-play", "screen-cert"];
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var N = D.STAGES.length;

  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function btn(cls, html, fn) { var b = el("button", cls, html); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function center(node) { var r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function restart(node, cls) { if (!node) return; node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
  function show(id) { if (typeof vStop === "function") vStop(); SCREENS.forEach(function (s) { $(s).hidden = s !== id; }); window.scrollTo(0, 0); }
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("show"); }, 2200); }
  function ask(msg, yes, onYes) {
    var bg = el("div", "dlg-bg"), d = el("div", "dlg", "<p>" + msg + "</p>"), row = el("div", "row");
    row.appendChild(btn("btn ghost", "ביטול", function () { SFX.tap(); bg.remove(); }));
    row.appendChild(btn("btn primary", yes, function () { bg.remove(); onYes(); }));
    d.appendChild(row); bg.appendChild(d); document.body.appendChild(bg);
    bg.addEventListener("click", function (e) { if (e.target === bg) bg.remove(); });
  }
  function scrollInto(node) { requestAnimationFrame(function () { var r = node.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 70) window.scrollBy({ top: r.top - 90, behavior: reduceMotion ? "auto" : "smooth" }); }); }

  /* ---------- save ---------- */
  var STORE = "courage-ladder-v1";
  function fresh() { return { g: "", pack: "teal", flag: "⭐", path: "", story: false, stars: [0, 0, 0, 0, 0], score: 0, ladder: [], start: 0, time: "17:30", tools: 0, halves: 0, steps: 0, plan: { steps: [], helpers: [], sentence: "", name: "" }, done: false }; }
  var save = fresh();
  try { var raw = localStorage.getItem(STORE); if (raw) save = Object.assign(fresh(), JSON.parse(raw)); } catch (e) {}
  function persist() { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch (e) {} }
  function isM() { return save.g === "m"; }
  function tok(s) { return String(s).replace(/\{([^|{}]*)\|([^{}]*)\}/g, function (m, a, b) { return isM() ? a : b; }).replace(/\{TIME\}/g, save.time); }
  function path() { for (var i = 0; i < D.PATHS.length; i++) if (D.PATHS[i].id === save.path) return D.PATHS[i]; return D.PATHS[0]; }
  function doneCount() { var n = 0; while (n < N && save.stars[n] > 0) n++; return n; }
  function kidSVG() { return ART.kidImg({ g: save.g || "f", packKey: D.PACKS[save.pack] ? save.pack : "teal", flag: save.flag }); }
  function kidSrc() { return ART.kidSrc(save.g || "f", D.PACKS[save.pack] ? save.pack : "teal"); }
  function stepData(st) { return st.i >= 0 ? path().steps[st.i] : D.CUSTOM_STEP; }
  function stepHalf(st) { return st.i >= 0 ? D.HALVES[path().id][st.i] : D.CUSTOM_HALF; }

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
    right: function () { bell(988, 0, 0.1); bell(1319, 0.08, 0.09); bell(1568, 0.16, 0.07); },
    learn: function () { bell(660, 0, 0.09); bell(990, 0.08, 0.08); },
    shout: function () { note(480, 0, 0.14, "square", 0.045, 720); note(720, 0.15, 0.3, "square", 0.045, 360); },
    drop: function () { note(200, 0, 0.18, "sine", 0.25, 90); noise(0.02, 0.15, 600, 0.12, "lowpass"); bell(1175, 0.12, 0.06); },
    whoosh: function () { noise(0, 0.4, 1800, 0.18); note(500, 0, 0.35, "sine", 0.06, 1400); },
    climb: function () { [523, 659, 784, 1047].forEach(function (f, i) { note(f, i * 0.07, 0.18, "triangle", 0.08); }); bell(1568, 0.3, 0.08); },
    slot: function (i) { bell([392, 440, 523, 587, 659, 784][i] || 784, 0, 0.1); },
    star: function (i) { bell([784, 988, 1319][i] || 1319, 0, 0.12); },
    breath: function (inh) { noise(0, inh ? 3.5 : 4.5, inh ? 700 : 400, 0.05, "lowpass"); },
    fanfare: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { bell(f, i * 0.12, 0.11); }); [523, 784, 1047].forEach(function (f) { note(f, 0.7, 1.4, "triangle", 0.05); }); }
  };
  /* ---------- narration (recorded clips) ---------- */
  var AUD = window.AUD || { have: {}, text: {} };
  var voiceOn = true, vAudio = null, vQ = [], vLast = [], vTimer = null;
  try { voiceOn = localStorage.getItem(STORE + "-voice") !== "off"; } catch (e) {}
  function vnorm(t) { return String(t).replace(/<[^>]+>/g, "").replace(/[\u0591-\u05C7]/g, "").replace(/[^\u05d0-\u05ea0-9]/g, ""); }
  function vkey(x) {
    if (!x) return null;
    var g = isM() ? "_m" : "_f", tm = "_" + String(save.time || "").replace(":", "");
    if (isM() && /^(al1|rp_fight|ok_new4)$/.test(AUD.text[vnorm(tok(x))] ? AUD.text[vnorm(tok(x))][0] : x.slice(1))) return null;
    if (x.charAt(0) === "@") { var b = x.slice(1), c = [b + tm + g, b + tm, b + g, b]; for (var i = 0; i < c.length; i++) if (AUD.have[c[i]]) return c[i]; return null; }
    var ks = AUD.text[vnorm(tok(x))]; if (!ks) return null;
    for (var j = 0; j < ks.length; j++) if (ks[j].slice(-2) === g) return ks[j];
    return /_[mf]$/.test(ks[0]) ? null : ks[0];
  }
  function vStop() { vQ = []; clearTimeout(vTimer); if (vAudio) try { vAudio.pause(); } catch (e) {} }
  function vNext() {
    if (!vQ.length || !voiceOn) return;
    var k = vQ.shift();
    if (!vAudio) { vAudio = new Audio(); vAudio.addEventListener("ended", function () { vTimer = setTimeout(vNext, 280); }); vAudio.addEventListener("error", function () { vTimer = setTimeout(vNext, 50); }); }
    vAudio.src = "audio/" + k + ".mp3";
    var pr = vAudio.play(); if (pr && pr.catch) pr.catch(function () {});
  }
  function flat(args) { var o = []; Array.prototype.forEach.call(args, function (a) { if (Array.isArray(a)) o = o.concat(flat(a)); else if (a) o.push(a); }); return o; }
  function say() { var l = flat(arguments); vLast = l; vStop(); if (!voiceOn) return; vQ = l.map(vkey).filter(Boolean); vTimer = setTimeout(vNext, 120); }
  function sayMore() { var l = flat(arguments); vLast = vLast.concat(l); if (!voiceOn) return; var add = l.map(vkey).filter(Boolean); var idle = !vQ.length && (!vAudio || vAudio.paused || vAudio.ended); vQ = vQ.concat(add); if (idle) { clearTimeout(vTimer); vTimer = setTimeout(vNext, 120); } }
  function setVoice(on) {
    voiceOn = on; var b = $("voiceBtn"); if (!b) return;
    b.classList.toggle("off", !on); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "כיבוי הקראה" : "הפעלת הקראה");
    $("replayBtn").hidden = !on;
    try { localStorage.setItem(STORE + "-voice", on ? "on" : "off"); } catch (e) {}
    if (!on) vStop();
  }
  if ($("voiceBtn")) {
    $("voiceBtn").addEventListener("click", function () { setVoice(!voiceOn); if (voiceOn) say(vLast); });
    $("replayBtn").addEventListener("click", function () { say(vLast); });
    setVoice(voiceOn);
  }
  function scImg(key) { return '<img class="scimg" src="img/sc/' + key + '.webp" alt="" onerror="this.remove()">'; }
  function spk(keys) { var b = btn("spk", "🔈", function (e) { e.stopPropagation(); say(keys); }); b.setAttribute("aria-label", "הקראה"); return b; }

  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function setSound(on) {
    soundOn = on; var b = $("soundBtn");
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
  var COLS = ["#ffc93c", "#ff7a59", "#ffffff", "#57b8c9", "#7fa65a"];
  function spawn(x, y, n, opt) {
    if (reduceMotion) n = Math.ceil(n / 4); opt = opt || {};
    for (var i = 0; i < n && parts.length < 420; i++) {
      var ang = opt.up ? (-Math.PI / 2 + (Math.random() - 0.5) * (opt.spread || 1.2)) : Math.random() * Math.PI * 2, sp = (opt.speed || 6) * (0.4 + Math.random() * 0.8);
      parts.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: opt.g == null ? 0.16 : opt.g, life: 0, max: (opt.life || 60) * (0.7 + Math.random() * 0.6), s: (opt.size || 6) * (0.6 + Math.random() * 0.8), r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: pick(opt.colors || COLS), shape: opt.shape || pick(["rect", "circle", "star"]), drag: opt.drag || 0.985 });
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
      if (p.shape === "rect") cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      else if (p.shape === "circle") { cx.beginPath(); cx.arc(0, 0, p.s / 2, 0, 6.29); cx.fill(); }
      else { starPath(cx, p.s * 0.7); cx.fill(); }
      cx.restore();
    }
    if (parts.length) requestAnimationFrame(tick); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function sparks(node, n, opt) { if (!node) return; var c = center(node); spawn(c.x, c.y, n || 18, Object.assign({ speed: 5, life: 45, size: 7 }, opt || {})); }
  function confetti(big) {
    var w = innerWidth, h = innerHeight;
    spawn(w * 0.1, h * 0.92, big ? 60 : 26, { up: true, spread: 0.9, speed: big ? 17 : 14, g: 0.3, life: 120, size: 10, drag: 0.99 });
    spawn(w * 0.9, h * 0.92, big ? 60 : 26, { up: true, spread: 0.9, speed: big ? 17 : 14, g: 0.3, life: 120, size: 10, drag: 0.99 });
    if (big) setTimeout(function () { spawn(w / 2, h * 0.35, 50, { speed: 9, life: 90, size: 9, g: 0.1, shape: "star" }); }, 420);
  }
  function floater(node, text) { if (!node) return; var c = center(node), f = el("div", "floater", esc(text)); f.style.left = c.x + "px"; f.style.top = (c.y - 10) + "px"; $("floaters").appendChild(f); setTimeout(function () { f.remove(); }, 1000); }
  function flyTo(from, to) {
    if (!from || !to || reduceMotion) return;
    var a = center(from), b = center(to), s = el("div", "floater", "✨"); s.style.left = a.x + "px"; s.style.top = a.y + "px"; s.style.animation = "none"; s.style.transition = "left .5s ease-in, top .5s ease-out, opacity .5s";
    $("floaters").appendChild(s);
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.style.left = b.x + "px"; s.style.top = b.y + "px"; }); });
    setTimeout(function () { s.remove(); spawn(b.x, b.y, 16, { speed: 4, life: 35, size: 6, shape: "star" }); }, 520);
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    $("hud").hidden = !save.path;
    $("score").textContent = save.score;
    $("gearPill").innerHTML = D.STAGES.map(function (s, i) { return '<span class="' + (save.stars[i] ? "on" : "") + '" title="' + s.reward.name + '">' + s.reward.icon + "</span>"; }).join("");
  }
  function addPts(node, pts, label) { save.score += pts; persist(); floater(node, (label ? label + " " : "") + "+" + pts); restart($("score").parentNode, "pop"); updateHud(); }

  /* ---------- hold button ---------- */
  function holdBtn(label, ms, onDone) {
    var b = el("button", "hold", '<i class="hf"></i><span>' + label + "</span>"); b.type = "button";
    b.insertAdjacentHTML("beforeend", '<small class="hold-alt">או 3 הקשות</small>');
    var t0 = 0, raf = 0, done = false, fillEl = b.querySelector(".hf"), taps = 0, pressT = 0, base = 0, holding = false;
    function finish() { done = true; holding = false; b.disabled = true; fillEl.style.width = "100%"; onDone(b); }
    function step(now) { if (!t0) t0 = now; var k = Math.min(1, base + (now - t0) / ms); fillEl.style.width = (k * 100) + "%"; if (k >= 1) return finish(); raf = requestAnimationFrame(step); }
    function start(e) { if (done || b.disabled || holding) return; if (e && e.preventDefault) e.preventDefault(); holding = true; t0 = 0; base = taps / 3; pressT = Date.now(); note(300, 0, 0.25, "sine", 0.04, 700); raf = requestAnimationFrame(step); }
    function stop() {
      if (!holding || done) return; holding = false; cancelAnimationFrame(raf);
      if (Date.now() - pressT < 350) { taps++; SFX.tap(); if (taps >= 3) return finish(); fillEl.style.width = (taps / 3 * 100) + "%"; }
      else fillEl.style.width = (taps / 3 * 100) + "%";
    }
    b.addEventListener("pointerdown", start); b.addEventListener("pointerup", stop); b.addEventListener("pointerleave", stop); b.addEventListener("pointercancel", stop);
    b.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) start(e); });
    b.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") stop(); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    return b;
  }

  /* ---------- fear meter ---------- */
  var FACES = ["😌", "🙂", "🙂", "😐", "😐", "😟", "😟", "😰", "😰", "😱", "😱"];
  function fearMeter(title, onPick) {
    var w = el("div", "fear");
    w.innerHTML = "<h3>" + title + "</h3><p class=\"muted\">" + tok("רק {אתה יודע|את יודעת} את המספר שלך. אין כאן תשובה נכונה או לא נכונה.") + "</p>" +
      '<div class="face">❔</div><div class="num">?</div><input type="range" min="0" max="10" step="1" value="5" aria-label="כמה מפחיד, מאפס עד עשר"><div class="ends"><span>0 · בכלל לא</span><span>10 · הכי מפחיד</span></div>';
    w.insertBefore(spk(["@s4_only"]), w.querySelector(".muted"));
    var r = w.querySelector("input"), face = w.querySelector(".face"), num = w.querySelector(".num"), set = false;
    var go = btn("btn primary", "זה המספר שלי ✓", function () { SFX.tap(); onPick(+r.value); });
    go.disabled = true;
    function upd() { set = true; go.disabled = false; face.textContent = FACES[+r.value]; num.textContent = r.value; }
    r.addEventListener("input", upd); r.addEventListener("change", upd);
    r.addEventListener("pointerdown", function () { if (!set) setTimeout(upd, 0); });
    w.appendChild(go);
    return w;
  }

  /* ---------- intro / setup / path / story ---------- */
  function renderIntro() {
    $("heroArt").innerHTML = ART.heroImg(kidSrc());
    $("heroCore").textContent = D.CORE;
    $("continueBtn").hidden = !(save.path && save.story);
    $("startBtn").textContent = save.path && save.story ? "משחק חדש 🧗" : "יוצאים לטיפוס 🧗";
    show("screen-intro"); updateHud();
    vLast = ["@kicker", "@core"];
  }
  $("startBtn").addEventListener("click", function () {
    SFX.tap();
    if (save.path && save.story) ask("להתחיל משחק חדש? ההתקדמות על ההר תימחק.", "כן, מתחילים מחדש", function () { save = fresh(); persist(); goSetup(); });
    else goSetup();
  });
  $("continueBtn").addEventListener("click", function () { SFX.tap(); goMap(); });
  $("brandBtn").addEventListener("click", function () { SFX.tap(); if (save.path && save.story) goMap(); else renderIntro(); });
  $("backMap").addEventListener("click", function () { SFX.tap(); stopTimers(); goMap(); });

  function goSetup() {
    var seg = $("genderSeg");
    seg.querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("on", b.dataset.g === save.g);
      b.onclick = function () { SFX.tap(); save.g = b.dataset.g; persist(); goSetup(); };
    });
    $("packRow").innerHTML = "";
    Object.keys(D.PACKS).forEach(function (k) {
      var b = btn(k === save.pack ? "on" : "", "", function () { SFX.tap(); save.pack = k; persist(); goSetup(); });
      b.style.background = D.PACKS[k].body; b.setAttribute("aria-label", "תרמיל " + D.PACKS[k].name); $("packRow").appendChild(b);
    });
    $("flagRow").innerHTML = "";
    D.FLAGS.forEach(function (f) { $("flagRow").appendChild(btn(f === save.flag ? "on" : "", f, function () { SFX.tap(); save.flag = f; persist(); goSetup(); })); });
    $("climberPreview").innerHTML = kidSVG();
    $("setupNext").disabled = !save.g;
    var fresh1 = $("screen-setup").hidden; show("screen-setup"); if (fresh1) say("@setup_t"); else vLast = ["@setup_t"];
  }
  $("setupNext").addEventListener("click", function () { SFX.learn(); goPath(); });

  function goPath() {
    var list = $("pathList"); list.innerHTML = "";
    D.PATHS.forEach(function (p) {
      var b = btn("path", '<span class="ic">' + p.icon + "</span><span><b>" + p.name + "</b><small>" + p.desc + "</small></span>", function () {
        SFX.right(); sparks(b, 16);
        if (save.path && save.path !== p.id && (save.ladder.length || save.stars[2])) { save.stars[2] = save.stars[3] = save.stars[4] = 0; save.ladder = []; save.start = 0; save.done = false; save.plan.steps = []; }
        save.path = p.id; persist(); updateHud();
        setTimeout(function () { if (save.story) goMap(); else goStory(0); }, 250);
      });
      if (p.id === save.path) b.style.borderColor = "var(--coral)";
      list.appendChild(b);
    });
    show("screen-path"); say("@path_t", "@path_lead", D.PATHS.map(function (p) { return "@pd_" + p.id; }));
  }

  function goStory(i) {
    var s = D.STORY[i];
    $("storyArt").innerHTML = s.who === "dagoni" ? ART.dagoni(5, i === 1) : s.who === "yaeli" ? ART.yaeliImg() : '<img class="scimg" src="img/mountain.webp" alt="">';
    $("storyText").innerHTML = s.text;
    $("storyDots").innerHTML = D.STORY.map(function (x, j) { return '<i class="' + (j <= i ? "on" : "") + '"></i>'; }).join("");
    if (s.who === "dagoni" && i === 1) SFX.shout();
    $("storyNext").textContent = i === D.STORY.length - 1 ? "יוצאים לדרך! 🧗" : "הלאה ▶";
    $("storyNext").onclick = function () { SFX.tap(); if (i < D.STORY.length - 1) goStory(i + 1); else { save.story = true; persist(); goMap(); } };
    $("storySkip").onclick = function () { SFX.tap(); save.story = true; persist(); goMap(); };
    show("screen-story"); say(i < 3 ? "@story" + (i + 1) : "@y_story4");
  }

  /* ---------- map ---------- */
  function goMap() {
    if (!save.path) return goPath();
    var dc = doneCount(), p = path();
    var states = D.STAGES.map(function (s, i) { return { state: save.stars[i] ? "done" : i === dc ? "next" : "locked", icon: s.icon }; });
    $("map").innerHTML = ART.mapImg(states, dc, Math.max(0, 5 - dc), kidSrc());
    $("mapSub").textContent = "מסלול: " + p.icon + " " + p.name + " · " + (dc >= N ? "הגעת לפסגת הניסיתי! 🚩" : "תחנה " + (dc + 1) + " מחכה לך");
    $("map").querySelectorAll(".node").forEach(function (g) {
      var i = +g.dataset.i; if (g.classList.contains("locked")) return;
      g.addEventListener("click", function () { SFX.tap(); play(i); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); play(i); } });
    });
    var list = $("mapList"); list.innerHTML = "";
    D.STAGES.forEach(function (s, i) {
      var st = states[i].state;
      var b = btn("stbtn " + st, '<span class="n">' + (st === "done" ? "✓" : i + 1) + "</span><span><b>" + s.icon + " " + s.title + "</b></span>" + (save.stars[i] ? '<span class="stars">' + "⭐".repeat(save.stars[i]) + "</span>" : ""), function () { SFX.tap(); play(i); });
      b.disabled = st === "locked"; list.appendChild(b);
    });
    var row = el("div", "row");
    if (save.done) row.appendChild(btn("btn sun", "🏅 התעודה שלי", function () { SFX.tap(); goCert(); }));
    row.appendChild(btn("btn ghost small", "החלפת מסלול", function () { SFX.tap(); goPath(); }));
    list.appendChild(row);
    updateHud(); show("screen-map"); say(dc < N ? ["@map_t", "@stg" + (dc + 1)] : []);
  }

  /* ---------- play shell ---------- */
  var timers = [];
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function stopTimers() { timers.forEach(clearTimeout); timers = []; }
  function play(i) {
    stopTimers();
    if (i > doneCount()) return;
    $("playTitle").textContent = D.STAGES[i].icon + " " + D.STAGES[i].title;
    $("playDots").innerHTML = D.STAGES.map(function (s, j) { return '<i class="' + (save.stars[j] ? "done" : j === i ? "on" : "") + '"></i>'; }).join("");
    $("play").innerHTML = "";
    show("screen-play"); vLast = [];
    [st1, st2, st3, st4, st5][i]();
  }
  function finish(i, stars, takeaway) {
    stopTimers();
    var first = !save.stars[i];
    save.stars[i] = Math.max(save.stars[i], stars); persist(); updateHud();
    var box = $("play"); box.innerHTML = "";
    var c = el("div", "card done-card");
    c.innerHTML = "<h2>" + (i === N - 1 ? "הגעת לפסגה!" : "התחנה הושלמה!") + '</h2><div class="big-stars"><span>⭐</span><span>⭐</span><span>⭐</span></div>' +
      '<div class="reward"><span class="ri">' + D.STAGES[i].reward.icon + "</span><span>" + (first ? "קיבלת: " : "") + D.STAGES[i].reward.name + "</span></div>" +
      '<p class="takeaway">' + tok(takeaway) + "</p>" +
      (i === 1 ? '<div class="fb info">🏁 <b>סוף חלק א׳.</b> אפשר להמשיך עכשיו, או לעצור ולהמשיך בפעם הבאה מהמפה. ההתקדמות נשמרת.</div>' : "");
    var row = el("div", "row");
    if (i < N - 1) row.appendChild(btn("btn primary", "לתחנה הבאה ▶", function () { SFX.tap(); play(i + 1); }));
    else row.appendChild(btn("btn primary", "🏅 לתעודה", function () { SFX.tap(); goCert(); }));
    row.appendChild(btn("btn ghost", "🗺️ למפה", function () { SFX.tap(); goMap(); }));
    c.appendChild(row); box.appendChild(c);
    SFX.fanfare(); confetti(true); buzz([30, 40, 30]);
    var TK = ["@y_end1", "@y_end2", "@y_end3", "@y_end4", "@core"];
    say(i === N - 1 ? "@done_top" : "@done", first ? "@got" : null, "@rw" + (i + 1), TK[i], i === 1 ? "@partA" : null);
    var ss = c.querySelectorAll(".big-stars span");
    for (var k = 0; k < stars; k++) (function (k) { later(function () { ss[k].classList.add("on"); SFX.star(k); }, 350 + k * 280); })(k);
  }

  /* ---------- arena ---------- */
  function arena(opts) {
    var w = el("div", "arena");
    var sc = el("div", "scene");
    sc.innerHTML = '<div class="scene-bg"></div>' +
      '<div class="bars"><div class="bar vol"><div class="nm"><span>📢 דאגוני</span><small>מגפון</small></div><div class="meter">' + "<i></i>".repeat(5) + "</div></div>" +
      '<div class="bar brave"><div class="nm"><span>' + (isM() ? "🧗 המטפס" : "🧗 המטפסת") + '</span><small class="cv">0</small></div><div class="fill"><b></b></div></div></div>' +
      '<div class="actor dag"></div><div class="actor kid">' + kidSVG() + '</div><div class="bubble say shout" hidden></div><div class="bubble say kid" hidden></div>' +
      (opts && opts.clock ? '<div class="clock"><span></span></div>' : "");
    var bd = el("div", "board");
    w.appendChild(sc); w.appendChild(bd);
    var A = {
      root: w, scene: sc, board: bd, vol: 5, brave: 0,
      dag: sc.querySelector(".actor.dag"), kid: sc.querySelector(".actor.kid"),
      setVol: function (v, shout) { A.vol = v; A.dag.innerHTML = ART.dagoni(v, shout); sc.querySelectorAll(".bar.vol i").forEach(function (x, j) { x.classList.toggle("on", j < v); }); },
      say: function (text, shout) { var b = sc.querySelector(".say:not(.kid)"); b.hidden = !text; b.textContent = text || ""; b.classList.toggle("shout", !!shout); restart(b, "pop"); },
      kidSay: function (text) { var b = sc.querySelector(".say.kid"); b.hidden = !text; b.textContent = text || ""; restart(b, "pop"); },
      setBrave: function (v) { A.brave = v; sc.querySelector(".bar.brave .cv").textContent = v; sc.querySelector(".bar.brave b").style.width = Math.min(100, v / (opts && opts.braveMax || 100) * 100) + "%"; },
      clock: function (t) { var c = sc.querySelector(".clock span"); if (c) c.textContent = t; },
      panel: function (html) { bd.innerHTML = ""; var p = el("div", "panel", html || ""); bd.appendChild(p); return p; }
    };
    A.setVol(5, true); A.setBrave(0);
    return A;
  }

  /* ---------- station 1: danger or false alarm ---------- */
  function st1() {
    var items = shuffle(D.ALARMS), idx = 0, mistakes = 0, cnt = { d: 0, s: 0 };
    var box = $("play"), c = el("div", "card"); box.appendChild(c);
    function render() {
      var it = items[idx], tries = 0, dvol = Math.max(1, 5 - Math.floor(cnt.s / 2));
      c.innerHTML = '<p class="lead">דאגוני צועק ״מה אם?!״ על הרבה דברים. לפעמים זו סכנה אמיתית, ולפעמים זו אזעקת שווא: לא נעים, אבל בטוח. מה זה כאן? (' + (idx + 1) + "/" + items.length + ")</p>";
      var md = el("div", "mini-dag", ART.dagoni(dvol, true) + '<div class="bubble shout pop">מה אם?!</div>'); c.appendChild(md);
      c.appendChild(el("div", "", scImg("al" + (D.ALARMS.indexOf(it) + 1))).firstChild || document.createTextNode(""));
      c.appendChild(el("div", "sit", tok(it.t)));
      var ch = el("div", "choices"), fb = el("div");
      var bD = btn("choice danger", "🚨 סכנה אמיתית<small>נזהרים, קוראים למבוגר</small>", function () { answer(true, bD); });
      var bS = btn("choice safe", "📢 אזעקת שווא<small>לא נעים, אבל בטוח לבדוק</small>", function () { answer(false, bS); });
      ch.appendChild(bD); ch.appendChild(bS); c.appendChild(ch); c.appendChild(fb);
      c.appendChild(el("div", "bins", "<span>🚨 סכנות: " + cnt.d + "</span><span>📢 אזעקות שווא: " + cnt.s + "</span>"));
      SFX.shout(); say(idx === 0 ? "@s1_lead" : null, it.t, idx < 2 ? ["@s1_danger", "@s1_safe"] : null);
      function answer(isD, b) {
        if (isD === it.danger) {
          bD.disabled = bS.disabled = true; b.disabled = false; b.style.pointerEvents = "none";
          if (it.danger) cnt.d++; else cnt.s++;
          SFX.right(); sparks(b, 22); addPts(b, tries ? 5 : 10);
          var bub = md.querySelector(".bubble"); bub.classList.remove("shout"); bub.textContent = it.danger ? "תודה! בשביל זה אני פה." : "אה... אז אפשר לבדוק מה קורה באמת?";
          md.querySelector(".dagimg").outerHTML = ART.dagoni(it.danger ? dvol : Math.max(1, dvol - 1), false);
          fb.className = "fb good"; fb.innerHTML = "✓ " + tok(it.why); say(it.danger ? "@d_thanks" : "@d_check", it.why);
          var r = el("div", "row"); r.appendChild(btn("btn primary", idx < items.length - 1 ? "הבא ▶" : "סיום התחנה ✓", function () { SFX.tap(); idx++; if (idx < items.length) render(); else done(); }));
          fb.appendChild(r); scrollInto(fb);
        } else {
          tries++; mistakes++; SFX.soft(); restart(b, "shake"); b.disabled = true;
          fb.className = "fb hint"; fb.textContent = "💡 " + D.ALARM_HINT[it.danger ? "danger" : "safe"]; say(it.danger ? "@s1_hint_d" : "@s1_hint_s");
        }
      }
    }
    function done() { finish(0, mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1, "דאגוני צועק גם כשיש סכנה וגם כשאין. השאלה של יעלי עוזרת להבדיל: מה קורה באמת? בסכנה אמיתית נזהרים וקוראים למבוגר. באזעקת שווא לא נעים, אבל בטוח לבדוק."); }
    render();
  }

  /* ---------- station 2: the waiting box (worry time) ---------- */
  function st2() {
    var box = $("play");
    var c = el("div", "card");
    c.innerHTML = '<div class="mini-dag">' + ART.yaeliImg() + '<div class="bubble">יעלי: ״יש לי טריק לדאגות!״</div></div>' +
      "<p>דאגוני אוהב לקפוץ באמצע היום עם ״מה אם?״. במקום להילחם בו, או להבטיח שכלום לא יקרה, נותנים לדאגות <b>זמן משלהן: זמן דאגה</b>. עשר דקות ביום, באותה שעה, עם הורה. עד אז, הדאגות מחכות בתיבת ההמתנה.</p>" +
      '<p class="label">באיזו שעה יהיה זמן הדאגה שלך?</p>';
    var chips = el("div", "chips");
    D.WORRY_TIMES.forEach(function (t) { var b = btn("chip" + (t === save.time ? " on" : ""), "🕔 " + t, function () { SFX.tap(); save.time = t; persist(); chips.querySelectorAll(".chip").forEach(function (x) { x.classList.toggle("on", x === b); }); }); chips.appendChild(b); });
    c.appendChild(chips);
    c.appendChild(el("div", "fb info", "⚠️ זמן דאגה הוא לדאגות. אם יש סכנה אמיתית או משהו דחוף, לא מחכים: פונים למבוגר מיד."));
    var r = el("div", "row"); r.appendChild(btn("btn primary big", "מתחילים את היום ☀️", function () { SFX.learn(); day(); })); c.appendChild(r);
    box.appendChild(c); say("@y_trick", "@y_s2intro", "@y_whattime", "@y_urgent");

    function day() {
      box.innerHTML = "";
      var worries = shuffle(shuffle(D.GENERAL_WORRIES).slice(0, 2).concat(path().worries)), k = 0, stored = [];
      var A = arena({ clock: true, braveMax: 60 }); box.appendChild(A.root);
      function next() {
        if (k >= worries.length) return worryTime();
        var w = worries[k];
        A.clock(D.DAY[k]); A.kidSay(""); A.setVol(Math.max(1, 5 - k), true); restart(A.dag, "jump"); SFX.shout(); A.say(w, true);
        var p = A.panel("<h3>דאגוני קפץ! מה עונים לו?</h3>");
        var opts = el("div", "opts"), fb = el("div");
        var others = shuffle(D.REPLIES.filter(function (x) { return !x.ok; })).slice(0, 2);
        var order = shuffle([D.REPLIES[0]].concat(others));
        say(w, "@s2_jump", order.map(function (rp) { return "@rp_" + rp.id; }));
        order.forEach(function (rp) {
          var b = btn("opt", "💬 " + tok(rp.t), function () {
            if (rp.ok) {
              opts.querySelectorAll(".opt").forEach(function (x) { x.disabled = true; }); b.disabled = false; b.classList.add("right"); b.style.pointerEvents = "none";
              SFX.right(); sparks(b, 18); A.kidSay(tok(rp.t)); A.setVol(Math.max(1, 4 - k), false); A.say("אוקיי... אחכה ל-" + save.time + ".", false);
              addPts(b, 10); A.setBrave(A.brave + 10);
              fb.className = "fb good"; fb.textContent = "✓ " + rp.fb; say("@d_wait", "@fb_" + rp.id);
              later(post, 900);
            } else {
              SFX.soft(); restart(b, "shake"); b.disabled = true; restart(A.dag, "jump");
              fb.className = "fb hint"; fb.textContent = "💡 " + rp.fb; say("@fb_" + rp.id);
            }
          });
          opts.appendChild(b);
        });
        p.appendChild(opts); p.appendChild(fb);
      }
      function post() {
        var w = worries[k];
        var p = A.panel("<h3>📝 שמים את הדאגה בתיבה</h3><p class=\"muted\">גררו את הפתק לתיבת ההמתנה, או הקישו עליו.</p>"); sayMore("@s2_note");
        var dz = el("div", "dropzone");
        var nt = el("div", "note", "📝 " + esc(w)); nt.tabIndex = 0; nt.setAttribute("role", "button");
        var mb = el("div", "", ART.mailbox(false, save.time));
        dz.appendChild(nt); dz.appendChild(mb); p.appendChild(dz);
        var mbox = mb.querySelector(".mailbox");
        var drag = null, sx = 0, sy = 0, moved = false;
        function drop() {
          if (nt.dataset.done) return; nt.dataset.done = "1";
          if (drag) { drag.remove(); drag = null; }
          nt.style.visibility = "hidden"; restart(mbox, "gulp"); SFX.drop(); sparks(mbox, 20); buzz(20);
          stored.push(w); addPts(mbox, 5); k++;
          later(next, 700);
        }
        nt.addEventListener("pointerdown", function (e) {
          e.preventDefault(); sx = e.clientX; sy = e.clientY; moved = false;
          try { nt.setPointerCapture(e.pointerId); } catch (er) {}
          nt.onpointermove = function (ev) {
            var dx = ev.clientX - sx, dy = ev.clientY - sy;
            if (!moved && Math.abs(dx) + Math.abs(dy) > 8) { moved = true; drag = nt.cloneNode(true); drag.classList.add("drag"); document.body.appendChild(drag); nt.style.opacity = ".3"; }
            if (drag) { drag.style.left = (ev.clientX - 60) + "px"; drag.style.top = (ev.clientY - 24) + "px"; var r = mbox.getBoundingClientRect(); mbox.classList.toggle("hot", ev.clientX > r.left - 20 && ev.clientX < r.right + 20 && ev.clientY > r.top - 20 && ev.clientY < r.bottom + 20); }
          };
        });
        nt.addEventListener("pointerup", function (ev) {
          nt.onpointermove = null;
          if (!moved) return drop();
          var r = mbox.getBoundingClientRect(), hit = ev.clientX > r.left - 20 && ev.clientX < r.right + 20 && ev.clientY > r.top - 20 && ev.clientY < r.bottom + 20;
          mbox.classList.remove("hot");
          if (hit) drop(); else { if (drag) drag.remove(); drag = null; nt.style.opacity = ""; }
        });
        nt.addEventListener("pointercancel", function () { nt.onpointermove = null; if (drag) drag.remove(); drag = null; nt.style.opacity = ""; });
        nt.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); drop(); } });
      }
      function worryTime() {
        A.clock(save.time + " · זמן דאגה 🕔"); A.setVol(2, false); A.kidSay(""); A.say("עכשיו הזמן שלי? אפשר לדבר?", false); SFX.learn();
        var p = A.panel("<h3>השעה " + save.time + ". פותחים את תיבת ההמתנה 📦</h3><p class=\"muted\">עוברים על הדאגות יחד עם הורה. כל דאגה שיוצאת מהתיבה: איך היא נראית עכשיו? כל תשובה מתאימה.</p>");
        p.appendChild(el("div", "", ART.mailbox(true, save.time)).firstChild); say("@d_mytime", "@s2_clock", "@s2_open");
        var list = el("div", "opts"); p.appendChild(list);
        var j = 0, smaller = 0;
        function one() {
          if (j >= stored.length) return sum();
          var w = stored[j], it = el("div", "panel");
          it.style.background = "#fff59d"; it.innerHTML = "<b>📝 " + esc(w) + "</b>";
          var r = el("div", "row"); r.style.justifyContent = "flex-start";
          var f = el("p", "muted");
          r.appendChild(btn("btn ghost small", "עדיין מטריד אותי", function () { SFX.learn(); r.remove(); f.textContent = "בסדר גמור. זה בדיוק הזמן לדבר עליה עם מבוגר, או לתכנן צעד קטן."; say("@s2_still_fb"); addPts(it, 5); j++; later(one, 700); }));
          r.appendChild(btn("btn teal small", "כבר נראה קטן יותר", function () { SFX.right(); r.remove(); smaller++; f.textContent = "יפה ששמת לב. לפעמים דאגה נראית אחרת אחרי כמה שעות."; say("@s2_smaller_fb"); sparks(it, 14); addPts(it, 5); A.setVol(Math.max(0, 2 - Math.floor(smaller / 2)), false); j++; later(one, 700); }));
          it.appendChild(r); it.appendChild(f); list.appendChild(it); scrollInto(it); sayMore(w);
        }
        function sum() {
          A.setVol(0, false); A.say("תודה שהקשבת לי. עכשיו אני יכול לנוח.", false); sayMore("@d_rest", "@s2_sum");
          var s = el("div", "fb good", (smaller ? "✓ " + smaller + " מתוך " + stored.length + " דאגות נראות עכשיו קטנות יותר. " : "✓ ") + "וגם הדאגות שעדיין מטרידות קיבלו זמן ומקום, ולא לקחו לך את כל היום.");
          var r = el("div", "row"); r.appendChild(btn("btn primary", "סיום התחנה ✓", function () { SFX.tap(); finish(1, 3, "דאגוני לא צריך לנצח, וגם לא צריך להשתיק אותו. שומעים אותו ואומרים: ״שמעתי. נדבר על זה ב-{TIME}״."); }));
          s.appendChild(r); p.appendChild(s); scrollInto(s);
        }
        one();
      }
      next();
    }
  }

  /* ---------- station 3: build the ladder ---------- */
  function st3() {
    var p = path(), box = $("play"), c = el("div", "card");
    var items = shuffle(p.steps.map(function (s, i) { return { t: tok(s.t), i: i, r: 5, set: false }; }));
    c.innerHTML = "<p>הנה 5 צעדים במסלול <b>" + p.icon + " " + p.name + "</b>. מה שקל לילד אחד יכול להיות קשה לילדה אחרת, אז אין סדר אחד נכון.</p>" +
      '<div class="fb info"><b>מה עושים?</b> לכל צעד מזיזים את המד: כמה הוא מפחיד <b>בשבילך</b>, מ-0 (בכלל לא) עד 10 (הכי מפחיד). כשכל הצעדים מסומנים, לוחצים ״בונים את הסולם״ והסולם נבנה לפי המספרים שלך.</div><p class="label" id="rateCount"></p>';
    var list = el("div", "rate-list"); c.appendChild(list);
    var own = el("div", "own", '<input type="text" maxlength="70" placeholder="אפשר להוסיף צעד משלך…" aria-label="צעד משלך">');
    var ownIn = own.querySelector("input");
    own.appendChild(btn("btn ghost small", "➕ הוספה", function () {
      var t = ownIn.value.trim(); if (!t) { ownIn.focus(); return; }
      if (items.some(function (x) { return x.i < 0; })) { toast("אפשר להוסיף צעד אחד משלך"); return; }
      SFX.learn(); items.push({ t: t, i: -1, r: 5, set: false }); ownIn.value = ""; drawList(); own.hidden = true;
    }));
    c.appendChild(own);
    var go = btn("btn primary big", "בונים את הסולם 🪜", function () {
      var left = items.filter(function (x) { return !x.set; });
      if (left.length) {
        SFX.soft(); toast("נשארו עוד " + left.length + " צעדים לסמן במד"); say("@s3_left");
        var first = null;
        list.querySelectorAll(".rate").forEach(function (d, k) { if (!items[k].set) { restart(d, "shake"); d.classList.add("need"); if (!first) first = d; } });
        if (first) scrollInto(first);
        return;
      }
      build();
    });
    var r = el("div", "row"); r.appendChild(go); c.appendChild(r);
    box.appendChild(c); say("@s3_here", "@pn_" + p.id, "@s3_noorder", "@s3_how");
    function drawList() {
      list.innerHTML = "";
      items.forEach(function (it) {
        var d = el("div", "rate" + (it.set ? " set" : ""), '<div class="top"><span>' + esc(it.t) + '</span><span class="val">' + (it.set ? FACES[it.r] + " " + it.r : "?") + '</span></div><input type="range" min="0" max="10" step="1" value="' + it.r + '" aria-label="כמה מפחיד: ' + esc(it.t) + '">');
        var rr = d.querySelector("input"); if (it.i >= 0) d.querySelector(".top").insertBefore(spk([it.t]), d.querySelector(".top").firstChild);
        function upd() { var first = !it.set; it.r = +rr.value; it.set = true; d.classList.add("set"); d.classList.remove("need"); d.querySelector(".val").textContent = FACES[it.r] + " " + it.r; if (first) { SFX.slot(items.filter(function (x) { return x.set; }).length); } check(); }
        rr.addEventListener("input", upd); rr.addEventListener("change", upd);
        rr.addEventListener("pointerdown", function () { if (!it.set) setTimeout(upd, 0); });
        list.appendChild(d);
      });
      check();
    }
    function check() {
      var n = items.filter(function (x) { return x.set; }).length, rc = document.getElementById("rateCount");
      if (rc) rc.textContent = n < items.length ? "סימנת " + n + " מתוך " + items.length + " צעדים" : "✓ כל הצעדים מסומנים! אפשר לבנות את הסולם";
      if (n === items.length && !go.classList.contains("ready")) say("@s3_allset");
      go.classList.toggle("ready", n === items.length);
    }
    drawList();

    function build() {
      SFX.learn();
      var lad = items.map(function (x, k) { return { t: x.t, i: x.i, r: x.r, k: k }; }).sort(function (a, b) { return a.r - b.r || a.k - b.k; });
      save.ladder = lad.map(function (x) { return { t: x.t, i: x.i, r: x.r }; }); persist();
      addPts(go, 20);
      box.innerHTML = "";
      var c2 = el("div", "card");
      c2.innerHTML = "<h3>הסולם שלך 🪜</h3><p class=\"muted\">מהקל (למטה) אל המאתגר (למעלה), לפי המד שלך.</p>";
      var L = el("div", "ladder"); c2.appendChild(L); say("@s3_ladder");
      var q = el("div"); c2.appendChild(q);
      box.appendChild(c2);
      save.ladder.forEach(function (st, k) {
        var rg = btn("rung", '<span class="rn">' + FACES[st.r] + " " + st.r + "</span><span>" + esc(st.t) + "</span>");
        rg.style.animationDelay = (k * 0.35) + "s"; rg.disabled = true; L.appendChild(rg);
        later(function () { SFX.slot(k); }, k * 350);
      });
      later(function () {
        q.innerHTML = '<div class="fb info"><b>מאיפה מתחילים לטפס?</b> הקישו על השלב שממנו {תרצה|תרצי} להתחיל.</div>'.replace(/\{[^}]+\}/g, function (m) { return tok(m); });
        var fb = el("div"); q.appendChild(fb); say("@s3_where");
        var rungs = L.querySelectorAll(".rung"), minR = Math.min.apply(null, save.ladder.map(function (x) { return x.r; }));
        rungs.forEach(function (rg, k) {
          rg.disabled = false; rg.classList.add("pick");
          rg.addEventListener("click", function () {
            var rv = save.ladder[k].r, ok = true, msg;
            var mk = rv >= 8 && minR <= 7 ? "@s3_r8" : rv >= 8 ? "@s3_r8all" : rv <= 2 ? "@s3_r2" : rv <= 5 ? "@s3_r5" : "@s3_r7"; say(mk);
            if (rv >= 8 && minR <= 7) { ok = false; msg = "וואו, זה כמו לקפוץ ישר ל-10. כדאי להתחיל בשלב שאפשר לעמוד בו, בערך 3 עד 5."; }
            else if (rv >= 8) msg = "כל השלבים נראים לך מפחידים מאוד, וזה בסדר. נתחיל מהנמוך ביותר, ובתחנה הבאה אפשר לפרק אותו לשלב ביניים.";
            else if (rv <= 2) msg = "שלב טוב לחימום! אפשר להתחיל ממנו ולעלות מהר לשלב שקצת יותר מאתגר.";
            else if (rv <= 5) msg = "בחירה מצוינת! שלב שמאתגר קצת, ואפשר לעמוד בו.";
            else msg = "זה שלב מאתגר. אפשר להתחיל ממנו, ואם יהיה קשה, יש שלב ביניים.";
            if (!ok) { SFX.soft(); restart(rg, "shake"); fb.className = "fb hint"; fb.textContent = "💡 " + msg; return; }
            var start = rv >= 8 ? 0 : k;
            save.start = start; persist();
            rungs.forEach(function (x, j) { x.classList.toggle("start", j === start); x.disabled = true; x.classList.remove("pick"); });
            SFX.right(); sparks(rungs[start], 24); addPts(rungs[start], 10);
            fb.className = "fb good"; fb.textContent = "✓ " + msg;
            var r2 = el("div", "row"); r2.appendChild(btn("btn primary", "סיום התחנה ✓", function () { SFX.tap(); finish(2, 3, "סולם טוב מתחיל בשלב שאפשר לעמוד בו, ולא קופץ ישר ל-10. ומה שקל לאחד יכול להיות קשה לשני: הסולם שלך הוא רק שלך."); }));
            fb.appendChild(r2); scrollInto(fb);
          });
        });
        scrollInto(q);
      }, save.ladder.length * 350 + 500);
    }
  }

  /* ---------- station 4: the actual climb ---------- */
  var breathT = [];
  function st4() {
    if (!save.ladder.length) save.ladder = path().steps.map(function (s, i) { return { t: tok(s.t), i: i, r: i * 2 + 1 }; });
    var lad = save.ladder, from = Math.min(save.start, lad.length - 1), list = lad.slice(from, from + 3), k = 0;
    var box = $("play");
    var A = arena({ braveMax: 150 }); box.appendChild(A.root);
    var LX = el("div", "", ladderSVG(lad.length)); LX.style.cssText = "position:absolute;right:9%;width:22%;top:58px;bottom:12%;z-index:1";
    A.scene.appendChild(LX);
    A.kid.style.right = "11%"; A.kid.style.width = "18%";
    function placeKid(level) { restart(A.kid, "hop"); A.kid.style.bottom = "calc(12% + " + (level / lad.length) * 62 + "%)"; }
    placeKid(from);
    var braveTotal = 0;
    function rung() {
      if (k >= list.length) return end();
      var st = list[k], sd = stepData(st), level = from + k, halved = false, fear = 0, used = {};
      A.setVol(4, true); restart(A.dag, "jump"); SFX.shout(); A.say(tok(sd.worry), true); A.kidSay("");
      askFear("שלב " + (k + 1) + " מתוך " + list.length + ": " + esc(st.t), "כמה מפחיד לך עכשיו?");
      say(sd.worry, st.t, "@s4_howscary", k === 0 ? "@s4_only" : null);
      function askFear(head, q) {
        var p = A.panel("<h3>" + head + "</h3>");
        p.appendChild(fearMeter(q, function (v) { fear = v; tools(); }));
      }
      function tools() {
        var p = A.panel("<h3>" + (halved ? "הצעד המלא: " : "הצעד: ") + esc(st.t) + "</h3><p class=\"muted\">פחד: " + FACES[fear] + " " + fear + " · בחרו לפחות כלי אחד, ואז עושים את הצעד.</p>");
        var tiles = el("div", "tiles"), area = el("div");
        D.TOOLS.forEach(function (tl) {
          var t = btn("tile" + (used[tl.id] ? " used" : ""), '<span class="ti">' + tl.icon + "</span>" + tl.name, function () { SFX.tap(); openTool(tl, t, area); });
          tiles.appendChild(t);
        });
        p.appendChild(tiles);
        A.board.appendChild(area);
        if (!halved) {
          var hb = btn("halfbtn", "🧠 קשה מדי? שלב ביניים: מפרקים את הצעד לחצי", function () { SFX.learn(); halfStep(area); });
          A.board.appendChild(hb);
        }
        var hold = holdBtn("👣 החזיקו כדי לעשות את הצעד", 1300, doStep);
        hold.disabled = !Object.keys(used).length; A.board.appendChild(hold);
        say(halved ? null : "@s4_tools", D.TOOLS.map(function (tl) { return "@tool_" + tl.id; }), halved ? null : "@s4_halfbtn");
        A._hold = hold;
      }
      function cast(tile, label) {
        used[tile.dataset.id || label] = 1; tile.classList.add("used"); restart(tile, "cast");
        SFX.whoosh(); flyTo(tile, A.dag); later(function () { A.setVol(Math.max(1, A.vol - 1), false); }, 520);
        save.tools++; addPts(tile, 5); braveTotal += 5; A.setBrave(braveTotal);
        if (A._hold) A._hold.disabled = false;
      }
      function openTool(tl, tile, area) {
        tile.dataset.id = tl.id;
        breathT.forEach(clearTimeout); breathT = [];
        var p = el("div", "panel"); area.innerHTML = ""; area.appendChild(p);
        if (tl.id === "breath") {
          say("@br_pace");
          p.innerHTML = '<div class="breath"><div class="orb"></div><p class="bt">מתכוננים…</p><p class="muted">בקצב נוח לך. אפשר לנשום לאט יותר או מהר יותר.</p></div>';
          var orb = p.querySelector(".orb"), bt = p.querySelector(".bt"), fin = btn("btn teal small", "סיימתי ✓", function () { breathT.forEach(clearTimeout); cast(tile, "breath"); area.innerHTML = ""; });
          fin.hidden = true; p.querySelector(".breath").appendChild(fin);
          var cyc = 0;
          (function loop() {
            orb.classList.add("in"); bt.textContent = "שואפים לאט… 🌬️"; SFX.breath(true); if (cyc) say("@br_in");
            breathT.push(setTimeout(function () { orb.classList.remove("in"); bt.textContent = "נושפים לאט… 💨"; SFX.breath(false); if (cyc) say("@br_out");
              breathT.push(setTimeout(function () { cyc++; fin.hidden = false; if (cyc < 3) loop(); else { bt.textContent = "כל הכבוד. אפשר להמשיך."; say("@br_done"); } }, 4500)); }, 4000));
          })();
        } else if (tl.id === "facts") {
          p.innerHTML = '<p style="margin:0"><b>🔭 מה קורה באמת?</b></p><p style="margin:6px 0">' + tok(sd.fact) + "</p>";
          say("@y_whatreal", sd.fact);
          var r = el("div", "row"); r.style.justifyContent = "flex-start"; r.appendChild(btn("btn teal small", "בדקתי ✓", function () { cast(tile); A.kidSay("באמת: " + tok(sd.fact)); area.innerHTML = ""; })); p.appendChild(r);
        } else if (tl.id === "words") {
          p.innerHTML = "<p style=\"margin:0 0 8px\"><b>💬 איזה משפט {תגיד|תגידי} לעצמך?</b></p>".replace(/\{[^}]+\}/g, function (m) { return tok(m); });
          var ch = el("div", "chips"); say("@s4_say", D.BRAVE_WORDS);
          D.BRAVE_WORDS.forEach(function (w) { ch.appendChild(btn("chip", tok(w), function () { A.kidSay(tok(w)); cast(tile); area.innerHTML = ""; })); });
          p.appendChild(ch);
        } else {
          p.innerHTML = "<p style=\"margin:0 0 8px\"><b>🤝 מי יכול להיות לידך בצעד הזה?</b></p>";
          var ch2 = el("div", "chips"); say("@s4_who");
          D.HELPERS.forEach(function (h) { ch2.appendChild(btn("chip", h, function () { A.kidSay(h + " לידי 🤝"); cast(tile); area.innerHTML = ""; })); });
          p.appendChild(ch2);
        }
        scrollInto(p);
      }
      function halfStep(area) {
        area.innerHTML = "";
        var p = el("div", "panel", "<h3>🧠 שלב ביניים</h3><p style=\"margin:4px 0\"><b>" + tok(stepHalf(st)) + "</b></p><p class=\"muted\">פירקת צעד קשה לחצי. ככה עושים מטפסים חכמים, וזה לא ויתור!</p>");
        say("@s4_halft", stepHalf(st), "@y_half", "@s4_holdhalf");
        p.appendChild(holdBtn("👣 החזיקו כדי לעשות את שלב הביניים", 1100, function (b) {
          halved = true; save.halves++; SFX.climb(); placeKid(level + 0.5); sparks(b, 26); addPts(b, 15, "חוכמה!"); braveTotal += 15; A.setBrave(braveTotal);
          toast("🧠 חוכמת מטפסים! שלב ביניים הוא צעד אמיתי."); A.say("רגע… עשית חצי צעד?", false); say("@d_half", "@y_wisdom");
          later(function () { askFear("ועכשיו, הצעד המלא: " + esc(st.t), "כמה מפחיד הצעד המלא עכשיו?"); sayMore("@s4_full", st.t, "@s4_fullq"); }, 900);
        }));
        area.appendChild(p); scrollInto(p);
      }
      function doStep(b) {
        breathT.forEach(clearTimeout);
        var pts = 10 + fear * 3; save.steps++;
        placeKid(level + 1); SFX.climb(); sparks(A.kid, 30, { up: true }); confetti(false); buzz([20, 30, 40]);
        addPts(b, pts, "אומץ"); braveTotal += pts; A.setBrave(braveTotal);
        if (fear >= 5) toast("💪 צעד עם פחד = הרבה אומץ!");
        A.setVol(Math.max(1, A.vol - 1), false); A.say("וואו… עשית את זה.", false); say("@d_wow", fear >= 5 ? "@y_withfear" : null);
        later(reality, 900);
      }
      function reality() {
        var p = A.panel("<h3>דאגוני חשב… ומה קרה בסיפור?</h3>" + (st.i >= 0 ? scImg(path().id + (st.i + 1)) : ""));
        var rc = el("div", "reality", '<div class="col exp"><b>📢 דאגוני חשב שיקרה:</b>' + tok(sd.worry) + '</div><div class="arr">⬅</div><div class="col act"><b>📖 מה קרה בסיפור:</b>' + tok(sd.ok) + "</div>");
        p.appendChild(rc);
        var alt = el("div", "col act hardcol", '<b>📖 ובסיפור אחר, קצת פחות נעים:</b>' + tok(sd.hard) + '<br><span class="tag">היה לא נעים, וגם עם זה אפשר להתמודד!</span>');
        p.appendChild(alt);
        p.appendChild(el("p", "muted", "לפעמים קורה בדיוק מה שדאגוני חשש ממנו, או חלק ממנו. המוח לומד שגם אז אפשר להתמודד. בחיים האמיתיים בודקים מה קורה באמת."));
        var r = el("div", "row"); r.appendChild(btn("btn primary", "הלאה ▶", function () { SFX.tap(); after(); })); p.appendChild(r);
        SFX.learn(); scrollInto(p);
        sayMore("@s4_real", "@d_thought", sd.worry, "@s4_story", sd.ok, "@s4_other", sd.hard, "@s4_cope", "@s4_brain");
      }
      function after() {
        var before = fear, p = A.panel("<h3>אחרי הצעד</h3>"); say("@s4_after");
        p.appendChild(fearMeter("ועכשיו, אחרי הצעד: כמה מפחיד?", function (v) {
          p.innerHTML = "<h3>לפני: " + FACES[before] + " " + before + " · אחרי: " + FACES[v] + " " + v + "</h3>";
          p.appendChild(el("div", "fb good", "✓ " + D.FEAR_AFTER)); say("@y_fearafter");
          var r = el("div", "row"); r.appendChild(btn("btn primary", k < list.length - 1 ? "לשלב הבא 🧗" : "סיום הטיפוס ✓", function () { SFX.tap(); k++; rung(); })); p.appendChild(r);
          SFX.right();
        }));
      }
    }
    function end() {
      finish(3, 3, "הצלחה היא לעשות צעד, לא שהפחד ייעלם. וכשצעד גדול מדי, מפרקים אותו לשלב ביניים. זו חוכמה, לא כישלון.");
    }
    rung();
  }
  function ladderSVG(n) {
    var s = '<svg viewBox="0 0 60 300" preserveAspectRatio="none" style="width:100%;height:100%;display:block" aria-hidden="true"><rect x="6" y="0" width="7" height="300" rx="3" fill="#9b6a3a"/><rect x="47" y="0" width="7" height="300" rx="3" fill="#9b6a3a"/>';
    for (var i = 0; i <= n; i++) { var y = 296 - i * (290 / n) - 4; s += '<rect x="6" y="' + Math.max(0, y) + '" width="48" height="7" rx="3" fill="#c48a4f"/>'; }
    return s + "</svg>";
  }

  /* ---------- station 5: my ladder + summit ---------- */
  function st5() {
    var box = $("play"), c = el("div", "card"), P = save.plan;
    if (!P.steps || !P.steps.length) P.steps = save.ladder.slice(0, 5).map(function (x) { return x.t; });
    while (P.steps.length < 3) P.steps.push("");
    if (!P.helpers) P.helpers = [];
    c.innerHTML = "<h3>🪜 הסולם שלי</h3><p class=\"muted\">3 עד 5 צעדים לפחד שלך, מהקל (1) אל המאתגר. אפשר לשנות, להוסיף ולסדר.</p>";
    var L = el("div", "myl"); c.appendChild(L);
    var addB = btn("btn ghost small", "➕ צעד נוסף", function () { if (P.steps.length < 5) { P.steps.push(""); SFX.tap(); draw(); } });
    c.appendChild(addB);
    function draw() {
      L.innerHTML = "";
      P.steps.forEach(function (t, i) {
        var it = el("div", "it", '<span class="rung rn" style="all:unset;font-weight:800;width:24px;text-align:center">' + (i + 1) + '</span><input type="text" maxlength="80" aria-label="צעד ' + (i + 1) + '">');
        var inp = it.querySelector("input"); inp.value = t; inp.placeholder = i === 0 ? "הצעד הכי קל" : "צעד נוסף";
        inp.addEventListener("input", function () { if (P.week && P.week === P.steps[i]) P.week = inp.value; P.steps[i] = inp.value; persist(); drawWeek(); check(); });
        it.appendChild(btn("", "▲", function () { if (i > 0) { var x = P.steps[i - 1]; P.steps[i - 1] = P.steps[i]; P.steps[i] = x; SFX.tap(); draw(); } }));
        it.appendChild(btn("", "▼", function () { if (i < P.steps.length - 1) { var x = P.steps[i + 1]; P.steps[i + 1] = P.steps[i]; P.steps[i] = x; SFX.tap(); draw(); } }));
        if (P.steps.length > 3) it.appendChild(btn("", "✕", function () { P.steps.splice(i, 1); SFX.tap(); draw(); }));
        it.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-label", { "▲": "למעלה", "▼": "למטה", "✕": "מחיקה" }[b.textContent]); });
        L.appendChild(it);
      });
      addB.hidden = P.steps.length >= 5; persist(); if (typeof drawWeek === "function" && wch) drawWeek(); check();
    }
    if (P.week == null) P.week = (save.ladder[save.start] || {}).t || "";
    var sw = el("div", "sect", "<h3>🎯 הצעד שאנסה השבוע</h3><p class=\"muted\">בסולם בחרת להתחיל כאן. אפשר להחליף לצעד אחר מהסולם, גם לצעד קל יותר. כדאי צעד שמאתגר קצת, בערך 3 עד 5 במד.</p>");
    var wch = el("div", "chips"); sw.appendChild(wch);
    sw.appendChild(el("p", "label", "מתי ואיפה {אנסה|אנסה}?".replace(/\{[^}]+\}/g, function (m) { return tok(m); })));
    var wn = el("input", "name-in"); wn.type = "text"; wn.maxLength = 60; wn.placeholder = "למשל: ביום שני, אחרי שיעור חשבון"; wn.value = P.when || ""; wn.setAttribute("aria-label", "מתי ואיפה");
    wn.addEventListener("input", function () { P.when = wn.value; persist(); });
    sw.appendChild(wn); c.appendChild(sw);
    function drawWeek() {
      wch.innerHTML = "";
      var opts = P.steps.filter(function (x) { return x.trim(); });
      if (P.week && opts.indexOf(P.week) < 0) P.week = "";
      opts.forEach(function (t) { wch.appendChild(btn("chip" + (t === P.week ? " on" : ""), esc(t), function () { SFX.tap(); P.week = t; persist(); drawWeek(); check(); })); });
    }
    var s2 = el("div", "sect", "<h3>🕔 זמן הדאגה שלי</h3><p class=\"muted\">עשר דקות ביום, באותה שעה, עם הורה. פותחים את תיבת ההמתנה ומדברים.</p>");
    var tch = el("div", "chips");
    D.WORRY_TIMES.forEach(function (t) { var b = btn("chip" + (t === save.time ? " on" : ""), t, function () { SFX.tap(); save.time = t; persist(); tch.querySelectorAll(".chip").forEach(function (x) { x.classList.toggle("on", x === b); }); }); tch.appendChild(b); });
    s2.appendChild(tch);
    s2.appendChild(el("p", "label", "עם מי? (אפשר לבחור כמה)"));
    var hch = el("div", "chips");
    D.HELPERS.forEach(function (h) { var b = btn("chip" + (P.helpers.indexOf(h) >= 0 ? " on" : ""), h, function () { SFX.tap(); var ix = P.helpers.indexOf(h); if (ix >= 0) P.helpers.splice(ix, 1); else P.helpers.push(h); b.classList.toggle("on", ix < 0); persist(); check(); }); hch.appendChild(b); });
    s2.appendChild(hch); c.appendChild(s2);
    var s3 = el("div", "sect", "<h3>💬 משפט האומץ שלי</h3>");
    var sch = el("div", "chips"), ta = el("textarea"); ta.rows = 2; ta.maxLength = 120; ta.placeholder = "או לכתוב משפט משלך…"; ta.value = P.sentence || "";
    D.BRAVE_WORDS.forEach(function (w) { var t = tok(w); var b = btn("chip" + (P.sentence === t ? " on" : ""), t, function () { SFX.tap(); P.sentence = t; ta.value = t; sch.querySelectorAll(".chip").forEach(function (x) { x.classList.toggle("on", x === b); }); persist(); }); sch.appendChild(b); });
    ta.addEventListener("input", function () { P.sentence = ta.value; sch.querySelectorAll(".chip").forEach(function (x) { x.classList.remove("on"); }); persist(); });
    s3.appendChild(sch); s3.appendChild(ta); c.appendChild(s3);
    var s4 = el("div", "sect", "<h3>✍️ השם שלך לתעודה (לא חובה)</h3>");
    var nm = el("input", "name-in"); nm.type = "text"; nm.maxLength = 30; nm.value = P.name || ""; nm.setAttribute("aria-label", "שם לתעודה");
    nm.addEventListener("input", function () { P.name = nm.value; persist(); });
    s4.appendChild(nm); c.appendChild(s4);
    var hint = el("p", "muted"); var go = btn("btn primary big", "לפסגה! 🚩", function () { if (go.disabled) return; summit(); });
    var r = el("div", "row"); r.appendChild(go); c.appendChild(r); c.appendChild(hint);
    box.appendChild(c); say("@s5_t");
    [[sw, ["@s5_week", "@s5_when"]], [s2, ["@s5_time", "@s5_who"]], [s3, ["@s5_sent", D.BRAVE_WORDS]], [s4, ["@s5_name"]]].forEach(function (x) { var h = x[0].querySelector("h3"); h.insertBefore(spk(x[1]), h.firstChild); });
    function check() {
      var n = P.steps.filter(function (x) { return x.trim(); }).length;
      go.disabled = n < 3 || !P.helpers.length || !P.week;
      hint.textContent = n < 3 ? "כדי להמשיך: לפחות 3 צעדים בסולם." : !P.week ? "כדי להמשיך: לבחור את הצעד שתנסו השבוע." : !P.helpers.length ? "כדי להמשיך: לבחור מי יהיה איתך בזמן הדאגה." : "";
    }
    draw();

    function summit() {
      P.steps = P.steps.filter(function (x) { return x.trim(); }).map(function (x) { return x.trim(); }); persist();
      SFX.learn(); box.innerHTML = "";
      var A = arena({ braveMax: 1 }); box.appendChild(A.root);
      A.setVol(1, false); A.setBrave(1); A.say("עוד רגע פסגה…", false); say("@d_almost", "@s5_summit", "@s5_hold");
      var LX = el("div", "", ladderSVG(P.steps.length)); LX.style.cssText = "position:absolute;right:9%;width:22%;top:58px;bottom:12%;z-index:1"; A.scene.appendChild(LX);
      A.kid.style.right = "11%"; A.kid.style.width = "18%"; A.kid.style.bottom = "calc(12% + 50%)";
      var p = A.panel("<h3>🚩 פסגת הניסיתי</h3><p>" + tok("{בנית|בנית} סולם משלך, {בחרת|בחרת} זמן דאגה ו{תרגלת|תרגלת} כלים. נשאר רק לנעוץ את הדגל.") + "</p>");
      p.appendChild(holdBtn("🚩 החזיקו כדי לנעוץ את הדגל", 1500, function (b) {
        A.kid.style.bottom = "calc(12% + 62%)"; A.setVol(0, false);
        A.say("אני עדיין כאן, ואמשיך לשמור עלייך. מעכשיו אחכה לזמן הדאגה.".replace("עלייך", isM() ? "עליך" : "עלייך"), false);
        A.kidSay(P.sentence || "ניסיתי!"); say("@d_guard", P.sentence || "@kid_tried");
        SFX.fanfare(); confetti(true); sparks(b, 40); addPts(b, 50); save.done = true; persist();
        later(function () { finish(4, 3, D.CORE); }, 2600);
      }));
    }
  }

  /* ---------- certificate + worksheet ---------- */
  var dl = null;
  try { if (window.claude && window.claude.use) window.claude.use("downloads").then(function (d) { dl = d; }).catch(function () {}); } catch (e) {}
  var framed = true; try { framed = window.self !== window.top; } catch (e) { framed = true; }

  function planText() {
    var P = save.plan, p = path();
    return [tok("תוכנית האומץ של ") + (P.name || "") , "מסלול: " + p.name, "", "הסולם שלי (מהקל למאתגר):"]
      .concat(P.steps.map(function (s, i) { return (i + 1) + ". " + s; }))
      .concat(["", "הצעד שאנסה השבוע: " + (P.week || "") + (P.when ? " (" + P.when + ")" : ""), "זמן הדאגה שלי: " + save.time + ", עשר דקות, עם " + P.helpers.join(", "), "משפט האומץ שלי: " + (P.sentence || ""), "", tok(D.MISSION)]).join("\n");
  }
  function worksheet() {
    var P = save.plan, rows = "", steps = P.steps.slice();
    while (steps.length < 5) steps.push("");
    for (var i = steps.length - 1; i >= 0; i--) rows += "<tr><td class=n>" + (i + 1) + "</td><td>" + esc(steps[i]) + "</td><td></td><td></td><td></td></tr>";
    var days = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"].map(function (d) { return "<tr><td>" + d + "</td><td></td><td>☐ עדיין מטריד&nbsp;&nbsp; ☐ נראה קטן יותר</td></tr>"; }).join("");
    return '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>הסולם שלי ותיבת הדאגות</title><style>' +
      "body{font-family:Arial,sans-serif;color:#000;margin:0;padding:14mm;font-size:14px}h1{font-size:26px;margin:0 0 4px}h2{font-size:18px;margin:16px 0 6px;border-bottom:2px solid #000;padding-bottom:3px}" +
      "table{width:100%;border-collapse:collapse}td,th{border:1.5px solid #000;padding:8px;vertical-align:top;height:28px}th{background:#eee}td.n{width:30px;text-align:center;font-weight:bold}.line{border-bottom:1px solid #000;height:26px}.top{display:flex;justify-content:space-between;gap:20px}.core{border:2px dashed #000;padding:8px;border-radius:8px;margin-top:12px;text-align:center;font-weight:bold}button{font-size:16px;padding:8px 18px;margin-bottom:10px}@media print{button{display:none}}" +
      '</style></head><body><button onclick="print()">🖨 הדפסה</button>' +
      '<div class="top"><div><h1>🪜 הסולם שלי ותיבת הדאגות</h1><div>מסלול: ' + esc(path().name) + "</div></div><div>שם: " + (P.name ? esc(P.name) : "________________") + "<br><br>תאריך: ____________</div></div>" +
      "<h2>הסולם שלי</h2><p>מתחילים מלמטה. בכל צעד מסמנים כמה מפחיד (0 עד 10) לפני ואחרי. אפשר לחזור על צעד כמה פעמים לפני שעולים.</p>" +
      "<table><tr><th>#</th><th>הצעד</th><th>כמה מפחיד לפני</th><th>כמה מפחיד אחרי</th><th>✓ עשיתי (תאריך)</th></tr>" + rows + "</table>" +
      "<p>כלים שעוזרים לי: ☐ נשימה בקצב נוח &nbsp; ☐ מה קורה באמת? &nbsp; ☐ משפט אומץ &nbsp; ☐ מבוגר לצידי &nbsp; ☐ שלב ביניים</p>" +
      "<h2>📦 תיבת הדאגות</h2><p>זמן הדאגה שלי: <b>" + esc(save.time) + "</b>, עשר דקות, עם: <b>" + esc(P.helpers.join(", ")) + "</b>. כשדאגה מגיעה באמצע היום אומרים: ״שמעתי. נדבר על זה ב-" + esc(save.time) + "״, וכותבים אותה כאן.</p>" +
      "<table><tr><th>יום</th><th>הדאגה שחיכתה בתיבה</th><th>בזמן הדאגה היא…</th></tr>" + days + "</table>" +
      "<h2>🎯 הצעד שאנסה השבוע</h2><div class=line>" + esc(P.week || "") + "</div><p>מתי ואיפה: " + (P.when ? esc(P.when) : "____________________") + "</p>" + "<h2>💬 משפט האומץ שלי</h2><div class=line>" + esc(P.sentence || "") + "</div>" +
      '<div class="core">' + D.CORE + "</div><p style=\"font-size:11px;margin-top:10px\">סולם האומץ · חגית כהן CBT | טיפול חברתי</p></body></html>";
  }
  function printSheet() {
    var html = worksheet();
    if (!framed) {
      var w = null; try { w = window.open("", "_blank"); } catch (e) {}
      if (w) { w.document.write(html); w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 500); return; }
      try { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([html], { type: "text/html" })); a.download = "הסולם-שלי.html"; document.body.appendChild(a); a.click(); a.remove(); return; } catch (e) {}
    }
    if (dl) {
      dl.save({ filename: "הסולם-שלי-דף-עבודה.html", data: html }).then(function () { toast("נשמר! פתחו את הקובץ והדפיסו 🖨"); }).catch(function (e) { if (!e || e.code !== "declined") toast("לא הצלחתי לשמור כאן. אפשר להעתיק את התוכנית."); });
      return;
    }
    toast("כאן אי אפשר להדפיס. אפשר להעתיק את התוכנית, או להדפיס מהאתר.");
  }
  function goCert() {
    var P = save.plan, p = path(), name = P.name ? esc(P.name) : "";
    var c = el("div", "certi");
    c.innerHTML = '<div style="font-size:40px">🏅</div><h1>' + (isM() ? "תעודת מטפס אמיץ" : "תעודת מטפסת אמיצה") + "</h1>" +
      (name ? '<div class="who">' + name + "</div>" : "") +
      "<p>" + tok("{טיפסת|טיפסת} על הר הצעדים הקטנים במסלול ") + "<b>" + p.icon + " " + p.name + "</b> " + tok("{והגעת|והגעת} לפסגת הניסיתי!") + "</p>" +
      '<div class="gear-row">' + D.STAGES.map(function (s) { return s.reward.icon; }).join("") + "</div>" +
      '<div class="stats"><span>👣 צעדים: ' + save.steps + "</span><span>🧰 כלים: " + save.tools + "</span><span>🧠 שלבי ביניים: " + save.halves + "</span><span>💪 נקודות אומץ: " + save.score + "</span></div>" +
      "<h3>הסולם שלי</h3><ol>" + (P.steps || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
      "<p>🕔 זמן הדאגה שלי: <b>" + esc(save.time) + "</b> עם <b>" + esc((P.helpers || []).join(", ")) + "</b></p>" +
      (P.sentence ? "<p>💬 <b>״" + esc(P.sentence) + "״</b></p>" : "") +
      (P.week ? '<div class="weekbox">🎯 <b>הצעד שבחרתי לנסות השבוע:</b><br>״' + esc(P.week) + "״" + (P.when ? "<br>🗓️ " + esc(P.when) : "") + "</div>" : "") +
      '<p class="mission">' + tok(D.MISSION) + "</p>" +
      '<p class="takeaway">' + D.CORE + "</p>";
    var r = el("div", "row");
    r.appendChild(btn("btn primary", "📄 דף עבודה להדפסה", function () { SFX.tap(); printSheet(); }));
    r.appendChild(btn("btn ghost", "📋 העתקת התוכנית", function () {
      SFX.tap();
      try { navigator.clipboard.writeText(planText()).then(function () { toast("התוכנית הועתקה ✓"); }, function () { toast("לא הצלחתי להעתיק"); }); } catch (e) { toast("לא הצלחתי להעתיק"); }
    }));
    r.appendChild(btn("btn ghost", "🗺️ למפה", function () { SFX.tap(); goMap(); }));
    r.appendChild(btn("btn ghost", "🧗 מסלול נוסף", function () { SFX.tap(); goPath(); }));
    c.appendChild(r);
    $("cert").innerHTML = ""; $("cert").appendChild(c);
    show("screen-cert"); confetti(true); SFX.fanfare(); updateHud();
    say("@cert_t", "@cert_climb", "@pn_" + p.id, "@cert_reach", P.week ? "@cert_week" : null, P.week || null, "@mission1", "@mission2", "@core");
  }

  renderIntro();
})();
