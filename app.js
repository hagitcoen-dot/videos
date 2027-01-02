// ספריית הסרטונים: טוען data/videos.json (מתעדכן אוטומטית מהערוץ),
// data/topics.json (נושאים ומילות מפתח) ו-data/materials.json (חומרים נלווים).
// Shared by the browser and scripts/search.cjs so excluded videos stay excluded.
function buildCatalog(vd, td, vt, md, sel, ad, norm = normalizeText) {
  const state = {};
  state.topics = td.topics || [];
  state.materials = { videos: md.videos || {}, topics: md.topics || {} };

  // סוג הסרטון לפי הכותרת: שיר, סיפור או סרטון. אפשר לקבוע ידנית ב-data/selection.json תחת kinds
  const kindOverride = sel.kinds || {};
  function kindOf(v) {
    if (kindOverride[v.id]) return kindOverride[v.id];
    const t = " " + norm(v.title) + " ";
    if (/[^א-ת]שיר|song|דקלום|[^a-z]music/.test(t)) return "song";
    if (/סיפור|story|[^א-ת]פרק /.test(t)) return "story";
    return "video";
  }
  const APPROACH = ["CBT", "SEL"];
  state.videos = (vd.videos || []).map((v) => {
    const mats = (state.materials.videos[v.id] || []).slice();
    // נושאים לפי כותרת ותגיות בלבד: התיאורים כוללים לרוב האשטגים כלליים שהיו משייכים כל סרטון לכל נושא
    const base = norm([v.title, (v.tags || []).join(" ")].join(" "));
    const auto = state.topics.filter((t) => (t.keywords || [t.name]).some((k) => base.includes(norm(k)))).map((t) => t.name);
    // נושאים שנקבעו ידנית (data/video_topics.json) מחליפים את ההתאמה האוטומטית. CBT ו-SEL נשארים אוטומטיים
    const manual = (vt.videos || {})[v.id];
    const topics = manual ? state.topics.map((t) => t.name).filter((n) => manual.includes(n) || (APPROACH.includes(n) && auto.includes(n))) : auto;
    topics.forEach((t) => (state.materials.topics[t] || []).forEach((m) => mats.push({ ...m, fromTopic: t })));
    return {
      ...v, topics, mats, aud: (ad.videos || {})[v.id] || ["ילדים"], audLabel: (ad.labels || {})[v.id] || "", kind: kindOf(v), lang: /[\u0590-\u05FF]/.test(v.title) ? "he" : "en",
      nTitle: norm(v.title), nTags: norm((v.tags || []).concat(topics, (sel.search_words || {})[v.id] || []).join(" ")),
      nDesc: norm(v.description), nMats: norm(mats.map((m) => m.title + " " + (m.note || "")).join(" ")),
    };
  });

  // בחירת הסרטונים שמופיעים באתר (data/selection.json)
  const plId = (p) => { const m = String(p).match(/list=([\w-]+)/); return m ? m[1] : String(p).trim(); };
  const selPl = (sel.playlists || []).map(plId).filter(Boolean);
  const selKw = (sel.include_keywords || []).map(norm).filter(Boolean);
  const excKw = (sel.exclude_keywords || []).map(norm).filter(Boolean);
  const inc = new Set(sel.include_ids || []), exc = new Set(sel.exclude_ids || []);
  const fv = sel.from_video ? state.videos.find((v) => v.id === String(sel.from_video).replace(/.*(?:v=|youtu\.be\/|shorts\/)/, "").slice(0, 11)) : null;
  const fromOrder = fv && fv.order != null ? fv.order : null;
  state.videos = state.videos.filter((v) => {
    if (exc.has(v.id)) return false;
    if (excKw.some((k) => v.nTitle.includes(k))) return false;
    if (inc.has(v.id)) return true;
    if (sel.min_seconds && v.duration && v.duration < sel.min_seconds) return false;
    if (sel.from_date && v.published && v.published.slice(0, 10) < sel.from_date) return false;
    if (fromOrder !== null && (v.order ?? 0) > fromOrder) return false;
    if (selPl.length && !(v.playlists || []).some((p) => selPl.includes(p))) return false;
    if (sel.match_topics && !v.topics.length) return false;
    if (selKw.length && !selKw.some((k) => (v.nTitle + " " + v.nTags + " " + v.nDesc).includes(k))) return false;
    return true;
  });
  return state;
}
const normalizeText = (() => {
  // נרמול עברית: בלי ניקוד, אותיות סופיות כרגילות, אותיות קטנות
  const FINALS = { "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" };
  const norm = (s) => (s || "").toLowerCase().replace(/[֑-ׇ]/g, "").replace(/[ךםןףץ]/g, (c) => FINALS[c]).replace(/[״"'׳`]/g, "").replace(/\s+/g, " ").trim();

  return norm;
})();
if (typeof module !== "undefined" && module.exports) module.exports = buildCatalog;
else (async function () {
  const $ = (id) => document.getElementById(id);
  const state = { videos: [], topics: [], materials: { videos: {}, topics: {} }, topic: null, lang: "all", kind: "all", q: "", sort: "relevance", onlyMat: false };

  const norm = normalizeText;
  // תחיליות נפוצות (ו, ה, ב, ל, מ, ש, כ) כדי ש"בכעס" ימצא גם "כעס"
  const stripPrefix = (w) => w.replace(/^[והבלמשכ]{1,2}(?=.{3,})/, "");
  // רבים/נסמך: "קלפים" ימצא גם "קלפי", "כרטיסים" גם "כרטיסי"
  const stripSuffix = (w) => w.replace(/(?<=.{3,})(ימ|ות|י)$/, "");
  const variants = (w) => [...new Set([w, stripPrefix(w), stripSuffix(w), stripSuffix(stripPrefix(w))])];
  const hitAny = (s, w) => variants(w).some((x) => s.includes(x));

  // באנר שקוף מאחורי הלוגו: תמונות מ-14 הסרטונים החדשים זזות לאט ברקע. נטען רק אחרי שהעמוד מוכן,
  // לא נטען במצב חיסכון בנתונים, ונעצר בכפתור ⏸ או ב"עצירת אנימציות" בתפריט הנגישות
  function startReel(videos) {
    const box = $("bannerBox"), track = $("reelTrack"), btn = $("reelPause");
    if (!box || !track) return;
    try { if (navigator.connection && navigator.connection.saveData) return; } catch {}
    const list = videos.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).slice(0, 14);
    if (list.length < 4) return;
    const go = () => {
      // תמונה = כפתור לסרטון (לחיצה פותחת אותו בנגן של האתר). עם מקלדת מגיעים לסרטונים דרך הספרייה עצמה
      [...list, ...list].forEach((v) => {
        const im = new Image(); im.alt = ""; im.decoding = "async"; im.src = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
        im.dataset.id = v.id; im.title = v.title; track.append(im);
      });
      const anim = track.animate([{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }], { duration: list.length * 7000, iterations: Infinity });
      // עצירה: כפתור ⏸, "עצירת אנימציות" בנגישות, או לחיצה ארוכה באצבע. מעבר עכבר מאט
      let paused = false, held = false, slow = false;
      try { paused = localStorage.getItem("reelPaused") === "1"; } catch {}
      const html = document.documentElement;
      const sync = () => {
        if (paused || held || html.classList.contains("a11y-motion")) anim.pause();
        else { anim.updatePlaybackRate ? anim.updatePlaybackRate(slow ? 0.25 : 1) : (anim.playbackRate = slow ? 0.25 : 1); anim.play(); }
      };
      new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ["class"] });
      const set = (p) => { paused = p; box.classList.toggle("paused", p); btn.setAttribute("aria-pressed", String(p)); btn.firstChild.textContent = p ? "▶" : "⏸"; btn.lastChild.textContent = p ? "הפעלת הסרטונים שזזים ברקע" : "עצירת הסרטונים שזזים ברקע"; sync(); };
      set(paused);
      btn.hidden = false;
      btn.addEventListener("click", () => { set(!paused); try { localStorage.setItem("reelPaused", paused ? "1" : "0"); } catch {} });
      const zone = $("reelZone");
      zone.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && matchMedia("(hover: hover)").matches) { slow = true; sync(); } });
      zone.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { slow = false; sync(); } });
      zone.addEventListener("mousemove", (e) => { const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.dataset && el.dataset.id); zone.title = hit ? hit.title : ""; });
      // לחיצה ארוכה (באצבע) עוצרת עד ששחררו; לחיצה קצרה פותחת את הסרטון
      let holdT = 0, longPress = false;
      const release = () => { clearTimeout(holdT); if (held) { held = false; sync(); } };
      zone.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") return; longPress = false; held = true; sync(); holdT = setTimeout(() => { longPress = true; }, 450); });
      ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => zone.addEventListener(ev, release));
      zone.addEventListener("contextmenu", (e) => { if (longPress) e.preventDefault(); });
      zone.addEventListener("click", (e) => {
        if (longPress) { longPress = false; return; }
        // הלוגו באמצע עדיין מוביל לערוץ ביוטיוב
        const logo = box.querySelector(".banner img").getBoundingClientRect(), cx = logo.left + logo.width / 2, w = Math.min(logo.width * 0.16, 200);
        if (Math.abs(e.clientX - cx) < w) { box.querySelector(".banner").click(); return; }
        const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.dataset && el.dataset.id);
        if (hit) openVideo(hit.dataset.id, true);
      });
      // הלוגו בגרסה שקופה (בלי הרקע האפור) כדי שהתמונות ייראו מאחוריו
      const pic = box.querySelector("picture"), src = pic.querySelector("source"), img = pic.querySelector("img");
      const mob = matchMedia(src.media).matches, clear = new Image();
      clear.onload = () => { src.srcset = "banner-mobile-clear.webp"; img.src = "banner-desktop-clear.webp"; requestAnimationFrame(() => box.classList.add("has-reel")); };
      clear.src = mob ? "banner-mobile-clear.webp" : "banner-desktop-clear.webp";
    };
    if (document.readyState === "complete") setTimeout(go, 300); else addEventListener("load", () => setTimeout(go, 300), { once: true });
  }

  async function load(path, fallback) {
    try { const r = await fetch(path, { cache: "no-cache" }); if (!r.ok) throw 0; return await r.json(); } catch { return fallback; }
  }
  const [vd, td, vt, md, sel, cfg, gd, fd, ad] = await Promise.all([
    load("data/videos.json", { videos: [] }),
    load("data/topics.json", { topics: [] }),
    load("data/video_topics.json", { videos: {} }),
    load("data/materials.json", { videos: {}, topics: {} }),
    load("data/selection.json", {}),
    load("data/config.json", {}),
    load("data/games.json", { games: [] }),
    load("data/featured.json", { items: [] }),
    load("data/audience.json", { videos: {} }),
  ]);
  // קהל יעד: ילדים / נוער / מבוגרים / צוותים (צוותי חינוך וטיפול) (data/audience.json, ובמשחקים audience או age)
  const AUD = ["ילדים", "נוער", "מבוגרים", "צוותים"];
  try { state.aud = localStorage.getItem("aud") || "all"; } catch { state.aud = "all"; }
  if (state.aud !== "all" && !AUD.includes(state.aud)) state.aud = "all";
  const audOk = (list) => state.aud === "all" || list.includes(state.aud);
  // מועדפים: נשמרים רק בדפדפן של המשתמש (בלי הרשמה). מפתחות "v:<id>" לסרטון, "g:<id>" למשחק
  let favs; try { favs = new Set(JSON.parse(localStorage.getItem("favs") || "[]")); } catch { favs = new Set(); }
  state.onlyFav = false;
  const favOk = (k) => !state.onlyFav || favs.has(k);
  // ספירת פתיחות (GoatCounter, בלי עוגיות)
  function gc(path, title) { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({ path, title, event: true }); } catch {} }
  function saveFavs() { try { localStorage.setItem("favs", JSON.stringify([...favs])); } catch {} }
  function favBtn(key, title) {
    const b = document.createElement("button"); b.type = "button"; b.className = "favb";
    const set = () => { const on = favs.has(key); b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "♥" : "♡"; b.title = on ? "הסרה מהמועדפים" : "הוספה למועדפים"; b.setAttribute("aria-label", b.title + ": " + title); };
    set();
    b.onclick = (e) => {
      e.preventDefault(); e.stopPropagation();
      const add = !favs.has(key);
      if (add) favs.add(key); else favs.delete(key);
      saveFavs(); set(); updFavBtn();
      if (add) { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({ path: "מועדפים/" + title, title, event: true }); } catch {} }
      if (state.onlyFav && !add) render();
    };
    return b;
  }
  function updFavBtn() { const n = favs.size; $("favN").textContent = n ? n : ""; }
  Object.assign(state, buildCatalog(vd, td, vt, md, sel, ad, norm));
  startReel(state.videos);
  if (vd.updated) $("updated").textContent = "הרשימה עודכנה לאחרונה: " + new Date(vd.updated).toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" });

  // נושאים
  function renderTopics() {
    const box = $("topics"); box.textContent = "";
    state.topics.forEach((t) => {
      const n = state.videos.filter((v) => v.topics.includes(t.name)).length;
      if (!n && state.videos.length) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.setAttribute("aria-pressed", String(state.topic === t.name));
      b.textContent = t.name;
      const s = document.createElement("span"); s.className = "n"; s.textContent = n; b.append(s);
      b.onclick = () => { state.topic = state.topic === t.name ? null : t.name; renderTopics(); render(); };
      box.append(b);
    });
  }

  function score(v, words) {
    let total = 0;
    for (const w of words) {
      const hit = (s) => hitAny(s, w);
      let sc = 0;
      if (hit(v.nTitle)) sc += 5;
      if (hit(v.nTags)) sc += 3;
      if (hit(v.nMats)) sc += 2;
      if (hit(v.nDesc)) sc += 1;
      if (!sc) return 0; // כל המילים חייבות להופיע
      total += sc;
    }
    return total;
  }

  function highlight(el, text, words) {
    el.textContent = "";
    if (!words.length) { el.textContent = text; return; }
    // מסמנים לפי מיקומים בטקסט המקורי (הנרמול שומר על אורך ברוב המקרים, למעט ניקוד)
    const plain = text.replace(/[֑-ׇ]/g, "");
    const n = norm(plain).length === plain.length ? norm(plain) : null;
    if (!n) { el.textContent = text; return; }
    const marks = [];
    words.forEach((w) => [w, stripPrefix(w)].forEach((x) => { let i = n.indexOf(x); while (x && i > -1) { marks.push([i, i + x.length]); i = n.indexOf(x, i + 1); } }));
    marks.sort((a, b) => a[0] - b[0]);
    let pos = 0;
    for (const [a, b] of marks) {
      if (a < pos) continue;
      el.append(plain.slice(pos, a));
      const m = document.createElement("mark"); m.textContent = plain.slice(a, b); el.append(m); pos = b;
    }
    el.append(plain.slice(pos));
  }

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric" }) : "";
  const fmtDur = (s) => { if (!s) return ""; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };

  // משחקים
  const games = (gd.games || []).map((g) => ({ ...g, aud: g.audience || (g.age === "נוער" ? ["נוער"] : ["ילדים"]), n: norm([g.title, g.desc, (g.topics || []).join(" "), g.age, g.keywords || ""].join(" ")) }));
  const gameHits = (words) => games.filter((g) => audOk(g.aud) && words.every((w) => hitAny(g.n, w)));
  const gamesFor = (id) => games.filter((g) => (g.videos || []).includes(id));
  renderFeatured();
  state.view = "videos";
  function setView(v, push = true) {
    state.view = v;
    $("tabVideos").setAttribute("aria-pressed", String(v === "videos"));
    $("tabGames").setAttribute("aria-pressed", String(v === "games"));
    document.body.classList.toggle("view-games", v === "games");
    document.querySelector('label[for="q"]').textContent = v === "games" ? "חיפוש משחקים ועזרים" : "חיפוש סרטונים";
    $("q").placeholder = v === "games" ? "למשל: נשימה, חרדה, גמישות, קלפים" : "למשל: כעס, ויסות רגשי, חברות, מחשבות אוטומטיות";
    if (push) history.replaceState(null, "", v === "games" ? "#games" : location.pathname + location.search);
    render();
  }
  if (cfg.contact_url) { const c = $("contact"); c.href = cfg.contact_url; c.hidden = false; if (cfg.contact_url.startsWith("mailto:")) {
    // mailto לבד לא עושה כלום אצל מי שאין לו תוכנת מייל, אז פותחים תפריט קטן
    c.removeAttribute("target");
    const mu = new URL(cfg.contact_url), addr = decodeURIComponent(mu.pathname), subj = mu.searchParams.get("subject") || "";
    const cm = $("contactMenu");
    $("ctGmail").href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(addr) + "&su=" + encodeURIComponent(subj);
    $("ctMail").href = cfg.contact_url;
    c.onclick = (e) => { e.preventDefault(); e.stopPropagation(); gc("צור-קשר/", "צור קשר"); $("ctCopy").textContent = "העתקת כתובת המייל"; cm.hidden = !cm.hidden; };
    $("ctCopy").onclick = async (e) => { e.stopPropagation(); try { await navigator.clipboard.writeText(addr); $("ctCopy").textContent = "✓ הועתק: " + addr; } catch { prompt("כתובת המייל:", addr); } };
    document.addEventListener("click", (e) => { if (!cm.hidden && !cm.contains(e.target)) cm.hidden = true; });
  } }
  $("tabVideos").onclick = () => setView("videos");
  $("tabGames").onclick = () => setView("games");
  $("nGames").textContent = games.length || "";
  $("tabGames").hidden = !games.length;
  // תווית "חדש": תוכן שעלה מ-NEW_FROM והלאה מקבל תווית ל-NEW_DAYS ימים
  const NEW_FROM = "2026-11-08", NEW_DAYS = 5;
  function isNew(d) { if (!d) return false; const day = String(d).slice(0, 10); if (day < NEW_FROM) return false; const t = Date.parse(day); return !isNaN(t) && Date.now() - t < NEW_DAYS * 864e5; }
  function newBadge() { const s = document.createElement("span"); s.className = "newb"; s.textContent = "חדש"; return s; }
  function gameCard(g, small) {
    const a = document.createElement("a"); a.className = small ? "gcard small" : "gcard"; a.href = g.url; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-describedby", "newTab");
    if (g.image) { const img = document.createElement("img"); img.src = g.image; img.alt = ""; img.loading = "lazy"; a.append(img); }
    else { const art = document.createElement("div"); art.className = "gart"; art.innerHTML = '<svg viewBox="0 0 48 32" aria-hidden="true"><rect x="2" y="6" width="44" height="22" rx="11" fill="currentColor" opacity=".9"/><rect x="11" y="15" width="10" height="3" rx="1.5" fill="#fff"/><rect x="14.5" y="11.5" width="3" height="10" rx="1.5" fill="#fff"/><circle cx="33" cy="14" r="2.6" fill="#fff"/><circle cx="38" cy="19" r="2.6" fill="#fff"/></svg>'; a.append(art); }
    if (isNew(g.added)) a.append(newBadge());
    const b = document.createElement("div"); b.className = "gbody";
    if (g.adult_label) { const s = document.createElement("span"); s.className = "adultb"; s.textContent = "👥 " + g.adult_label; b.append(s); }
    const h = document.createElement("h3"); h.textContent = g.title; b.append(h);
    if (g.desc) { const p = document.createElement("p"); p.textContent = g.desc; b.append(p); }
    const meta = [g.age ? "גיל " + g.age : "", ...(g.topics || [])].filter(Boolean);
    if (meta.length) { const tg = document.createElement("div"); tg.className = "tags"; meta.forEach((m) => { const s = document.createElement("span"); s.className = "tag"; s.textContent = m; tg.append(s); }); b.append(tg); }
    const go = document.createElement("span"); go.className = "gplay"; go.textContent = g.adult_label ? "לפתיחה ←" : "לשחק ←"; b.append(go);
    a.append(b); return a;
  }
  // רישום חיפושים בלי תוצאות ב-GoatCounter (בלי עוגיות), רק אחרי שהמשתמש הפסיק להקליד
  let missTimer = null; const missSent = new Set();
  function logMiss(q, where) {
    clearTimeout(missTimer);
    q = (q || "").trim().replace(/\s+/g, " ").slice(0, 60);
    if (q.length < 2) return;
    missTimer = setTimeout(() => {
      const key = where + ":" + q; if (missSent.has(key)) return;
      if (!window.goatcounter || !window.goatcounter.count) return;
      missSent.add(key);
      window.goatcounter.count({ path: "חיפוש-ללא-תוצאות/" + (where === "games" ? "משחקים/" : "") + q, title: q, event: true });
    }, 2000);
  }
  // המלצת השבוע (data/featured.json): כרטיס בראש הדף לפי טווח תאריכים
  function renderFeatured() {
    const box = $("feat"); box.textContent = ""; box.hidden = true; box.classList.remove("memorial", "special"); box.setAttribute("aria-label", "המלצת השבוע");
    const now = new Date(), today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    // המלצות של מועד מיוחד (occasion: חג, יום או שבוע מיוחד) קודמות להמלצות הרגילות
    const items = (fd.items || []).filter((it) => it.occasion).concat((fd.items || []).filter((it) => !it.occasion));
    for (const it of items) {
      if (!(it.from <= today && today <= it.to)) continue;
      // אזור מיוחד (למשל בזמן מלחמה): כותרת, משחקים מומלצים וסרטונים מומלצים, בשתי הלשוניות
      if (it.kind === "special") { renderSpecial(box, it); return; }
      // יום זיכרון: כרטיס שקט עם נר, בלי סרטון ובלי משחק, בשתי הלשוניות
      if (it.kind === "memorial") {
        box.classList.add("memorial");
        const pic = document.createElement("img"); pic.src = it.image || "memorial-candle.svg"; pic.alt = ""; pic.className = "mpic";
        const body = document.createElement("div"); body.className = "fbody";
        const h = document.createElement("h2"); h.textContent = it.title || ""; body.append(h);
        if (it.text) { const p = document.createElement("p"); p.textContent = it.text; body.append(p); }
        box.setAttribute("aria-label", it.title || "יום זיכרון");
        box.append(pic, body); box.hidden = false; return;
      }
      // tab: "games" = המלצת השבוע של לשונית המשחקים; השאר מוצגות בלשונית הסרטונים
      if ((it.tab === "games") !== (state.view === "games")) continue;
      const v = it.kind === "video" ? state.videos.find((x) => x.id === it.id) : null;
      const g = it.kind === "game" ? games.find((x) => x.id === it.id) : null;
      if (!v && !g) continue;
      // המלצה שלא מתאימה לקהל שנבחר (ילדים / נוער / מבוגרים) לא מוצגת
      if (state.aud !== "all" && !audOk(g ? g.aud : v.aud || [])) continue;
      const pic = document.createElement("img"); pic.alt = ""; pic.loading = "lazy";
      pic.src = v ? (v.thumbnail || `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`) : (g.image || "");
      const btn = document.createElement(v ? "button" : "a"); btn.className = "fpic";
      if (v) { btn.type = "button"; btn.onclick = () => openVideo(v.id); } else { btn.href = g.url; btn.target = "_blank"; btn.rel = "noopener"; }
      btn.setAttribute("aria-label", (v ? "לצפייה: " : "לשחק: ") + (v ? v.title : g.title)); btn.append(pic);
      const body = document.createElement("div"); body.className = "fbody";
      const lb = document.createElement("span"); lb.className = "flabel"; lb.textContent = it.label || "ההמלצה שלי";
      const h = document.createElement("h2"); h.textContent = (v ? v.title : g.title).split("|")[0].split("#")[0].trim();
      body.append(lb, h);
      if (it.why) { const p = document.createElement("p"); p.textContent = it.why; body.append(p); }
      if (it.tip) { const p = document.createElement("p"); p.className = "ftip"; const b = document.createElement("b"); b.textContent = "💡 רעיון: "; p.append(b, it.tip); body.append(p); }
      const go = btn.cloneNode(false); go.className = "fgo"; go.textContent = v ? "לצפייה ←" : "לשחק ←"; go.removeAttribute("aria-label");
      if (v) go.onclick = () => openVideo(v.id);
      body.append(go);
      box.append(btn, body); box.hidden = false; return;
    }
  }
  // it: {title, text, games:[id], videos:[id], names:{id: שם קצר לכרטיס}}. בלשונית המשחקים המשחקים ראשונים, ובלשונית הסרטונים הסרטונים ראשונים
  function renderSpecial(box, it) {
    box.classList.add("special"); box.setAttribute("aria-label", it.title || "אזור מיוחד");
    const head = document.createElement("div"); head.className = "shead";
    const h = document.createElement("h2"); h.textContent = it.title || ""; head.append(h);
    if (it.text) { const p = document.createElement("p"); p.textContent = it.text; head.append(p); }
    // banner: תמונת כותרת (הטקסט שבתמונה נשאר בקוד לקוראי מסך, מוסתר מהעין)
    if (it.banner) { box.classList.add("has-banner"); const im = document.createElement("img"); im.src = it.banner; im.alt = ""; im.className = "sbanner"; im.width = 1600; im.height = 533; head.prepend(im); }
    box.append(head);
    const short = (t) => t.split("|")[0].split("#")[0].split("·")[0].replace(/\(.*?\)/g, "").trim();
    const row = (label, list, make) => {
      if (!list.length) return null;
      const sec = document.createElement("section"); sec.className = "srow";
      const h3 = document.createElement("h3"); h3.textContent = label; sec.append(h3);
      const ul = document.createElement("ul"); ul.className = "stiles"; ul.setAttribute("role", "list");
      list.forEach((x) => { const li = document.createElement("li"); li.append(make(x)); ul.append(li); });
      sec.append(ul); return sec;
    };
    const gList = (it.games || []).map((id) => games.find((g) => g.id === id)).filter((g) => g && audOk(g.aud));
    const vList = (it.videos || []).map((id) => state.videos.find((v) => v.id === id)).filter((v) => v && audOk(v.aud || []));
    const gRow = row(it.games_label || "🎮 משחקים מומלצים", gList, (g) => {
      const a = document.createElement("a"); a.className = "stile game"; a.href = g.url; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-describedby", "newTab");
      const img = document.createElement("img"); img.src = g.image || ""; img.alt = ""; img.loading = "lazy";
      const t = document.createElement("span"); t.textContent = (it.names || {})[g.id] || short(g.title);
      a.append(img, t); return a;
    });
    const vRow = row(it.videos_label || "🎬 סרטונים מומלצים", vList, (v) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "stile video"; b.onclick = () => openVideo(v.id);
      const img = document.createElement("img"); img.src = v.thumbnail || `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`; img.alt = ""; img.loading = "lazy";
      const t = document.createElement("span"); t.textContent = (it.names || {})[v.id] || short(v.title);
      b.append(img, t); return b;
    });
    (state.view === "games" ? [gRow, vRow] : [vRow, gRow]).forEach((r) => r && box.append(r));
    box.hidden = false;
  }
  function renderGames(words) {
    const box = $("games"); box.textContent = "";
    const list = games.filter((g) => audOk(g.aud) && favOk("g:" + g.id) && (state.gkind === "all" || (g.type === "tool" ? "tool" : "game") === state.gkind)).filter((g) => words.every((w) => hitAny(g.n, w)));
    // החדשים קודם (לפי added), ובתוך אותו תאריך לפי הסדר בקובץ
    // sort_with: משחק ישן שמוצג ליד ההמשך שלו (למשל חלק 1 ליד חלק 2 החדש)
    const addedOf = (g) => g.added || ((games.find((o) => o.id === g.sort_with) || {}).added) || "";
    list.sort((x, y) => addedOf(y).localeCompare(addedOf(x)));
    // בלי חיפוש ובלי מועדפים: מציגים בקבוצות עם כותרת
    const groups = gd.groups || [];
    const grouped = groups.length && !words.length && !state.onlyFav;
    box.classList.toggle("grouped", !!grouped);
    let target = box;
    const sections = {};
    if (grouped) {
      const order = groups.map((x) => x.id);
      list.sort((x, y) => ((order.indexOf(x.group) + 1 || 99) - (order.indexOf(y.group) + 1 || 99)) || (games.indexOf(x) - games.indexOf(y)));
      groups.forEach((gr) => {
        const items = list.filter((g) => g.group === gr.id);
        if (!items.length) return;
        const sec = document.createElement("section"); sec.className = "ggroup";
        const h = document.createElement("h2"); h.className = "gghead"; h.textContent = gr.name;
        const n = document.createElement("span"); n.className = "n"; n.textContent = items.length; h.append(n);
        const grid = document.createElement("div"); grid.className = "games";
        sec.append(h, grid); box.append(sec); sections[gr.id] = grid;
      });
    }
    list.forEach((g) => {
      if (grouped) target = sections[g.group] || box;
      const card = gameCard(g);
      const vids = (g.videos || []).map((id) => state.videos.find((v) => v.id === id)).filter(Boolean);
      const rel = document.createElement("div"); rel.className = "grel";
      if (vids.length) {
        const lbl = document.createElement("span"); lbl.textContent = "סרטון מתאים:"; rel.append(lbl);
        vids.slice(0, 2).forEach((v) => { const b = document.createElement("button"); b.type = "button"; b.className = "linkish"; b.textContent = v.title.split("|")[0].trim(); b.title = b.textContent; b.onclick = () => openVideo(v.id); rel.append(b); });
      }
      const wrap = document.createElement("div"); wrap.className = "gwrap"; wrap.append(card, favBtn("g:" + g.id, g.title), rel); target.append(wrap);
    });
    if (words.length && !list.length) logMiss(state.q, "games"); else clearTimeout(missTimer);
    if (state.onlyFav && !list.length) { $("status").textContent = ""; showFavEmpty("משחקים"); return; }
    $("status").textContent = words.length || state.aud !== "all" || state.onlyFav || state.gkind !== "all" ? `נמצאו ${list.length} ${state.gkind === "tool" ? "עזרים" : "משחקים"}` : `${games.length} משחקים`;
    $("empty").hidden = true;
  }

  let featView = null;
  function render() {
    const gview = state.view === "games";
    if (featView !== state.view + "|" + state.aud) { featView = state.view + "|" + state.aud; renderFeatured(); }
    $("feat").classList.toggle("off", !!norm(state.q).trim() || state.onlyFav);
    $("quotes").classList.toggle("off", !!norm(state.q).trim() || state.onlyFav);
    $("games").hidden = !gview; $("grid").hidden = gview;
    if (gview) { $("wish").hidden = true; renderGames(norm(state.q).split(" ").filter(Boolean)); return; }
    const words = norm(state.q).split(" ").filter(Boolean);
    let list = state.videos
      .filter((v) => !state.topic || v.topics.includes(state.topic))
      .filter((v) => !state.onlyMat || v.mats.length)
      .filter((v) => state.lang === "all" || v.lang === state.lang)
      .filter((v) => state.kind === "all" || v.kind === state.kind)
      .filter((v) => audOk(v.aud) && favOk("v:" + v.id))
      .map((v) => ({ v, s: words.length ? score(v, words) : 1 }))
      .filter((x) => x.s > 0);
    const byDate = (a, b) => (b.v.published || "").localeCompare(a.v.published || "") || ((a.v.order ?? 0) - (b.v.order ?? 0));
    if (state.sort === "new" || (state.sort === "relevance" && !words.length)) list.sort(byDate);
    else if (state.sort === "old") list.sort((a, b) => -byDate(a, b));
    else list.sort((a, b) => b.s - a.s || byDate(a, b));

    const grid = $("grid"); grid.textContent = "";
    const frag = document.createDocumentFragment();
    list.forEach(({ v }) => {
      const c = document.createElement("a");
      c.className = "card"; c.href = "watch/v-" + v.id + "/"; c.style.textDecoration = "none";
      c.onclick = (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault(); openVideo(v.id);
      };
      c.onkeydown = (event) => { if (event.key === " ") { event.preventDefault(); c.click(); } };
      const th = document.createElement("div"); th.className = "thumb";
      const img = document.createElement("img"); img.loading = "lazy"; img.alt = ""; img.src = v.thumbnail || `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`; th.append(img);
      if (v.duration) { const d = document.createElement("span"); d.className = "dur"; d.textContent = fmtDur(v.duration); th.append(d); }
      if (isNew(v.published)) th.append(newBadge());
      const body = document.createElement("div"); body.className = "cbody";
      if (v.audLabel) { const s = document.createElement("span"); s.className = "adultb"; s.textContent = "👥 " + v.audLabel; body.append(s); }
      if (v.mats.some((m) => m.buy)) { const s = document.createElement("span"); s.className = "buyb"; s.textContent = "🎁 הסדרה המלאה להורדה"; body.append(s); }
      const h = document.createElement("h3"); highlight(h, v.title, words);
      const meta = document.createElement("p"); meta.className = "meta"; meta.textContent = fmtDate(v.published);
      if (gamesFor(v.id).length) { const g = document.createElement("span"); g.className = "mat"; g.textContent = " · משחק"; meta.append(g); }
      const nMat = v.mats.filter((m) => !m.buy).length;
      if (nMat) { const m = document.createElement("span"); m.className = "mat"; m.textContent = ` · חומרים (${nMat})`; meta.append(m); }
      const tags = document.createElement("div"); tags.className = "tags";
      v.topics.slice(0, 4).forEach((t) => { const s = document.createElement("span"); s.className = "tag"; s.textContent = t; tags.append(s); });
      body.append(h, meta, tags); c.append(th, body);
      const cw = document.createElement("div"); cw.className = "cwrap"; cw.append(c, favBtn("v:" + v.id, v.title.split("|")[0].trim())); frag.append(cw);
    });
    grid.append(frag);

    renderWish(words.length ? state.q.trim() : "", !list.length);
    if (words.length && !list.length && !state.videos.some((v) => score(v, words) > 0)) logMiss(state.q, "videos"); else clearTimeout(missTimer);
    const empty = $("empty");
    if (!state.videos.length) {
      $("status").textContent = "";
      empty.hidden = false;
      empty.innerHTML = "<h2>עוד אין כאן סרטונים</h2><p>רשימת הסרטונים מתמלאת אוטומטית מהערוץ ביוטיוב. אחרי ההרצה הראשונה של העדכון האוטומטי, כל הסרטונים יופיעו כאן.</p>";
    } else if (!list.length && state.onlyFav) {
      $("status").textContent = ""; showFavEmpty("סרטונים");
    } else if (!list.length) {
      $("status").textContent = "";
      empty.hidden = false;
      empty.innerHTML = "<h2>לא נמצאו סרטונים</h2><p>נסו מילה אחרת או קצרה יותר, או בטלו את סינון הנושא.</p>";
    } else {
      empty.hidden = true;
      $("status").textContent = words.length || state.onlyFav || state.topic || state.onlyMat || state.lang !== "all" || state.kind !== "all" || state.aud !== "all" ? `נמצאו ${list.length} סרטונים מתוך ${state.videos.length}` : `${state.videos.length} סרטונים בספרייה`;
    }
    // החיפוש מצא גם משחקים או עזרים? מציעים לעבור ללשונית המשחקים
    const gh = words.length && !state.onlyFav ? gameHits(words) : [];
    if (gh.length) {
      const b = document.createElement("button"); b.type = "button"; b.className = "alsob";
      const tools = gh.every((g) => g.type === "tool");
      b.textContent = `נמצאו גם ${gh.length === 1 ? (tools ? "עזר אחד" : "משחק אחד") : gh.length + (tools ? " עזרים" : " משחקים ועזרים")}: ${gh.slice(0, 2).map((g) => g.title.split("·")[0].trim()).join(", ")}${gh.length > 2 ? "…" : ""} ←`;
      b.onclick = () => setView("games");
      const st = $("status"); if (st.textContent) st.append(document.createElement("br")); st.append(b);
      if (!list.length) $("empty").hidden = true;
    }
  }

  function showFavEmpty(what) {
    const empty = $("empty"); empty.hidden = false;
    empty.innerHTML = `<h2>עוד אין כאן ${what} מועדפים</h2><p>לוחצים על הלב ♡ שבפינת כל ${what === "משחקים" ? "משחק" : "סרטון"}, והוא יישמר כאן. המועדפים נשמרים בדפדפן במכשיר הזה בלבד, בלי הרשמה.</p>`;
  }
  // משאלת דג הזהב: קישור לטופס, עם מה שחיפשו כבר ממולא
  function wishUrl(q) {
    if (q && cfg.wish_prefill && cfg.wish_prefill.includes("QUERY")) return cfg.wish_prefill.replace("QUERY", encodeURIComponent(q));
    return cfg.wish_form_url;
  }
  function renderWish(q, noResults) {
    const box = $("wish");
    if (!cfg.wish_form_url || !state.videos.length) { box.hidden = true; return; }
    box.hidden = false;
    box.classList.toggle("strong", noResults);
    $("wishTitle").textContent = noResults ? "לא מצאתם את מה שחיפשתם?" : "חיפשתם נושא ולא מצאתם?";
    $("wishBtn").href = wishUrl(q);
    $("wishBtn").textContent = q ? `לבקש סרטון על "${q.length > 30 ? q.slice(0, 30) + "…" : q}"` : "לבקש סרטון על נושא חדש";
  }

  // נגן
  const dlg = $("player");
  let allQuotes = [], curVid = null;
  function fillVidQuotes(id) {
    const w = $("pQuotes"); w.textContent = ""; const qs = allQuotes.filter((x) => x.video === id); if (!qs.length) return;
    const box = document.createElement("div"); box.className = "vquotes";
    const h = document.createElement("h3"); h.textContent = "💬 מה אמרו על הסרטון"; box.append(h);
    qs.forEach((x) => { const b = document.createElement("blockquote"); b.textContent = x.text; box.append(b); });
    w.append(box);
  }
  function openVideo(id, push = true) {
    const v = state.videos.find((x) => x.id === id); if (!v) return;
    curVid = id; fillVidQuotes(id);
    $("pFrame").src = `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
    $("pFrame").title = "נגן וידאו: " + v.title;
    if (push) { const t = v.title.split("|")[0].trim(); gc("צפייה/" + t, t); }
    $("pTitle").textContent = v.title;
    $("pMeta").textContent = [fmtDate(v.published), fmtDur(v.duration)].filter(Boolean).join(" · ");
    const tags = $("pTags"); tags.textContent = "";
    v.topics.forEach((t) => { const s = document.createElement("span"); s.className = "tag"; s.textContent = t; tags.append(s); });
    const mw = $("pMaterials"); mw.textContent = "";
    // סרטונים קשורים (data/selection.json תחת related), למשל שיר שהוא חלק מסרטון
    const rel = ((sel.related || {})[id] || []).map((r) => ({ r, rv: state.videos.find((x) => x.id === r.id) })).filter((o) => o.rv);
    if (rel.length) {
      const box = document.createElement("div"); box.className = "materials related";
      const h = document.createElement("h3"); h.textContent = rel.length > 1 ? "🎬 סרטונים קשורים" : "🎬 סרטון קשור"; box.append(h);
      rel.forEach(({ r, rv }) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "relv";
        const im = document.createElement("img"); im.alt = ""; im.loading = "lazy"; im.src = rv.thumbnail || `https://i.ytimg.com/vi/${rv.id}/mqdefault.jpg`;
        const tx = document.createElement("span"); const t = document.createElement("b"); t.textContent = rv.title.split("|")[0].split("#")[0].trim(); tx.append(t);
        if (r.label) { const k = document.createElement("small"); k.textContent = r.label; tx.append(k); }
        b.append(im, tx); b.onclick = () => openVideo(rv.id); box.append(b);
      });
      mw.append(box);
    }
    if (v.mats.length) {
      const box = document.createElement("div"); box.className = "materials";
      const h = document.createElement("h3"); h.textContent = "חומרים נלווים"; box.append(h);
      const ul = document.createElement("ul");
      v.mats.forEach((m) => {
        const li = document.createElement("li"); const a = document.createElement("a");
        a.href = m.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = m.title; li.append(a);
        const k = [m.type, m.fromTopic ? `לנושא ${m.fromTopic}` : "", m.note].filter(Boolean).join(" · ");
        if (k) { const s = document.createElement("span"); s.className = "kind"; s.textContent = " — " + k; li.append(s); }
        ul.append(li);
      });
      box.append(ul); mw.append(box);
    }
    const gw = $("pGames"); gw.textContent = "";
    const gs = gamesFor(id);
    if (gs.length) { const box = document.createElement("div"); box.className = "materials"; const h = document.createElement("h3"); h.textContent = gs.length > 1 ? "משחקים מתאימים" : "משחק מתאים"; box.append(h); gs.forEach((g) => box.append(gameCard(g, true))); gw.append(box); }
    $("pDesc").textContent = v.description || ""; $("pDescWrap").hidden = !v.description;
    $("pYT").href = `https://www.youtube.com/watch?v=${id}`;
    if (push && location.hash !== "#v-" + id) history.pushState(null, "", "#v-" + id);
    if (!dlg.open) dlg.showModal();
  }
  function closeVideo() { $("pFrame").src = "about:blank"; if (dlg.open) dlg.close(); if (location.hash.startsWith("#v-")) history.pushState(null, "", location.pathname + location.search); }
  $("closePlayer").onclick = closeVideo;
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeVideo(); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) closeVideo(); });
  $("pCopy").onclick = async () => { try { await navigator.clipboard.writeText(location.href); $("pCopy").textContent = "הקישור הועתק"; setTimeout(() => ($("pCopy").textContent = "העתקת קישור לסרטון"), 1800); } catch {} };
  function fromHash() { const m = location.hash.match(/^#v-([\w-]{6,})$/); if (m) openVideo(m[1], false); else if (dlg.open) { $("pFrame").src = "about:blank"; dlg.close(); } }
  window.addEventListener("popstate", fromHash);

  // חיפוש
  let t;
  $("q").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; render(); }, 120); });
  $("searchForm").addEventListener("submit", (e) => e.preventDefault());
  $("kind").onchange = (e) => { state.kind = e.target.value; render(); };
  $("lang").onchange = (e) => { state.lang = e.target.value; render(); };
  $("sort").onchange = (e) => { state.sort = e.target.value; render(); };
  $("onlyMaterials").onchange = (e) => { state.onlyMat = e.target.checked; render(); };
  const qp = new URLSearchParams(location.search).get("q"); if (qp) { $("q").value = qp; state.q = qp; }

  $("nVideos").textContent = state.videos.length;
  // כפתורי "למי זה?"
  document.querySelectorAll("#aud button").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.a === state.aud));
    b.onclick = () => {
      state.aud = b.dataset.a; try { localStorage.setItem("aud", state.aud); } catch {}
      document.querySelectorAll("#aud button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    };
  });
  // כפתור "דף הבית": מנקה חיפוש וסינונים, חוזר לסרטונים ולראש העמוד
  function goHome() {
    state.q = ""; $("q").value = ""; state.topic = null; state.onlyMat = false; state.lang = "all"; state.kind = "all"; state.sort = "relevance"; state.onlyFav = false;
    $("onlyMaterials").checked = false; $("lang").value = "all"; $("kind").value = "all"; $("sort").value = "relevance"; $("favOnly").setAttribute("aria-pressed", "false");
    if (dlg.open) closeVideo();
    renderTopics(); setView("videos");
    history.replaceState(null, "", location.pathname);
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  $("homeBtn").onclick = goHome;
  // חלונית תגובות
  (async () => {
    try { allQuotes = ((await (await fetch("data/testimonials.json", { cache: "no-cache" })).json()).items || []).filter((x) => x.text); } catch { return; }
    if (dlg.open && curVid) fillVidQuotes(curVid);
    const q = allQuotes.filter((x) => !x.only_video);
    if (!q.length) return;
    const box = $("quotes"), card = box.querySelector(".qcard"); let i = Math.floor(Math.random() * q.length), timer = null, paused = false;
    const show = (n) => {
      i = (n + q.length) % q.length; const it = q[i];
      $("qText").textContent = it.text; $("qWho").textContent = "— " + (it.who || "");
      if (it.video) { const l = document.createElement("a"); l.href = "#v-" + it.video; l.textContent = "לסרטון"; $("qWho").append(l); }
      $("qDots").innerHTML = q.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("");
    };
    const go = (d) => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return show(i + d); card.classList.add("fade"); setTimeout(() => { show(i + d); card.classList.remove("fade"); }, 400); };
    show(i); box.hidden = false;
    if (q.length > 1) {
      $("qNav").hidden = false; $("qPrev").onclick = () => go(-1); $("qNext").onclick = () => go(1);
      box.addEventListener("mouseenter", () => paused = true); box.addEventListener("mouseleave", () => paused = false);
      box.addEventListener("focusin", () => paused = true); box.addEventListener("focusout", () => paused = false);
      timer = setInterval(() => { if (!paused && !document.hidden) go(1); }, 8000);
    }
  })();
  // שיתוף האתר
  const shareMenu = $("shareMenu");
  const shareUrl = () => location.origin + location.pathname;
  const shareText = "מרחב לצמיחה רגשית חברתית: סרטונים, שירים, סיפורים ומשחקים של חגית כהן";
  document.querySelectorAll("[data-share]").forEach((b) => b.onclick = async (e) => {
    e.stopPropagation(); gc("שיתוף/", "שיתוף האתר");
    if (navigator.share) { try { await navigator.share({ title: document.title, text: shareText, url: shareUrl() }); return; } catch (err) { if (err && err.name === "AbortError") return; } }
    const u = encodeURIComponent(shareUrl()), t = encodeURIComponent(shareText);
    $("shWa").href = "https://wa.me/?text=" + t + "%20" + u;
    $("shFb").href = "https://www.facebook.com/sharer/sharer.php?u=" + u;
    $("shMail").href = "mailto:?subject=" + t + "&body=" + u;
    $("shCopy").textContent = "העתקת קישור"; shareMenu.hidden = !shareMenu.hidden;
  });
  $("shCopy").onclick = async (e) => { e.stopPropagation(); try { await navigator.clipboard.writeText(shareUrl()); $("shCopy").textContent = "✓ הועתק"; } catch { prompt("הקישור לאתר:", shareUrl()); } };
  document.addEventListener("click", (e) => { if (!shareMenu.hidden && !shareMenu.contains(e.target)) shareMenu.hidden = true; });
  // פתיחת משחק מכל מקום באתר (כרטיס, המלצת השבוע)
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="games/"]'); if (!a) return;
    const g = games.find((x) => x.url === a.getAttribute("href")); const t = g ? g.title : a.getAttribute("href");
    gc("משחק/" + t, t);
  }, true);
  const homeShow = () => $("homeBar").classList.toggle("on", scrollY > 350);
  addEventListener("scroll", homeShow, { passive: true }); homeShow();
  // משחקים / קלפים ועזרים (type: "tool" ב-games.json)
  state.gkind = "all";
  const hasTools = games.some((g) => g.type === "tool");
  $("gkind").hidden = !hasTools;
  document.querySelectorAll("#gkind button").forEach((b) => {
    b.onclick = () => { state.gkind = b.dataset.k; document.querySelectorAll("#gkind button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); render(); };
  });
  $("favOnly").onclick = () => { state.onlyFav = !state.onlyFav; $("favOnly").setAttribute("aria-pressed", String(state.onlyFav)); render(); };
  updFavBtn();
  renderTopics();
  if (location.hash === "#games" && games.length) setView("games", false); else render();
  fromHash();
})();
