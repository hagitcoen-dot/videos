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
  function cauldronSVG(level,o={}){
    const pct=Math.max(0,Math.min(100,Math.round(level*100)));
    return '<div class="cauldron vessel '+(o.cls||'')+'" style="--fill:'+pct+'%;--level:'+(pct/100)+'" data-level="'+pct+'" role="img" aria-label="קדרה שלמה, מפלס השיקוי '+pct+' אחוז"><img src="img/ancient.png" alt=""><span class="glass"><i></i></span><span class="liquid"><i class="swirl"></i></span><span class="gauge"><i></i></span><i class="spark"></i><i class="spark later"></i>'+(o.name?'<b class="etch">'+esc(o.name)+'</b>':'')+'</div>';
  }
  function demonstrate(w){
    const demo=el("div","trial",'<p>אותה טעות במבחן. מה משתנה כשמחליפים משפט?</p><div><button>״אני גרוע בזה״</button><button>״טעיתי. אפשר ללמוד מזה״</button></div><strong aria-live="polite">נסו את שני המשפטים והביטו בשיקוי</strong>');
    demo.querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{
      const pot=w.querySelector('.vessel');pot.style.setProperty('--fill',i?'91%':'18%');pot.style.setProperty('--level',i?'.91':'.18');pot.dataset.level=i?'91':'18';pot.setAttribute('aria-label',i?'קדרה שלמה, מפלס גבוה':'קדרה שלמה, מפלס נמוך');
      demo.querySelector('strong').textContent=i?'השיקוי יכול לעלות. הקדרה נשארת שלמה.':'השיקוי יכול לרדת. הקדרה נשארת שלמה.';
      demo.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',t===b));SFX.bubble();
    });w.appendChild(demo);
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
    halt();stage.innerHTML = ""; stage.scrollTop = 0;
    document.body.classList.toggle("room", !!room);
    if (room) { roombg.style.backgroundImage = "url(img/" + room + ".webp)"; roombg.classList.add("on"); } else roombg.classList.remove("on");
    var w = el("div", "wrap"); stage.appendChild(w); restart(w, "enter"); return w;
  }
  function charImg() { return "img/" + (isM() ? "boy" : "girl") + ".webp"; }

  /* ---------- intro ---------- */
  function intro() { queue=["intro"];
    var w = screen();
    w.appendChild(el("p", "kicker", "MY CAULDRON · חלק 1 מתוך 2"));
    w.appendChild(el("h1", "", "הקדרה שלי"));
    w.innerHTML+=cauldronSVG(.35,{cls:"big"});
    w.appendChild(el("p", "lead", "משחק קוסמים על <b>ערך עצמי</b>, בהשראת וירג׳יניה סאטיר. מבשלים שיקוי, אוספים מרכיבים, ומגלים מה ממלא ומה מרוקן."));
    var ch = el("div", "chips"); ["🏰 3 חדרים במגדל", "🌀 מערבבים את הקדרה", "⭐ כוכבים ותגים", "🤫 יש סוד"].forEach(function (t) { ch.appendChild(el("span", "chip", t)); }); w.appendChild(ch);
    action("בחירת חדר ורמה",map,{alt:["הסיפור והדמות",()=>story(0)]});
  }
  function story(i) {
    var w = screen();
    narrate('story'+i);
    var say = el("div", "say"); say.innerHTML = '<img src="img/ember.webp" alt="">' + "<span>" + (i === 0 ? "אני <b>אמבר</b>, עוף החול שמחמם את הקדרה. בואו נתחיל." : "אמבר מספר:") + "</span>";
    w.appendChild(say);
    w.innerHTML += cauldronSVG(i < 2 ? 0.55 : (i === 2 ? 0.25 : 0.85), { cls: "big", label: "קדרה" });
    if(i===2)demonstrate(w);
    var p = el("p", "story", G.story[i]); w.appendChild(p);
    w.appendChild(el("div", "dots", G.story.map(function (_, k) { return '<i class="' + (k <= i ? "on" : "") + '"></i>'; }).join("")));
    SFX.bubble();
    action(i < G.story.length - 1 ? "הבא ←" : "בחירת דמות ←", function () { if (i < G.story.length - 1) story(i + 1); else setup(); }, i ? { alt: ["→", function () { story(i - 1); }] } : {});
  }
  function setup() {
    var w = screen();
    narrate('setup');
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
    narrate('map');
    var nx = nextStation();save.setup=true;persist();
    w.appendChild(el("h2", "", "מגדל הקוסמים"));
    const menu=el('div','rooms');
    S.forEach((s,i)=>{
      const b=el('button','room-link','<b>'+s.title+'</b>');
      for(const m of ['normal','champ']){
        const p=save.paths?.[stateKey(i,m)];
        const progress=p?(p.finished?'הושלם ✓':p.answered+' / '+listOf(i,m).filter(c=>c.t!=='learn').length):'פתוח';
        b.appendChild(el('span','',labelMode[m]+' · '+progress));
      }
      b.onclick=()=>room(i);menu.appendChild(b);
    });w.appendChild(menu);
    var t = el("div", "tower"); t.innerHTML = '<img class="bg" src="img/map.webp" alt="מגדל קוסמים בלילה עם שלושה חלונות מוארים"><div class="veil"></div>';
    S.forEach(function (s, i) {
      var b = el("button", "spot" + (save.done[i] ? " done" : "") + (i === nx ? " next" : ""), '<span class="ring">' + (save.done[i] ? s.ingredient.icon : s.icon) + '</span><span class="nm">' + s.title + (save.done[i] ? " ✔" : "") + "</span>");
      b.type = "button"; b.style.left = SPOTS[i].x + "%"; b.style.top = SPOTS[i].y + "%"; b.style.transform = "translate(-50%,-50%)";
      b.onclick = function () { SFX.bubble(); room(i); };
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
    if (all) action(save.brewed ? "לשיקוי שלי 🧪" : "לפסגה: לבשל את השיקוי הגדול 🧪", finale,{alt:["שינוי דמות",setup]});
    else action("לחדר: " + S[nx].icon + " " + S[nx].title + " ←", function () { SFX.bubble(); room(nx); },{alt:["שינוי דמות",setup]});
    hud();
  }

  /* ---------- play ---------- */
  var run = null;
  const labelMode={normal:'רגיל',champ:'אלוף',bonus:'לחש מתקדם'};
  function stateKey(si,mode){return S[si].id+'-'+mode}
  function room(si){
    const w=screen('room'+(si+1)),s=S[si];
    narrate('room'+si, save.done[si]||save.bonus[si]?'bonus':null);
    w.appendChild(el('h2','',s.title));
    w.innerHTML+=cauldronSVG(.6,{cls:'mini',name:myName});
    w.appendChild(el('p','lead','בחרו רמה. אפשר לחזור לכאן בכל מפגש.'));
    if(si===2)balanceHelp(w);
    for(const mode of ['normal','champ','bonus']){
      if(mode==='bonus'&&!save.done[si]&&!save.bonus[si])continue;
      const prev=save.paths?.[stateKey(si,mode)],n=listOf(si,mode).filter(x=>x.t!=='learn').length;
      const status=prev?(prev.finished?'הושלם · '+prev.right+' מתוך '+n+' כוכבים · לשחק שוב':prev.i>=listOf(si,mode).length?'להמשך הערבוב':'להמשיך · נענו '+prev.answered+' מתוך '+n):n+' שאלות';
      const b=el('button','path '+mode,'<b>'+labelMode[mode]+'</b><span>'+status+'</span><small>'+(mode==='champ'?'שתי תשובות סבירות. מה ההבדל ביניהן?':mode==='normal'?'היכרות, דוגמאות ותרגול':'שאלות בונוס עם כוכבים כפולים')+'</small>');
      b.onclick=()=>play(si,mode==='bonus',mode==='champ');w.appendChild(b);
    }
    w.appendChild(el('p','label','ההתקדמות נשמרת בדפדפן הזה אחרי כל תשובה.'));
    action('חזרה לכל החדרים',map);
  }
  function listOf(si,mode){return mode==='champ'?CHAMPION[si]:mode==='bonus'?S[si].bonus:S[si].cards}
  function checkpoint(index,finished=false){
    save.paths=save.paths||{};
    const old=save.paths[run.key];
    save.paths[run.key]={i:index,right:run.right,answered:run.answered,finished,best:Math.max(old?.best||0,run.right)};
    persist();
  }
  function play(si,bonus,champ=false){
    if(!save.setup){save.setup=true;persist()}
    const mode=champ?'champ':bonus?'bonus':'normal',key=stateKey(si,mode),list=listOf(si,mode),prev=save.paths?.[key],p=prev&&!prev.finished?prev:{};
    run={si,mode,key,champ,bonus,list,i:p.i||0,right:p.right||0,answered:p.answered||0,qs:list.filter(c=>c.t!=='learn').length};
    streak=0;hud();
    if(run.i>=list.length){if(run.bonus||save.done[si])stationDone();else stir(si,false)}else card();
  }
  function brewLevel(){
    const questions=run.list.filter(c=>c.t!=='learn');
    const lastEffect=questions.reduce((n,c,i)=>['fill','drain'].includes(c.ans)?i+1:n,0);
    if(!lastEffect)return .14+.86*run.answered/run.qs;
    let level=.55;
    for(const c of questions.slice(0,Math.min(run.answered,lastEffect))){
      if(c.ans==='fill')level+=.2;
      if(c.ans==='drain')level-=.2;
    }
    if(run.answered<=lastEffect)return level;
    return level+(1-level)*(run.answered-lastEffect)/(run.qs-lastEffect);
  }
  function progressPot(){
    return cauldronSVG(brewLevel(),{cls:'mini'})+'<span>שאלות שנענו <b>'+run.answered+' מתוך '+run.qs+'</b><small>כל תשובה מקדמת בתרגול</small></span>';
  }
  function updatePot(mini,effect){
    const pot=mini.querySelector('.vessel'),n=Math.round(brewLevel()*100);
    pot.dataset.level=n;
    pot.style.setProperty('--fill',n+'%');
    pot.style.setProperty('--level',n/100);
    pot.setAttribute('aria-label','קדרה שלמה, מפלס השיקוי '+n+' אחוז');
    mini.querySelector('span>b').textContent=run.answered+' מתוך '+run.qs;
    mini.querySelector('small').textContent=effect==='drain'?'↓ המשפט מרוקן את השיקוי':effect==='fill'?'↑ המשפט ממלא את השיקוי':'כל תשובה מקדמת בתרגול';
    if(effect!=='drain')pot.classList.add('boil');
  }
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
  function wording(t){return t.replace(/את\/ה/g,gw('אתה','את')).replace(/צריך\/ה/g,gw('צריך','צריכה')).replace(/\/([הת])/g,gw('','$1'))}
  function avatarText(t){return isM()?t:t.replace('כזה טיפש','כזאת טיפשה').replace('נראית שקט היום','את נראית שקטה היום').replace('להיות שוויצר','להיות שוויצרית').replace('שים לב','שימי לב').replace('איזה לוזר','איזו לוזרית').replace('בוא נבנה','בואי נבנה')}
  function balanceLesson(){
    const lesson=el('section','balanceLesson');
    lesson.append(el('h2','','מה קרה לי, ומה זה אומר עליי?'),
      el('p','','ציון מספר איך הלך לי במבחן. <b>הוא לא מודד כמה אני שווה כאדם.</b> אפשר לרצות ציון גבוה, ואפילו להתאכזב מאוד מציון נמוך, ועדיין לזכור שיש לי ערך.'));
    const a=el('div','balancePart','<b>מה חשוב לי?</b><q>חשוב לי להצליח.</q><p>זו מטרה שלי. גם אם לא אצליח הפעם, הערך שלי נשאר אותו דבר.</p>');
    const b=el('div','balancePart','<b>מתי ההצלחה הופכת למבחן של הערך שלי?</b><q>רק אם אצליח אהיה שווה משהו.</q><p>כאן הפכתי את ההצלחה למבחן של הערך שלי.</p>');
    const play=el('button','hear','🔊');play.type='button';play.setAttribute('aria-label','האזנה להסבר');play.onclick=()=>listen(['plainIntro','plainHint']);a.prepend(play);
    lesson.append(a,b,el('p','balanceTip','<b>בתרגול חפשו את ההבדל בין מה שחשוב לי לבין מה שקובע בעיניי כמה אני שווה.</b>'));
    return lesson;
  }
  function balanceHelp(parent){
    const help=el('details','balanceHelp'),label=el('summary','','איך מבחינים בין שתי המחשבות?');
    help.append(label,balanceLesson());parent.append(help);
    help.ontoggle=()=>{halt();if(help.open)label.scrollIntoView({block:'nearest'})};
  }

  function card() {
    var s = S[run.si], c = run.list[run.i];
    var w = screen("room" + (run.si + 1));
    if(run.si===2&&c.t==='sort')narrate(prefix()+'item',prefix());else narrate(prefix(),c.item?prefix()+'item':null);
    var top = el("div", "prog");
    top.innerHTML = '<span>' + (run.champ ? "אלוף · " : run.bonus ? "✨ לחש מתקדם · " : s.icon + " ") + s.title + '</span><span class="bar"><i style="width:' + Math.round(run.i / run.list.length * 100) + '%"></i></span><span>' + (run.i + 1) + "/" + run.list.length + "</span>";
    w.appendChild(top);
    var box = el("div", "card " + c.t); w.appendChild(box);
    if (c.t === "learn") {
      if(c.art==='likes'){box.append(balanceLesson());narrate('plainIntro','plainHint');action('הבנתי, לתרגול ←',next);return}
      box.innerHTML = artFor(c.art) + "<h2>" + c.title + "</h2>" + (c.en ? '<p class="en">' + c.en + "</p>" : "") + '<p class="body">' + wording(c.body) + "</p>";
      action(run.i === run.list.length - 1 ? "סיום ←" : "הבנתי ←", next);
      return;
    }
    var mini=el("div","mini-wrap answering",progressPot());
    if (c.t === "sort") {
      box.innerHTML = '<p class="q">' + wording(c.q) + '</p><div class="bottle' + (s.id === "me" ? " vellum" : "") + '" id="bottle">' + avatarText(wording(c.item)) + "</div>";
      if(run.si===2)box.append(box.querySelector(".q"));
      var row = el("div", c.set.length === 2 ? "opts two" : "opts");
      shuffle(c.set).forEach(function (o) { var b = el("button", "opt", wording(o[1])); b.type = "button"; b.dataset.k = o[0];
        if(run.si===2 && ['free','cond'].includes(o[0])){
          b.classList.add('balanceChoice');
          b.textContent=o[1];
        } b.onclick = function () { answer(b, o[0] === c.ans, c.why, row, o[0]); }; option(row,b,prefix()+'s'+o[0]); });
      box.appendChild(row);
    } else {
      box.innerHTML = c.scene ? '<p class="situation">'+c.scene+'</p><p class="q">'+c.q+'</p>' : s.id === "me" ? '<div class="bottle vellum">' + wording(c.q) + "</div>" : '<p class="q">' + wording(c.q) + "</p>";
      var colm = el("div", "opts");
      shuffle(c.opts).forEach(function (o) { var b = el("button", "opt", wording(o.x)); b.type = "button"; if (o.ok) b.dataset.ok = "1"; b.onclick = function () { answer(b, !!o.ok, c.exp, colm, null); }; option(colm,b,prefix()+'o'+c.opts.indexOf(o)); });
      box.appendChild(colm);
    }
    w.insertBefore(mini,box);
    if(run.si===2)balanceHelp(box);
    action("בחרו תשובה", null, { disabled: true,alt:["לחדרים",map] });
  }
  var MOVE = { fill: "fly", drain: "mist", keep: "book", go: "leaf", check: "book", free: "fly", cond: "chain", yes: "book", no: "mist" };
  function answer(btn, ok, why, group, key) {
    if(btn.disabled)return;why=wording(why);run.answered++;var c = run.list[run.i];
    Array.prototype.forEach.call(group.querySelectorAll(".opt"), function (b) { b.disabled = true; });
    var rightBtn = Array.prototype.filter.call(group.querySelectorAll(".opt"), function (b) { return b.dataset.ok === "1" || (c.ans && b.dataset.k === c.ans); })[0];
    var fb = el("div", "fb " + (ok ? "good" : "bad"));
    var mini = stage.querySelector(".mini-wrap");
    if (ok) {
      run.right++; streak++; if (streak > save.best) save.best = streak;
      SFX.right(); setTimeout(function () { SFX.combo(streak); }, 120);
      floater(btn, (run.bonus ? "+2⭐ " : "+1⭐ ") + pick(G.BURST)); sparks(btn, 16);
      var bt = $("bottle");
      if (bt && key && MOVE[key]) { var r = bt.getBoundingClientRect(), gh = bt.cloneNode(true); gh.removeAttribute("id"); gh.className = "bottle ghost " + MOVE[key]; gh.style.left = r.left + "px"; gh.style.top = r.top + "px"; gh.style.width = r.width + "px"; document.body.appendChild(gh); setTimeout(function () { gh.remove(); }, 1200); bt.classList.add("used"); }

      if (streak === 3 || streak === 5 || streak === 8 || streak === 12) { setTimeout(function () { shower(false); SFX.shimmer(); }, 500); toast("🔥 רצף של " + streak + "!"); }
      fb.innerHTML = '<p class="fb-h">✨ ' + pick(G.BURST) + "</p><p>" + why + "</p>";
    } else {
      streak = 0; SFX.soft(); btn.classList.add("wrong"); restart(btn, "shake");
      var rt = rightBtn ? strip(rightBtn.innerHTML) : "";
      fb.innerHTML = '<p class="fb-h">💡 בואו נבדוק. התשובה כאן: <b>' + rt + "</b></p><p>" + why + "</p>";
    }
    if(run.champ)fb.innerHTML='<p class="fb-h">'+(ok?'מה מחזק את הבחירה הזאת?':'מה ההבדל בין שתי האפשרויות?')+'</p><p>'+why+'</p>';
    checkpoint(run.i+1);
    updatePot(mini,c.ans);
    if(rightBtn)rightBtn.classList.add("right");
    Array.prototype.forEach.call(group.querySelectorAll(".opt"), function (b) { if (b !== btn && b !== rightBtn) b.classList.add("gone"); });
    narrate(ok?'right':'try',!ok&&rightBtn?rightBtn.dataset.read:null,prefix()+'why');group.after(fb);
    setTimeout(function () { fb.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 200);
    persist(); hud(ok ? "hudStars" : null);
    action(run.i === run.list.length - 1 ? (run.bonus ? "סיום הלחש ✨" : "לערבב את הקדרה 🌀") : "הבא ←", next);
  }
  function next() { run.i++;checkpoint(run.i); if (run.i >= run.list.length) { if (run.bonus || save.done[run.si]) stationDone(); else stir(run.si); } else card(); }

  /* ---------- stir ritual ---------- */
  function stir(si, finalBrew) {
    var s = si != null ? S[si] : null;
    var w = screen(si != null ? "room" + (si + 1) : null);
    narrate('stir');
    w.appendChild(el("h2", "", finalBrew ? "השיקוי הגדול" : "מוסיפים: " + s.ingredient.name));
    var ing = el("div", "ing-float", finalBrew ? S.map(function (x) { return x.ingredient.icon; }).join(" ") : s.ingredient.icon); w.appendChild(ing);
    var box = el("div", "stirbox"); box.setAttribute("role", "img"); box.setAttribute("aria-label", "קדרה לערבוב");
    box.addEventListener("dragstart",e=>e.preventDefault());var lvl=finalBrew?0.9:1;
    box.innerHTML = cauldronSVG(lvl, { name: myName }) + '<div class="wand"><i></i></div>';
    w.appendChild(box);
    var bar = el("div", "ringp", "<i></i>"); w.appendChild(bar);
    var hint = el("p", "lead", "ציירו 3 עיגולים על הקדרה באצבע או בעכבר, או לחצו למטה לערבוב אוטומטי."); w.appendChild(hint);
    var GOAL = Math.PI * 6, total = 0, last = null, quarter = 0, doneFlag = false, rot = 0;
    var wand = box.querySelector(".wand i");const count=el("div","turns","0 מתוך 3 סיבובים");bar.after(count);
    function angle(e) { var r = box.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height * .17), e.clientX - (r.left + r.width / 2)); }
    function advance(d) {
      if (doneFlag) return;
      total += Math.abs(d); rot += d * 180 / Math.PI;
      place();
      var sw = box.querySelector(".swirl"); if (sw) sw.style.setProperty("--turn",rot+"deg");
      bar.firstChild.style.width = Math.min(100, total / GOAL * 100) + "%";
      var q = Math.floor(total / (Math.PI / 2)); if (q > quarter) { quarter = q; SFX.swish(q); if (q % 4 === 0) { sparks(box, 14, { up: 3 }); SFX.bubble(); toast("סיבוב " + q / 4 + " ✨"); } }
      count.textContent=Math.min(3,Math.floor((total+.001)/(2*Math.PI)))+" מתוך 3 סיבובים"; if (total >= GOAL-.001) finish();
    }
    let pointer=null,automatic=false,tracks=[];
    function angleAt(e,t){return Math.atan2((e.clientY-t.y)*t.stretch,e.clientX-t.x)}
    box.addEventListener("pointerdown",e=>{
      if(doneFlag||automatic||pointer!==null||e.button!==0)return;
      e.preventDefault();pointer=e.pointerId;box.setPointerCapture(pointer);
      const r=box.getBoundingClientRect();
      tracks=[.5,.17].map(y=>({x:r.left+r.width/2,y:r.top+r.height*y,stretch:y===.5?1:2.6,sum:0}));
      tracks.forEach(t=>t.angle=angleAt(e,t));last={x:e.clientX,y:e.clientY,amount:0};
    });
    box.addEventListener("pointermove",e=>{
      if(e.pointerId!==pointer||automatic||doneFlag)return;
      if(Math.hypot(e.clientX-last.x,e.clientY-last.y)<1)return;
      for(const t of tracks){
        const a=angleAt(e,t),d=a-t.angle;
        if(Math.hypot(e.clientX-t.x,e.clientY-t.y)>5)t.sum+=Math.atan2(Math.sin(d),Math.cos(d));
        t.angle=a;
      }
      const best=Math.abs(tracks[0].sum)>Math.abs(tracks[1].sum)?tracks[0]:tracks[1];
      const delta=Math.abs(best.sum)-last.amount;
      if(delta>0){advance(Math.sign(best.sum)*delta);last.amount+=delta}
      last.x=e.clientX;last.y=e.clientY;
    });
    function release(e){if(e.pointerId===pointer){pointer=null;last=null}}
    for(const name of ['pointerup','pointercancel','lostpointercapture'])box.addEventListener(name,release);
    function autoStir(){
      if(automatic||doneFlag)return;
      automatic=true;halt();action('מערבבים…',null,{disabled:true});
      const start=performance.now(),initial=total;
      function tick(now){
        if(!box.isConnected||doneFlag)return;
        const target=Math.min(GOAL,initial+Math.max(0,now-start)*Math.PI/440);
        if(target>total)advance(target-total);
        if(!doneFlag)requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }
    function place() { var W = box.clientWidth, th = rot * Math.PI / 180, x = W * 0.5 + Math.cos(th) * W * 0.24, y = W * .17 + Math.sin(th) * W * 0.05; wand.style.left = x + "px"; wand.style.top = (y - box.clientHeight * 0.27) + "px"; wand.style.transform = "rotate(" + (Math.cos(th) * 14) + "deg)"; }
    place();
    action("ערבוב אוטומטי",autoStir,{cls:"magic"});
    function finish() {
      doneFlag = true;count.textContent="3 מתוך 3 סיבובים";bar.firstChild.style.width="100%"; ing.classList.add("drop");
      setTimeout(function () {
        if(!box.isConnected)return;if(!finalBrew){save.done[si]=true;checkpoint(run.i,true);save.stars[si]=Math.max(save.stars[si],run.right);persist()}
        box.innerHTML = cauldronSVG(1, { cls: "boil", name: myName });
        if(!automatic||!soundOn)SFX.brew(); sparks(box, 50, { up: 4, speed: 6, life: 70 }); shower(true); hud("hudIng");
        if(w.isConnected)narrate(finalBrew?'ready':'ing'+si);hint.innerHTML = finalBrew ? "השיקוי מוכן! 🧪" : "<b>" + s.ingredient.line + "</b>";
        action(finalBrew ? "לראות את הלחש שלי 📜" : "המשך ←", finalBrew ? spellView : stationDone, { cls: "primary" });
      }, 650);
    }
  }

  /* ---------- station done ---------- */
  function stationDone() {checkpoint(run.i,true);
    var si = run.si, s = S[si], bonus = run.bonus, stars = bonus ? run.right * 2 : run.right;
    if (bonus) { save.bonus[si] = true; save.stars[si] += stars; addBadge(s.bonusBadge); }
    else { save.stars[si] = Math.max(save.stars[si], stars); save.done[si] = true; addBadge(s.badge); }
    persist(); hud("hudStars");
    var b = run.champ ? {name:"אלוף · "+s.title,icon:s.ingredient.icon}:bonus ? s.bonusBadge : s.badge, w = screen("room" + (si + 1));
    narrate('done'+si+run.mode);
    w.appendChild(el("div", "badge-big", b.icon));
    w.appendChild(el("h2", "", "תג חדש: " + b.name));
    w.appendChild(el("p", "lead", "⭐ " + stars + " כוכבים" + (bonus ? " (כפול!)" : "") + " · " + run.right + " מתוך " + run.qs + " נכונות"));
    if (!bonus) w.appendChild(el("p", "lead", "על המדף: " + s.ingredient.icon + " <b>" + s.ingredient.name + "</b>"));
    if(!automatic)SFX.fanfare(); setTimeout(function () { shower(true); }, 300);
    if (!run.champ && !bonus && !save.bonus[si] && s.bonus && s.bonus.length) {
      var off = el("div", "stretch");
      off.innerHTML = "<p><b>✨ לחש מתקדם?</b> " + s.bonus.length + " שאלות קשות יותר, <b>כוכבים כפולים</b>. לא חובה, ובלי שום הפסד.</p>";
      var yes = el("button", "btn magic", "כן, ללחש המתקדם ✨"); yes.type = "button"; yes.onclick = function () { SFX.shimmer(); play(si, true); };
      off.appendChild(yes); w.appendChild(off);
      action("לא תודה, למגדל 🏰", map);
    } else action("לכל החדרים",map,{alt:["בחירת רמה",()=>room(si)]});
  }

  /* ---------- secret ---------- */
  function secret() { narrate('secret');$('secretClose').before(bar);
    var first = !save.secret; save.secret = true; addBadge({ icon: "🔎", name: "מגלה סודות" }); persist();
    $("secretArt").innerHTML = '<img src="img/ember.webp" alt="">';
    $("secret").hidden = false; SFX.shimmer(); shower(true);
    $("secretClose").onclick = function () { stage.before(bar);$("secret").hidden = true; map(); }; $("secretClose").focus();
    if (!first) toast("כבר גילית את הסוד 😉");
  }

  /* ---------- finale: spell lines → final brew → spell scroll → certificate ---------- */
  function finale() { if (save.brewed) spellView(); else spellPick(); }
  function spellPick() {
    var w = screen();
    narrate('pick');
    w.appendChild(el("h2", "", "📜 הלחש שלי: ״אני זה אני״"));
    w.appendChild(el("p", "lead", "בחרו עד 4 משפטים ללחש, או משפט לתרגול 🌱. אותם נערבב לתוך השיקוי הגדול."));
    var g = el("div", "gtoggle");
    [["f", "בלשון נקבה"], ["m", "בלשון זכר"]].forEach(function (o) { var b = el("button", "gbtn" + (save.g === o[0] ? " on" : ""), o[1]); b.type = "button"; b.onclick = function () { save.g = o[0]; persist(); spellPick(); }; g.appendChild(b); });
    w.appendChild(g);
    var list = el("div", "lines"), PR = -1;
    G.CARD_LINES.forEach(function (pair, i) {
      var on = save.lines.indexOf(i) >= 0, b = el("button", "line" + (on ? " on" : ""), pair[isM() ? 0 : 1]); b.type = "button"; b.setAttribute("aria-pressed", on);
      b.onclick = function () { var k = save.lines.indexOf(i); if (k >= 0) save.lines.splice(k, 1); else { if (save.lines.length >= 4) { toast("עד 4 משפטים 🙂"); return; } save.lines.push(i); SFX.star(save.lines.length % 3); sparks(b, 8); } persist(); b.classList.toggle("on"); b.setAttribute("aria-pressed", b.classList.contains("on")); upd(); };
      option(list,b,'line'+i);
    });
    var pb = el("button", "line" + (save.lines.indexOf(PR) >= 0 ? " on" : ""), "🌱 " + G.PRACTICE); pb.type = "button";
    var pin = el("input", "txt"); pin.maxLength = 60; pin.autocomplete = "off"; pin.placeholder = gw("כתוב כאן את המשפט שלך", "כתבי כאן את המשפט שלך"); pin.value = save.practice || ""; pin.hidden = save.lines.indexOf(PR) < 0; pin.setAttribute("aria-label", "משפט לתרגול");
    pin.oninput = function () { save.practice = pin.value.trim(); persist(); upd(); };
    pb.onclick = function () { var k = save.lines.indexOf(PR); if (k >= 0) { save.lines.splice(k, 1); pin.hidden = true; } else { if (save.lines.length >= 4) { toast("עד 4 משפטים 🙂"); return; } save.lines.push(PR); pin.hidden = false; pin.focus(); SFX.star(1); } persist(); pb.classList.toggle("on"); upd(); };
    option(list,pb,'practice'); w.appendChild(list); w.appendChild(pin);
    function ready() { return save.lines.filter(function (i) { return i !== PR || (save.practice || "").length; }).length; }
    function upd() { var n = ready(); action(n ? "לבשל את השיקוי הגדול 🌀" : "בחרו לפחות משפט אחד", n ? function () { stir(null, true); } : null, { disabled: !n, cls: n ? "magic" : "primary" }); }
    upd();
  }
  function spellView() {
    save.brewed = true; persist();
    var w = screen();
    narrate('spell',...save.lines.filter(i=>i>=0).map(i=>'line'+i),'mission','other');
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
    narrate('cert');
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
  $("soundBtn").onclick = function () { halt();soundOn = !soundOn; try { localStorage.setItem(STORE + "-sound", soundOn ? "on" : "off"); } catch (e) {} soundBtn(); if (soundOn) SFX.tap(); };
  $("brandBtn").onclick = function () { SFX.tap(); map(); };
    const player=el('audio'), bar=el('div','readbar'), replay=el('button'), auto=el('button');
  player.id='reader';bar.append(replay,auto,player);stage.before(bar);
  let automatic=true, queue=[], generation=0, current=null;
  try{automatic=localStorage.getItem(STORE+'-auto')!=='off'}catch{}
  function label(){auto.innerText='הקראה אוטומטית '+(automatic?'✓':'כבויה');auto.setAttribute('aria-pressed',automatic)}
  function halt(){
    generation++;player.onended=player.onerror=null;player.pause();
    if(current)current.classList.remove('speaking');
    current=null;replay.textContent='▶ להאזנה';
  }
  function listen(keys){
    halt();const token=generation;
    let i=0;
    function fail(){if(token===generation){halt();replay.textContent='↻ לנסות שוב'}}
    function step(){
      if(token!==generation)return;
      if(current)current.classList.remove('speaking');
      if(i===keys.length)return halt();
      const key=keys[i++],id=window.clips[key][isM()?0:1];
      current=stage.querySelector('[data-read="'+key+'"]');
      if(current)current.classList.add('speaking');
      replay.textContent='■ עצירה';
      player.src='audio/'+id+'.mp3?v=cast2';player.onended=step;player.onerror=fail;
      player.play().catch(fail);
    }
    step()
  }
  function narrate(...keys){
    halt();queue=keys.filter(Boolean);
    const token=generation;
    queueMicrotask(()=>{if(token===generation&&automatic&&soundOn)listen(queue)})
  }
  function option(parent,b,key){
    let pair=el('div','voicepair'),hear=el('button','hear','🔊');
    b.dataset.read=key;hear.type='button';hear.setAttribute('aria-label','האזנה בלבד. '+b.textContent);
    hear.onclick=()=>listen([key]);pair.append(b,hear);parent.append(pair);queue.push(key)
  }
  function prefix(){return run.si+run.mode+run.i}
  replay.onclick=()=>player.paused?listen(queue):halt();
  auto.onclick=()=>{
    automatic=!automatic;
    try{localStorage.setItem(STORE+'-auto',automatic?'on':'off')}catch{}
    label();if(automatic){if(!soundOn)$('soundBtn').click();listen(queue)}else halt()
  };
  label();halt();
  window.addEventListener('pagehide',halt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()});

  applyColor(); soundBtn(); hud();
  window.__game = { map: map, play: play, stir: stir, finale: finale, cert: cert, spellView: spellView, save: function () { return save; } };
  intro();
})();
