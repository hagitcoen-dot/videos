/* game.js: המנוע של "מאלפי הכעס" */
(function () {
  "use strict";
  var app = document.getElementById("app");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LV = null, D = null, P = null, streak = 0;

  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0; var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var ACT = null; // הדמות החיה במסך הנוכחי
  function mount(holder, kind, opts) { var a = ACTOR(kind, opts || {}); holder.innerHTML = ""; holder.appendChild(a.el); return a; }
  function heroKind() { return D.kind === "dragon" ? "dragon" : "elephant"; }
  function later(f, ms) { var a = ACT; setTimeout(function () { if (a === ACT && document.body.contains(a.el)) f(a); }, ms); }
  function key() { return "anger-v2-" + LV; }
  function loadP() { P = FUN.load(key(), null) || { stars: [], unlocked: 1, xp: 0, tools: [], alarm: "", s1: "", s2: "" }; }
  function saveP() { FUN.save(key(), P); hud(); }
  function hud() {
    var on = !!LV;
    $("#xpPill").hidden = $("#rankPill").hidden = $("#mapBtn").hidden = !on;
    if (!on) return;
    $("#xp").textContent = P.xp;
    var done = P.stars.filter(Boolean).length;
    $("#rank").textContent = D.ranks[Math.min(D.ranks.length - 1, Math.floor(done * (D.ranks.length - 1) / STATIONS.length + (done === STATIONS.length ? 1 : 0)))];
  }
  function top() { window.scrollTo({ top: 0, behavior: "smooth" }); }
  function hebNum(n) { return n; }
  /* הקראה מוקלטת: רק ברמת פרדי. V([...]) מקבל "@key" או טקסט שמופיע במסך */
  function V(list, done) { if (window.VOX && VOX.on) VOX.say(list, done); else if (done) done(); }
  function vOn() { if (!window.VOX) return; VOX.dragon=LV==="old"; VOX.on = !!LV; VOX.hush(); var b = $("#sayBtn"); if (b) b.hidden = !VOX.on; }

  /* ---------- מסך פתיחה: בחירת רמה ---------- */
function idea(message,actor=false,pose="happy"){
  const icon=actor?'<span id="hR"></span>':'<img src="art/'+(LV==="old"?"dr":"el")+'_'+pose+'.webp" alt="">'
  return '<div class="idea"><div class="idea-friend">'+icon+'</div><div class="idea-note"><small>✦ כדאי לזכור</small><strong>'+esc(message)+'</strong></div></div>'
}
function coach(){
  const panel=document.createElement("details")
  panel.className="coach"
  panel.innerHTML='<summary>לתרגול יחד עם מבוגר</summary><div><h3>כשיש זמן להקשיב</h3><p>אפשר להתחיל בדמות. ״מה קרה לדמות? מה לדעתך היה חשוב לה?״ אפשר גם להצביע או לענות בתנועה.</p><h3>כשהכעס חזק</h3><p>אפשר לעצור את המשחק. ״אני כאן. מותר לכעוס. אני אעזור לשמור שלא נפגע. לשבת לידך או לתת לך קצת מרחב?״</p><h3>כשאפשר לחזור לדבר</h3><p>״מה עזר אפילו קצת? מה ננסה יחד בפעם הבאה?״ אם מישהו נפגע, אפשר לחשוב יחד מה יעזור לתקן.</p><p>אם יש פגיעה או סכנה, מתרחקים ופונים למבוגר שסומכים עליו. לא צריך למצוא הסבר מקל למי שפגע.</p></div>'
  panel.querySelector("div").insertAdjacentHTML("beforeend",'<a href="guide.html" target="_blank" rel="noopener">למדריך ולמקורות</a>');app.append(panel)
}
const storyOrder={young:DATA.young.s4.slice(),old:DATA.old.s4.slice()};
function reflection(box,it){
 const little=LV==="young",index=storyOrder[LV].indexOf(it)
 const examples=little?[
 "המגדל שלי נפל. אפשר לעזור לי לבנות אותו שוב?",
 "גם אני רוצה לשחק. מתי יגיע התור שלי?",
 "רציתי להמשיך לצפות. מתי אוכל לראות את ההמשך?",
 "אני מאוכזב שהפסדתי. אפשר לבדוק יחד את הכללים?"
 ]:[
 "המיץ נשפך. אני כועס. אפשר לעזור לי לנקות?",
 "שלחתי לך הודעה. ראית אותה?",
 "אני לא בלגנתי כאן. את מבקשת שאעזור לסדר?",
 "לא הבנתי את ההחלטה של השופט. אפשר לשאול מה קרה?",
 "הייתי באמצע התוכנית. תחזיר בבקשה את הערוץ ותשאל אותי בפעם הבאה."
 ]
 const el=document.createElement("details");el.className="coach"
 el.innerHTML='<summary>'+(little?"מה פרדי יכול לומר?":"מה ידוע ומה עדיין לא ברור?")+'</summary><div><p><b>מה קרה?</b> '+esc(it.sit)+'</p>'+(little?"":'<p><b>מחשבה שכדאי לבדוק</b> <span class="think-cloud">'+esc(it.th.find(t=>t[1])[0])+'</span></p>')+'<p><b>ננסה לומר יחד</b></p><p>״'+esc(examples[index])+'״</p><button id="remember" class="btn ghost small">לשמור דוגמה בתוכנית שלי</button></div>'
 box.append(el)
 const sample="@rec_"+(little?25:26)+"_"+index
 el.ontoggle=()=>{if(!el.isConnected)return;if(el.open)V([little?"@rec_qnew_13":"@rec_qnew_14",it.sit,...(little?[]:[it.th.find(t=>t[1])[0]]),sample]);else VOX.hush()}
 const replay=document.createElement("button");replay.className="btn ghost small";replay.textContent="🔊 לשמוע את הדוגמה";replay.onclick=()=>V([sample])
 $("#remember",el).before(replay)
 $("#remember",el).onclick=function(){P.example=examples[index];P.exampleClip=sample;saveP();this.textContent="✓ נשמר בתוכנית";this.disabled=true}
}


  function start() {
    LV = null; hud(); vOn();
    app.innerHTML = '<h1 class="hero-title">מאלפי הכעס</h1><p class="sub">משחק על כעס: מה הוא מספר, איך שמים לב אליו, ומה בוחרים לעשות איתו</p>' +
      '<div class="pick">' +
      '<button class="pick-card" data-lv="young" type="button"><span class="mnt" data-k="elephant"></span><h2>פרדי הפיל</h2><p>משפטים קצרים ושתי אפשרויות בכל שאלה.</p><span class="tag">לשחק עם פרדי הפיל 🐘</span></button>' +
      '<button class="pick-card" data-lv="old" type="button"><span class="mnt" data-k="dragon"></span><h2>שלהבי הדרקון</h2><p>מגלים מה מדליק את האש ואיך מרגיעים אותה.</p><span class="tag">לשחק עם שלהבי הדרקון 🐉</span></button>' +
      '</div><p class="credit">חגית כהן CBT · <a href="guide.html" target="_blank" rel="noopener">מדריך למבוגר</a></p>';
    $$(".mnt").forEach(function (m) { mount(m, m.dataset.k); });
    $$(".pick-card").forEach(function (b) {
      b.addEventListener("click", function () {
        LV = b.dataset.lv; D = DATA[LV]; STATIONS[3].name=(LV==="old"?"שמן":"ענף")+" או מים?"; loadP(); hud(); vOn(); FUN.sfx("unlock");
        if (P.seenIntro) map(); else intro(0);
      });
    });
  }

  /* ---------- סיפור פתיחה ---------- */
  function intro(i) {
    var k = D.kind === "dragon" ? "dr" : "el";
    var pic = i === 0 ? '<div class="scene"><span id="hA"></span></div>'
      : i === 1 ? '<div class="scene" id="scene"><span id="hA"></span><div class="scene-over" id="over"><img src="art/sc_' + k + '_broken.webp" alt=""></div></div>'
      : '<img class="scene-img" src="art/sc_' + k + (k === "dr" ? "_talk" : "_hug") + '.webp" alt="">';
    var dots = D.intro.map(function (_, n) { return '<i class="' + (n <= i ? "on" : "") + '"></i>'; }).join("");
    app.innerHTML = '<div class="slide">' + pic + '<p>' + esc(D.intro[i]) + '</p>' +
      (i === D.intro.length - 1 ? '<div class="msg-box">💡 ' + esc(D.msg) + '</div>' : "") +
      '<div class="dots">' + dots + '</div><button class="btn fire" id="nx" type="button">' + (i < D.intro.length - 1 ? "המשך ←" : "יוצאים לדרך! 🗺️") + '</button></div>';
    FUN.sfx("pop");
    let clips=LV==="old"?[["@rec_12_0","@rec_12_1"],["@rec_12_2","@rec_12_3","@rec_12_4"],[["@rec_12_5","@rec_16_0"],"@rec_16_1","@rec_12_6","@rec_11_28"]]:[["@rec_8_0","@rec_8_1"],["@rec_8_2","@rec_8_3","@rec_8_4"],[["@rec_8_5","@rec_15_0"],"@rec_15_1","@rec_8_6","@rec_7_19"]];V(clips[i],()=>{if(i<2&&!FUN.isMuted()&&$("#nx"))intro(i+1)});
    if (i < 2) ACT = mount($("#hA"), heroKind());
    if (i === 1) {
      // הכעס עולה, ואז רואים מה נשבר: הסצנה המצוירת נכנסת בהדרגה
      if (D.kind === "dragon") {
        later(function (a) { a.setHeat(5); FUN.sfx("whoosh"); }, 150);
        later(function (a) { a.setHeat(1, true); a.mode("sad"); }, 1700);
        later(function () { $("#over").classList.add("show"); }, 1900);
      } else {
        later(function (a) { a.setHeat(4); }, 150);
        later(function (a) { a.setHeat(0, true); a.mode("sad"); }, 1600);
        later(function () { $("#over").classList.add("show"); }, 1900);
      }
    }
    $("#nx").addEventListener("click", function () {
      if (i < D.intro.length - 1) intro(i + 1); else { P.seenIntro = 1; saveP(); map(); }
    });
    top();
  }

  /* ---------- מפה ---------- */
  function map(justUnlocked) {
    hud();
    var holder = document.createElement("div");
    app.innerHTML = ""; app.appendChild(holder);
    FUN.renderMap({
      el: holder, title: D.title, guide: CHARS.uri(heroKind()),
      story: "עזרו ל" + D.hero + " לעבור את כל התחנות באי. בכל תחנה לומדים עוד משהו על הכעס.",
      stations: STATIONS, progress: P, finalIcon: "🏆", finalName: "תעודה",
      justUnlocked: justUnlocked, onPick: function (i) { runStation(i); }, onFinal: finale
    });
    // כל תחנה יושבת על הציור שלה במפה (אחוזים מהשמאל ומלמעלה)
    var SPOTS = [[74, 84], [24, 70], [72, 54], [24, 45], [78, 33], [52, 7], [84, 8]];
    var board = $(".fun-map-board", holder); board.style.height = "auto"; board.classList.add("island");
    $$(".fun-node", holder).forEach(function (n) {
      var k = n.dataset.final ? STATIONS.length : +n.dataset.i, p = SPOTS[k];
      n.style.right = (100 - p[0]) + "%"; n.style.top = p[1] + "%";
      if (!n.dataset.final) n.querySelector(".fun-node-ball").insertAdjacentHTML("beforeend", '<i class="nb">' + (k + 1) + '</i>');
    });
    let station=Math.min(P.unlocked,STATIONS.length); V([station===4&&LV==="young"?"@branch":"@st"+station]);
    var b = document.createElement("div"); b.className = "row mt";
    b.innerHTML = '<button class="btn ghost small" type="button" id="story">📖 הסיפור</button><button class="btn ghost small" type="button" id="swap">🔄 החלפת דמות</button>';
    app.appendChild(b);coach();
    $("#story").addEventListener("click", function () { intro(0); });
    $("#swap").addEventListener("click", start);
  }

  /* ---------- מסגרת תחנה ---------- */
  var S = null; // מצב התחנה הנוכחית
  function runStation(i) {
    S = { i: i, right: 0, total: 0, heat: 0, steps: buildSteps(i), at: 0, xp0: P.xp };
    streak = 0; S.intro=null; nextStep();
  }
  function V2(list) { var pre = S && S.intro || []; if (S) S.intro = null; V(pre.length?[[...pre,list[0]],...list.slice(1)]:list); }
  function frame(title, inner) {
    var st = STATIONS[S.i], n = S.steps.length;
    var prog = ""; for (var k = 0; k < n; k++) prog += '<i class="' + (k < S.at ? "on" : "") + '"></i>';
    app.innerHTML = '<div class="st-head"><h2>' + st.icon + ' ' + st.name + '</h2><div class="prog">' + prog + '</div></div>' +
      '<div class="stage"><div class="hero-box" id="heroBox"><div id="heroPic"></div><div class="meter"><div class="meter-label">' + D.meterName + '</div><div class="meter-bar" id="meter">' +
      '<i></i><i></i><i></i><i></i><i></i></div></div></div><div class="card" id="cardBox">' + (title ? '<p class="q">' + title + '</p>' : "") + inner + '</div></div>';
    ACT = mount($("#heroPic"), heroKind(), { heat: S.heat });
    setHeat(S.heat, true);
    top();
    return $("#cardBox");
  }
  function setHeat(lv, quiet) {
    lv = Math.max(0, Math.min(5, lv)); var prev = S.heat; S.heat = lv;
    if (ACT && $("#heroPic") && $("#heroPic").contains(ACT.el)) ACT.setHeat(lv);
    $$("#meter i").forEach(function (e, k) { e.classList.toggle("on", k < lv); });
    if (!quiet && lv > prev) FUN.sfx("whoosh");
    if (!quiet && lv < prev) FUN.sfx("pop");
  }
  function nextStep() {
    if (S.at >= S.steps.length) return finishStation();
    S.steps[S.at]();
  }
  function advance() { S.at++; nextStep(); }
  function nextBtn(box, label) {
    var d = document.createElement("div"); d.className = "next row show";
    d.innerHTML = '<button class="btn fire" type="button">' + (label || "הלאה ←") + '</button>';
    box.appendChild(d); d.querySelector("button").addEventListener("click", advance);
    setTimeout(function () { d.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 60);
  }
  function fb(box, cls, html) {
    var f = box.querySelector(".fb"); if (!f) { f = document.createElement("div"); box.appendChild(f); }
    f.className = "fb show " + cls; f.innerHTML = html;
  }
  /* תשובה נכונה / שגויה, עם נקודות ורצפים */
  function good(el, first) {
    if(first)S.right++;if(!el.dataset.rewarded){el.dataset.rewarded="1";P.xp+=10;}
    if (ACT) ACT.fx("nod");
    FUN.sfx(streak >= 3 ? "combo" : "good", streak); FUN.confettiAt($("#heroBox") || el, 14); FUN.bounce(el);
    saveP();
  }
  function bad(el) { if (ACT) ACT.fx("think"); streak = 0; FUN.sfx("soft"); FUN.shake(el); }
  function choice(box, opts, isRight, onDone, render) {
    // opts: מערך תוויות; isRight(i) → true/false
    var wrap = document.createElement("div"); wrap.className = "opts";
    var first = true, locked = false;
    opts.forEach(function (o, k) {
      var b = document.createElement("button"); b.type = "button"; b.className = "opt"; b.innerHTML = render ? render(o, k) : esc(o);
      b.addEventListener("click", function () {
        if (locked || b.classList.contains("wrong")) return;
        if (isRight(k)) { locked = true; b.classList.add("right"); Array.prototype.forEach.call(wrap.children, function (x) { if (x !== b) x.classList.add("dim"); }); good(b, first); onDone(k, b, wrap); }
        else { b.classList.add("wrong"); bad(b); if (first) S.total; first = false; onWrongHook && onWrongHook(k, b); }
      });
      wrap.appendChild(b);
    });
    var onWrongHook = null;
    box.appendChild(wrap);
    return { onWrong: function (f) { onWrongHook = f; } };
  }

  /* ---------- בניית שלבי התחנה ---------- */
  function buildSteps(i) {
    var f = [st1, st2, st3, st4, st5, st8][i];
    return f();
  }

  // 1. מה הכעס מספר?
  function st1() {
    return shuffle(D.s1).slice(0,2).map(function (it) {
      return function () {
        S.total++; S.heat = 2;
        var box = frame("", '<div class="story-txt"><small>מה קרה?</small>' + esc(it.story) + '</div><p class="q">מה היה חשוב ל' + D.hero + '?</p>');
        var order = shuffle(it.opts.map(function (o, k) { return k; }));
        V2([[it.story, LV==="old"?"@rec_qnew_2":"@rec_qnew_1"]].concat(order.map(function (k) { return D.hero+" " + it.opts[k]; })));
        choice(box, order.map(function (k) { return it.opts[k]; }), function (k) { return order[k] === it.a; }, function () {
          fb(box, "good", "✅ נכון!<br>💬 <b>" + esc(it.tells) + "</b>");
          if (!it.detail) { V([["@right",LV==="old"?null:it.tells]]); return nextBtn(box); }
          S.total++;
          var q2 = document.createElement("div"); q2.className = "detail"; q2.innerHTML = '<p class="q">🔎 איזה פרט בסיפור עזר לכם לבחור?</p>'; box.appendChild(q2);
          var ord2 = shuffle(it.detail.opts.map(function (o, k) { return k; }));
          V([["@right", LV==="old"?null:it.tells, "@rec_qnew_3"]].concat(ord2.map(function (k) { return it.detail.opts[k]; })));
          choice(q2, ord2.map(function (k) { return it.detail.opts[k]; }), function (k) { return ord2[k] === it.detail.a; }, function () {
            fb(box, "good", "✅ נכון!<br>💬 <b>" + esc(it.tells) + "</b><br>🔎 הפרט הזה מראה מה השתבש, ולכן מה היה חשוב ל" + D.hero + ".");
            box.appendChild(box.querySelector(".fb")); nextBtn(box); V([["@right",LV==="old"?null:"@s1_why"]]);
          }).onWrong(function () { V([LV==="old"?"@s1_no":"@s1_dno"]); fb(box, "try", "🤔 הפרט הזה נכון, אבל הוא לא מסביר למה " + D.hero + " כעס. חפשו מה השתבש בסיפור."); box.appendChild(box.querySelector(".fb")); });
        }).onWrong(function () { V(["@s1_no"]); fb(box, "try", "🤔 זה פחות מתאים למה שקרה. קראו שוב את הסיפור ונסו עוד פעם."); });
      };
    });
  }

  // 2. מדחום
  function st2() {
    var L = D.s2.levels;
    function lvBtns(){
      return '<div class="thermo"><div class="tube" aria-hidden="true"><div class="mercury"></div><i></i></div><div class="marks">'+L.slice().reverse().map(l=>'<button type="button" class="lvl" data-n="'+l.n+'" aria-pressed="false"><strong>'+esc(l.name)+'</strong><small>'+esc(l.hint)+'</small></button>').join("")+'</div></div>'
    }
    function wire(box){
      const root=$(".thermo",box),tube=$(".tube",box),buttons=$$(".lvl",box)
      const draw=b=>{
        root.style.setProperty("--height",(100*(buttons.length-buttons.indexOf(b)-.5)/buttons.length)+"%")
        root.classList.add("chosen")
        buttons.forEach(x=>x.setAttribute("aria-pressed",String(x===b)))
      }
      const at=e=>{
        const r=tube.getBoundingClientRect()
        return buttons[Math.max(0,Math.min(buttons.length-1,Math.floor((e.clientY-r.top)*buttons.length/r.height)))]
      }
      let dragging=false
      tube.onpointerdown=e=>{if(box.dataset.done)return;dragging=true;tube.setPointerCapture(e.pointerId);draw(at(e))}
      tube.onpointermove=e=>{if(dragging)draw(at(e))}
      tube.onpointerup=e=>{if(!dragging)return;dragging=false;at(e).click()}
      tube.onpointercancel=()=>{dragging=false}
      buttons.forEach((b,i)=>{
        b.addEventListener("click",()=>{if(!box.dataset.done)draw(b)})
        b.onkeydown=e=>{if(["ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();buttons[Math.max(0,Math.min(buttons.length-1,i+(e.key==="ArrowUp"?-1:1)))].focus()}}
      })
    }

    var steps = [function () {
      S.heat = 0;
      var box = frame("", '<div class="story-txt"><small>מה קרה?</small>' + esc(D.s2.feel.story) + '</div><p class="q">אם זה היה קורה לכם, כמה כעס הייתם יכולים להרגיש?</p>' + lvBtns());
      V2([[D.s2.feel.story, "@rec_qnew_4"]].concat(L.map(function (l) { return l.name + ": " + l.hint; })));
      wire(box);$$(".lvl", box).forEach(function (b) {
        b.addEventListener("click", function () {
          if (box.dataset.done) return; box.dataset.done = 1; S.total++; S.right++; V(["@s2_others"]);
          b.classList.add("mine"); setHeat(+b.dataset.n,true); good(b, true);
          var mine = +b.dataset.n, rows = [["אתם", mine]].concat(D.s2.feel.others);
          fb(box, "info", '<div class="others">' + rows.map(function (r) {
            return '<div class="other"><span>'+esc(r[0])+'</span><strong>'+esc(L.find(x=>x.n===r[1]).name)+'</strong></div>';
          }).join("") + '</div>' + idea('באותו מצב, כל אחד יכול להרגיש כעס בעוצמה אחרת. כל התשובות בסדר!') + '');
          nextBtn(box);
        });
      });
    }];
    shuffle([D.s2.items.find(t=>t.quiet),...shuffle(D.s2.items.filter(t=>!t.quiet)).slice(0,2)]).forEach(function (it) {
      steps.push(function () {
        S.total++; S.heat = 0;
        var box = frame("", '<p class="q">כמה כעס יש ל' + D.hero + ' עכשיו?</p><div class="story-txt">' + (it.t.includes('הוא חושב:')?esc(it.t.split('הוא חושב:')[0])+'<span class="think-cloud">'+esc(it.t.split('"')[1])+'</span>':esc(it.t)) + '</div>' + lvBtns() + '<p class="rule">💡 ' + esc(D.s2.rule) + '</p>');
        setHeat(0, true);
        $("#meter").style.visibility="hidden";
        if (it.quiet && ACT) ACT.mode("quiet"); // כעס חזק ושקט: בלי רקיעות ובלי אש
        V2([LV==="old"?[it===D.s2.items[0]?"@rec_12_13":it===D.s2.items[3]?"@rec_12_14":null,it.t,"@rec_qnew_6"]:[[ "@rec_8_12","@rec_8_13",null,"@rec_8_14","@rec_8_15"][D.s2.items.indexOf(it)],it.t,"@rec_qnew_5"]]);
        var first = true;
        wire(box);$$(".lvl", box).forEach(function (b) {
          b.addEventListener("click", function () {
            if (box.dataset.done || b.classList.contains("wrong")) return;
            var n = +b.dataset.n, diff = Math.abs(n - it.lv), okay = L.length === 3 ? diff === 0 : diff <= 1;
            if (okay) {
              box.dataset.done = 1; $("#meter").style.visibility="visible";setHeat(it.lv,true); if(it.quiet)ACT.mode("quiet"); b.classList.add("right"); good(b, first);
              fb(box, "good", diff === 0 ? "✅ בדיוק!" : "✅ קרוב מאוד! אין תשובה אחת מדויקת, וזה בסדר.");
              if (it.lv <= 2 && L.length > 3 || it.lv === 1 && L.length === 3) fb(box, "good", (diff === 0 ? "✅ בדיוק! " : "✅ קרוב מאוד! ") + "כשהכעס עוד קטן, הכי קל לבחור מה לעשות איתו.");
              if (it.quiet) fb(box, "good", (diff === 0 ? "✅ בדיוק! " : "✅ קרוב מאוד! ") + "מבחוץ זה נראה שקט, אבל בפנים הכעס חזק. לכן כדאי לשאול.");
              V([diff === 0 ? "@exact" : "@s2_close", it.quiet ? "@s2_quiet" : (it.lv <= 2 && L.length > 3 || it.lv === 1 && L.length === 3) ? "@s2_small" : null]);
              nextBtn(box);
            } else { first = false; b.classList.add("wrong"); bad(b); V(LV==="old"?[it.quiet?"@s2_quiet":"@s2_rule","@try"]:[it.quiet ? "@s2_noq" : "@s2_no"]); var right = L.filter(function (l) { return l.n === it.lv; })[0] || L.filter(function (l) { return Math.abs(l.n - it.lv) <= 1; })[0];
              fb(box, "try", "🤔 מה " + D.hero + " אומר על מה שקורה לו בפנים? " + (it.quiet ? "גם כעס שקט יכול להיות חזק." : "כמה קל לו עכשיו לחשוב?")); }
          });
        });
      });
    });
    return steps;
  }

function signStory(box){
 const hero=LV==="young"?"el":"dr"
 const pictures=["calm","think","happy"].map(p=>"art/"+hero+"_"+p+".webp")
 pictures.forEach(src=>{const img=new Image();img.src=src})
 fb(box,"good",'<div class="signFilm"></div>')
 const stage=$(".signFilm",box)
 const lines=[
   [0,"אצל כל אחד הכעס מרגיש קצת אחרת.",3200],
   [1,"לפעמים מרגישים סימן אחד, ולפעמים כמה יחד.",5000],
   [1,"לא צריך להרגיש את כולם.",2200],
   [2,"מה חשוב?",1500],
   [2,"לשים לב איזה סימן מופיע אצלך.",3300]
 ]
 const parts=lines.map(([beat,text,ms],i)=>({beat,text,ms,clips:["@rec_5_"+(i+2)]}))
 function draw({beat,text},i){
   if(!stage.isConnected)return
   if(stage.dataset.beat!==String(beat)){
     stage.dataset.beat=beat
     stage.innerHTML='<div class="idea"><div class="idea-friend"><img src="'+pictures[beat]+'" alt=""></div><div class="idea-note"><small>'+["✦ איך זה מרגיש?","✦ אחד או כמה?","✦ מה חשוב?"][beat]+'</small><strong></strong></div></div><div class="signDots" aria-hidden="true">'+[0,1,2].map(n=>'<i class="'+(n===beat?"current":"")+'"></i>').join("")+'</div>'
   }
   const label=$("small",stage),message=$("strong",stage)
   label.hidden=i===3
   message.textContent=text
   stage.classList.toggle("attention",i===3)
   if(i===4)$(".idea-friend img",stage).classList.add("signNod")
   if(!i)stage.scrollIntoView({block:"nearest",behavior:"smooth"})
 }
 VOX.scene(parts,draw,()=>{})
 nextBtn(box)
}

function st3(){
 const cards=D.s3.cards.filter(c=>c.y)
 return [()=>{
 const text=D.hero+" מרגיש לחץ בראש וקשה לו לשבת בשקט. איזה סימן זיהיתם?"
 const box=frame(text,'<div class="cards"></div>')
 S.total++
 shuffle([cards[1],cards[2],cards[0]]).forEach(c=>{
 const b=document.createElement("button");b.className="sig";b.textContent=c.em+" "+c.t;$(".cards",box).append(b)
 b.onclick=()=>{if(c===cards[0]){bad(b);V(["@try","@rec_qnew_7"]);fb(box,"try","גם הפנים יכולות להתחמם. מה הוא מרגיש הפעם?");return}
 $$(".sig",box).forEach(x=>x.disabled=true); b.classList.add("on");good(b,true);signStory(box)}
 });V([[LV==="old"?"@new2":"@new1","@rec_qnew_7"]])
 },()=>{
 const box=frame("איזה סימן מופיע אצלך?",'<div class="cards"></div><button class="btn ghost small" id="skip">עוד לא בטוח לי · דילוג</button>')
 cards.forEach(c=>{const b=document.createElement("button");b.className="sig";b.textContent=c.em+" "+c.t;$(".cards",box).append(b)
 b.onclick=()=>{P.alarm=b.textContent;saveP();$$(".sig",box).forEach(x=>x.classList.toggle("on",x===b));$("#skip").hidden=true;fb(box,"good","הסימן שבחרת יופיע בתוכנית שלך.");if(!$(".next",box))nextBtn(box);V([c.t])}})
 $("#skip").onclick=()=>{P.alarm="";saveP();advance()};V([["@rec_qnew_8","@skip"],...cards.map(c=>c.t)])
 }]
}
function vessel(id,label,branch){
 const blue=id==="water",light=blue?"#94faff":"#fff39d",dark=blue?"#1664dd":"#ed7906",mid=blue?"#13c7ff":"#ffc521"
 return `<button class="vessel ${id}" type="button" aria-label="${branch?label:"בקבוק "+label}" disabled>
 ${branch?'<img draggable="false" class="flask" src="art/stick.webp" alt="">':`<svg class="flask" viewBox="0 0 100 170" aria-hidden="true">
 <defs>
 <linearGradient id="${id}glass"><stop stop-color="#9877cc"/><stop offset=".21" stop-color="white"/><stop offset=".45" stop-color="#bfb4eb"/><stop offset=".8" stop-color="#776bb3"/><stop offset="1" stop-color="#fff"/></linearGradient>
 <linearGradient id="${id}fill" x2="1" y2=".3"><stop stop-color="${dark}"/><stop offset=".27" stop-color="${light}"/><stop offset=".52" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
 </defs>
 <path d="M33 10H67V39C67 53 92 49 92 79V142Q92 164 71 164H29Q8 164 8 142V79C8 49 33 53 33 39Z" fill="url(#${id}glass)" fill-opacity=".65" stroke="#fff" stroke-width="3"/>
 <path d="M13 77Q29 68 50 76T87 75V143Q87 159 71 159H29Q13 159 13 143Z" fill="url(#${id}fill)"/>
 <ellipse cx="50" cy="76" rx="36" ry="6" fill="${light}" opacity=".8"/>
 <rect x="27" y="6" width="46" height="13" rx="6" fill="url(#${id}glass)" stroke="white" stroke-width="2"/>
 <path d="M42 26V42Q42 52 29 59M19 85V134" fill="none" stroke="white" opacity=".72" stroke-width="6" stroke-linecap="round"/>
 <circle cx="51" cy="115" r="25" fill="#fff9e8" stroke="${dark}" stroke-width="3"/>
 <path d="M51 96Q26 129 51 132Q76 129 51 96" fill="${dark}"/><path d="M45 117Q42 122 48 125" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/>
 </svg>`}
 <span>${label}</span></button>`
}
function hearth(oil,fuel){
 return `<div id="actions"><canvas id="camp" width="640" height="280" aria-label="מדורת הכעס"></canvas>
 ${vessel("fuel",fuel,!oil)}${vessel("water","מים",false)}
 <svg id="streams" aria-hidden="true" viewBox="0 0 640 280">
 ${["#ffc229","#43dfff"].map((c,i)=>`<g transform="${i?'translate(640 0) scale(-1 1)':'translate(0 0)'}" stroke-linecap="round" fill="none">
 <path pathLength="100" d="M230 83 Q290 108 320 220" stroke="${c}" stroke-width="15"/>
 <path pathLength="100" d="M230 81 Q290 106 320 218" stroke="white" opacity=".77" stroke-width="4"/>
 </g>`).join("")}</svg></div>`
}
async function pour(b,k,branch){
 if(matchMedia("(prefers-reduced-motion: reduce)").matches)return
 const vessel=$(".flask",b),side=k?-1:1
 const pose=branch?"translate(240%,55%) rotate(62deg)":"translate("+side*73+"%,-36.5%) rotate("+side*112+"deg)"
 vessel.animate([{transform:"none"},{transform:pose,offset:.33},{transform:pose,offset:.74},{transform:"none"}],{duration:1150,easing:"ease-in-out"})
 if(!branch)for(const path of $$("#streams g")[k].children){
   path.animate([{strokeDashoffset:100},{strokeDashoffset:0,offset:.32},{strokeDashoffset:0,offset:.68},{strokeDashoffset:-100}],{duration:620,delay:370})
 }
 await new Promise(resolve=>setTimeout(resolve,branch?390:565))
}


function st4(){

 const oil=LV==="old",fuel=oil?"שמן":"ענף"
 const reason=oil?"להוסיף שמן למדורה זה ביטוי. הכוונה היא להחמיר את המצב.":"כשמוסיפים ענף למדורה, האש גדלה. גם מחשבה יכולה להגדיל את הכעס."
 const water="מחשבה שעוזרת להירגע היא כמו מים שמקררים את האש."
 return shuffle(D.s4).slice(0,2).map(it=>()=>{
 const thoughts=it.th.slice().sort((a,b)=>b[1]-a[1]);let i=0,first=true,solved=false
 S.heat=3
 const box=frame("",'<div class="story-txt">'+esc(it.sit)+'</div><details id="why"><summary>למה '+fuel+' או מים?</summary><p id="fuelText">'+reason+'</p><p id="waterText">'+water+'</p></details><div id="thought" class="q"></div>'+hearth(oil,fuel)+'<div id="prompt" aria-live="polite"></div><div id="out" role="status"></div><button class="btn ghost" id="more" hidden>למחשבה הבאה ←</button>')
 const camp=$("#camp"),burn=fireplace(camp),buttons=$$("#actions button")
 let pose="think"
 function react(hot){
   pose=hot?(oil?"fire":"stomp"):"calm"
   for(const img of $$("#thought .thinker, #out .idea-friend img")){
     img.src="art/"+(oil?"dr_":"el_")+pose+".webp"
     img.alt=D.hero+(hot?" כועס יותר":" נרגע")
   }
 }
 const why=$("#why"),prompt=$("#prompt"),thought=$("#thought"),out=$("#out"),more=$("#more")
 function part(text,...clips){return {text,clips}}
 function show(){
  S.total++;first=true;solved=false;more.hidden=true;out.textContent="";thought.textContent="";prompt.textContent=""
  buttons.forEach(b=>b.disabled=true);setHeat(3);burn(3)
  let steps=[]
  if(!i)steps.push(part("story",it.sit),part("why",oil?"@rec_qnew_10":"@rec_qnew_9"),part("fuel","@rec_6_"+(oil?1:0)),part("water","@rec_6_2"))
  steps.push(part("thought",thoughts[i][0]),part("question",oil?"@rec_qnew_12":"@rec_qnew_11",oil?"@oilPick":"@branchPick"))
  if(!i)steps.push(part("drag","@drag"))
  VOX.scene(steps,({text})=>{
    why.open=FUN.isMuted()||text==="why"||text==="fuel"||text==="water"
    $("#fuelText").hidden=text==="why"||text==="water";$("#waterText").hidden=text==="why"||text==="fuel"
    if(text==="thought"){
      thought.innerHTML='<img class="thinker" alt="'+esc(D.hero)+' חושב" src="art/'+(oil?'dr':'el')+'_think.webp?v=pose2"><span class="think-cloud">'+esc(thoughts[i][0])+'</span>'
      thought.scrollIntoView({block:"nearest",behavior:"smooth"})
    }
    if(text==="question")prompt.textContent="מה יקרה לאש אם "+D.hero+" יחשוב ככה? בחרו "+fuel+" או מים."
    if(text==="drag")prompt.textContent="אפשר לגרור למדורה או ללחוץ על הבחירה שלכם."
  },()=>{buttons.forEach(b=>b.disabled=false);prompt.textContent="מה יקרה לאש אם "+D.hero+" יחשוב ככה? בחרו "+fuel+" או מים.";$("#actions").scrollIntoView({block:"nearest"})})
 }
 buttons.forEach((b,k)=>{
 let start,drag=false;b.style.touchAction="none"
 b.onpointerdown=e=>{start=[e.clientX,e.clientY];drag=false;b.setPointerCapture(e.pointerId)}
 b.onpointermove=e=>{if(!start)return;let x=e.clientX-start[0],y=e.clientY-start[1];if(Math.hypot(x,y)>7)drag=true;if(drag)b.style.transform="translate("+x+"px,"+y+"px)"}
 b.onpointercancel=()=>{start=null;b.style.transform=""}
 b.onpointerup=e=>{let r=camp.getBoundingClientRect();b.onpointercancel();if(drag&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)act()}
 b.onclick=e=>{if(!drag||!e.detail)act()}
 async function act(){if(b.disabled||camp.busy)return;camp.busy=true;let hot=1-k,ok=hot===thoughts[i][1]

 const turn=i
 await pour(b,k,hot&&!oil)
 if(!camp.isConnected||turn!==i){camp.busy=false;return}
 setTimeout(()=>camp.busy=false,590)
 const h=hot?5:1
 burn(h);setHeat(h);react(hot)
 const effect=hot?(oil?"השמן הגדיל את האש.":"הענף הגדיל את האש."):"המים הקטינו את האש."
 camp.setAttribute("aria-label",effect)
 if(solved){prompt.textContent=effect;return}
 if(ok){solved=true;good(b,first)}
 else{bad(b);first=false}
 let msg=ok?(hot?"המחשבה הזאת מלבה את הכעס.":"המחשבה הזאת עוזרת להירגע."):(hot?"האם המחשבה דווקא עוזרת להירגע?":"מה במחשבה עלול להרגיז עוד יותר?")
 
 if(!ok){out.textContent=effect+" "+msg;V(["@try"]);return}
 prompt.textContent=""
 const feedback=[part(msg,hot?"@rec_6_3":"@rec_6_4")]
 if(i+1===thoughts.length)feedback.push(part("אותו דבר קרה, אבל המחשבה השתנתה. ראיתם מה קרה לאש?","@rec_6_6"))
 VOX.scene(feedback,p=>{out.innerHTML=idea(p.text,false,pose);out.scrollIntoView({block:"nearest"})},()=>{
   prompt.textContent="אפשר לנסות גם "+(hot?"מים":fuel)+" ולראות מה קורה לאש.";if(i+1<thoughts.length)more.hidden=false;else {reflection(box,it);nextBtn(box)}
 })
 }
 });$("#more").onclick=()=>{i++;show()};show()
 })
}
function fireplace(c){
 const x=c.getContext("2d"),rand=Math.random,p=[],reduced=matchMedia("(prefers-reduced-motion: reduce)").matches
 let target=3,h=3,wet=0,last=0
 function tick(t){if(!c.isConnected)return;requestAnimationFrame(tick);if(t-last<32)return;last=t
 h+=(target-h)*.16;x.globalCompositeOperation="source-over";x.fillStyle="#201635";x.fillRect(0,0,640,280)
 function glow(a,b,r,col){let g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,col);g.addColorStop(1,"transparent");x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)}
 glow(320,215,140+h*32,"#ff501098")
 for(let s of [-1,1]){x.save();x.translate(320,244);x.rotate(.15*s);x.fillStyle="#874428";x.fillRect(-110,-12,220,24);x.fillStyle="#d78b48";x.fillRect(-110,-12,220,5);x.restore()}
 x.globalCompositeOperation="lighter"
 for(let j=0;j<4;j++)p.push({a:320+(rand()-.5)*(70+h*14),b:228,v:rand()*3+2+h*1.3,life:1,s:rand()*2-1})
 for(let j=p.length-1;j>=0;j--){let q=p[j];q.b-=q.v;q.a+=(320-q.a)*.035+Math.sin(t/180+q.b/40)*2+q.s;q.life-=.042;if(q.life<=0){p.splice(j,1);continue}glow(q.a,q.b,3+q.life*20,q.life>.6?"#ff90008a":"#ff300054")}

 x.globalCompositeOperation="source-over"
 for(let layer=0;layer<3;layer++){
 let grad=x.createLinearGradient(0,232,0,232-42*h)
 grad.addColorStop(0,["#ff6814","#ffcb21","#fffac6"][layer]);grad.addColorStop(1,["#ef3920","#ff8d08","#fff374"][layer]);x.fillStyle=grad
 for(let j=-2;j<=2;j++){
 let a=320+j*(13+h*3),v=t/170+2*j+layer*.5,H=(15+h*41)*(1-Math.abs(j)*.22)*(1-layer*.28)*(.89+.1*Math.sin(v)),w=(17+h*4)*(1-layer*.2),s=14*Math.sin(v)
 x.beginPath();x.moveTo(a-w,222);x.bezierCurveTo(a-w*1.4,212-H*.42,a+s,220-H*.55,a+s*.9,226-H);x.bezierCurveTo(a+s+4,222-H*.55,a+w*1.4,222-H*.4,a+w,222);x.quadraticCurveTo(a,245,a-w,222);x.fill()
 }}
 if(wet>0){x.fillStyle="#67ccff";for(let j=0;j<16;j++){let u=(15-wet+rand()*3)/18;x.beginPath();x.arc(320+(j%2?1:-1)*u*(75+j*4),220-(35+j*3)*4*u*(1-u),3*(1-u)+1,0,Math.PI*2);x.fill()}wet--}
 }
 if(!reduced)requestAnimationFrame(tick)
 function paint(n){target=n;wet=n===1?15:0;if(n===5)h=Math.min(h,4.2);if(n===1)h=Math.max(h,1.7);if(reduced){x.fillStyle="#221631";x.fillRect(0,0,640,280);x.font=(55+n*30)+"px serif";x.textAlign="center";x.fillText("🔥",320,230)}}
 return paint
}

function personal(box,picked){
 const add=document.createElement("button")
 add.className="btn ghost";add.textContent="＋ הכלי שלי";$("#save").before(add)
 add.onclick=()=>{
 const idx=picked.indexOf(-1)
 if(idx<0&&picked.length>=3){fb(box,"info","כדי להוסיף כלי משלך, פנו מקום בלחיצה על אחד הכלים שבחרתם.");return}
 const dialog=document.createElement("dialog")
 dialog.innerHTML='<h2>הכלי שלי</h2><p>אפשר לכתוב, לצייר או לבחור ציור</p><input maxlength="45" aria-label="שם הכלי" placeholder="מה מרגיע אותי?"><div class="row"></div><canvas width="480" height="240" aria-label="ציור חופשי"></canvas><button class="btn small ghost" id="wipe">ניקוי הציור</button><div class="row"><button class="btn fire" id="keep">לבחור</button><button class="btn ghost" id="cancel">ביטול</button></div>'
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();V(["@draw"])
 const c=$("canvas",dialog),x=c.getContext("2d"),field=$("input",dialog)
 let drawn=false
 for(let s of ["🌳 טיול","🐶 משחק עם כלב","🧸 חיבוק","📖 סיפור","🎨 יצירה"]){let b=document.createElement("button");b.className="btn small ghost";b.textContent=s;b.onclick=()=>field.value=s;$(".row",dialog).append(b)}
 x.lineWidth=6;x.lineCap="round";x.strokeStyle="#6240ab"
 function move(e){let r=c.getBoundingClientRect();x.lineTo((e.clientX-r.left)*480/r.width,(e.clientY-r.top)*240/r.height);x.stroke();drawn=true}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);x.beginPath();move(e)}
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))move(e)}
 $("#wipe").onclick=()=>{x.clearRect(0,0,480,240);drawn=false}
 $("#cancel").onclick=()=>dialog.close()
 $("#keep").onclick=()=>{if(!field.value.trim()&&!drawn){field.focus();return}
 P.custom=field.value.trim()||"הציור שלי";P.sketch=drawn?c.toDataURL():null
 if(idx<0)picked.push(-1)
 add.textContent="✓ "+P.custom+" ×";dialog.close();$("#save").disabled=picked.length!==3}
 }
 add.addEventListener("click",e=>{let k=picked.indexOf(-1);if(k>=0){e.stopImmediatePropagation();picked.splice(k,1);add.textContent="＋ הכלי שלי";$("#save").disabled=true}},true)
}
  function st5() {
    var s5 = D.s5;
    return [function () {
      // נשימה
      S.heat = 4; var rounds = 0, extra = false;
      var box = frame("", '<p class="q">' + esc(s5.breathName) + '</p><p>' + esc(s5.breathHow) + '</p><div class="breath"><button class="bubble no-click" id="bub" type="button">לחצו והחזיקו</button><div class="breath-count" id="bc">סבב 1 מתוך 3</div></div>');
      ACT.mode("breath"); // כל התרגול: הדמות בתנוחת נשימה
      V2([LV==="old"?"@breathD":"@s5_breath", "@hold","@rec_21_4"]);
      var bub = $("#bub"), t0 = 0, timer = null, phase = "idle";
      function down(e) { e.preventDefault(); if (phase !== "idle") return; phase = "in"; t0 = Date.now(); ACT.mode("breathe-in"); bub.className = "bubble no-click in"; bub.textContent = "שואפים..."; FUN.sfx("whoosh"); V(["@in"]); timer = setTimeout(function () { bub.textContent = "ועכשיו עוזבים"; }, 2600); }
      function up() {
        if (phase !== "in") return; clearTimeout(timer);
        if (Date.now() - t0 < 2000) { phase = "idle"; ACT.mode("breath"); bub.className = "bubble no-click"; bub.textContent = "קצת יותר לאט 🙂 לחצו והחזיקו"; V(["@slower"]); return; }
        phase = "out"; ACT.mode("breathe-out"); bub.className = "bubble no-click out"; bub.textContent = "נושפים לאט..."; V(["@out"]);
        setTimeout(function () {
          if(!box.isConnected)return;rounds++;  ACT.mode("breath"); setHeat(Math.max(1, S.heat - 1)); FUN.sfx("good"); saveP();
          if (rounds < 3) { phase = "idle"; bub.className = "bubble no-click"; bub.textContent = "לחצו והחזיקו"; $("#bc").textContent = "סבב " + (rounds + 1) + " מתוך 3"; }
          else { bub.textContent = "🌬️"; $("#bc").textContent = ""; askFeel(); }
        }, 4000);
      }
      function askFeel() {
        var feels = [["😌 קצת יותר רגוע", "יופי ששמתם לב! נשימה איטית יכולה לעזור לגוף להירגע."], ["😐 בערך אותו דבר", "זה בסדר. לפעמים צריך עוד כמה נשימות, או כלי אחר. כל אחד שונה."], ["🤷 קשה לי לדעת", "זה בסדר. לפעמים קשה לשים לב למה שקורה בגוף."]];
        $("#different").hidden=true; V(["@rec_qnew_15", "@f_calm", "@f_same", "@f_dk"]);
        fb(box, "info", '<p class="q">תרגלתם נשימה איטית. מה אתם מרגישים עכשיו?</p><div class="opts feel">' + feels.map(function (f, k) { return '<button type="button" class="opt" data-k="' + k + '">' + f[0] + '</button>'; }).join("") + '</div><div id="feelRes"></div>');
        $$(".feel .opt", box).forEach(function (b) {
          b.addEventListener("click", function () {
            $$(".feel .opt", box).forEach(function (o) { o.classList.toggle("right", o === b); });
            FUN.sfx("pop"); if (+b.dataset.k === 0 && ACT) ACT.fx("nod"); V([["@s5_calm", "@s5_same", "@s3_hard"][+b.dataset.k]]);
            $("#feelRes").innerHTML = '<p class="mt">' + feels[+b.dataset.k][1] + '<br>אפשר לנסות שוב, או לבחור כלי אחר.</p><div class="row mt"><button class="btn water" type="button" id="again3">🔄 עוד סבב</button><button class="btn fire" type="button" id="go3">הלאה ←</button></div>';
            $("#again3").addEventListener("click", function () { $("#different").hidden=false;extra = true; rounds = 2; phase = "idle"; bub.className = "bubble no-click"; bub.textContent = "לחצו והחזיקו"; $("#bc").textContent = "עוד סבב"; box.querySelector(".fb").className = "fb"; });
            $("#go3").addEventListener("click", function () { ACT.mode(null); advance(); });
          });
        });
      }
      box.insertAdjacentHTML("beforeend",'<div class="row"><button class="btn small ghost" id="different">מתאים לי כלי אחר</button></div>')
      $("#different").onclick=()=>{clearTimeout(timer);ACT.mode(null);advance()}
      bub.onkeydown=e=>{if(e.key===" "||e.key==="Enter")down(e)}
      bub.onkeyup=e=>{if(e.key===" "||e.key==="Enter")up()}
      bub.addEventListener("pointerdown", down); bub.addEventListener("pointerup", up); bub.addEventListener("pointerleave", up); bub.addEventListener("pointercancel", up);
    }, function () {
      // ספירה
      S.heat = 2; S.total++;
      var n = s5.count, seq = []; for (var k = 1; k <= n; k++) seq.push(k); if (s5.back) seq.reverse();
      var box = frame("", '<p class="q">' + (s5.back ? "סופרים לאחור! לחצו על המספרים מ-" + n + " עד 1." : "סופרים! לחצו על המספרים מ-1 עד " + n + ".") + '</p><div class="numfield" id="nf"></div>');
      var nf = $("#nf"), idx = 0, first = true;
      V2([s5.back ? "@countD" : "@s5_count"]);
      shuffle(seq).forEach(function (v, k) {
        var b = document.createElement("button"); b.type = "button"; b.className = "num"; b.textContent = v;
        b.style.right = (6 + (k % 4) * 23 + Math.random() * 6) + "%"; b.style.top = (6 + Math.floor(k / 4) * 30 + Math.random() * 8) + "%";
        b.style.animationDelay = (Math.random() * 2) + "s";
        b.addEventListener("click", function () {
          if (v === seq[idx]) {
            idx++; b.classList.add("gone"); FUN.sfx("star", idx % 5); b.disabled=true;
            if (idx % Math.ceil(n / 3) === 0) setHeat(S.heat - 1);
            if (idx === n) { if (first) S.right++; P.xp += 15; saveP(); setHeat(1); FUN.confettiAt($("#heroBox"), 20); V(["@s5_countok"]); fb(box, "good", "✅ כל הכבוד! ספירה איטית נותנת לגוף ולראש עוד רגע, לפני שבוחרים מה לעשות."); nextBtn(box); }
          } else { first = false; bad(b); }
        });
        nf.appendChild(b);
      });
    }, function () {
      // בחירת כלים אהובים
      S.heat = 0; S.total++; S.right++;
      var box = frame("", '<p class="q">בחרו 3 כלים שמתאימים לכם כדי להרגיע את הכעס:</p><div class="tools cards">' +
        D.tools.map(function (t, k) { return '<button type="button" class="sig" data-k="' + k + '"><b>' + t[0] + '</b>' + esc(t[1]) + '</button>'; }).join("") +
        '</div><div class="row mt"><button class="btn fire" id="save" type="button" disabled>שומרים בארגז 🧰</button></div>');
      var picked = []; personal(box,picked);
      V2(["@s5_tools","@rec_qnew_16",...D.tools.map(t=>t[1])]);
      $$(".sig", box).forEach(function (b) {
        b.addEventListener("click", function () {
          var k = +b.dataset.k, at = picked.indexOf(k);
          if (at >= 0) { picked.splice(at, 1); b.classList.remove("on"); }
          else if (picked.length < 3) { picked.push(k); b.classList.add("on"); FUN.sfx("pop"); V([D.tools[k][1]]); }
          $("#save").disabled = picked.length !== 3;
        });
      });
      $("#save").addEventListener("click", function () {
        P.drawing=picked.includes(-1)?P.sketch:null; P.firstTool=""; P.tools = picked.map(function (k) { return k===-1 ? P.custom : D.tools[k][0] + " " + D.tools[k][1]; }); P.xp += 15; saveP();
        FUN.sfx("unlock"); FUN.confettiAt($("#heroBox"), 24); this.remove();box.querySelectorAll("button").forEach(b=>b.disabled=true);
        V(["@s5_saved"]); fb(box, "good", "🧰 הכלים שלכם נשמרו: <b>" + P.tools.map(esc).join(" · ") + "</b>");
        nextBtn(box);
      });
    }];
  }

  // 6. שלושת היועצים
  function st8() {
    return shuffle(D.boss).slice(0,1).map(function (it) {
      return function () {
        var labels = ["🔎 סימן", "🤝 מה עוזר?", "💭 מחשבה", "💬 אומרים"], phase = 0;
        S.heat = 1;
        var box = frame("", '<div class="boss-steps" id="bs">' + labels.map(function (l, k) { return '<span data-k="' + k + '">' + l + '</span>'; }).join("") + '</div>' +
          '<div class="story-txt"><small>מה קרה?</small>' + esc(it.story) + '</div><div id="bz"></div>');
        function mark() { $$("#bs span").forEach(function (s, k) { s.className = k < phase ? "done" : k === phase ? "on" : ""; }); }
        function q(text, list, then) {
          S.total++; mark(); var z = $("#bz"); z.innerHTML = '<p class="q">' + text + '</p>'; var f = box.querySelector(".fb"); if (f) f.className = "fb";
          var ord = shuffle(list.map(function (_, k) { return k; }));
          V2([phase===0?"@rec_qnew_17":phase===2?"@rec_qnew_21":LV==="young"?"@rec_qnew_22":"@rec_qnew_23"].concat(ord.map(function (k) { return list[k][0]; })));
          z.classList.toggle("thought-options",phase===2);
          choice(z, ord.map(function (k) { return list[k][0]; }), function (k) { return list[ord[k]][1] === 1; }, function () { setTimeout(()=>{if(box.isConnected)then()},650); },phase===2?t=>'<span class="think-cloud">'+esc(t)+'</span>':null)
            .onWrong(function () { V(["@try"]); fb(box, "try", "🤔 נסו שוב."); });
        }
        function breathe() {
          if(!box.isConnected)return
          mark()
          const z=$("#bz"), little=LV==="young"
          const help=little?"אפשר לשבת איתי רגע? אני עדיין כועס.":"אני כועס וקשה לי לחשוב. אפשר לעזור לי לבחור מה לעשות?"
          const tools=P.tools.filter(t=>!t.includes("נשימ")&&!t.includes("מבוגר"))
          const choices=[{title:"🌬️ "+D.s5.breathName,tip:D.s5.breathHow,sound:little?"@s5_breath":"@breathD"},
            {title:"🤝 לבקש עזרה",tip:help,sound:"@rec_21_2",help:true}]
          tools.forEach(t=>choices.push({title:t,tip:"אפשר לנסות עכשיו או להראות בתנועה איך זה נראה.",sound:D.tools.find(a=>a.join(" ")===t)?.[1]}))
          function menu(){
            V([little?"@rec_qnew_18":"@rec_qnew_19",...choices.map(t=>t.sound).filter(Boolean)])
            ACT.mode("think")
            z.innerHTML='<p class="q">מה יכול לעזור ל'+D.hero+' עכשיו?</p><div class="pauseChoices"></div>'
            choices.forEach((item,i)=>{
              let b=document.createElement("button");b.className="opt";b.textContent=item.title
              if(item.title===P.custom&&P.drawing){let pic=new Image();pic.src=P.drawing;pic.alt="הציור שלי";b.append(pic)}
              b.onclick=()=>practice(item,i)
              $(".pauseChoices",z).append(b)
            })
          }
          function practice(item,i){
            ACT.mode(i===0?"breath":"think")
            V(item.help?[little?"@rec_22_0":"@rec_23_0","@rec_qnew_20"]:[item.sound,"@rec_21_4","@rec_21_5"])
            z.innerHTML='<div class="practice"><h3>'+esc(item.title)+'</h3><p>'+esc(item.tip)+'</p><div id="demo"></div><div class="row"><button class="btn ghost small" id="changeTool">מתאים לי כלי אחר</button><button class="btn fire small" id="ready">אפשר להמשיך</button></div></div>'
            const demo=$("#demo",z)
            if(!i){
              demo.innerHTML='<button class="bubble no-click" id="oneBreath">נשימה בקצב שלי</button>'
              const breath=$("#oneBreath",demo)
              breath.onclick=()=>{
                const inhale=breath.dataset.in!=="yes"
                breath.dataset.in=inhale?"yes":"no"
                ACT.mode(inhale?"breathe-in":"breathe-out")
                breath.className="bubble no-click "+(inhale?"in":"out")
                breath.textContent=inhale?"לחצו לנשיפה":"עוד נשימה?"
                V([inhale?"@in":"@out"])
              }
            }else if(item.help){
              demo.innerHTML='<button class="btn ghost small">מה המבוגר יכול לומר?</button>'
              $("button",demo).onclick=()=>{V([["@rec_24_0","@rec_24_1"],"@rec_21_5"]);demo.textContent="אני כאן איתך. מותר לכעוס. נחליט יחד מה לעשות כשיתאים לך."}
            }
            $("#changeTool").onclick=menu
            $("#ready").onclick=()=>{
              ACT.mode(null);P.firstTool=item.title;saveP()
              phase=2
              q("איזו מחשבה מקררת את האש?", it.th, function () {
                setHeat(1);phase=3;q("מה "+D.hero+" יכול להגיד או לעשות?",it.say,done)
              })
            }
          }
          menu()
        }
        function done(){
          if(!box.isConnected)return
          phase=4;mark()
          P.xp+=15;saveP();FUN.sfx("win");FUN.confettiSides(28)
          $("#bz").innerHTML="";V([LV==="young"?"@rec_21_6":"@rec_21_7"])
          fb(box,"good",idea("גם אם "+D.hero+" עדיין כועס, הוא יכול להגיד מה חשוב לו בלי לפגוע."))
          nextBtn(box)
        }

        S.intro = (S.intro || []).concat(S.at === 0 ? [it.story] : [it.story]);
        q("איזה סימן בגוף יכול להופיע עכשיו?", it.alarm, function () { phase = 1; breathe(); });
      };
    });
  }

  /* ---------- סיום תחנה ---------- */
  function finishStation() {
    var i = S.i, stars = 3, was = P.stars[i] || 0;
    P.stars[i] = Math.max(was, stars);
    var unlockedNew = null;
    if (P.unlocked < i + 2 && i + 1 <= STATIONS.length) { P.unlocked = i + 2; unlockedNew = i + 1; }
    saveP();
    var lines = ["כעס מספר לנו מה חשוב לנו.", "אותו מצב יכול להביא כעס קטן או גדול.", "הסימנים של הכעס עוזרים לשים לב מוקדם.", "המחשבה יכולה להגדיל או לקרר את הכעס.", "אם כלי אחד לא עוזר, אפשר לנסות כלי אחר או לבקש עזרה.", "גם כשעדיין כועסים, אפשר להגיד מה חשוב לנו בלי לפגוע."];
    app.innerHTML = '<div class="result card">' + '<h2>' + STATIONS[i].icon + ' כל הכבוד!</h2>' + idea(lines[i],true) + '<div id="stars"></div>' +
      '<p class="star-why">'+["מה היה חשוב ל"+D.hero+"?","איך אפשר לדעת שמישהו כועס גם כשהוא שקט?","אפשר לשים לב אפילו לסימן אחד.","אפשר לבדוק מה קרה לפני שמחליטים למה זה קרה.","מה אפשר לנסות אם הכלי הראשון לא עוזר?","למי אפשר לפנות אם עדיין קשה?"][i]+'</p>' +
      '<p>⚡ +' + (P.xp - S.xp0) + ' נקודות</p><div class="row mt"><button class="btn fire" id="toMap" type="button">' + (i === STATIONS.length - 1 ? "לתוכנית ולתעודה 🏆" : "למפה 🗺️") + '</button><button class="btn ghost" id="again" type="button">🔄 שוב</button></div></div>';
    ACT = mount($("#hR"), heroKind()); later(function (a) { a.fx("nod"); }, 900);
    V([i === STATIONS.length - 1 ? "@finish" : i === 4 ? "@s5_saved" : "@well","@summary_"+i,[LV==="young"?"@rec_qnew_1":"@rec_qnew_2","@rec_qnew_26","@summary_6","@summary_7","@rec_qnew_27","@rec_qnew_28"][i]]);
    FUN.revealStars($("#stars"), stars); FUN.sfx("fanfare"); FUN.confettiSides(36);
    $("#toMap").addEventListener("click", function () { if (i === STATIONS.length - 1) finale(); else map(unlockedNew); });
    $("#again").addEventListener("click", function () { runStation(i); });
    top();
  }

  /* ---------- תוכנית אישית ותעודה ---------- */
  function finale() {
    var tot = P.stars.reduce(function (a, b) { return a + (b || 0); }, 0);
    app.innerHTML = '<div class="plan" id="plan"><h2>📋 התוכנית שלי לכעס</h2>' +
      '<div class="pr"><b>💬</b><div><h3>מותר לי לכעוס</h3><p>הכעס עוזר לי לשים לב למה שחשוב לי. אפשר לבקש עזרה ולשמור על עצמי ועל אחרים.</p></div></div>' +
      '<div class="pr"><b>🔎</b><div><h3>הסימן שלי</h3><p>' + esc(P.alarm || "אפשר לגלות אותו בפעם הבאה") + '</p></div></div>' +
      '<div class="pr"><b>🧰</b><div><h3>הכלים שלי להרגעה</h3>'+(P.firstTool?'<p><b>הכלי שניסיתי באתגר</b> · '+esc(P.firstTool)+'</p>':'')+'<p>' + (P.tools.length ? P.tools.map(esc).join(" · ")+(P.drawing?'<br><img width="160" src="'+esc(P.drawing)+'">':"") : "עוד לא נבחרו (תחנה 5)") + '</p></div></div>' +
      '<div class="pr"><b>💧</b><div><h3>מחשבה שמקררת</h3><p class="think-cloud">אולי יש עוד הסבר למה שקרה?</p></div></div>' +
      '<div class="pr"><b>💬</b><div><h3>מה אני רוצה לומר?</h3>'+(P.example?'<p>דוגמה מהמשחק · ״'+esc(P.example)+'״</p>':'')+'<p>אני כועס/ת כש... <input id="p1" maxlength="60" placeholder="מה קרה?" value="' + esc(P.s1 || "") + '"></p><p>ואני רוצה... <input id="p2" maxlength="60" placeholder="מה אני רוצה?" value="' + esc(P.s2 || "") + '"></p></div></div>' +
      '<div class="pr"><b>🤝</b><div><h3>ממי אפשר לבקש עזרה?</h3><p>אפשר לומר ״קשה לי עכשיו. אפשר להיות איתי רגע?״</p><div class="row" id="support"></div></div></div></div><div id="cert"></div>';
    for(let title of ["מישהו בבית","מישהו בצוות החינוכי","מבוגר אחר שסומכים עליו"]){
      const b=document.createElement("button");b.className="btn small ghost";b.textContent=title
      b.setAttribute("aria-pressed",P.support===title)
      b.onclick=()=>{P.support=P.support===title?"":title;saveP();$$("button",$("#support")).forEach(x=>x.setAttribute("aria-pressed",x.textContent===P.support))}
      $("#support").append(b)
    }
    V([/^@rec_2[56]_\d$/.test(P.exampleClip)?P.exampleClip:null,"@rec_qnew_24","@rec_qnew_25","@plan"]);
    app.insertAdjacentHTML("beforeend",'<p class="row"><a class="btn ghost" href="https://hagitcbt.co.il/games/sea-of-emotions/">להמשך התרגול עם הדולפין בים הרגשות 🐬</a></p>'); $("#p1").addEventListener("input", function () { P.s1 = this.value; saveP(); });
    $("#p2").addEventListener("input", function () { P.s2 = this.value; saveP(); });
    FUN.renderCertificate({
      el: $("#cert"), title: D.kind === "dragon" ? "מאלף/ת אש מוסמך/ת" : "חבר/ה של פרדי הפיל",
      line: "למדתי לשים לב לכעס, לתרגל הרגעה, לבדוק את המחשבה ולהגיד במילים מה אני רוצה.",
      skill: "🔥 " + D.ranks[D.ranks.length - 1], stars: tot, maxStars: STATIONS.length * 3,
      chars: [CHARS.happy(heroKind()), "art/ic_peak.webp"],
      onAgain: function () { FUN.save(key(), null); loadP(); P.seenIntro = 1; saveP(); map(); }, onMap: function () { map(); }
    });
    top();
  }

  /* ---------- כפתורים קבועים ---------- */
  FUN.bindMute($("#soundBtn"), function (on) { if(window.VOX&&VOX.resumeScene)VOX.resumeScene();else if (!on && window.VOX) VOX.hush(); });
  if ($("#sayBtn")) $("#sayBtn").addEventListener("click", function () { if (window.VOX) VOX.again(); });
  $("#homeBtn").addEventListener("click", start);
  $("#mapBtn").addEventListener("click", function () { if (LV) map(); });
  start();
})();



