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
  const crest='<img class="crest" src="img/m_honey.webp" alt="">';
  save.badges.forEach(b=>{if(b.icon==="🎭") b.icon=crest});
  const artIcons={"🔮":"<img class=\"crest\" src=\"img/amulet.png\" alt=\"\">","🗝️":"<i class=\"jewel key\"></i>","📜":"<i class=\"jewel scroll\"></i>","🔒":"<i class=\"jewel pad\"></i>"};save.badges.forEach(b=>{if(artIcons[b.icon])b.icon=artIcons[b.icon]});var myName = "";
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
  function cauldronSVG(level,o){
 return '<div class="ancient '+o.cls+'"><img src="img/ancient.png" alt="קדרה עתיקה עם שיקוי טורקיז"><i></i><i></i><i></i><i></i></div>';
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
  function screen(room) { stopReading(); queue=[];selectedGem=null;
    stage.innerHTML = ""; stage.scrollTop = 0;
    document.body.classList.toggle("room", !!room);
    if (room) { roombg.style.backgroundImage = "url(img/" + room + ".webp)"; roombg.classList.add("on"); } else roombg.classList.remove("on");
    var w = el("div", "wrap"); stage.appendChild(w); restart(w, "enter"); return w;
  }
  function charImg() { return "img/" + (isM() ? "boy" : "girl") + ".webp"; }


  /* ---------- art: crystal triangle + door of five keys ---------- */
  var CRY = [ { k: "me", he: "אני", icon: "💗", c: "#ff8fc0", x: 190, y: 150 }, { k: "other", he: "האחר", icon: "🤝", c: "#7fc8ff", x: 50, y: 150 }, { k: "ctx", he: "המצב", icon: "🧭", c: "#ffd36a", x: 120, y: 34 } ];
  function triSVG(side,o={}){
    const explore=o.explore,tag=explore||o.ritual?'button':'span';
    const stones=CRY.map((g,i)=>'<'+tag+' class="gem '+(side[i]?'on':'dim')+'" data-i="'+i+'" style="--shine:'+g.c+'" aria-label="'+g.he+(side[i]?', מואר':', כבוי')+'"><b>'+g.he+'</b></'+tag+'>').join('');
    return '<span class="relic '+(o.cls||'')+(explore?' explore':'')+'"><span class="disc '+(side.every(Boolean)?'lit':'')+'">'+stones+'</span>'+(explore?'<span class="reveal" aria-live="polite">לחצו על גביש כדי לגלות את השאלה שלו</span>':'')+'</span>';
  }
  stage.addEventListener('click',function(e){
    const label=e.target.closest(".mask-name");
    if(label){speak([["mask."+label.dataset.mask,label]]);return}
    const stone=e.target.closest('.explore .gem');
    if(!stone)return;
    const parent=stone.closest('.explore'),i=+stone.dataset.i;
    parent.querySelectorAll('.gem').forEach(b=>b.setAttribute('aria-pressed',String(b===stone)));
    parent.querySelector('.reveal').textContent=CRY[i].he+' · '+['מה קורה אצלי?','מה קורה אצלו או אצלה?','מה מתאים עכשיו?'][i];
    selectedGem='ui.'+(20+i);speak([selectedGem]);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)sparks(stone,9);
  });
  var FK = ["see", "say", "feel", "ask", "dare"];
  function doorSVG(lit, open, o={}) {
    const tag=o.interactive?'button':'span';
    const locks=FK.map((k,i)=>{
      const ready=lit.includes(k),label=G.FREEDOMS[k].he;
      return '<'+tag+' class="hole '+(ready?'ready':'')+'" data-k="'+k+'" aria-label="'+label+'" '+(o.interactive?'type="button" aria-pressed="false"':'')+'><i class="jewel pad"></i><i class="jewel key"></i>'+(o.interactive?'<b>'+label+'</b>':'')+'</'+tag+'>';
    }).join('');
    return '<div class="portal '+(o.cls||'')+(open?' opened':'')+(o.interactive?' turnable':'')+'" role="'+(o.interactive?'group':'img')+'" aria-label="דלת עם '+lit.length+' מתוך חמישה מפתחות"><div class="sunrise"></div><div class="wing west"></div><div class="wing east"></div>'+locks+'</div>';
  }
  function maskImg(st, cls) { var s = G.ST[st]; return '<img class="mask ' + (cls || "") + '" src="img/' + s.img + '.webp" alt="' + s.mask + '">'; }

  /* ---------- intro ---------- */
  function intro() {
    var w = screen();queue=["intro"]; storm();
    w.appendChild(el("p", "kicker", "MASKS OF THE STORM · חלק 2 מתוך 2"));
    w.appendChild(el("h1", "", "מסכות הסערה"));
    var ms = el("div", "mask-row"); ms.innerHTML = Object.keys(G.ST).map(function (k) { return maskImg(k, "float"); }).join(""); w.appendChild(ms);
    w.appendChild(el("p", "lead", "בלחץ, כולנו עוטים לפעמים מסכה. משחק קוסמים על <b>4 עמדות התקשורת</b> של וירג׳יניה סאטיר, על <b>הקול התואם</b> ועל <b>חמש החירויות</b>."));
    var ch = el("div", "chips"); [crest+" 4 מסכות", artIcons["🔮"]+" 3 גבישים", artIcons["🗝️"]+" 5 מפתחות", "🤫 יש סוד"].forEach(function (t) { ch.appendChild(el("span", "chip", t)); }); w.appendChild(ch);
    if (save.setup) action("ממשיכים במגדל ▶", map, { alt: ["↺ מהתחלה", function () { var g = save.g, c = save.color; save = fresh(); save.g = g; save.color = c; persist(); streak = 0; hud(); story(0); }] });
    else action("להיכנס לסערה 🌪️", function () { story(0); });
  }
  function story(i) {
    var w = screen();queue=[...(i===0?["ember"]:[]),"story."+i];
    var say = el("div", "say"); say.innerHTML = '<img src="img/ember.webp" alt="">' + "<span>" + (i === 0 ? "זה שוב <b>אמבר</b>, עוף החול. הפעם צריך אותך מחוץ לקדרה." : "אמבר מספר:") + "</span>";
    w.appendChild(say);
    var art = el("div", "story-art");
    if (i === 0) art.innerHTML = cauldronSVG(0.85, { cls: "big", label: "הקדרה מחלק 1" });
    else if (i === 1) art.innerHTML = '<div class="mask-row">' + Object.keys(G.ST).map(function (k) { return maskImg(k, "float"); }).join("") + "</div>";
    else if (i === 2) art.innerHTML = triSVG([1, 1, 1], { cls: "big", explore:true });
    else art.innerHTML = doorSVG([], false, { cls: "big" });
    w.appendChild(art);
    w.appendChild(el("p", "story", G.story[i]));
    w.appendChild(el("div", "dots", G.story.map(function (_, k) { return '<i class="' + (k <= i ? "on" : "") + '"></i>'; }).join("")));
    SFX.swish(i);
    action(i < G.story.length - 1 ? "הבא ←" : (save.g ? "למגדל ←" : "לבחירת דמות ←"), function () { if (i < G.story.length - 1) story(i + 1); else if (save.g) { save.setup = true; persist(); map(); } else setup(); }, i ? { alt: ["→", function () { story(i - 1); }] } : {});
  }
  function setup() {
    var w = screen();queue=["setup"];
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
    var w = screen();queue=[doneCount()===N?"map.done":"map","stances","congruent","free"]; storm();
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
    var tb = el("button", "spot top" + (all ? " next" : " locked"), '<span class="ring">' + (all ? artIcons["📜"] : artIcons["🔒"]) + '</span><span class="nm">הלחש התואם שלי</span>');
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
    if (save.badges.length) { var bl = el("div", "badges"); save.badges.forEach(function (b) { bl.appendChild(el("span", "bdg", b.icon + " " + personalize(b.name))); }); w.appendChild(bl); }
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
      case "triangle": return '<div class="memory">'+cauldronSVG(1,{cls:"small"})+triSVG([1,1,1])+"</div>";
      case "stances": return '<div class="mask-grid">' + Object.keys(G.ST).map(function (k) { var s = G.ST[k]; return "<div>" + maskImg(k) + '<button class="mask-name" data-mask="'+k+'" aria-label="הקראת '+s.mask+'">'+s.mask+'<br><span>'+s.he+' ◀</span></button>' + triSVG(s.side, { cls: "micro" }) + "</div>"; }).join("") + "</div>";
      case "congruent": return triSVG([1, 1, 1], { cls: "glow", explore:true });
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
    var s = S[run.si], c = personalize(run.list[run.i]);
    var w = screen(s.room);
    prefix=s.id+"."+(run.bonus?"bonus":"cards")+"."+run.i+"."; var top = el("div", "prog");
    top.innerHTML = '<span>' + (run.bonus ? "✨ לחש מתקדם · " : s.icon + " ") + s.title + '</span><span class="bar"><i style="width:' + Math.round(run.i / run.list.length * 100) + '%"></i></span><span>' + (run.i + 1) + "/" + run.list.length + "</span>";
    w.appendChild(top);
    var box = el("div", "card " + c.t); w.appendChild(box);
    if (c.t === "learn") {queue=[prefix+"learn"];
      box.innerHTML = artFor(c.art) + "<h2>" + c.title + "</h2>" + (c.en ? '<p class="en">' + c.en + "</p>" : "") + '<p class="body">' + c.body + "</p>";
      action(run.i === run.list.length - 1 ? "סיום ←" : "הבנתי ←", next);
      return;
    }
    var ta = topArt(); if (ta) { var tw = el("div", "top-art", ta); w.insertBefore(tw, box); }
    if (c.t === "stance") {
      box.innerHTML = '<p class="who-line">' + c.who + '</p><div class="bubble" id="bubble">' + c.line + '</div><p class="q">איזו מסכה מדברת כאן?</p>';
      var grid = el("div", "opts masks");
      shuffle(Object.keys(G.ST)).forEach(function (k) { var st = G.ST[k], b = el("button", "opt mask-opt", maskImg(k) + "<span><b>" + st.mask + "</b><small>" + st.he + "</small></span>"); b.type = "button"; b.dataset.k = k; b.dataset.voice="mask."+k;
        b.onclick = function () { answer(b, k === c.ans, c.why, grid); }; grid.appendChild(b); });
      box.appendChild(grid);
    } else if (c.t === "sort") {
      box.innerHTML = '<p class="q">' + c.q + '</p><div class="bottle vellum" id="bottle">' + c.item + "</div>";
      var row = el("div", "opts two");
      shuffle(c.set).forEach(function (o) { var b = el("button", "opt", o[1]); b.type = "button"; b.dataset.k = o[0]; b.dataset.voice="sort."+o[0]+"."+prefix; b.onclick = function () { answer(b, o[0] === c.ans, c.why, row); }; row.appendChild(b); });
      box.appendChild(row);
    } else {
      box.innerHTML = '<div class="q">' + c.q.replace(/([.״]) (?=(?:מה |איזה |איזו ))/, '$1</div><div class="q focus">') + "</div>";
      var colm = el("div", "opts");
      shuffle(c.opts).forEach(function (o) { var b = el("button", "opt", o.x); b.type = "button"; b.dataset.voice=prefix+"option"+c.opts.indexOf(o); if (o.ok) b.dataset.ok = "1"; if (o.st) b.dataset.st = o.st; b.onclick = function () { answer(b, !!o.ok, c.exp, colm); }; colm.appendChild(b); });
      box.appendChild(colm);
    }
    decorate(box);
    queue=(c.who?[prefix+"who",prefix+"line","mask.question"]:c.item?[prefix+"q",prefix+"item"]:[...(c.q.includes("איזה מפתח זה")?[prefix+"quote"]:[]),prefix+"q"]).concat(options(box)); action("בחרו תשובה", null, { disabled: true,alt:["דילוג",next] });
  }
  function answer(btn, ok, why, group) {
    var c = run.list[run.i], s = S[run.si];
    var old=group.parentNode.querySelector(".hint");
    if(old)old.remove();
    if(!ok && !group.dataset.retry){
      group.dataset.retry="1"; streak=0; hud(); SFX.soft();
      var hint=el("div","fb hint",["מה קורה במשפט? ויתור על הרצון שלי, האשמה, דיבור רק בעובדות או מעבר לנושא אחר?","בדקו אם יש מקום גם למה שאני מרגיש או מרגישה, גם לצד השני וגם למה שקרה.","מה הפעולה כאן? לשים לב, להרגיש, לומר, לבקש או להעז? זכרו שגם לאחרים יש גבולות."][run.si]);
      queue=[["hint."+run.si,hint]];group.before(hint); hint.scrollIntoView({block:"nearest"}); hint.tabIndex=-1; hint.focus();
      action("נסו שוב",null,{disabled:true,alt:["דילוג",next]}); return;
    }
    Array.prototype.forEach.call(group.querySelectorAll(".opt"), function (b) { b.disabled = true; });
    var rightBtn = Array.prototype.filter.call(group.querySelectorAll(".opt"), function (b) { return b.dataset.ok === "1" || (c.ans && b.dataset.k === c.ans); })[0];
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
    Array.prototype.forEach.call(group.querySelectorAll(".opt"), function (b) { if (b !== btn && b !== rightBtn) b.classList.add("gone"); });
    group.parentNode.appendChild(fb);queue=[...(ok?[]:["ui.0",rightBtn?.dataset.voice]),[prefix+"why",fb],...(c.t==="stance"?["detail."+c.ans]:[])];
    setTimeout(function () { fb.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 200);
    persist(); hud(ok ? "hudStars" : null);
    var last = run.i === run.list.length - 1;
    action(last ? (run.bonus || save.done[run.si] ? "סיום ✨" : RIT[s.id][0]) : "הבא ←", next);
  }
  function next() { run.i++; if (run.i >= run.list.length) { if (run.bonus || save.done[run.si]) stationDone(); else RIT[S[run.si].id][1](); } else card(); }

  /* ---------- rituals (a new hand-move for each room) ---------- */
  var RIT = {
    stances: ["להסיר את המסכות "+crest, ritualMasks],
    congruent: ["להדליק את הגבישים "+artIcons["🔮"], ritualCrystals],
    free: ["לסובב את המפתחות "+artIcons["🗝️"], ritualDoor]
  };
  function ritualMasks() {
    var w = screen("room1");queue=["ui.18"];
    w.appendChild(el("h2", "", "מה יש מתחת למסכות?"));
    var stack = el("div", "unmask"); stack.innerHTML = '<img class="me" src="img/' + (isM() ? "boy" : "girl") + '.webp" alt="">';
    var keys = Object.keys(G.ST), left = keys.length;
    keys.forEach(function (k, i) {
      var m = el("button", "mask-btn", maskImg(k)); m.type = "button"; m.style.setProperty("--i", i); m.setAttribute("aria-label", "להסיר את " + G.ST[k].mask);
      var y0 = null;
      function off() { if (m.classList.contains("off")) return; m.classList.add("off"); sparks(m, 20); SFX.swish(i); left--;queue=[left?"ui."+(39+left):"reveal"]; hint.innerHTML = left ? "עוד " + left + "…" : "<b>מתחת לכל המסכות: " + gw("אתה", "את") + ". עם כל מה שקורה אצלך, ועם מקום גם לאחר.</b>"; if (!left) done(); }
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
    var w = screen("room2");queue=["ui.19","ui.20"];
    w.appendChild(el("h2", "", "להדליק את הגבישים"));
    var steps = [{ i: 0, t: "💗 <b>אני</b>: מה קורה אצלי?" }, { i: 1, t: "🤝 <b>האחר</b>: מה קורה אצלו או אצלה?" }, { i: 2, t: "🧭 <b>המצב</b>: מה מתאים עכשיו?" }];
    var side = [0, 0, 0], k = 0;
    var box = el("div", "tri-box", triSVG(side, { cls: "big", ritual:true })); w.appendChild(box);
    var hint = el("p", "lead", "הקישו על הגבישים לפי הסדר: " + steps[0].t); w.appendChild(hint);
    function bind() { Array.prototype.forEach.call(box.querySelectorAll(".gem"), function (g) { g.style.cursor = "pointer"; g.addEventListener("click", function () { tap(+g.dataset.i); }); }); }
    function tap(i) {
      if (k >= 3) return;
      if (i !== steps[k].i) { SFX.soft(); toast("עכשיו: " + strip(steps[k].t)); return; }
      side[i] = 1; k++;queue=["ui."+(20+k)]; box.innerHTML = triSVG(side, { cls: "big", ritual:true }); bind(); if(k<3)box.querySelectorAll(".gem")[k].focus({preventScroll:true}); SFX.star(k - 1); sparks(box.querySelector('.gem[data-i="' + i + '"]'), 18);
      if (k < 3) hint.innerHTML = steps[k].t;
      else { hint.innerHTML = "<b>שלושת הגבישים מאירים: זה הקול התואם ✨</b>"; save.done[run.si] = true; persist(); storm(); SFX.brew(); shower(true); hud("hudIng"); action("המשך ←", stationDone); }
    }
    bind();
    action(artIcons["🔮"]+" להדליק את הגביש הבא", function () { tap(steps[Math.min(k, 2)].i); }, { cls: "magic" });
  }
  function ritualDoor() {
    var w = screen("room3");queue=["ui.24"];
    w.appendChild(el("h2", "", "לסובב את חמשת המפתחות"));
    FK.forEach(function (k) { if (save.keys.indexOf(k) < 0) save.keys.push(k); });
    var turned = [], box = el("div", "door-box", doorSVG(FK, false, { cls: "big", interactive:true })); w.appendChild(box);
    var hint = el("p", "lead", "הקישו על כל מנעול כדי לסובב את המפתח"); w.appendChild(hint);
    function bind() { Array.prototype.forEach.call(box.querySelectorAll(".hole"), function (h) { h.style.cursor = "pointer"; h.addEventListener("click", function () { turn(h.dataset.k, h); }); }); }
    function turn(k, h) {
      if (turned.indexOf(k) >= 0) return; turned.push(k);queue=["ui."+(58+FK.indexOf(k))]; h.classList.add("turned");h.setAttribute("aria-pressed","true"); SFX.star(turned.length % 3); sparks(h, 14);
      hint.innerHTML = '<i class="jewel unlocked"></i> <b>' + G.FREEDOMS[k].he + "</b>" + (turned.length < 5 ? " · עוד " + (5 - turned.length) : "");
      if (turned.length === 5) { $("duet").disabled=true; setTimeout(function () { $("duet").disabled=false;if(!box.isConnected)return; const gate=box.querySelector(".portal");gate.classList.add("opened");gate.setAttribute("aria-label","הדלת נפתחה למגדל באור הזריחה");gate.querySelectorAll("button").forEach(b=>b.disabled=true); save.done[run.si] = true; persist(); storm(); SFX.brew(); shower(true); hud("hudIng"); queue=["ui.25"];hint.innerHTML = "<b>הדלת נפתחה, והסערה נרגעת</b>"; action("המשך ←", stationDone); }, 650); }
    }
    bind();
    action(artIcons["🗝️"]+" לסובב מפתח", function () { var k = FK.filter(function (x) { return turned.indexOf(x) < 0; })[0]; if (k) turn(k, box.querySelector('.hole[data-k="' + k + '"]')); }, { cls: "magic" });
  }

  /* ---------- station done ---------- */
  function stationDone() {
    var si = run.si, s = S[si], bonus = run.bonus, stars = bonus ? run.right * 2 : run.right;
    if (bonus) { save.bonus[si] = true; save.stars[si] += stars; addBadge(s.bonusBadge); }
    else { save.stars[si] = Math.max(save.stars[si], stars); save.done[si] = true; addBadge(s.badge); }
    persist(); hud("hudStars"); storm();
    var b = bonus ? s.bonusBadge : s.badge, w = screen(s.room);queue=[bonus?s.id+".bonusBadge":si===0?"badge":s.id+".badge",...(!bonus?["ui.26"]:[]),...(!bonus&&!save.bonus[si]?["ui.27"]:[])];
    if(si===0){
      const prize=el("div","mask-prize",'<img class="prize-star" src="img/amulet.png" alt="">'+Object.keys(G.ST).map(k=>maskImg(k)).join(''));
      w.appendChild(prize);
    }else w.appendChild(el("div","badge-big treasure",s.reward.icon));
    w.appendChild(el("h2", "", "תג חדש: " + personalize(b.name)));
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
    var w = screen();queue=["ui.31","ui.32","spell.sit","spell.me","spell.other","spell.say","ui.33"]; storm();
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
    var w = screen();queue=["ui.31","ui.35"]; var sp = save.spell;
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
    var w = screen();queue=["cert","ui.38"];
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
    var o = el("div", "other"); o.innerHTML = "<p>" + G.other.line + "</p>"; var a = el("a", "btn magic", G.other.label); a.href = new URL(G.other.url,"https://hagitcbt.co.il/games/satir-stances/").href; o.appendChild(a); w.appendChild(o);
    if (!cert.cheered) { cert.cheered = true; SFX.fanfare(); setTimeout(function () { shower(true); }, 300); }
    action("🏰 למגדל", map, { alt: ["📜 הלחש", spellView] });
  }

  /* ---------- misc ---------- */
  var toastT = null;
  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 1800); }
  function soundBtn() { $("soundBtn").textContent = soundOn ? "🔊" : "🔇"; $("soundBtn").setAttribute("aria-label", soundOn ? "השתקה" : "הפעלת צליל"); }
  $("soundBtn").onclick = function () { soundOn = !soundOn; try { localStorage.setItem(STORE + "-sound", soundOn ? "on" : "off"); } catch (e) {} soundBtn(); if (soundOn) SFX.tap(); };
  $("brandBtn").onclick = function () { SFX.tap(); if (save.setup) map(); else intro(); };
function personalize(obj){
 return JSON.parse(JSON.stringify(obj).replace(/([א-ת]+)\/([א-ת]+)/g,(_,w,end)=>isM()?(w==="ואת"?"ואתה":w):w==="ואת"?w:w==="מבטא"?"מבטאת":w.replace(/ן$/,"נ").replace(/ף$/,"פ").replace(/ך$/,"כ").replace(/ם$/,"מ")+end));
}
let slow=false,active=null,queue=[],prefix='',selectedGem=null;
const player=new Audio();
function stopReading(){
 active=null;player.pause();player.onended=player.onerror=null;
 $("read").textContent="◀ הקראה";
 document.querySelectorAll('.reading').forEach(n=>n.classList.remove('reading'));
}
function speak(ids){
 stopReading();
 const token=active={};
 const pending=ids.filter(Boolean).map(x=>typeof x==='string'?[x,null]:x);
 let missed=false;
 function advance(){
  if(active!==token)return;
  document.querySelectorAll('.reading').forEach(n=>n.classList.remove('reading'));
  if(!pending.length){stopReading();if(missed)toast('חלק מההקלטה עדיין חסר');return}
  const [id,node]=pending.shift();
  const src=recordings[id]||recordings[id+(isM()?'.m':'.f')];
  if(!src){missed=true;return advance()}
  if(node){node.classList.add('reading');node.scrollIntoView({block:'nearest'})}
  $("read").textContent="■ עצירה";
  player.onended=advance;player.onerror=()=>{if(active===token){stopReading();toast('לא ניתן לנגן את ההקלטה')}};
  player.src=src;player.playbackRate=slow?.82:1;
  player.play().catch(()=>{if(active===token){stopReading();toast('יש ללחוץ שוב להקראה')}});
 }
 advance();
}
$("read").onclick=()=>active?stopReading():speak(selectedGem?[selectedGem]:queue);
$("slow").onclick=()=>{slow=!slow;$("slow").setAttribute("aria-pressed",slow);player.playbackRate=slow?.82:1};
document.addEventListener("click",e=>{if(!e.target.closest("#read,.hear,#slow"))stopReading()},true);
window.addEventListener("pagehide",stopReading);
function options(box){return [...box.querySelectorAll('.opt')].map(b=>[b.dataset.voice,b])}
function decorate(box){
 box.querySelectorAll(".opt").forEach((b,i)=>{
  const wrap=el("div","pair"),hear=el("button","hear","🔉");
  hear.setAttribute("aria-label","הקראת אפשרות "+(i+1));hear.onclick=()=>speak([[b.dataset.voice,b]]);
  b.replaceWith(wrap);wrap.append(b,hear);
 });
}
function duet(back){
 const w=screen("room2");
 const box=el("div","card demo",'<h2>שתי דקות לפני ההגשה</h2><p>קבעתם להכין מצגת יחד. נשאר עוד שקף אחד.</p><div class="actors"><img alt="הדמות שלי" src="'+charImg()+'"><img alt="הצד השני" src="img/'+(isM()?'girl':'boy')+'.webp"></div><div class="reply">״אני חייב'+(isM()?'ת':'')+' ללכת. אפשר להשאיר לך את השקף האחרון?״</div><p class="q">מה נגיד עכשיו?</p><div class="opts"></div>');
 w.append(box);
 const choices=[
 ["בסדר, הכול עליי, גם אם אפסיד את האוטובוס.","תודה! חשבתי שזה מסתדר לך.","placater","מה הצד השני עדיין לא יודע על הנסיעה שלך?"],
 ["תמיד הכול נופל עליי בגללך!","תמיד? אתמול הכנתי חצי מהמצגת.","blamer","השיחה עברה לוויכוח על העבר. מה צריך לפתור עכשיו?"],
 ["גם לי יש אוטובוס. אפשר לחלק את השקף בינינו?","כן, אשלח את התמונה בדרך. נשאר רק להוסיף כותרת.",null,"שניכם צריכים לצאת. הבקשה פתחה אפשרות לחלוקה אחרת."]];
 const other=isM()?".f":".m";choices.forEach(([line,response,k,note],i)=>{
 const b=el("button","opt",line);b.dataset.voice="demo."+i+".say";box.querySelector(".opts").append(b);
 b.onclick=()=>{
 box.querySelector(".opts").remove();box.querySelector(".q").remove();
 box.append(el("div","mine",line),el("div","reply answerLine","תגובה אפשרית<br>״"+response+"״"),el("p","insight",(k?maskImg(k,"tiny"):triSVG([1,1,1],{cls:"mini"}))+"<br>"+note));
 queue=[b.dataset.voice,"demo.possible","demo."+i+".reply"+other,"demo."+i+".why"];box.classList.add("spoken");box.lastChild.scrollIntoView({block:"nearest"});
 action("לנסות ניסוח אחר",()=>duet(back),{alt:["חזרה למשחק",back]});
 };
 });decorate(box);queue=["demo","demo.request"+other,"demo.q",...options(box)];action("חזרה למשחק",back);
}
$("duet").onclick=()=>{
 const before=[queue,selectedGem];const children=Array.from(stage.childNodes),pos=stage.scrollTop,room=document.body.classList.contains("room"),bg=roombg.style.backgroundImage;
 const buttons=[$("go"),$("go2")].map(b=>[b,b.innerHTML,b.onclick,b.disabled,b.hidden,b.className]);
 $("duet").disabled=true;
 duet(()=>{[queue,selectedGem]=before;stage.replaceChildren(...children);stage.scrollTop=pos;document.body.classList.toggle("room",room);roombg.style.backgroundImage=bg;roombg.classList.toggle("on",room);
 buttons.forEach(([b,html,fn,d,h,c])=>Object.assign(b,{innerHTML:html,onclick:fn,disabled:d,hidden:h,className:c}));$("duet").disabled=false;});
};
const secretRead=el("button","btn ghost","הקראת הסוד");
$("secretClose").before(secretRead);
secretRead.onclick=()=>speak(['ui.30']);
document.addEventListener("keydown",e=>{if(e.key==="Escape")stopReading()});



  applyColor(); soundBtn(); hud(); storm();
  window.__game = { map: map, play: play, ritualMasks: ritualMasks, ritualCrystals: ritualCrystals, ritualDoor: ritualDoor, spellBuild: spellBuild, cert: cert, save: function () { return save; }, run: function (r) { run = r; } };
  intro();
})();
