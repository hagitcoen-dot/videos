/* vo.js: הקראה מוקלטת (רמת פרדי). say(["@key" או טקסט שמופיע במסך, ...], done)
   Web Audio קודם; אם נחסם, נגן <audio> אחד שחוזר על עצמו. VOD = הקלטות מוטמעות (רק בעותק של claude.ai). */
(function () {
  "use strict";
  var VO = window.VO || { have: [], alias: {}, txt: {} }, VOD = window.VOD || null;
  var HAVE = {}; VO.have.forEach(function (k) { HAVE[k] = 1; });
  var actx = null, buf = {}, noWA = false, src = null, tok = 0, last = [];
  var el = new Audio(); el.preload = "auto";
  function norm(t) { return String(t).replace(/<[^>]+>/g, " ").replace(/[^\u05d0-\u05ea0-9]/g, ""); }
  function key(x) {
    if (!x) return null;
    var k = x.charAt(0) === "@" ? x.slice(1) : VO.txt[norm(x)];
    if (k && VO.alias[k]) k = VO.alias[k];
    return k && HAVE[k] ? k : null;
  }
  function ac() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === "suspended") actx.resume();
    return actx;
  }
  function url(k) { return VOD && VOD[k] ? "data:audio/mpeg;base64," + VOD[k] : "audio/" + k + ".mp3"; }
  function bytes(k) {
    if (VOD && VOD[k]) { var b = atob(VOD[k]), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return Promise.resolve(u.buffer); }
    return fetch("audio/" + k + ".mp3").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); });
  }
  function load(k) {
    var a = ac(); if (!a || noWA) return Promise.reject();
    return buf[k] || (buf[k] = bytes(k).then(function (b) { return new Promise(function (res, rej) { a.decodeAudioData(b, res, rej); }); })
      .catch(function (e) { delete buf[k]; noWA = true; throw e; }));
  }
  function unlock() {
    ac(); if (el.dataset.ok || !VO.have.length) return; el.dataset.ok = "1";
    el.src = url(VO.have[0]); el.muted = true;
    var p = el.play(); if (p) p.then(function () { el.pause(); el.muted = false; }).catch(function () { el.muted = false; delete el.dataset.ok; });
  }
  addEventListener("pointerdown", unlock, true); addEventListener("keydown", unlock, true);
  function hush() {
    tok++;
    if (src) { try { src.onended = null; src.stop(); } catch (e) {} src = null; }
    el.onended = el.onerror = null; try { if (!el.muted) el.pause(); } catch (e) {}
  }
  function muted() { return window.FUN && FUN.isMuted && FUN.isMuted(); }
  function say(list, done) {
    hush(); var t = tok;
    var keys = (list || []).map(key).filter(Boolean); last = keys.slice();
    if (!VOX.on || muted() || !keys.length) { if (done) done(); return; }
    var a = ac(); if (!noWA) keys.forEach(function (k) { load(k).catch(function () {}); });
    var i = 0;
    function viaEl(k) { el.muted = false; el.onended = function () { setTimeout(next, 160); }; el.onerror = next; el.src = url(k); var p = el.play(); if (p) p.catch(function () {}); }
    function next() {
      if (t !== tok) return; var k = keys[i++];
      if (!k) { src = null; if (done) done(); return; }
      if (a && !noWA) load(k).then(function (b) {
        if (t !== tok) return; var s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); src = s;
        s.onended = function () { if (src === s) src = null; setTimeout(next, 160); }; s.start();
      }).catch(function () { if (t === tok) viaEl(k); });
      else viaEl(k);
    }
    next();
  }
  var VOX = window.VOX = { on: false, say: say, hush: hush, again: function () { if (last.length) say(last.map(function (k) { return "@" + k; })); }, has: function (x) { return !!key(x); } };
})();
