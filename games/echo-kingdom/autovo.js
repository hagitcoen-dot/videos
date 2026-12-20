/* autovo.js: מקריא אוטומטית את מה שמופיע במסך, לפי ההקלטות (vo.js + audio.js).
   כל טקסט מתפרק למשפטים, ורצפים של משפטים מותאמים לשורות בתסריט. */
(function () {
  "use strict";
  if (!window.VOX) return;
  var VO = window.VO || { txt: {} };
  var root = document.getElementById("root");
  window.VOX_MUTED = function () { var b = document.getElementById("muteBtn"); return b && b.textContent.indexOf("🔇") >= 0; };
  VOX.on = true;
  var PLUR = [[/זיהית(?!ם)/g, "זיהיתם"], [/תפסת(?!ם)/g, "תפסתם"], [/מצאת(?!ם)/g, "מצאתם"]];
  /* טקסט מסך שנאמר אחרת בתסריט */
  var RW = [
    [/^\s*אקו:\s*"?/, ""],
    [/המילה "[^"]+" לא מגדילה\./, "המילה הזאת לא מגדילה."],
    [/ועכשיו, איזה רגש/, "ועכשיו, אחרי שדייקנו, איזה רגש"],
    [/רק 1 מתוך/, "רק אחד מתוך"], [/רק 2 מתוך/, "רק שניים מתוך"], [/^12 מתוך 12/, "שתים עשרה מתוך שתים עשרה"],
    [/הענן עולה שוב למעלה\..*$/, "הענן עולה שוב למעלה. איזו מילת לחישה מתאימה למילה הגדולה?"],
    [/געו במילה הכי גדולה בצעקה של אקו/, "גְּעוּ במילה הכי גדולה בצעקה שלי!"],
    [/מי יוצא\/ת למסע\?/, "מי יוצא למסע? בוחרים את הנסיכה ליאור או את האביר עומר."]
  ];
  /* בועות שהתסריט אומר במשפט ארוך יותר (כולל הדוגמאות שעל המסך) */
  var WHOLE = [[/^מרגע אחד אפשר ללמוד/, "s1_tut"], [/^ההד של אקו מתחבא/, "s2_tut"], [/^כשאקו צועק "תמיד!"/, "s3_tut"],
    [/^כשאקו צועק "כולם!"/, "s4_tut"], [/^כאן אקו צועק "הכל!"/, "s5_tut"]];
  function norm(t) { return String(t).replace(/[^\u05d0-\u05ea0-9]/g, ""); }
  function prep(t) {
    t = String(t).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B50}]/gu, " ");
    PLUR.forEach(function (p) { t = t.replace(p[0], p[1]); });
    RW.forEach(function (p) { t = t.replace(p[0], p[1]); });
    return t.replace(/\s+/g, " ").trim();
  }
  var miss = window.__voMiss = [];
  function match(text) {
    var pt = prep(text);
    for (var w = 0; w < WHOLE.length; w++) if (WHOLE[w][0].test(pt)) return ["@" + WHOLE[w][1]];
    var sents = (prep(text).match(/[^.!?…]+[.!?…]*["”״]?/g) || []).map(norm).filter(Boolean), out = [], i = 0;
    while (i < sents.length) {
      var hit = null;
      for (var j = Math.min(sents.length, i + 5); j > i; j--) { var k = VO.txt[sents.slice(i, j).join("")]; if (k) { hit = k; break; } }
      if (hit) { out.push("@" + hit); i = j; } else { miss.push(sents[i]); i++; }
    }
    return out;
  }
  window.AUTOVO = { match: match };
  var SEL = [".tut .st-title", ".c-scene", ".c-quote", "#chips", ".win.open", ".bubble", ".piece", ".cl-txt", "#fixed", ".overlay h2", ".echo-line", ".opt", ".vo"];
  function textOf(el) {
    if (el.dataset.vo) return null;
    var c = el.cloneNode(true); c.querySelectorAll(".who,.chip-echo,small").forEach(function (x) { x.remove(); });
    return c.textContent;
  }
  var timer = null;
  function scan() {
    timer = null;
    var els = Array.prototype.slice.call(root.querySelectorAll(SEL.join(","))), list = [];
    els.forEach(function (el) {
      if (el.offsetParent === null && !el.closest(".overlay")) return;
      var t = el.dataset.vo ? "keys:" + el.dataset.vo : textOf(el); if (!t) return;
      if (el.__vt === t) return; el.__vt = t;
      if (el.dataset.vo) el.dataset.vo.split(",").forEach(function (k) { list.push("@" + k); });
      else list = list.concat(match(t));
    });
    if (list.length) VOX.say(list);
  }
  new MutationObserver(function () { if (!timer) timer = setTimeout(scan, 180); })
    .observe(root, { childList: true, subtree: true, characterData: true });
  var b = document.getElementById("sayBtn"); if (b) b.addEventListener("click", function () { VOX.again(); });
  var m = document.getElementById("muteBtn"); if (m) m.addEventListener("click", function () { if (window.VOX_MUTED()) VOX.hush(); });
})();
