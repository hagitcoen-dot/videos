(function () {
  'use strict';
  var D = window.GAME_DATA;
  var root = document.getElementById('root');
  var KEY = 'echo-kingdom-v1';

  /* ---------- world data ---------- */
  var STATIONS = [
    null,
    { name: 'מעבדת השיקויים', ic: '🧪', x: 39, y: 85, word: 'אף פעם!' },
    { name: 'מגדל הזכוכית המגדלת', ic: '🔎', x: 26, y: 66, word: 'כלום!' },
    { name: 'מגדל השעון', ic: '🕰️', x: 64, y: 51, word: 'תמיד!' },
    { name: 'בית הספר לאבירים', ic: '🛡️', x: 31, y: 38, word: 'כולם!' },
    { name: 'בקתת הלב', ic: '💗', x: 46, y: 24, word: 'הכל!' },
    { name: 'גבעת הגביע', ic: '🏆', x: 64, y: 13, word: '' }
  ];
  var HEROES = {
    lior: { name: 'הנסיכה ליאור', short: 'ליאור', img: 'img/lior.webp' },
    omer: { name: 'האביר עומר', short: 'עומר', img: 'img/omer.webp' }
  };
  var ECHO_IMG = 'img/echo.webp';

  /* ---------- save ---------- */
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { S = null; }
  if (!S) S = { intro: false, hero: '', name: '', done: {}, stars: {}, stickers: [] };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function doneCount() { var n = 0; for (var i = 1; i <= 5; i++) if (S.done[i]) n++; return n; }
  function starCount() { var t = 0; for (var k in S.stars) t += S.stars[k]; return t; }
  function hud() {
    document.getElementById('hStars').textContent = '⭐ ' + starCount();
    document.getElementById('hColor').textContent = '🎨 ' + doneCount() + '/5';
  }
  function buddy() { return HEROES[S.hero === 'omer' ? 'lior' : 'omer']; }

  /* ---------- sound ---------- */
  var SFX = (function () {
    var ctx = null, muted = false;
    try { muted = localStorage.getItem(KEY + '-mute') === '1'; } catch (e) {}
    function ac() {
      if (muted) return null;
      if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); }
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    var bus = null;
    function out(c) { // soft "magic hall" echo bus: everything rings a little
      if (bus) return bus;
      var d = c.createDelay(1), fb = c.createGain(), wet = c.createGain(), lp = c.createBiquadFilter();
      d.delayTime.value = .19; fb.gain.value = .33; wet.gain.value = .35; lp.type = 'lowpass'; lp.frequency.value = 3200;
      bus = c.createGain(); bus.connect(c.destination); bus.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(c.destination);
      return bus;
    }
    function tone(f, dur, type, vol, delay, slide) {
      var c = ac(); if (!c) return;
      var t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .1, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
      o.connect(g); g.connect(out(c)); o.start(t); o.stop(t + dur + .03);
    }
    function bell(f, dur, vol, delay) { tone(f, dur, 'sine', vol, delay); tone(f * 2.76, dur * .5, 'sine', vol * .25, delay); tone(f * 5.4, dur * .25, 'sine', vol * .1, delay); }
    function sparkle(n, base, vol, delay) { for (var i = 0; i < n; i++) bell(base * Math.pow(2, (Math.random() * 14 | 0) / 12), .35, vol, (delay || 0) + i * .055); }
    return {
      muted: function () { return muted; },
      toggle: function () { muted = !muted; try { localStorage.setItem(KEY + '-mute', muted ? '1' : '0'); } catch (e) {} },
      tap: function () { bell(1175, .18, .045); },
      twinkle: function () { [1568, 1976, 2349, 3136].forEach(function (f, i) { bell(f, .4, .035, i * .07); }); },
      whoosh: function () { tone(500, .45, 'sine', .04, 0, 1600); sparkle(4, 1568, .02, .15); },
      thunk: function () { tone(330, .4, 'sine', .07, 0, 200); bell(196, .5, .04, .05); },
      echo: function () { // a magical call that rings back softer each time
        for (var i = 0; i < 5; i++) { var v = .09 * Math.pow(.6, i); bell(523, .5, v, i * .34); bell(415, .55, v * .8, i * .34 + .14); }
        tone(130, 1.6, 'sine', .05);
      },
      sad: function () { bell(523, .45, .06, 0); bell(466, .45, .06, .3); bell(392, .8, .06, .6); },
      good: function () { [784, 988, 1175, 1568].forEach(function (f, i) { bell(f, .45, .06, i * .07); }); },
      echoMark: function () { tone(1400, .5, 'sine', .04, 0, 500); sparkle(6, 1046, .025, .1); },
      combo: function () { [784, 988, 1175, 1568, 1976, 2349].forEach(function (f, i) { bell(f, .4, .05, i * .06); }); },
      hint: function () { bell(659, .4, .045); bell(587, .5, .04, .16); },
      star: function (i) { bell(1046 + i * 262, .6, .08); sparkle(3, 2093, .02, .1); },
      paint: function () { tone(400, .9, 'sine', .05, 0, 1600); [1046, 1318, 1568, 2093, 2637].forEach(function (f, i) { bell(f, .5, .04, .45 + i * .08); }); },
      fanfare: function () { [523, 659, 784, 1046, 1318, 1568].forEach(function (f, i) { bell(f, .7, .07, i * .1); }); sparkle(10, 1568, .025, .65); }
    };
  })();
  var muteBtn = document.getElementById('muteBtn');
  function syncMute() { muteBtn.textContent = SFX.muted() ? '🔇' : '🔊'; }
  muteBtn.onclick = function () { SFX.toggle(); syncMute(); };
  syncMute();

  /* ---------- fx ---------- */
  var app = document.getElementById('app');
  var cv = document.getElementById('fx'), cx = cv.getContext('2d'), parts = [], running = false;
  function confetti(x, y, n, stars) {
    var r = app.getBoundingClientRect(); cv.width = r.width; cv.height = r.height;
    x = x == null ? r.width / 2 : x; y = y == null ? r.height / 3 : y;
    var cols = ['#f472b6', '#fde68a', '#86efac', '#93c5fd', '#c4b5fd', '#fdba74'];
    for (var i = 0; i < (n || 90); i++) parts.push({ x: x, y: y, vx: (Math.random() - .5) * 11, vy: -Math.random() * 11 - 2, s: 5 + Math.random() * 6, c: cols[i % 6], r: Math.random() * 6, life: 90 + Math.random() * 40, star: stars && i % 3 === 0 });
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(function (p) { return p.life-- > 0 && p.y < cv.height + 20; });
    parts.forEach(function (p) {
      p.vy += .28; p.x += p.vx; p.y += p.vy; p.r += .2;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
      if (p.star) { cx.font = (p.s * 2.4) + 'px serif'; cx.fillText('✨', 0, 0); } else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      cx.restore();
    });
    if (parts.length) requestAnimationFrame(tick); else { running = false; cx.clearRect(0, 0, cv.width, cv.height); }
  }
  function rel(el) { var a = app.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2 }; }
  function floater(txt, el) {
    var p = rel(el), f = document.createElement('div'); f.className = 'floater'; f.textContent = txt;
    f.style.left = (p.x - 20) + 'px'; f.style.top = (p.y - 100) + 'px'; app.appendChild(f); setTimeout(function () { f.remove(); }, 1000);
  }
  function banner(txt) { var b = document.createElement('div'); b.className = 'combo'; b.textContent = txt; app.appendChild(b); setTimeout(function () { b.remove(); }, 1150); }
  function toast(t) { var el = document.createElement('div'); el.className = 'toast pop-in'; el.textContent = t; app.appendChild(el); setTimeout(function () { el.remove(); }, 2200); }
  function shake() { app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function setGrey(on) { document.body.classList.toggle('grey', !!on); }
  function sparkles(n) { var s = '<div class="sparkles">'; for (var i = 0; i < n; i++) s += '<i style="left:' + (Math.random() * 100) + '%;top:' + (Math.random() * 90) + '%;animation-delay:' + (-Math.random() * 3) + 's"></i>'; return s + '</div>'; }

  /* ---------- map ---------- */
  // grey: 'all' | 'none' | 'progress'
  function mapHTML(opt) {
    opt = opt || {};
    var grey = opt.grey || 'progress'; if (grey === 'none') opt.greyHidden = true;
    var holes = '';
    for (var i = 1; i <= 6; i++) {
      var open = grey === 'none' || (grey === 'progress' && (i <= 5 ? S.done[i] : doneCount() === 5));
      var st = STATIONS[i];
      holes += '<circle id="hole' + i + '" cx="' + (st.x * 9.03) + '" cy="' + ((st.y - 5) * 15.99) + '" r="' + (open ? 230 : 0) + '" fill="url(#soft)"/>';
    }
    var h = '<div class="mapwrap" id="mapwrap"><img class="map" src="img/map.webp" alt="">' +
      '<svg class="greyer" id="greyer" viewBox="0 0 903 1599" preserveAspectRatio="none" style="opacity:' + (opt.greyHidden ? 0 : 1) + '">' +
      '<defs><filter id="gs"><feColorMatrix type="saturate" values="0.06"/><feComponentTransfer><feFuncR type="linear" slope=".82"/><feFuncG type="linear" slope=".82"/><feFuncB type="linear" slope=".9"/></feComponentTransfer></filter>' +
      '<radialGradient id="soft"><stop offset=".6" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<mask id="m"><rect width="903" height="1599" fill="#fff"/>' + holes + '</mask></defs>' +
      '<image href="img/map.webp" width="903" height="1599" filter="url(#gs)" mask="url(#m)"/></svg>' +
      '<div class="vign"></div>';
    if (opt.words) for (var w = 1; w <= 5; w++) {
      var s2 = STATIONS[w], gone = grey === 'progress' && S.done[w];
      h += '<div class="echo-word wob' + (gone || opt.wordsHidden ? ' gone' : '') + '" id="word' + w + '" style="left:' + s2.x + '%;top:' + (s2.y - 9) + '%;animation-delay:' + (-w * .5) + 's">' + s2.word + '</div>';
    }
    if (opt.pins) {
      var next = nextStation();
      for (var k = 1; k <= 6; k++) {
        var p = STATIONS[k], d = k <= 5 && S.done[k], locked = k === 6 && doneCount() < 5;
        var stars = '';
        if (k <= 5) for (var z = 0; z < 3; z++) stars += '<span style="opacity:' + (z < (S.stars[k] || 0) ? 1 : .3) + '">⭐</span>';
        h += '<button class="pin' + (d ? ' done' : '') + (locked ? ' lock' : '') + (k === next ? ' next' : '') + '" data-st="' + k + '" style="left:' + p.x + '%;top:' + p.y + '%" aria-label="' + p.name + '">' +
          (k === 6 ? '🏆' : d ? '✓' : k) + '<span class="st">' + stars + '</span></button>';
      }
      if (S.hero) { var q = STATIONS[next]; h += '<img class="avatar-on-map bob" src="' + HEROES[S.hero].img + '" style="left:' + (q.x + (q.x > 50 ? -11 : 11)) + '%;top:' + (q.y + 3) + '%" alt="">'; }
    }
    return h + '</div>';
  }
  function nextStation() { for (var i = 1; i <= 5; i++) if (!S.done[i]) return i; return 6; }

  function talk(who, html) {
    var face, name;
    if (who === 'echo') { face = ECHO_IMG; name = 'אקו'; }
    else if (who === 'lior' || who === 'omer') { face = HEROES[who].img; name = HEROES[who].short; }
    else { var b = buddy(); face = b.img; name = b.short; }
    return '<div class="talk"><div class="face' + (who === 'echo' ? ' echo' : '') + '" style="background-image:url(' + face + ')"></div>' +
      '<div class="bubble pop-in"><span class="who">' + name + '</span>' + html + '</div></div>';
  }

  /* ---------- title ---------- */
  function title() {
    hud(); setGrey(false);
    root.innerHTML = '<div class="screen"><div class="scene">' + mapHTML({ grey: 'none' }) + sparkles(18) +
      '<div class="title pop-in"><h1>לא תמיד!<span>המסע של אקו</span></h1><div class="tag">רגע אחד הוא לא כל הסיפור</div></div>' +
      '<div class="cast"><img src="img/lior.webp" style="height:230px;margin-left:-30px" class="bob" alt="">' +
      '<img src="' + ECHO_IMG + '" style="height:120px;z-index:2;animation-delay:-.8s" class="bob" alt="">' +
      '<img src="img/omer.webp" style="height:230px;margin-right:-30px;animation-delay:-1.6s" class="bob" alt=""></div></div>' +
      '<div class="bar"><button class="big-btn pulse" id="play">' + (S.intro ? 'ממשיכים במסע ▶' : 'מתחילים את המסע ▶') + '</button></div></div>';
    document.getElementById('play').onclick = function () { SFX.twinkle(); if (S.intro) map(); else intro(0); };
  }

  /* ---------- intro ---------- */
  function intro(step) {
    var nextLabel = 'המשך ⬅', after = null;
    var scene = '', bar = '';
    if (step === 0) {
      setGrey(false);
      scene = mapHTML({ grey: 'none' }) + sparkles(14);
      bar = talk('lior', 'ברוכים הבאים ל<b>ממלכת הרגעים</b>! ✨<br>כאן כל רגע שקורה נשמר כאבן צבעונית בשבילים.');
    } else if (step === 1) {
      scene = mapHTML({ grey: 'none' }) +
        '<div class="target" style="left:22px;top:28%">🎯</div><div class="arrow" id="arrow" style="right:30px;top:34%;transform:rotate(180deg)">🏹</div>' +
        '<img src="img/omer.webp" style="position:absolute;right:-10px;bottom:0;height:250px;z-index:4;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))" alt="">';
      bar = talk('lior', 'היום יש טורניר אביב! 🏹<br>עומר מכוון למטרה ויורה...');
      nextLabel = '...';
      after = function () {
        var a = document.getElementById('arrow'), nx = document.getElementById('nx'); nx.style.visibility = 'hidden';
        setTimeout(function () {
          SFX.whoosh(); a.style.right = '72%'; a.style.top = '8%'; a.style.opacity = '.0';
          setTimeout(function () {
            SFX.thunk();
            root.querySelector('.bubble').innerHTML = '<span class="who">ליאור</span>החץ פספס את המטרה. 😮<br>זה קורה לכל מי שמתאמן.';
            nx.textContent = 'ואז...'; nx.style.visibility = 'visible';
          }, 1000);
        }, 700);
      };
    } else if (step === 2) {
      scene = mapHTML({ grey: 'all', greyHidden: true, words: true, wordsHidden: true }) +
        '<img class="echo-big pop-in" id="echoImg" src="' + ECHO_IMG + '" alt=""><div class="shout pre" id="shout">"אתה <button class="tapword" id="tapw">אף פעם</button> לא מצליח!"</div>';
      bar = talk('echo', 'אוי לא! אני חייב להזהיר את עומר, שלא יתאכזב שוב! אז אני צועק...<br><b>👆 געו במילה הכי גדולה בצעקה של אקו</b>');
      nextLabel = 'מה קרה?';
      after = function () {
        var nx = document.getElementById('nx'); nx.style.visibility = 'hidden';
        var tw = document.getElementById('tapw'), sh = document.getElementById('shout');
        sh.onclick = function (e) { if (e.target !== tw) { tw.classList.remove('nudge'); void tw.offsetWidth; tw.classList.add('nudge'); } };
        tw.onclick = function (e) {
          e.stopPropagation(); if (tw.disabled) return; tw.disabled = true; tw.classList.add('boom');
          SFX.echo(); shake(); sh.classList.remove('pre'); sh.classList.add('go');
          var c = rel(document.getElementById('echoImg'));
          for (var i = 0; i < 4; i++) (function (i) { setTimeout(function () { var r = document.createElement('div'); r.className = 'ring'; r.style.left = c.x + 'px'; r.style.top = (c.y - 40) + 'px'; app.appendChild(r); setTimeout(function () { r.remove(); }, 1400); }, i * 320); })(i);
          ['אף פעם...', 'אף פעם...', 'אף פעם...'].forEach(function (g, i) { setTimeout(function () { var e = document.createElement('div'); e.className = 'ghost'; e.textContent = g; e.style.left = (30 + i * 22) + '%'; e.style.top = (20 + i * 12) + '%'; e.style.fontSize = (30 - i * 6) + 'px'; app.appendChild(e); setTimeout(function () { e.remove(); }, 1900); }, 600 + i * 380); });
          setTimeout(function () {
            setGrey(true); document.getElementById('greyer').style.opacity = 1;
            root.querySelectorAll('.echo-word').forEach(function (w, i) { setTimeout(function () { w.classList.remove('gone'); SFX.echoMark(); }, 300 + i * 260); });
          }, 1500);
          setTimeout(function () {
            SFX.sad(); sh.classList.add('fade');
            root.querySelector('.bubble').innerHTML = '<span class="who">אקו</span>אופס... 😢 המילה הגדולה התגלגלה כהד לכל הממלכה,<br>ובכל מקום היא צועקת מילת ענק אחרת. הכל נהיה אפור!';
            nx.style.visibility = 'visible';
          }, 3600);
        };
      };
    } else if (step === 3) {
      setGrey(true);
      scene = mapHTML({ grey: 'all', words: true }) + '<img src="img/lior.webp" class="pop-in" style="position:absolute;left:-6px;bottom:0;height:250px;z-index:4;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))" alt="">';
      bar = talk('lior', 'יש לי את <b>מראת הרגעים</b> 🪞 היא מראה רק מה שבאמת קרה.<br>נעזור לאקו לענות להד במשפט מדויק, והצבע יחזור!');
      nextLabel = 'מי יוצא למסע? ⬅';
    } else {
      return pickHero();
    }
    root.innerHTML = '<div class="screen"><div class="scene">' + scene + '</div><div class="bar">' + bar +
      '<button class="big-btn" id="nx">' + nextLabel + '</button></div>' + (step < 2 ? '<button class="skip" id="sk">דילוג</button>' : '') + '</div>';
    document.getElementById('nx').onclick = function () { SFX.tap(); intro(step + 1); };
    var sk = document.getElementById('sk'); if (sk) sk.onclick = function () { setGrey(true); pickHero(); };
    if (after) after();
  }

  function pickHero() {
    setGrey(true);
    root.innerHTML = '<div class="screen"><div class="scene">' + mapHTML({ grey: 'all', words: true }) +
      '<div class="pick"><h2>מי יוצא/ת למסע?</h2><div class="heroes">' +
      ['lior', 'omer'].map(function (k) { return '<button class="hero' + (S.hero === k ? ' sel' : '') + '" data-h="' + k + '"><img src="' + HEROES[k].img + '" alt="">' + HEROES[k].name + '</button>'; }).join('') +
      '</div><input class="name-inp" id="nm" maxlength="20" placeholder="השם שלי לתעודה (לא חובה)" value="' + esc(S.name) + '">' +
      '<button class="big-btn pulse" id="go"' + (S.hero ? '' : ' style="visibility:hidden"') + '>יוצאים לדרך! 🗺️</button></div></div></div>';
    root.querySelectorAll('.hero').forEach(function (b) {
      b.onclick = function () {
        SFX.twinkle(); S.hero = b.getAttribute('data-h');
        root.querySelectorAll('.hero').forEach(function (x) { x.classList.toggle('sel', x === b); });
        document.getElementById('go').style.visibility = 'visible';
      };
    });
    document.getElementById('go').onclick = function () { S.name = document.getElementById('nm').value.trim(); S.intro = true; save(); SFX.whoosh(); map(); };
  }

  /* ---------- map screen ---------- */
  var MAPLINES = [
    'נתחיל ב<b>מעבדת השיקויים</b> 🧪<br>שם נלמד להבדיל בין למידה טובה להד ענק.',
    'שכונה אחת חזרה לצבע! 🎨<br>הבאה: <b>מגדל הזכוכית המגדלת</b> 🔎',
    'איזה יופי! הבא: <b>מגדל השעון</b> 🕰️',
    'עוד שתיים! הבא: <b>בית הספר לאבירים</b> 🛡️',
    'כמעט! נשארה <b>בקתת הלב</b> 💗',
    'כל הממלכה צבעונית! 🏆<br>נשאר לעזור לאקו ב<b>סערת ההדים</b>!',
    'עשינו את זה! הממלכה צבעונית, ואקו למד ללחוש. 💜'
  ];
  function map(paintId) {
    hud(); setGrey(doneCount() < 5);
    var n = doneCount() + (S.done[6] ? 1 : 0), next = nextStation();
    root.innerHTML = '<div class="screen"><div class="scene">' + mapHTML({ pins: true, words: true }) + '</div>' +
      '<div class="bar">' + talk('buddy', MAPLINES[n]) +
      (S.done[6] ? '<button class="big-btn pulse" id="goCert">🏅 התעודה שלי</button>' : '<button class="big-btn pulse" id="goNext">' + STATIONS[next].ic + ' ' + (next <= 5 ? STATIONS[next].name : 'סערת ההדים') + '</button>') + '</div></div>';
    root.querySelectorAll('.pin').forEach(function (p) { p.onclick = function () { SFX.tap(); openStation(+p.getAttribute('data-st')); }; });
    var gn = document.getElementById('goNext'); if (gn) gn.onclick = function () { SFX.tap(); openStation(next); };
    var gc = document.getElementById('goCert'); if (gc) gc.onclick = function () { SFX.tap(); certificate(); };
    if (paintId) paint(paintId);
  }
  function paint(id) {
    var hole = document.getElementById('hole' + id), word = document.getElementById('word' + id), pin = root.querySelector('.pin[data-st="' + id + '"]');
    hole.setAttribute('r', 0); word.classList.remove('gone');
    setTimeout(function () {
      SFX.echoMark(); word.classList.add('gone');
      setTimeout(function () {
        SFX.paint();
        var t0 = performance.now();
        (function grow(t) { var k = Math.min(1, (t - t0) / 1300); hole.setAttribute('r', 230 * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(grow); else { SFX.fanfare(); var c = rel(pin); confetti(c.x, c.y - 60, 120, true); if (doneCount() === 5) { setGrey(false); var h6 = document.getElementById('hole6'); h6.setAttribute('r', 230); } } })(t0);
      }, 600);
    }, 700);
  }
  function openStation(k) {
    if (k === 1) return station1();
    if (k === 2) return station2();
    if (k === 3) return station3();
    if (k === 4) return station4();
    if (k === 5) return station5();
    if (k === 6 && doneCount() < 5) return toast('🔒 קודם מחזירים צבע לכל השכונות');
    if (k === 6) return bossIntro();
    toast('🛠️ התחנה הזאת עוד בבנייה');
  }

  /* ---------- station 1: potion lab ---------- */
  var GIANT_RE = /(אף פעם|אף אחד|שום דבר|תמיד|כולם|הכל|כלום|לעולם|כל ה[^\s.,!?]+)/g;
  function stShell(inner, v) {
    var k = inner.lastIndexOf('<div class="bar"'), body = k >= 0 ? inner.slice(0, k) : inner, bar = k >= 0 ? inner.slice(k) : '';
    return '<div class="screen"><div class="st-bg' + (v ? ' ' + v : '') + '"></div><div class="st-scroll">' + body + '</div>' + bar + '</div>';
  }
  // keep new answer buttons in view on short phone screens
  new MutationObserver(function (ms) {
    var sc = root.querySelector('.st-scroll'); if (!sc || sc.scrollHeight <= sc.clientHeight + 4) return;
    for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t.id === 'opts' || t.id === 'ch') { setTimeout(function () { sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); }, 60); return; } }
  }).observe(root, { childList: true, subtree: true });
  function station1() {
    setGrey(true);
    root.innerHTML = stShell(
      '<div class="tut"><div style="text-align:center"><span class="st-title">🧪 מעבדת השיקויים</span></div>' +
      '<div class="ex pop-in"><span class="c-face" style="width:38px;height:38px;background-image:url(img/lior.webp)"></span><span>נגעתי בקדרה חמה, <b>אז אזהר מקדרות חמות</b></span><span class="tag g">🧪 למידה טובה</span></div>' +
      '<div class="ex pop-in" style="animation-delay:.25s"><span class="c-face" style="width:38px;height:38px;background-image:url(img/omer.webp)"></span><span>החטאתי פעם אחת, <b>אז אני אף פעם לא מצליח</b></span><span class="tag r">📢 הד ענק</span></div></div>' +
      '<div class="bar">' + talk('buddy', 'מרגע אחד אפשר <b>ללמוד משהו טוב</b>,<br>או להפוך אותו ל<b>הד ענק</b> על הכל.') +
      '<button class="big-btn pulse" id="startS1">יאללה, מתחילים! ⬅</button></div>');
    document.getElementById('startS1').onclick = function () { SFX.tap(); runS1(); };
  }
  function runS1() {
    var cards = shuffle(D.s1Cards), idx = 0, mistakes = 0, streak = 0;
    function dots() { return cards.map(function (c, i) { return '<i class="' + (i < idx ? 'ok' : i === idx ? 'cur' : '') + '"></i>'; }).join(''); }
    function render() {
      var c = cards[idx], other = c.who === 'lior' ? 'omer' : 'lior';
      root.innerHTML = stShell(
        '<div class="st-top"><span class="st-title">🧪 מעבדת השיקויים</span><div class="dots">' + dots() + '</div></div>' +
        '<div class="card-zone"><div class="card story pop-in" id="card"><div class="c-who"><div class="c-face" style="background-image:url(' + HEROES[c.who].img + ')"></div><span>' + c.ic + ' ' + HEROES[c.who].short + '</span></div>' +
        '<div class="c-scene">' + esc(c.scene) + '</div><div class="c-quote">"<span id="ctext">' + esc(c.text) + '</span>"</div>' +
        '<div class="mark echo" id="mEcho">📢 הד ענק!</div><div class="mark good" id="mGood">🧪 למידה טובה!</div></div></div>' +
        '<div class="choices" id="ch"><button class="big-btn teal" id="bGood">🧪 למידה טובה<small>החלקה ימינה</small></button>' +
        '<button class="big-btn purple" id="bGiant">📢 הד ענק<small>החלקה שמאלה</small></button></div>' +
        '<div class="bar" id="tk">' + talk(other, 'מה ' + HEROES[c.who].short + ' ' + (c.who === 'lior' ? 'אמרה' : 'אמר') + ' לעצמ' + (c.who === 'lior' ? 'ה' : 'ו') + '? <b>למידה טובה</b>, או <b>הד ענק</b>?') + '</div>');
      var card = document.getElementById('card'), answered = false, tries = 0;
      function choose(pick) {
        if (answered) return;
        if (pick === c.ans) {
          answered = true; streak++;
          if (c.ans === 'giant') {
            document.getElementById('ctext').innerHTML = esc(c.text).replace(GIANT_RE, '<u style="color:#a21caf;text-decoration-thickness:3px">$1</u>');
            SFX.echoMark(); document.getElementById('mEcho').classList.add('go');
          } else { SFX.good(); document.getElementById('mGood').classList.add('go'); }
          floater(tries ? '+5' : '+10', card);
          if (streak % 3 === 0) setTimeout(function () { SFX.combo(); banner('🔥 רצף ×' + streak + '!'); }, 350);
          document.getElementById('tk').innerHTML = talk(other, c.ok);
          document.getElementById('ch').innerHTML = '<button class="big-btn" id="nxt" style="max-width:300px">' + (idx + 1 < cards.length ? 'הכרטיס הבא ⬅' : 'סיימנו! ✨') + '</button>';
          document.getElementById('nxt').onclick = function () {
            SFX.whoosh(); card.classList.add(c.ans === 'good' ? 'fly-good' : 'fly-giant');
            setTimeout(function () { idx++; if (idx < cards.length) render(); else finishS1(mistakes); }, 420);
          };
        } else {
          tries++; mistakes++; streak = 0; SFX.hint();
          card.classList.remove('wiggle'); void card.offsetWidth; card.classList.add('wiggle');
          document.getElementById('tk').innerHTML = talk(other, '🪞 ' + c.hint);
        }
      }
      document.getElementById('bGood').onclick = function () { choose('good'); };
      document.getElementById('bGiant').onclick = function () { choose('giant'); };
      var sx = null;
      card.addEventListener('pointerdown', function (e) { sx = e.clientX; card.style.transition = 'none'; });
      card.addEventListener('pointermove', function (e) { if (sx == null || answered) return; var dx = e.clientX - sx; card.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 18 + 'deg)'; });
      function up(e) { if (sx == null) return; var dx = e.clientX - sx; sx = null; card.style.transition = ''; card.style.transform = ''; if (Math.abs(dx) > 70) choose(dx > 0 ? 'good' : 'giant'); }
      card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
    }
    render();
  }
  function finishS1(mistakes) { finishStation(1, mistakes, 'המעבדה נבדקה! 🧪', 'ההד שלי כבר פחות חזק כאן!'); }
  function finishStation(n, mistakes, head, echoLine) {
    var stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
    S.done[n] = true; S.stars[n] = Math.max(S.stars[n] || 0, stars);
    if (S.stickers.indexOf('st' + n) < 0) S.stickers.push('st' + n);
    var rare = mistakes === 0 && S.stickers.indexOf('r' + n) < 0; if (rare) S.stickers.push('r' + n);
    save(); hud();
    var st = D.stickers.find(function (x) { return x.id === 'st' + n; }), rr = D.stickers.find(function (x) { return x.id === 'r' + n; });
    root.insertAdjacentHTML('beforeend', '<div class="overlay"><div class="panel pop-in">' +
      '<img src="' + ECHO_IMG + '" style="height:90px" class="bob" alt="">' +
      '<h2>' + head + '</h2><div class="stars"><span>⭐</span><span>⭐</span><span>⭐</span></div>' +
      '<div class="echo-line" style="font-weight:600;font-size:17px;margin-bottom:6px">אקו: "' + echoLine + '"</div>' +
      '<div class="sticker"><span class="s-ic">' + st.ic + '</span>' + st.name + '</div>' +
      (rare ? '<div class="sticker" style="border-color:#7c3aed;background:#ede9fe"><span class="s-ic">' + rr.ic + '</span>' + rr.name + '</div>' : '') +
      '<div><button class="big-btn teal" id="toMap">להחזיר את הצבע! 🎨</button></div></div></div>');
    SFX.fanfare(); confetti(null, null, 100, true);
    var ss = root.querySelectorAll('.stars span');
    for (var i = 0; i < stars; i++) (function (i) { setTimeout(function () { ss[i].classList.add('on'); SFX.star(i); }, 500 + i * 380); })(i);
    document.getElementById('toMap').onclick = function () { SFX.tap(); map(n); };
  }

  /* ---------- station 2: magnifying-glass tower ---------- */
  function heroSays(who) { return who === 'lior' ? 'אמרה' : 'אמר'; }
  function station2() {
    setGrey(true);
    root.innerHTML = stShell(
      '<div class="tut"><div style="text-align:center"><span class="st-title">🔎 מגדל הזכוכית המגדלת</span></div>' +
      '<div class="s2-lens pop-in">🔎</div>' +
      '<div class="ex pop-in" style="animation-delay:.15s"><span class="ic">⏳</span><span><b>מילות זמן</b></span><span class="w2">תמיד · אף פעם · לעולם</span></div>' +
      '<div class="ex pop-in" style="animation-delay:.3s"><span class="ic">🧺</span><span><b>מילות כמות</b></span><span class="w2">כולם · אף אחד · הכל · כלום · שום דבר</span></div></div>' +
      '<div class="bar">' + talk('buddy', 'ההד של אקו מתחבא ב<b>מילות ענק</b>.<br>נמצא אותן עם הזכוכית, ואז נגיד את זה <b>מדויק</b>.') +
      '<button class="big-btn pulse" id="startS2">יאללה, לחפש! ⬅</button></div>', 'st2');
    document.getElementById('startS2').onclick = function () { SFX.tap(); runS2(); };
  }
  function runS2() {
    var rounds = D.s2Rounds, idx = 0, mistakes = 0, streak = 0;
    function dots() { return rounds.concat([0]).map(function (c, i) { return '<i class="' + (i < idx ? 'ok' : i === idx ? 'cur' : '') + '"></i>'; }).join(''); }
    function top() { return '<div class="st-top"><span class="st-title">🔎 מגדל הזכוכית המגדלת</span><div class="dots">' + dots() + '</div></div>'; }
    function render() {
      var r = rounds[idx], other = r.who === 'lior' ? 'omer' : 'lior', found = [], step = 1, tries = 0;
      root.innerHTML = stShell(top() +
        '<div class="card-zone"><div class="card story pop-in" id="card"><div class="c-who"><div class="c-face" style="background-image:url(' + HEROES[r.who].img + ')"></div><span>' + r.ic + ' ' + HEROES[r.who].short + '</span></div>' +
        '<div class="c-scene">' + esc(r.scene) + '</div>' +
        '<div class="chips" id="chips">' + r.chips.map(function (w, i) { return '<button class="chip" data-i="' + i + '">' + esc(w) + '</button>'; }).join('') + '</div>' +
        '<div class="accurate" id="acc"></div></div></div>' +
        '<div class="opts" id="opts"></div>' +
        '<div class="bar" id="tk">' + talk(other, (r.two ? 'הפעם יש <b>שתי</b> מילות ענק! ' : '') + 'איפה מסתתר ההד במה ש' + HEROES[r.who].short + ' ' + heroSays(r.who) + '? 🔎') + '</div>', 'st2');
      var card = document.getElementById('card');
      root.querySelectorAll('.chip').forEach(function (b) {
        b.onclick = function () {
          if (step !== 1) return;
          var i = +b.getAttribute('data-i');
          if (r.targets.indexOf(i) >= 0) {
            if (found.indexOf(i) >= 0) return;
            found.push(i); b.classList.add('giant'); SFX.echoMark();
            var w = r.chips[i].replace(/[.,]/g, '');
            for (var k = 0; k < 3; k++) (function (k) { var g = document.createElement('span'); g.className = 'chip-echo'; g.textContent = w + '…'; g.style.animationDelay = (k * .18) + 's'; b.appendChild(g); setTimeout(function () { g.remove(); }, 1500); })(k);
            if (found.length < r.targets.length) { document.getElementById('tk').innerHTML = talk(other, 'יפה! יש עוד אחת. 🔎'); return; }
            streak++; floater(tries ? '+5' : '+10', b);
            if (streak % 3 === 0) setTimeout(function () { SFX.combo(); banner('🔥 רצף ×' + streak + '!'); }, 350);
            step = 2; tries = 0;
            setTimeout(askAccurate, 900);
            document.getElementById('tk').innerHTML = talk(other, r.found);
          } else {
            tries++; mistakes++; streak = 0; SFX.hint();
            b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle');
            document.getElementById('tk').innerHTML = talk(other, '🪞 המילה "' + esc(r.chips[i].replace(/[.,]/g, '')) + '" לא מגדילה. חפשו מילת <b>זמן</b> שאומרת "כל הזמן", או מילת <b>כמות</b> שאומרת "בלי יוצא מן הכלל".');
          }
        };
      });
      function askAccurate() {
        document.getElementById('tk').innerHTML = talk(other, 'ומה ' + (r.who === 'lior' ? 'היא יכולה' : 'הוא יכול') + ' להגיד <b>במדויק</b>, לפי מה שקרה?');
        var o = document.getElementById('opts');
        var opts = shuffle(r.opts);
        o.innerHTML = opts.map(function (x, i) { return '<button class="opt pop-in" data-i="' + i + '" style="animation-delay:' + (i * .12) + 's">' + esc(x.t) + '</button>'; }).join('');
        o.querySelectorAll('.opt').forEach(function (btn) {
          btn.onclick = function () {
            var x = opts[+btn.getAttribute('data-i')];
            if (x.ok) {
              SFX.good(); btn.classList.add('right'); floater(tries ? '+5' : '+10', btn);
              var acc = document.getElementById('acc'); acc.textContent = '"' + x.t + '"'; acc.classList.add('show');
              document.getElementById('chips').classList.add('faded');
              document.getElementById('tk').innerHTML = talk(other, r.ok);
              o.innerHTML = '<button class="big-btn" id="nxt" style="max-width:300px">' + (idx + 1 < rounds.length ? 'הבא בתור ⬅' : 'לאתגר הכוכב ⭐') + '</button>';
              document.getElementById('nxt').onclick = function () { SFX.whoosh(); idx++; if (idx < rounds.length) render(); else star(); };
            } else {
              tries++; mistakes++; streak = 0; SFX.hint(); btn.disabled = true; btn.classList.add('wrong');
              document.getElementById('tk').innerHTML = talk(other, '🪞 ' + x.fb);
            }
          };
        });
      }
    }
    function star() {
      var q = D.s2Star, other = q.who === 'lior' ? 'omer' : 'lior';
      var opts = shuffle(q.options);
      root.innerHTML = stShell(top() +
        '<div class="card-zone"><div class="card story pop-in star-card"><div class="c-who"><div class="c-face" style="background-image:url(' + HEROES[q.who].img + ')"></div><span>⭐ אתגר הכוכב</span></div>' +
        '<div class="c-scene">' + esc(q.scene) + '</div><div class="c-quote">"' + esc(q.sentence).replace(GIANT_RE, '<u style="color:#a21caf">$1</u>') + '"</div></div></div>' +
        '<div class="opts" id="opts">' + opts.map(function (x, i) { return '<button class="opt" data-i="' + i + '">' + esc(x.text) + '</button>'; }).join('') + '</div>' +
        '<div class="bar" id="tk">' + talk(other, q.question) + '</div>', 'st2');
      root.querySelectorAll('.opt').forEach(function (btn) {
        btn.onclick = function () {
          var x = opts[+btn.getAttribute('data-i')];
          if (x.ok) {
            SFX.good(); btn.classList.add('right'); confetti(null, null, 40, true);
            document.getElementById('tk').innerHTML = talk(other, '⭐ ' + q.okFb);
            document.getElementById('opts').innerHTML = '<button class="big-btn" id="nxt" style="max-width:300px">סיימנו! ✨</button>';
            document.getElementById('nxt').onclick = function () { SFX.tap(); finishStation(2, mistakes, 'המגדל נבדק! 🔎', 'מצאתם את כל המילים שלי. עכשיו הן כבר לא כל כך גדולות.'); };
          } else {
            mistakes++; SFX.hint(); btn.disabled = true; btn.classList.add('wrong');
            document.getElementById('tk').innerHTML = talk(other, '🪞 ' + q.badFb);
          }
        };
      });
    }
    render();
  }

  /* ---------- station 3: clock tower (time words, the days journal) ---------- */
  function station3() {
    setGrey(true);
    root.innerHTML = stShell(
      '<div class="tut"><div style="text-align:center"><span class="st-title">🕰️ מגדל השעון</span></div>' +
      '<div class="clock-big pop-in"><div class="clock-face">🕰️</div><div class="clock-echo">תמיד!</div><div class="clock-echo e2">אף פעם!</div></div>' +
      '<div class="ex pop-in" style="animation-delay:.2s"><span class="ic">⏳</span><span><b>מילות זמן</b></span><span class="w2">תמיד · אף פעם · לעולם</span></div>' +
      '<div class="ex pop-in" style="animation-delay:.35s"><span class="ic">📖</span><span>ב<b>יומן הממלכה</b> כתוב מה קרה בכל יום השבוע.</span></div></div>' +
      '<div class="bar">' + talk('buddy', 'כשאקו צועק <b>"תמיד!"</b> או <b>"אף פעם!"</b>,<br>נפתח את חלונות היומן ונבדוק: זה באמת קרה בכל הימים?') +
      '<button class="big-btn pulse" id="startS3">לפתוח את היומן! ⬅</button></div>', 'st3');
    SFX.echo && setTimeout(function () { SFX.echo(); }, 400);
    document.getElementById('startS3').onclick = function () { SFX.tap(); runS3(); };
  }
  function runS3() {
    var list = D.s3Scenarios, idx = 0, mistakes = 0, streak = 0;
    function dots() { return list.concat([0]).map(function (c, i) { return '<i class="' + (i < idx ? 'ok' : i === idx ? 'cur' : '') + '"></i>'; }).join(''); }
    function top() { return '<div class="st-top"><span class="st-title">🕰️ מגדל השעון</span><div class="dots">' + dots() + '</div></div>'; }
    function storyCard(r) {
      return '<div class="card story pop-in s3card"><div class="c-who"><div class="c-face" style="background-image:url(' + HEROES[r.who].img + ')"></div><span>' + r.ic + ' ' + HEROES[r.who].short + '</span></div>' +
        '<div class="c-scene">' + esc(r.scene) + '</div><div class="c-quote" id="quote">"' + esc(r.stamp).replace(GIANT_RE, '<u class="tw">$1</u>') + '"</div>' +
        '<div class="journal" id="journal">' + r.tiles.map(function (t, i) {
          return '<button class="win' + (t.today ? ' open today' : '') + '" data-i="' + i + '"><span class="d">' + t.day + '</span><span class="l">' + (t.today ? esc(t.label) : '🪟') + '</span></button>';
        }).join('') + '</div><div class="accurate" id="acc"></div></div>';
    }
    function render() {
      var r = list[idx], other = r.who === 'lior' ? 'omer' : 'lior', found = 0, tries = 0;
      root.innerHTML = stShell(top() + '<div class="card-zone s3zone">' + storyCard(r) + '</div><div class="opts" id="opts"></div>' +
        '<div class="bar" id="tk">' + talk(other, HEROES[r.who].short + ' ' + heroSays(r.who) + ' <b>"' + esc(r.stamp.match(GIANT_RE)[0]) + '"</b>. נפתח חלונות ביומן ונחפש ימים שזה <b>לא</b> קרה בהם. 🪟') + '</div>', 'st3');
      root.querySelectorAll('.win:not(.today)').forEach(function (b) {
        b.onclick = function () {
          if (b.classList.contains('open') || found >= r.needExc) return;
          var t = r.tiles[+b.getAttribute('data-i')];
          b.classList.add('open'); b.querySelector('.l').textContent = t.label;
          if (t.exc) {
            found++; b.classList.add('exc'); SFX.twinkle(); floater('+10', b);
            var sp = document.createElement('span'); sp.className = 'spark'; sp.textContent = '✨'; b.appendChild(sp);
            if (found >= r.needExc) {
              streak++; SFX.echoMark(); document.getElementById('quote').classList.add('crack');
              if (streak % 3 === 0) setTimeout(function () { SFX.combo(); banner('🔥 רצף ×' + streak + '!'); }, 350);
              banner('✨ מצאת ימים אחרים!');
              setTimeout(askThought, 900);
            } else document.getElementById('tk').innerHTML = talk(other, 'יפה! הנה יום אחר. יש עוד אחד? 🪟');
          } else { SFX.whoosh(); document.getElementById('tk').innerHTML = talk(other, 'ביום הזה זה לא קשור. ננסה חלון אחר. 🪟'); }
        };
      });
      function choices(opts, onOk, onBad) {
        var o = document.getElementById('opts'), sh = shuffle(opts);
        o.innerHTML = sh.map(function (x, i) { return '<button class="opt pop-in" data-i="' + i + '" style="animation-delay:' + (i * .12) + 's">' + esc(x.text) + '</button>'; }).join('');
        o.querySelectorAll('.opt').forEach(function (btn) {
          btn.onclick = function () {
            var x = sh[+btn.getAttribute('data-i')];
            if (x.ok) { SFX.good(); btn.classList.add('right'); floater(tries ? '+5' : '+10', btn); onOk(x); }
            else { tries++; mistakes++; streak = 0; SFX.hint(); btn.disabled = true; btn.classList.add('wrong'); onBad(x); }
          };
        });
      }
      function askThought() {
        root.querySelector('.s3zone').classList.add('compact');
        document.getElementById('tk').innerHTML = talk(other, 'ביומן יש ימים אחרים! מה ' + (r.who === 'lior' ? 'היא יכולה' : 'הוא יכול') + ' להגיד <b>במדויק</b>?');
        tries = 0;
        choices(r.thoughtOpts, function (x) {
          var acc = document.getElementById('acc'); acc.textContent = '"' + x.text + '"'; acc.classList.add('show');
          setTimeout(askFeel, 700);
        }, function (x) { document.getElementById('tk').innerHTML = talk(other, '🪞 ' + x.fb); });
      }
      function askFeel() {
        tries = 0;
        document.getElementById('tk').innerHTML = talk(other, 'קודם, עם ההד, יכול היה להתאים <b>' + esc(r.beforeFeel) + '</b>. ועכשיו, אחרי שדייקנו, איזה רגש <b>יכול להתאים</b>?');
        choices(r.feelOpts, function () {
          document.getElementById('tk').innerHTML = talk(other, r.feelOk);
          document.getElementById('opts').innerHTML = '<button class="big-btn" id="nxt" style="max-width:300px">' + (idx + 1 < list.length ? 'הדף הבא ביומן ⬅' : 'לאתגר הכוכב ⭐') + '</button>';
          document.getElementById('nxt').onclick = function () { SFX.whoosh(); idx++; if (idx < list.length) render(); else star(); };
        }, function () { document.getElementById('tk').innerHTML = talk(other, '🪞 חפשו רגש בגודל של מה שקרה היום. מותר להרגיש, פשוט לא בגודל של "תמיד".'); });
      }
    }
    function star() {
      var q = D.s3Star, other = q.who === 'lior' ? 'omer' : 'lior', opened = 0, need = q.tiles.filter(function (t) { return !t.today; }).length;
      root.innerHTML = stShell(top() + '<div class="card-zone s3zone">' + storyCard(q).replace('s3card', 's3card star-card') + '</div><div class="opts" id="opts"></div>' +
        '<div class="bar" id="tk">' + talk(other, '⭐ אתגר הכוכב: גם כאן יש <b>"תמיד"</b>. נפתח את <b>כל</b> החלונות ונבדוק.') + '</div>', 'st3');
      root.querySelectorAll('.win:not(.today)').forEach(function (b) {
        b.onclick = function () {
          if (b.classList.contains('open')) return;
          var t = q.tiles[+b.getAttribute('data-i')];
          b.classList.add('open'); b.querySelector('.l').textContent = t.label; if (t.hurt) b.classList.add('hurt');
          SFX.whoosh(); opened++;
          if (opened >= need) setTimeout(ask, 700);
        };
      });
      function ask() {
        root.querySelector('.s3zone').classList.add('compact');
        document.getElementById('tk').innerHTML = talk(other, q.question);
        var sh = shuffle(q.options), o = document.getElementById('opts');
        o.innerHTML = sh.map(function (x, i) { return '<button class="opt pop-in" data-i="' + i + '">' + esc(x.text) + '</button>'; }).join('');
        o.querySelectorAll('.opt').forEach(function (btn) {
          btn.onclick = function () {
            var x = sh[+btn.getAttribute('data-i')];
            if (x.ok) {
              SFX.good(); btn.classList.add('right'); confetti(null, null, 40, true);
              document.getElementById('tk').innerHTML = talk(other, '⭐ ' + q.okFb);
              o.innerHTML = '<button class="big-btn" id="nxt" style="max-width:300px">סיימנו! ✨</button>';
              document.getElementById('nxt').onclick = function () { SFX.tap(); finishStation(3, mistakes, 'מגדל השעון נבדק! 🕰️', 'אני בודק עכשיו ביומן לפני שאני צועק תמיד.'); };
            } else { mistakes++; SFX.hint(); btn.disabled = true; btn.classList.add('wrong'); document.getElementById('tk').innerHTML = talk(other, '🪞 ' + x.fb); }
          };
        });
      }
    }
    render();
  }

  /* ---------- station 4: knights school (quantity words, the class picture in the mirror) ---------- */
  function station4() {
    setGrey(true);
    root.innerHTML = stShell(
      '<div class="tut"><div style="text-align:center"><span class="st-title">🛡️ בית הספר לאבירים</span></div>' +
      '<div class="s4-mirror pop-in"><div class="frame">🪞</div><div class="row">🧑👧👦👧🧑👦</div></div>' +
      '<div class="ex pop-in" style="animation-delay:.2s"><span class="ic">🧺</span><span><b>מילות כמות</b></span><span class="w2">כולם · אף אחד · כל ה...</span></div>' +
      '<div class="ex pop-in" style="animation-delay:.35s"><span class="ic">🪞</span><span><b>מראת הרגעים</b> מראה מה כל אחד באמת עשה.</span></div></div>' +
      '<div class="bar">' + talk('buddy', 'כשאקו צועק <b>"כולם!"</b> או <b>"אף אחד!"</b>,<br>נפעיל את המראה ו<b>נספור</b>: כמה באמת?') +
      '<button class="big-btn pulse" id="startS4">להפעיל את המראה! ⬅</button></div>', 'st4');
    document.getElementById('startS4').onclick = function () { SFX.tap(); runS4(); };
  }
  function runS4() {
    var list = D.s4Scenarios, idx = 0, mistakes = 0, streak = 0;
    function dots() { return list.concat([0]).map(function (c, i) { return '<i class="' + (i < idx ? 'ok' : i === idx ? 'cur' : '') + '"></i>'; }).join(''); }
    function top() { return '<div class="st-top"><span class="st-title">🛡️ בית הספר לאבירים</span><div class="dots">' + dots() + '</div></div>'; }
    function card(r) {
      var hits = r.crowd.filter(function (c) { return c.hit; }).length;
      return '<div class="card story pop-in s4card"><div class="c-who"><div class="c-face" style="background-image:url(' + HEROES[r.who].img + ')"></div><span>' + r.ic + ' ' + HEROES[r.who].short + '</span></div>' +
        '<div class="c-scene">' + esc(r.scene) + '</div><div class="c-quote" id="quote">"' + esc(r.stamp).replace(GIANT_RE, '<u class="tw">$1</u>') + '"</div>' +
        '<div class="crowd c' + r.crowd.length + '" id="crowd">' + r.crowd.map(function (c, i) {
          return '<button class="ppl" data-i="' + i + '"><span class="e">' + c.e + '</span><span class="t">' + esc(c.t) + '</span></button>';
        }).join('') + '<div class="sweep" id="sweep"></div></div>' +
        '<div class="counter" id="counter"><span id="cn">0</span> מתוך ' + r.crowd.length + ' ' + r.hitIc + '</div>' +
        '<div class="accurate" id="acc"></div></div>';
    }
    function mirrorPhase(r, other, onFound) {
      var need = r.crowd.filter(function (c) { return c.hit; }).length, got = 0, ready = false;
      document.getElementById('opts').innerHTML = '<button class="big-btn teal" id="mir">🪞 להפעיל את המראה</button>';
      document.getElementById('mir').onclick = function () {
        SFX.twinkle(); this.remove();
        var cr = document.getElementById('crowd'), ps = cr.querySelectorAll('.ppl');
        cr.classList.add('scan');
        ps.forEach(function (p, i) { setTimeout(function () { p.classList.add('shown'); SFX.tap(); if (i === ps.length - 1) { ready = true; document.getElementById('counter').classList.add('show'); document.getElementById('tk').innerHTML = talk(other, r.findQ + ' 👆'); } }, 250 + i * 160); });
        ps.forEach(function (p) {
          p.onclick = function () {
            if (!ready || p.classList.contains('hit') || got >= need) return;
            var c = r.crowd[+p.getAttribute('data-i')];
            if (c.hit) {
              got++; p.classList.add('hit'); SFX.good(); document.getElementById('cn').textContent = got;
              var cn = document.getElementById('counter'); cn.classList.remove('bump'); void cn.offsetWidth; cn.classList.add('bump');
              if (got >= need) { floater('+10', cn); setTimeout(function () { onFound(got); }, 700); }
            } else {
              SFX.hint(); p.classList.remove('wiggle'); void p.offsetWidth; p.classList.add('wiggle');
              document.getElementById('tk').innerHTML = talk(other, '🪞 המראה מראה: <b>' + esc(c.t) + '</b>. נחפש מישהו אחר.');
            }
          };
        });
      };
    }
    function choices(opts, onOk, onBad, st) {
      var o = document.getElementById('opts'), sh = shuffle(opts);
      o.innerHTML = sh.map(function (x, i) { return '<button class="opt pop-in" data-i="' + i + '" style="animation-delay:' + (i * .12) + 's">' + esc(x.text) + '</button>'; }).join('');
      o.querySelectorAll('.opt').forEach(function (btn) {
        btn.onclick = function () {
          var x = sh[+btn.getAttribute('data-i')];
          if (x.ok) { SFX.good(); btn.classList.add('right'); floater(st.tries ? '+5' : '+10', btn); onOk(x); }
          else { st.tries++; mistakes++; streak = 0; SFX.hint(); btn.disabled = true; btn.classList.add('wrong'); onBad(x); }
        };
      });
    }
    function render() {
      var r = list[idx], other = r.who === 'lior' ? 'omer' : 'lior', st = { tries: 0 };
      root.innerHTML = stShell(top() + '<div class="card-zone s4zone">' + card(r) + '</div><div class="opts" id="opts"></div>' +
        '<div class="bar" id="tk">' + talk(other, HEROES[r.who].short + ' ' + heroSays(r.who) + ' <b>"' + esc(r.stamp.match(GIANT_RE)[0]) + '"</b>. נפעיל את המראה ונראה מה כל אחד באמת עשה. 🪞') + '</div>', 'st4');
      mirrorPhase(r, other, function (got) {
        streak++; SFX.echoMark(); document.getElementById('quote').classList.add('crack');
        if (streak % 3 === 0) setTimeout(function () { SFX.combo(); banner('🔥 רצף ×' + streak + '!'); }, 350);
        banner('🪞 ' + got + ' מתוך ' + r.crowd.length + '!');
        root.querySelector('.s4zone').classList.add('compact');
        document.getElementById('tk').innerHTML = talk(other, 'רק ' + got + ' מתוך ' + r.crowd.length + '! מה ' + (r.who === 'lior' ? 'היא יכולה' : 'הוא יכול') + ' להגיד <b>במדויק</b>?');
        choices(r.thoughtOpts, function (x) {
          var acc = document.getElementById('acc'); acc.textContent = '"' + x.text + '"'; acc.classList.add('show');
          setTimeout(function () {
            st.tries = 0;
            document.getElementById('tk').innerHTML = talk(other, 'קודם, עם ההד, יכול היה להתאים <b>' + esc(r.beforeFeel) + '</b>. ועכשיו, איזה רגש <b>יכול להתאים</b>?');
            choices(r.feelOpts, function () {
              document.getElementById('tk').innerHTML = talk(other, r.feelOk);
              document.getElementById('opts').innerHTML = '<button class="big-btn" id="nxt" style="max-width:300px">' + (idx + 1 < list.length ? 'לסיפור הבא ⬅' : 'לאתגר הכוכב ⭐') + '</button>';
              document.getElementById('nxt').onclick = function () { SFX.whoosh(); idx++; if (idx < list.length) render(); else star(); };
            }, function () { document.getElementById('tk').innerHTML = talk(other, '🪞 חפשו רגש בגודל של מה שהמראה הראתה. מותר להרגיש, פשוט לא בגודל של "כולם".'); }, st);
          }, 700);
        }, function (x) { document.getElementById('tk').innerHTML = talk(other, '🪞 ' + x.fb); }, st);
      });
    }
    function star() {
      var q = D.s4Star, other = q.who === 'lior' ? 'omer' : 'lior', st = { tries: 0 };
      root.innerHTML = stShell(top() + '<div class="card-zone s4zone">' + card(q).replace('s4card', 's4card star-card') + '</div><div class="opts" id="opts"></div>' +
        '<div class="bar" id="tk">' + talk(other, '⭐ אתגר הכוכב: גם כאן יש <b>"כולם"</b>. נבדוק במראה.') + '</div>', 'st4');
      mirrorPhase(q, other, function () {
        SFX.fanfare && SFX.good(); root.querySelector('.s4zone').classList.add('compact');
        document.getElementById('tk').innerHTML = talk(other, q.question);
        var sh = shuffle(q.options), o = document.getElementById('opts');
        o.innerHTML = sh.map(function (x, i) { return '<button class="opt pop-in" data-i="' + i + '">' + esc(x.text) + '</button>'; }).join('');
        o.querySelectorAll('.opt').forEach(function (btn) {
          btn.onclick = function () {
            var x = sh[+btn.getAttribute('data-i')];
            if (x.ok) {
              SFX.good(); btn.classList.add('right'); confetti(null, null, 40, true);
              document.getElementById('tk').innerHTML = talk(other, '⭐ ' + q.okFb);
              o.innerHTML = '<button class="big-btn" id="nxt" style="max-width:300px">סיימנו! ✨</button>';
              document.getElementById('nxt').onclick = function () { SFX.tap(); finishStation(4, mistakes, 'בית הספר לאבירים נבדק! 🛡️', 'עכשיו אני סופר לפני שאני צועק כולם.'); };
            } else { mistakes++; SFX.hint(); btn.disabled = true; btn.classList.add('wrong'); document.getElementById('tk').innerHTML = talk(other, '🪞 ' + x.fb); }
          };
        });
      });
    }
    render();
  }

  /* ---------- station 5: heart cottage (one act is not who I am) ---------- */
  function station5() {
    setGrey(true);
    root.innerHTML = stShell(
      '<div class="tut"><div style="text-align:center"><span class="st-title">💗 בקתת הלב</span></div>' +
      '<div class="s5-demo pop-in"><div class="heart-ic">💗</div></div>' +
      '<div class="ex pop-in" style="animation-delay:.2s"><span class="ic">🎯</span><span><b>משהו שעשיתי</b>: "השיקוי לא יצא לי"</span></div>' +
      '<div class="ex pop-in" style="animation-delay:.35s"><span class="ic">📢</span><span><b>תווית על כל מי שאני</b>: "אני גרועה בהכל"</span></div></div>' +
      '<div class="bar">' + talk('buddy', 'כאן אקו צועק <b>"הכל!"</b> על מי שאנחנו.<br>נמלא את הלב בכל מה שבאמת יש בו, ונראה: רגע אחד הוא <b>לא כל מי שאני</b>.') +
      '<button class="big-btn pulse" id="startS5">להיכנס לבקתה! ⬅</button></div>', 'st5');
    document.getElementById('startS5').onclick = function () { SFX.tap(); runS5(); };
  }
  function runS5() {
    var list = D.s5Scenarios, idx = 0, mistakes = 0, streak = 0;
    function dots() { return list.concat([0]).map(function (c, i) { return '<i class="' + (i < idx ? 'ok' : i === idx ? 'cur' : '') + '"></i>'; }).join(''); }
    function top() { return '<div class="st-top"><span class="st-title">💗 בקתת הלב</span><div class="dots">' + dots() + '</div></div>'; }
    function know(r) { return r.who === 'lior' ? 'כבר יודעת' : 'כבר יודע'; }
    function learn(r) { return r.who === 'lior' ? 'עוד לומדת' : 'עוד לומד'; }
    function card(r) {
      return '<div class="card story pop-in s5card"><div class="c-who"><div class="c-face" style="background-image:url(' + HEROES[r.who].img + ')"></div><span>' + r.ic + ' ' + HEROES[r.who].short + '</span></div>' +
        '<div class="c-scene">' + esc(r.scene) + '</div><div class="c-quote" id="quote">"' + esc(r.stamp).replace(GIANT_RE, '<u class="tw">$1</u>') + '"</div>' +
        '<div class="heart" id="heart" style="--k:0"><div class="h-title">💗 הלב של ' + HEROES[r.who].short + '</div>' +
        '<div class="h-cols"><div class="h-col know"><b>⭐ ' + know(r) + '</b><div id="cKnow"></div></div><div class="h-col learn"><b>🌱 ' + learn(r) + '</b><div id="cLearn"></div></div></div></div>' +
        '<div class="accurate" id="acc"></div></div>';
    }
    function sortPhase(r, other, done) {
      var q = r.pieces.slice(), n = q.length, placed = 0;
      function next() {
        var o = document.getElementById('opts');
        if (!q.length) { o.innerHTML = ''; return done(); }
        var p = q[0];
        o.innerHTML = '<div class="piece pop-in">' + esc(p.t) + '</div>' +
          '<div class="choices" style="padding:0"><button class="big-btn" id="pK">⭐ ' + know(r) + '</button><button class="big-btn teal" id="pL">🌱 ' + learn(r) + '</button></div>';
        document.getElementById('pK').onclick = function () { pick('know'); };
        document.getElementById('pL').onclick = function () { pick('learn'); };
        function pick(k) {
          if (k === p.k) {
            q.shift(); placed++; SFX.good();
            var el = document.createElement('div'); el.className = 'h-item pop-in ' + k; el.textContent = p.t;
            document.getElementById(k === 'know' ? 'cKnow' : 'cLearn').appendChild(el);
            var h = document.getElementById('heart'); h.style.setProperty('--k', placed / n);
            floater('+10', el); if (placed === n) { SFX.fanfare(); confetti(null, null, 50, true); }
            next();
          } else {
            mistakes++; streak = 0; SFX.hint();
            document.getElementById('tk').innerHTML = talk(other, '🪞 ' + (p.k === 'learn' ? 'בזה ' + HEROES[r.who].short + ' עוד ' + (r.who === 'lior' ? 'מתאמנת' : 'מתאמן') + '. זה עוד בדרך, וזה בסדר.' : 'את זה ' + HEROES[r.who].short + ' כבר יודע' + (r.who === 'lior' ? 'ת' : '') + ' לעשות. ראינו את זה בממלכה!'));
          }
        }
      }
      next();
    }
    function choices(opts, onOk, onBad, st) {
      var o = document.getElementById('opts'), sh = shuffle(opts);
      o.innerHTML = sh.map(function (x, i) { return '<button class="opt pop-in" data-i="' + i + '" style="animation-delay:' + (i * .12) + 's">' + esc(x.text) + '</button>'; }).join('');
      o.querySelectorAll('.opt').forEach(function (btn) {
        btn.onclick = function () {
          var x = sh[+btn.getAttribute('data-i')];
          if (x.ok) { SFX.good(); btn.classList.add('right'); floater(st.tries ? '+5' : '+10', btn); onOk(x); }
          else { st.tries++; mistakes++; streak = 0; SFX.hint(); btn.disabled = true; btn.classList.add('wrong'); onBad(x); }
        };
      });
    }
    function render() {
      var r = list[idx], other = r.who === 'lior' ? 'omer' : 'lior', st = { tries: 0 };
      root.innerHTML = stShell(top() + '<div class="card-zone s5zone">' + card(r) + '</div><div class="opts" id="opts"></div>' +
        '<div class="bar" id="tk">' + talk(other, 'אקו צעק <b>"' + esc(r.stamp.match(GIANT_RE)[0]) + '"</b> והלב של ' + HEROES[r.who].short + ' נהיה אפור. נחזיר אליו את מה שבאמת יש בו: ' + know(r) + ', או ' + learn(r) + '?') + '</div>', 'st5');
      sortPhase(r, other, function () {
        streak++; SFX.echoMark(); document.getElementById('quote').classList.add('crack');
        if (streak % 3 === 0) setTimeout(function () { SFX.combo(); banner('🔥 רצף ×' + streak + '!'); }, 350);
        root.querySelector('.s5zone').classList.add('compact');
        document.getElementById('tk').innerHTML = talk(other, 'הלב מלא צבע! מה שקרה היום הוא <b>חלק אחד</b> בו. מה ' + (r.who === 'lior' ? 'היא יכולה' : 'הוא יכול') + ' להגיד <b>במדויק</b>?');
        choices(r.thoughtOpts, function (x) {
          var acc = document.getElementById('acc'); acc.textContent = '"' + x.text + '"'; acc.classList.add('show');
          setTimeout(function () {
            st.tries = 0;
            document.getElementById('tk').innerHTML = talk(other, 'קודם, עם ההד, יכול היה להתאים <b>' + esc(r.beforeFeel) + '</b>. ועכשיו, איזה רגש <b>יכול להתאים</b>?');
            choices(r.feelOpts, function () {
              document.getElementById('tk').innerHTML = talk(other, r.feelOk);
              document.getElementById('opts').innerHTML = '<button class="big-btn" id="nxt" style="max-width:300px">' + (idx + 1 < list.length ? 'לסיפור הבא ⬅' : 'לאתגר הכוכב ⭐') + '</button>';
              document.getElementById('nxt').onclick = function () { SFX.whoosh(); idx++; if (idx < list.length) render(); else star(); };
            }, function () { document.getElementById('tk').innerHTML = talk(other, '🪞 חפשו רגש בגודל של מה שקרה היום, לא בגודל של "הכל".'); }, st);
          }, 700);
        }, function (x) { document.getElementById('tk').innerHTML = talk(other, '🪞 ' + x.fb); }, st);
      });
    }
    function star() {
      var q = D.s5Star, other = q.who === 'lior' ? 'omer' : 'lior';
      root.innerHTML = stShell(top() + '<div class="card-zone s5zone">' + card(q).replace('s5card', 's5card star-card') + '</div><div class="opts" id="opts"></div>' +
        '<div class="bar" id="tk">' + talk(other, '⭐ אתגר הכוכב: עומר שמח, ובצדק! אבל גם כאן יש <b>"הכל"</b>. נמלא את הלב ונבדוק.') + '</div>', 'st5');
      sortPhase(q, other, function () {
        root.querySelector('.s5zone').classList.add('compact');
        document.getElementById('tk').innerHTML = talk(other, q.question);
        var sh = shuffle(q.options), o = document.getElementById('opts');
        o.innerHTML = sh.map(function (x, i) { return '<button class="opt pop-in" data-i="' + i + '">' + esc(x.text) + '</button>'; }).join('');
        o.querySelectorAll('.opt').forEach(function (btn) {
          btn.onclick = function () {
            var x = sh[+btn.getAttribute('data-i')];
            if (x.ok) {
              SFX.good(); btn.classList.add('right'); confetti(null, null, 40, true);
              document.getElementById('tk').innerHTML = talk(other, '⭐ ' + q.okFb);
              o.innerHTML = '<button class="big-btn" id="nxt" style="max-width:300px">סיימנו! ✨</button>';
              document.getElementById('nxt').onclick = function () { SFX.tap(); finishStation(5, mistakes, 'בקתת הלב נבדקה! 💗', 'רגע אחד הוא לא כל מי שאתם. גם לא כל מי שאני.'); };
            } else { mistakes++; SFX.hint(); btn.disabled = true; btn.classList.add('wrong'); document.getElementById('tk').innerHTML = talk(other, '🪞 ' + x.fb); }
          };
        });
      });
    }
    render();
  }

  /* ---------- boss: the echo storm ---------- */
  var SPELLS = [{ id: 'this_time', label: 'הפעם', ic: '⏱️' }, { id: 'sometimes', label: 'לפעמים', ic: '🌗' }, { id: 'some_people', label: 'חלק מ...', ic: '🧩' }, { id: 'this_thing', label: 'בדבר הזה', ic: '🎯' }];
  function bossIntro() {
    setGrey(false);
    root.innerHTML = stShell(
      '<div class="tut"><div style="text-align:center"><span class="st-title">🌪️ סערת ההדים</span></div>' +
      '<div class="boss-echo pop-in"><img src="' + ECHO_IMG + '" alt=""><span class="cl c1">☁️</span><span class="cl c2">☁️</span><span class="cl c3">⛈️</span></div>' +
      '<div class="spells-demo">' + SPELLS.map(function (x, i) { return '<span class="spell-chip pop-in" style="animation-delay:' + (.15 * i) + 's">' + x.ic + ' ' + x.label + '</span>'; }).join('') + '</div></div>' +
      '<div class="bar">' + talk('echo', 'אוי, אני לא מצליח להפסיק! כל ההדים שלי נהיו <b>סערה</b> 🌪️<br>תלמדו אותי <b>מילות לחישה</b> שמקטינות אותם?') +
      '<button class="big-btn pulse purple" id="startB">להרגיע את הסערה! ⬅</button></div>', 'stB');
    SFX.echo();
    document.getElementById('startB').onclick = function () { SFX.tap(); runBoss(); };
  }
  function runBoss() {
    var cards = D.bossCards.slice(), idx = 0, mistakes = 0, streak = 0, n = cards.length;
    root.innerHTML = stShell(
      '<div class="st-top"><span class="st-title">🌪️ סערת ההדים</span><div class="storm-meter"><i id="meter"></i></div></div>' +
      '<div class="sky" id="sky"><img class="sky-echo" id="skyEcho" src="' + ECHO_IMG + '" alt=""><div id="fixed" class="fixed-line"></div></div>' +
      '<div class="spells" id="spells">' + SPELLS.map(function (x) { return '<button class="spell" data-s="' + x.id + '"><span>' + x.ic + '</span>' + x.label + '</button>'; }).join('') + '</div>' +
      '<div class="bar" id="tk">' + talk('buddy', 'ענן הד נופל! בחרו את <b>מילת הלחישה</b> שהופכת אותו למדויק. אין מהירות, יש זמן. 🙂') + '</div>', 'stB');
    var sky = document.getElementById('sky'), cloud = null, busy = false, fallT = null;
    function spawn() {
      if (idx >= n) return win();
      var c = cards[idx];
      cloud = document.createElement('div'); cloud.className = 'cloud';
      cloud.innerHTML = '<div class="cl-face" style="background-image:url(' + HEROES[c.who].img + ')"></div><div class="cl-txt">"' + esc(c.text).replace(GIANT_RE, '<u>$1</u>') + '"</div>';
      sky.appendChild(cloud); busy = false;
      document.getElementById('fixed').classList.remove('show');
      fall();
    }
    function fall() {
      cloud.classList.remove('falling'); void cloud.offsetWidth; cloud.classList.add('falling');
      clearTimeout(fallT);
      fallT = setTimeout(function () { // reached the ground: no penalty, it floats back up with a hint
        if (busy || !cloud) return;
        var w = (cards[idx].text.match(GIANT_RE) || [''])[0];
        document.getElementById('tk').innerHTML = talk('buddy', '🪞 הענן עולה שוב למעלה. המילה הגדולה כאן היא <b>"' + esc(w) + '"</b>. איזו מילת לחישה מתאימה לה?');
        fall();
      }, 14000);
    }
    root.querySelectorAll('.spell').forEach(function (b) {
      b.onclick = function () {
        if (!cloud || busy) return;
        var c = cards[idx];
        if (b.getAttribute('data-s') === c.ans) {
          busy = true; clearTimeout(fallT); streak++; SFX.good();
          var r = cloud.getBoundingClientRect(); cloud.style.top = (r.top - sky.getBoundingClientRect().top) + 'px';
          cloud.classList.remove('falling'); cloud.classList.add('poof');
          floater(mistakes && streak < 2 ? '+5' : '+10', b);
          if (streak % 3 === 0) setTimeout(function () { SFX.combo(); banner('🔥 רצף ×' + streak + '!'); }, 300);
          var f = document.getElementById('fixed'); f.innerHTML = '🤫 "' + esc(c.fixed) + '"'; f.classList.add('show');
          idx++; document.getElementById('meter').style.width = (100 * (1 - idx / n)) + '%';
          var e = document.getElementById('skyEcho'); e.style.transform = 'scale(' + (1 - idx / n * 0.45) + ')';
          document.getElementById('tk').innerHTML = talk('echo', idx < n ? ['אה... ככה זה נשמע הרבה יותר קטן.', 'וואו, הלחישה עובדת!', 'עוד אחד! אני כבר פחות רועש.', 'זה מרגיש יותר נכון.'][idx % 4] : 'שקט... 💜');
          var old = cloud; cloud = null; setTimeout(function () { old.remove(); spawn(); }, 1500);
        } else {
          mistakes++; streak = 0; SFX.hint();
          b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle');
          var hint = { this_time: 'זה קרה פעם אחת. איזו מילה אומרת "רק עכשיו"?', sometimes: 'זה קורה, אבל לא כל הזמן. איזו מילה אומרת "לא תמיד"?', some_people: 'מדובר בכמה אנשים, לא בכולם. איזו מילה אומרת "לא כולם"?', this_thing: 'זה דבר אחד, לא הכל. איזו מילה אומרת "רק בזה"?' }[c.ans];
          document.getElementById('tk').innerHTML = talk('buddy', '🪞 ' + hint);
        }
      };
    });
    function win() {
      clearTimeout(fallT);
      var stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
      S.done[6] = true; S.stars[6] = Math.max(S.stars[6] || 0, stars);
      if (S.stickers.indexOf('boss') < 0) S.stickers.push('boss');
      save(); hud(); ending(stars);
    }
    spawn();
  }
  function ending(stars) {
    setGrey(false);
    root.innerHTML = '<div class="screen"><div class="scene">' + mapHTML({ grey: 'none' }) + sparkles(24) +
      '<div class="end-cast"><img src="img/lior.webp" class="bob" alt=""><img src="' + ECHO_IMG + '" class="echo-small bob" style="animation-delay:-.7s" alt=""><img src="img/omer.webp" class="bob" style="animation-delay:-1.4s" alt=""></div>' +
      '<div class="whisper" id="wh">הפעם...</div></div>' +
      '<div class="bar" id="tk">' + talk('echo', 'הסערה נגמרה! עכשיו אני יודע <b>ללחוש</b>: "הפעם", "לפעמים", "חלק מ...", "בדבר הזה".<br>רגע אחד הוא לא כל הסיפור. תודה! 💜') +
      '<button class="big-btn pulse" id="toCert">🏅 לתעודה</button></div></div>';
    SFX.fanfare(); confetti(null, null, 160, true);
    setTimeout(function () { SFX.echo(); }, 900);
    document.getElementById('toCert').onclick = function () { SFX.tap(); certificate(); };
  }
  function certificate() {
    setGrey(false); hud();
    var total = 0; for (var k in S.stars) total += S.stars[k];
    var hero = HEROES[S.hero || 'lior'];
    var album = D.stickers.filter(function (x) { return x.id !== 'mine'; }).map(function (x) {
      var has = S.stickers.indexOf(x.id) >= 0;
      return '<span class="alb' + (has ? ' has' : '') + (x.rare ? ' rare' : '') + '">' + (has ? x.ic : '❔') + '<small>' + (has ? x.name : '') + '</small></span>';
    }).join('');
    var name = S.name ? esc(S.name) : '';
    root.innerHTML = '<div class="screen cert-screen"><div class="st-bg stB"></div><div class="st-scroll"><div class="cert pop-in">' +
      '<div class="cert-top"><img src="' + hero.img + '" alt=""><img src="' + ECHO_IMG + '" class="ce" alt=""></div>' +
      '<div class="cert-k">תעודה מממלכת הרגעים</div>' +
      '<h2 id="ctitle">' + (S.title || 'אביר/ת הרגע') + '</h2>' +
      '<div class="cert-pick"><button data-t="אביר הרגע">אביר הרגע</button><button data-t="אבירת הרגע">אבירת הרגע</button></div>' +
      (name ? '<div class="cert-name">' + name + '</div>' : '<input class="cert-input" id="cname" maxlength="24" placeholder="השם שלי">') +
      '<p>החזרת את הצבע לממלכה ולימדת את אקו ללחוש.<br>רגע אחד הוא לא כל הסיפור.</p>' +
      '<div class="cert-stars">⭐ ' + total + ' כוכבים</div>' +
      '<div class="album">' + album + '</div>' +
      '<div class="mission"><b>🗓️ המשימה שלי לשבוע:</b><br>כשאני שומע/ת בראש <b>"תמיד"</b>, <b>"אף פעם"</b>, <b>"כולם"</b> או <b>"הכל"</b>,<br>אני עוצר/ת ושואל/ת את המראה: מה באמת קרה? ואז לוחש/ת: "הפעם", "לפעמים", "חלק מ..." או "בדבר הזה".</div>' +
      '<div class="cert-btns"><button class="big-btn" id="prt">🖨️ להדפיס</button><button class="big-btn teal" id="back">🗺️ למפה</button></div>' +
      '</div></div></div>';
    confetti(null, null, 60, true); SFX.fanfare();
    root.querySelectorAll('.cert-pick button').forEach(function (b) { b.onclick = function () { SFX.twinkle(); S.title = b.getAttribute('data-t'); save(); document.getElementById('ctitle').textContent = S.title; }; });
    var ci = document.getElementById('cname'); if (ci) ci.oninput = function () { S.name = ci.value.trim(); save(); };
    document.getElementById('prt').onclick = function () { window.print(); };
    document.getElementById('back').onclick = function () { SFX.tap(); map(); };
  }

  title();
})();
