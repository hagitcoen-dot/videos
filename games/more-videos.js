/* מסך הסיום: "להעמקה והרחבה" עם 1-3 סרטונים מהערוץ שמתאימים למשחק.
   הסרטונים נלקחים מ-data/games.json (השדה videos של המשחק).
   שימוש: <script src="../more-videos.js" data-game="ID" data-in="SELECTOR" data-after="SELECTOR" defer></script>
   data-in: מוסיף את התיבה בסוף האלמנט. data-after: מוסיף אחרי האלמנט.
   בלי שניהם: אחרי כפתורי התעודה הרגילה (.fun-cert-actions). */
(function () {
  var me = document.currentScript;
  if (!me) return;
  var base = me.src.replace(/more-videos\.js.*$/, ""), root = base + "../";
  var id = me.getAttribute("data-game");
  var selIn = me.getAttribute("data-in");
  var selAfter = me.getAttribute("data-after") || (selIn ? "" : ".fun-cert-actions");
  var vids = null, box = null;

  function j(u) { return fetch(u, { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  function short(t) { return String(t || "").split("|")[0].replace(/#\S+/g, "").replace(/\s+/g, " ").trim(); }

  function css() {
    if (document.getElementById("hcMoreCss")) return;
    var s = document.createElement("style"); s.id = "hcMoreCss";
    s.textContent =
      "#hcMore{box-sizing:border-box;width:min(100%,860px);margin:22px auto 120px;padding:18px 16px 20px;background:#fff;color:#1d3b3a;border-radius:22px;" +
      "box-shadow:0 6px 24px rgba(0,0,0,.14);border:3px solid #f2b33d;text-align:center;direction:rtl;position:relative;z-index:2;clear:both;font-family:inherit;flex:none;align-self:center;grid-column:1/-1}" +
      "#hcMore h2{margin:0 0 14px;font-size:clamp(22px,3.4vw,34px);line-height:1.25;color:#1d3b3a;font-weight:800;text-shadow:none}" +
      "#hcMore .hcm-list{display:flex;flex-wrap:wrap;justify-content:center;gap:14px}" +
      "#hcMore a{flex:1 1 220px;max-width:260px;display:flex;flex-direction:column;gap:8px;text-decoration:none;color:#123;background:#fff8e8;border-radius:16px;padding:8px 8px 12px;border:2px solid #f2d79a}" +
      "#hcMore a:hover,#hcMore a:focus-visible{border-color:#c4561a;transform:translateY(-2px)}" +
      "#hcMore .hcm-th{position:relative;display:block;border-radius:12px;overflow:hidden;aspect-ratio:16/9;background:#ddd}" +
      "#hcMore .hcm-th img{width:100%;height:100%;object-fit:cover;display:block}" +
      "#hcMore .hcm-th::after{content:'▶';position:absolute;inset:0;margin:auto;width:56px;height:56px;border-radius:50%;background:rgba(196,30,30,.92);color:#fff;font-size:26px;line-height:56px;text-align:center;padding-left:4px;box-sizing:border-box}" +
      "#hcMore .hcm-t{font-size:clamp(18px,2.3vw,24px);font-weight:800;line-height:1.3;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}" +
      "@media print{#hcMore{display:none!important}}";
    document.head.appendChild(s);
  }

  function build() {
    var b = document.createElement("section");
    b.id = "hcMore"; b.className = "noprint no-print"; b.setAttribute("aria-labelledby", "hcMoreH");
    var h = document.createElement("h2"); h.id = "hcMoreH"; h.textContent = "🎬 להעמקה והרחבה, מוזמנים לצפות:";
    var l = document.createElement("div"); l.className = "hcm-list";
    vids.forEach(function (v) {
      var a = document.createElement("a");
      a.href = root + "#v-" + v.id; a.target = "_blank"; a.rel = "noopener";
      var th = document.createElement("span"); th.className = "hcm-th";
      var img = document.createElement("img"); img.alt = ""; img.loading = "lazy";
      img.src = v.thumbnail || "https://i.ytimg.com/vi/" + v.id + "/mqdefault.jpg";
      th.appendChild(img);
      var t = document.createElement("span"); t.className = "hcm-t"; t.textContent = short(v.title);
      a.append(th, t); l.appendChild(a);
    });
    b.append(h, l);
    return b;
  }

  var queued = false;
  function place() {
    queued = false;
    if (box && document.body.contains(box)) return;
    var t = null, how = "";
    if (selIn) { t = document.querySelector(selIn); how = "in"; }
    if (!t && selAfter) { t = document.querySelector(selAfter); how = "after"; }
    if (!t) return;
    box = box || build();
    if (how === "in") t.appendChild(box); else t.insertAdjacentElement("afterend", box);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(place); } }

  function start() {
    if (!id) return;
    Promise.all([j(root + "data/games.json"), j(root + "data/videos.json")]).then(function (r) {
      var g = r[0] && (r[0].games || []).filter(function (x) { return x.id === id; })[0];
      if (!g || !(g.videos || []).length || !r[1]) return;
      var all = r[1].videos || [];
      vids = g.videos.map(function (v) { return all.filter(function (x) { return x.id === v; })[0]; }).filter(Boolean).slice(0, 3);
      if (!vids.length) return;
      css(); place();
      new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
