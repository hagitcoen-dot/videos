/* סולם האומץ · איורים (SVG מקורי) */
(function () {
  function fur(cx, cy, rx, ry, n, amp, seed) {
    var p = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2, k = i % 2 ? 1 + amp * (0.7 + 0.3 * Math.sin(i * 1.7 + (seed || 0))) : 1;
      p.push((cx + Math.cos(a) * rx * k).toFixed(1) + "," + (cy + Math.sin(a) * ry * k).toFixed(1));
    }
    return p.join(" ");
  }

  /* דאגוני: vol 0-5 (עוצמת המגפון), shout = פה פתוח */
  function dagoni(vol, shout) {
    vol = Math.max(0, Math.min(5, vol == null ? 5 : vol));
    var calm = vol === 0, s = 0.55 + vol * 0.09, waves = vol >= 4 ? 3 : vol >= 2 ? 2 : vol >= 1 ? 1 : 0;
    var mega = calm
      ? '<g transform="translate(152,150) rotate(80) scale(.55)"><g>'
      : '<g transform="translate(150,104) rotate(-12) scale(' + s.toFixed(2) + ')"><g class="mega' + (shout ? " loud" : "") + '">';
    mega += '<rect x="-14" y="6" width="10" height="22" rx="4" fill="#3a4a5a"/>' +
      '<path d="M-6,-11 L52,-34 L52,34 L-6,11 Z" fill="#ffc93c" stroke="#c98d00" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M14,-19 L22,-22 L22,22 L14,19 Z" fill="#ff7a59"/>' +
      '<ellipse cx="52" cy="0" rx="8" ry="34" fill="#ffe39a" stroke="#c98d00" stroke-width="3"/>';
    for (var k = 0; k < waves; k++) { var x = 70 + k * 16; mega += '<path class="wave w' + k + '" d="M' + x + ',-' + (20 + k * 8) + ' Q' + (x + 12) + ',0 ' + x + ',' + (20 + k * 8) + '" fill="none" stroke="#ff7a59" stroke-width="5" stroke-linecap="round"/>'; }
    mega += "</g></g>";
    var brow = vol >= 3
      ? '<path d="M58,62 L80,54" stroke="#1d4f5a" stroke-width="5" stroke-linecap="round"/><path d="M104,54 L126,62" stroke="#1d4f5a" stroke-width="5" stroke-linecap="round"/>'
      : '<path d="M58,58 Q69,52 80,57" stroke="#1d4f5a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M104,57 Q115,52 126,58" stroke="#1d4f5a" stroke-width="4" fill="none" stroke-linecap="round"/>';
    var mouth = calm ? '<path d="M78,104 Q92,116 106,104" stroke="#1d4f5a" stroke-width="5" fill="none" stroke-linecap="round"/>'
      : shout ? '<ellipse cx="92" cy="106" rx="11" ry="13" fill="#7a2638"/><ellipse cx="92" cy="112" rx="6" ry="4" fill="#ff8fa3"/>'
      : '<path d="M80,106 Q92,100 104,106" stroke="#1d4f5a" stroke-width="5" fill="none" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 230 200" class="dagsvg' + (calm ? " calm" : "") + (shout ? " shouting" : "") + '" role="img" aria-label="דאגוני">' +
      '<ellipse cx="92" cy="192" rx="66" ry="7" fill="rgba(0,0,0,.15)"/>' +
      '<polygon points="' + fur(58, 30, 13, 16, 14, 0.25, 1) + '" fill="#3f9fb1"/><polygon points="' + fur(126, 30, 13, 16, 14, 0.25, 2) + '" fill="#3f9fb1"/>' +
      '<ellipse cx="66" cy="186" rx="18" ry="9" fill="#2c7f8f"/><ellipse cx="118" cy="186" rx="18" ry="9" fill="#2c7f8f"/>' +
      '<polygon points="' + fur(92, 108, 72, 76, 46, 0.1, 0) + '" fill="#57b8c9" stroke="#2c7f8f" stroke-width="3" stroke-linejoin="round"/>' +
      '<polygon points="' + fur(92, 138, 40, 38, 30, 0.07, 3) + '" fill="#bfe9ef"/>' +
      '<g class="eyes"><ellipse cx="69" cy="78" rx="17" ry="19" fill="#fff"/><ellipse cx="115" cy="78" rx="17" ry="19" fill="#fff"/>' +
      '<circle cx="' + (calm ? 69 : 72) + '" cy="81" r="9" fill="#1d2b36"/><circle cx="' + (calm ? 115 : 118) + '" cy="81" r="9" fill="#1d2b36"/>' +
      '<circle cx="' + (calm ? 72 : 75) + '" cy="77" r="3" fill="#fff"/><circle cx="' + (calm ? 118 : 121) + '" cy="77" r="3" fill="#fff"/></g>' +
      brow + '<ellipse cx="54" cy="100" rx="8" ry="5" fill="#ff9fb0" opacity=".6"/><ellipse cx="130" cy="100" rx="8" ry="5" fill="#ff9fb0" opacity=".6"/>' + mouth +
      '<ellipse cx="30" cy="128" rx="12" ry="20" fill="#4aa9bb" transform="rotate(20 30 128)"/>' +
      mega +
      '<ellipse cx="' + (calm ? 150 : 148) + '" cy="' + (calm ? 140 : 118) + '" rx="13" ry="11" fill="#4aa9bb"/>' +
      "</svg>";
  }

  /* דאגוני מאויר (Canva) עם גלי קול לפי העוצמה */
  function dagoniImg(vol, shout) {
    vol = Math.max(0, Math.min(5, vol == null ? 5 : vol));
    var calm = vol === 0, waves = calm ? 0 : vol >= 4 ? 3 : vol >= 2 ? 2 : 1, w = "";
    for (var k = 0; k < waves; k++) w += '<path class="wave w' + k + '" d="M' + (10 + k * 16) + ',' + (30 - k * 9) + ' Q' + (24 + k * 16) + ',50 ' + (10 + k * 16) + ',' + (70 + k * 9) + '" fill="none" stroke="#ff7a59" stroke-width="6" stroke-linecap="round"/>';
    return '<div class="dagimg' + (calm ? " calm" : "") + (shout && !calm ? " shouting" : "") + '" style="--v:' + vol + '" role="img" aria-label="דאגוני">' +
      '<img src="img/' + (calm ? "dagoni_calm.webp" : "dagoni.webp") + '" alt="" draggable="false">' +
      (waves ? '<svg class="waves" viewBox="0 0 70 100" aria-hidden="true">' + w + "</svg>" : "") + "</div>";
  }
  function dagoniEmbed(x, y, h) { var w = h * 424 / 520; return '<image href="img/dagoni.webp" x="' + x + '" y="' + y + '" width="' + w.toFixed(0) + '" height="' + h + '"/>'; }

  /* הילד/ה המטפס/ת */
  function climber(o) {
    o = o || {}; var g = o.g || "f", pack = o.pack || { body: "#1f9e9e", dark: "#14706f" }, flag = o.flag || "⭐";
    var skin = "#f1c29b", hair = "#4a2f1d", navy = "#3f5f9e";
    var s = '<svg viewBox="0 0 120 210" role="img" aria-label="' + (g === "m" ? "מטפס" : "מטפסת") + '">';
    s += '<ellipse cx="60" cy="204" rx="34" ry="5" fill="rgba(0,0,0,.15)"/>';
    s += '<line x1="30" y1="84" x2="30" y2="30" stroke="#6b4a2a" stroke-width="3" stroke-linecap="round"/>';
    s += '<path d="M30,31 L62,40 L30,52 Z" fill="' + pack.body + '" stroke="' + pack.dark + '" stroke-width="2" stroke-linejoin="round"/>';
    s += '<text x="40" y="47" font-size="11" text-anchor="middle">' + flag + "</text>";
    s += '<rect x="20" y="80" width="30" height="52" rx="9" fill="' + pack.body + '" stroke="' + pack.dark + '" stroke-width="3"/><rect x="24" y="104" width="22" height="16" rx="5" fill="' + pack.dark + '"/>';
    s += '<rect x="46" y="150" width="11" height="44" rx="5" fill="' + skin + '"/><rect x="63" y="150" width="11" height="44" rx="5" fill="' + skin + '"/>';
    if (g === "f") s += '<rect x="46" y="172" width="11" height="20" fill="#fff"/><rect x="63" y="172" width="11" height="20" fill="#fff"/>';
    s += '<ellipse cx="50" cy="196" rx="10" ry="6" fill="#6b4a2a"/><ellipse cx="70" cy="196" rx="10" ry="6" fill="#6b4a2a"/>';
    if (g === "f") s += '<path d="M40,118 L80,118 L90,166 L30,166 Z" fill="' + navy + '"/><path d="M50,120 L46,164 M60,120 L60,165 M70,120 L74,164" stroke="#33508a" stroke-width="2"/>';
    else s += '<path d="M41,120 L79,120 L80,154 L62,154 L60,136 L58,154 L40,154 Z" fill="' + navy + '"/>';
    s += '<rect x="38" y="80" width="44" height="46" rx="12" fill="#fff" stroke="#dfe6ee" stroke-width="2"/><path d="M50,80 Q60,90 70,80" stroke="#4a8fe7" stroke-width="4" fill="none"/><circle cx="71" cy="100" r="5" fill="#4a8fe7"/>';
    s += '<rect x="78" y="84" width="11" height="34" rx="5" fill="' + skin + '" transform="rotate(-14 83 86)"/><rect x="31" y="84" width="11" height="34" rx="5" fill="' + skin + '" transform="rotate(14 36 86)"/>';
    s += '<rect x="77" y="82" width="12" height="13" rx="5" fill="#fff" transform="rotate(-14 83 86)"/><rect x="31" y="82" width="12" height="13" rx="5" fill="#fff" transform="rotate(14 36 86)"/>';
    s += '<rect x="54" y="70" width="12" height="12" fill="' + skin + '"/>';
    if (g === "f") s += '<ellipse cx="84" cy="56" rx="9" ry="16" fill="' + hair + '" transform="rotate(-20 84 56)"/><circle cx="78" cy="42" r="5" fill="' + pack.body + '"/>';
    s += '<circle cx="60" cy="52" r="22" fill="' + skin + '"/>';
    if (g === "f") s += '<path d="M38,52 Q38,26 60,26 Q82,26 82,52 Q74,38 60,38 Q48,38 38,52 Z" fill="' + hair + '"/>';
    else s += '<path d="M39,50 Q40,30 60,30 Q80,30 81,50 Q76,44 60,43 Q44,44 39,50 Z" fill="' + hair + '"/><path d="M38,42 Q40,24 60,23 Q80,24 82,42 Z" fill="' + pack.body + '" stroke="' + pack.dark + '" stroke-width="2"/><path d="M38,42 L20,46 Q24,40 38,38 Z" fill="' + pack.dark + '"/>';
    s += '<g class="eyes"><circle cx="52" cy="54" r="3" fill="#2b1d12"/><circle cx="68" cy="54" r="3" fill="#2b1d12"/></g><path d="M53,63 Q60,69 67,63" stroke="#8a3b2a" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
    s += '<ellipse cx="46" cy="61" rx="4" ry="2.5" fill="#ff9f8f" opacity=".6"/><ellipse cx="74" cy="61" rx="4" ry="2.5" fill="#ff9f8f" opacity=".6"/>';
    return s + "</svg>";
  }

  /* יעלי היעלה */
  function yaeli() {
    return '<svg viewBox="0 0 200 210" role="img" aria-label="יעלי היעלה">' +
      '<ellipse cx="100" cy="204" rx="60" ry="6" fill="rgba(0,0,0,.15)"/>' +
      '<path d="M60,200 Q58,150 80,130 L120,130 Q142,150 140,200 Z" fill="#b5844f"/>' +
      '<path d="M78,60 Q40,20 70,0 Q60,30 92,52 Z" fill="#7a5a3a"/><path d="M122,60 Q160,20 130,0 Q140,30 108,52 Z" fill="#7a5a3a"/>' +
      '<path d="M66,12 l10,6 M62,22 l11,6 M62,33 l12,5 M134,12 l-10,6 M138,22 l-11,6 M138,33 l-12,5" stroke="#5a3f26" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="60" cy="72" rx="20" ry="9" fill="#c99a62" transform="rotate(-20 60 72)"/><ellipse cx="140" cy="72" rx="20" ry="9" fill="#c99a62" transform="rotate(20 140 72)"/>' +
      '<ellipse cx="100" cy="88" rx="36" ry="44" fill="#c99a62"/>' +
      '<ellipse cx="100" cy="114" rx="22" ry="18" fill="#ecd2a8"/>' +
      '<ellipse cx="92" cy="110" rx="3" ry="2" fill="#5a3f26"/><ellipse cx="108" cy="110" rx="3" ry="2" fill="#5a3f26"/>' +
      '<path d="M92,121 Q100,127 108,121" stroke="#5a3f26" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M92,130 L100,152 L108,130 Z" fill="#7a5a3a"/>' +
      '<g class="eyes"><circle cx="84" cy="82" r="8" fill="#fff"/><circle cx="116" cy="82" r="8" fill="#fff"/><circle cx="85" cy="83" r="4.5" fill="#2b1d12"/><circle cx="115" cy="83" r="4.5" fill="#2b1d12"/><circle cx="86.5" cy="81" r="1.6" fill="#fff"/><circle cx="116.5" cy="81" r="1.6" fill="#fff"/></g>' +
      '<path d="M72,140 Q100,156 128,140 L132,152 Q100,170 68,152 Z" fill="#1f9e9e"/><path d="M118,150 L128,182 L114,178 Z" fill="#14706f"/>' +
      "</svg>";
  }

  function mailbox(open, time) {
    var lid = '<g' + (open ? ' transform="rotate(-28 8 40)"' : "") + '>' +
      '<rect x="4" y="30" width="112" height="20" rx="10" fill="#b39dfc" stroke="#7d62d6" stroke-width="3"/>' +
      '<rect x="54" y="30" width="12" height="20" fill="#7fd6c2"/>' +
      (open ? "" : '<rect x="24" y="37" width="24" height="6" rx="3" fill="#5b45a8"/>') +
      '<ellipse cx="50" cy="22" rx="12" ry="8" fill="#7fd6c2" stroke="#3fae96" stroke-width="2.5" transform="rotate(-20 50 22)"/>' +
      '<ellipse cx="70" cy="22" rx="12" ry="8" fill="#7fd6c2" stroke="#3fae96" stroke-width="2.5" transform="rotate(20 70 22)"/>' +
      '<circle cx="60" cy="26" r="6" fill="#5fc4ad" stroke="#3fae96" stroke-width="2"/></g>';
    return '<svg viewBox="0 0 120 112" class="mailbox" role="img" aria-label="תיבת ההמתנה">' +
      '<ellipse cx="60" cy="106" rx="50" ry="5" fill="rgba(0,0,0,.12)"/>' +
      (open ? '<rect x="12" y="44" width="96" height="14" rx="4" fill="#5b45a8"/><path d="M40,40 l3,-8 l3,8 l8,3 l-8,3 l-3,8 l-3,-8 l-8,-3 Z" fill="#ffe27a"/><path d="M78,34 l2,-5 l2,5 l5,2 l-5,2 l-2,5 l-2,-5 l-5,-2 Z" fill="#fff"/>' : "") +
      '<rect x="10" y="46" width="100" height="58" rx="14" fill="#c9b6ff" stroke="#7d62d6" stroke-width="3"/>' +
      '<rect x="54" y="46" width="12" height="58" fill="#7fd6c2"/>' +
      '<circle cx="24" cy="60" r="3" fill="#fff" opacity=".7"/><circle cx="96" cy="64" r="3" fill="#fff" opacity=".7"/><circle cx="30" cy="94" r="2.5" fill="#fff" opacity=".7"/><circle cx="92" cy="94" r="2.5" fill="#fff" opacity=".7"/>' +
      '<circle cx="34" cy="72" r="3" fill="#3a2d6b"/><circle cx="86" cy="72" r="3" fill="#3a2d6b"/><path d="M28,80 Q34,85 40,80" stroke="#3a2d6b" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="24" cy="80" rx="5" ry="3" fill="#ff9fc4" opacity=".7"/><ellipse cx="96" cy="80" rx="5" ry="3" fill="#ff9fc4" opacity=".7"/>' +
      '<rect x="72" y="82" width="34" height="16" rx="8" fill="#fff"/><text x="89" y="94" font-size="10" font-weight="800" text-anchor="middle" fill="#5b45a8">' + (time || "17:30") + "</text>" +
      lid + "</svg>";
  }

  function hills() {
    return '<path d="M0,190 L60,120 L110,160 L170,90 L240,150 L300,100 L360,150 L400,120 L400,300 L0,300 Z" fill="#b9c9e0" opacity=".7"/>' +
      '<path d="M0,220 Q80,170 160,205 T320,195 T400,210 L400,300 L0,300 Z" fill="#a9c98a"/>' +
      '<path d="M0,250 Q120,225 220,245 T400,240 L400,300 L0,300 Z" fill="#94bb77"/>';
  }

  /* רקע הזירה: במה עגולה, או סולם (n שלבים) */
  function arenaBg(n) {
    var s = '<svg class="bg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + hills();
    s += '<ellipse cx="200" cy="268" rx="190" ry="30" fill="#c8b48e"/><ellipse cx="200" cy="262" rx="186" ry="26" fill="#e6d3ab"/><ellipse cx="200" cy="262" rx="140" ry="18" fill="none" stroke="#cdb98f" stroke-width="2"/>';
    s += '<path d="M10,250 Q30,236 50,250 M350,252 Q372,238 392,252" stroke="#7fa65a" stroke-width="6" fill="none" stroke-linecap="round"/>';
    if (n) {
      var x1 = 268, x2 = 318, top = 40, bot = 258;
      s += '<rect x="' + (x1 - 5) + '" y="' + top + '" width="10" height="' + (bot - top) + '" rx="4" fill="#9b6a3a"/><rect x="' + (x2 - 5) + '" y="' + top + '" width="10" height="' + (bot - top) + '" rx="4" fill="#9b6a3a"/>';
      for (var i = 0; i <= n; i++) { var y = bot - 12 - i * ((bot - top - 24) / n); s += '<rect x="' + x1 + '" y="' + (y - 4) + '" width="' + (x2 - x1) + '" height="8" rx="3" fill="#c48a4f"/>'; }
      s += '<path d="M318,40 l0,-22 l22,8 l-22,8" fill="#ff7a59"/>';
    }
    return s + "</svg>";
  }

  /* מפת ההר: stations = [{state:'done'|'next'|'locked', icon}], kidAt = אינדקס, vol = עוצמת דאגוני */
  var NODES = [[118, 452], [250, 372], [112, 292], [244, 212], [178, 128]];
  function mapSVG(stations, kidAt, vol, kidSvg) {
    var s = '<svg viewBox="0 0 360 540" role="group" aria-label="מפת הר הצעדים הקטנים">';
    s += '<defs><linearGradient id="msky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0e8"/><stop offset="1" stop-color="#ffe7bf"/></linearGradient>' +
      '<linearGradient id="mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8b98a"/><stop offset="1" stop-color="#b08a5a"/></linearGradient></defs>';
    s += '<rect width="360" height="540" fill="url(#msky)"/><circle cx="62" cy="62" r="30" fill="#ffe08a"/>';
    s += '<path d="M0,260 L70,170 L120,220 L170,150 L200,190 L260,120 L320,200 L360,170 L360,540 L0,540 Z" fill="#c3cfe2" opacity=".75"/>';
    s += '<path d="M10,540 L178,80 L350,540 Z" fill="url(#mt)"/><path d="M178,80 L230,230 L200,260 L250,380 L350,540 L290,540 L220,390 L240,330 L190,260 L178,80 Z" fill="#9c7648" opacity=".45"/>';
    s += '<path d="M30,520 Q90,470 150,500 T330,505 L360,540 L0,540 Z" fill="#94bb77"/>';
    [[70, 420], [300, 300], [60, 330], [290, 460]].forEach(function (t) { s += '<g transform="translate(' + t[0] + "," + t[1] + ')"><rect x="-3" y="-4" width="6" height="18" fill="#6b4a2a"/><ellipse cx="0" cy="-10" rx="16" ry="12" fill="#6f9a4b"/><ellipse cx="-6" cy="-14" rx="8" ry="6" fill="#8bb565"/></g>'; });
    var pth = "M180,525 Q120,500 118,452 Q150,400 250,372 Q300,330 112,292 Q60,250 244,212 Q300,170 178,128 L178,92";
    s += '<path d="' + pth + '" fill="none" stroke="#fff6e0" stroke-width="16" stroke-linecap="round" opacity=".85"/>';
    s += '<path d="' + pth + '" fill="none" stroke="#c48a4f" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>';
    var allDone = stations.every(function (x) { return x.state === "done"; });
    s += '<g transform="translate(178,60)"><rect x="-2" y="0" width="4" height="34" fill="#5a3f26"/><path d="M2,0 L32,9 L2,18 Z" fill="' + (allDone ? "#ff7a59" : "#d8cbb4") + '"/><text x="0" y="-8" text-anchor="middle" font-size="13" font-weight="800" fill="#23384a">פסגת הניסיתי</text></g>';
    stations.forEach(function (st, i) {
      var p = NODES[i], cls = "node " + st.state, fill = st.state === "done" ? "#2e9e5b" : st.state === "next" ? "#ff7a59" : "#d8cbb4";
      s += '<g class="' + cls + '" data-i="' + i + '" transform="translate(' + p[0] + "," + p[1] + ')"' + (st.state !== "locked" ? ' role="button" tabindex="0" aria-label="תחנה ' + (i + 1) + '"' : "") + ">";
      if (st.state === "next") s += '<circle class="ring" r="26" fill="none" stroke="#ff7a59" stroke-width="4"/>';
      s += '<circle class="base" r="26" fill="#fff" stroke="' + fill + '" stroke-width="5"/>';
      s += '<text y="9" text-anchor="middle" font-size="24">' + (st.state === "locked" ? "🔒" : st.icon) + "</text>";
      s += '<circle cx="20" cy="-20" r="11" fill="' + fill + '"/><text x="20" y="-15.5" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">' + (st.state === "done" ? "✓" : i + 1) + "</text></g>";
    });
    var kp = kidAt >= 5 ? [178, 96] : kidAt < 0 ? [180, 520] : NODES[kidAt];
    s += '<g transform="translate(' + (kp[0] - 54) + "," + (kp[1] - 62) + ') scale(.32)">' + kidSvg.replace("<svg ", '<svg width="120" height="210" ') + "</g>";
    s += dagoniEmbed(262, 452, 84);
    return s + "</svg>";
  }

  function heroSVG(kid) {
    var s = '<svg viewBox="0 0 520 400" aria-hidden="true">';
    s += '<path d="M0,250 L90,150 L150,210 L220,120 L280,180 L360,90 L440,170 L520,130 L520,400 L0,400 Z" fill="#c3cfe2" opacity=".7"/>';
    s += '<path d="M60,400 L300,60 L520,400 Z" fill="#d1ad7c"/><path d="M300,60 L360,200 L330,240 L400,330 L460,400 L410,400 L350,330 L370,280 L310,210 Z" fill="#a47c4c" opacity=".5"/>';
    s += '<g transform="translate(300,22)"><rect x="-2" y="0" width="4" height="40" fill="#5a3f26"/><path d="M2,0 L36,10 L2,20 Z" fill="#ff7a59"/></g>';
    for (var i = 0; i < 5; i++) { var y = 330 - i * 52, x = 208 + i * 20; s += '<rect x="' + x + '" y="' + y + '" width="54" height="9" rx="4" fill="#c48a4f" stroke="#8a5a2e" stroke-width="2"/>'; }
    s += '<path d="M204,345 L294,85" stroke="#8a5a2e" stroke-width="9" stroke-linecap="round"/><path d="M262,345 L352,85" stroke="#8a5a2e" stroke-width="9" stroke-linecap="round"/>';
    s += '<path d="M0,360 Q130,320 260,350 T520,345 L520,400 L0,400 Z" fill="#94bb77"/>';
    s += '<g class="herodag">' + dagoniEmbed(20, 200, 180) + "</g>";
    s += '<g transform="translate(150,172)"><rect x="0" y="0" width="82" height="34" rx="17" fill="#fff"/><text x="41" y="23" text-anchor="middle" font-size="18" font-weight="800" fill="#d9573a">מה אם?!</text></g>';
    s += '<g transform="translate(222,226) scale(.6)">' + kid.replace("<svg ", '<svg width="120" height="210" ') + "</g>";
    s += '<image class="heroyaeli" href="img/yaeli.webp" x="400" y="215" width="92" height="180"/>';
    return s + "</svg>";
  }


  /* דמויות ורקעים מאוירים (ג'מיני / Canva) */
  function kidSrc(g, pack) { return "img/kid_" + (g === "m" ? "m" : "f") + "_" + (pack || "teal") + ".webp"; }
  function kidImg(o) {
    o = o || {}; var g = o.g === "m" ? "m" : "f";
    return '<div class="kidimg ' + g + '" role="img" aria-label="' + (g === "m" ? "מטפס" : "מטפסת") + '"><img src="' + kidSrc(g, o.packKey) + '" alt="" draggable="false"><span class="flagsym">' + (o.flag || "") + "</span></div>";
  }
  var MNODES = [[270, 795], [405, 595], [170, 475], [375, 355], [195, 258]];
  function mapImg(stations, kidAt, vol, ksrc) {
    var s = '<svg viewBox="0 0 540 960" role="group" aria-label="מפת הר הצעדים הקטנים"><image href="img/map.webp" x="0" y="0" width="540" height="960"/>';
    var allDone = stations.every(function (x) { return x.state === "done"; });
    s += '<g transform="translate(345,40)"><rect x="-74" y="-22" width="148" height="34" rx="17" fill="rgba(255,250,240,.92)"/><text x="0" y="2" text-anchor="middle" font-size="19" font-weight="800" fill="#23384a">' + (allDone ? "🚩 " : "") + 'פסגת הניסיתי</text></g>';
    stations.forEach(function (st, i) {
      var p = MNODES[i], cls = "node " + st.state, fill = st.state === "done" ? "#2e9e5b" : st.state === "next" ? "#ff7a59" : "#b9ab95";
      s += '<g class="' + cls + '" data-i="' + i + '" transform="translate(' + p[0] + "," + p[1] + ')"' + (st.state !== "locked" ? ' role="button" tabindex="0" aria-label="תחנה ' + (i + 1) + '"' : "") + ">";
      if (st.state === "next") s += '<circle class="ring" r="38" fill="none" stroke="#ff7a59" stroke-width="6"/>';
      s += '<circle class="base" r="36" fill="rgba(255,250,240,.95)" stroke="' + fill + '" stroke-width="7"/>';
      s += '<text y="13" text-anchor="middle" font-size="34">' + (st.state === "locked" ? "🔒" : st.icon) + "</text>";
      s += '<circle cx="28" cy="-28" r="15" fill="' + fill + '"/><text x="28" y="-21.5" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">' + (st.state === "done" ? "✓" : i + 1) + "</text></g>";
    });
    var kp = kidAt >= 5 ? [345, 120] : kidAt < 0 ? [270, 900] : MNODES[kidAt];
    s += '<g class="mapkid"><image href="' + ksrc + '" x="' + (kp[0] - 92) + '" y="' + (kp[1] - 118) + '" width="62" height="132"/></g>';
    if (vol > 0) s += '<g class="mapdag">' + dagoniEmbed(400, 820, 120) + "</g>";
    else s += '<g class="mapdag calm"><image href="img/dagoni_calm.webp" x="410" y="830" width="100" height="112"/></g>';
    return s + "</svg>";
  }
  function heroImg(ksrc) {
    var s = '<svg viewBox="0 0 520 400" aria-hidden="true"><defs><clipPath id="hc"><rect width="520" height="400" rx="26"/></clipPath></defs><g clip-path="url(#hc)"><image href="img/arena.webp" x="-60" y="0" width="711" height="400" preserveAspectRatio="xMidYMid slice"/></g>';
    s += '<g class="herodag">' + dagoniEmbed(18, 168, 210) + "</g>";
    s += '<g transform="translate(150,150)"><rect x="0" y="0" width="92" height="38" rx="19" fill="#fff"/><text x="46" y="26" text-anchor="middle" font-size="20" font-weight="800" fill="#d9573a">מה אם?!</text></g>';
    s += '<image class="herokid" href="' + ksrc + '" x="250" y="178" width="98" height="215"/>';
    s += '<image class="heroyaeli" href="img/yaeli.webp" x="390" y="185" width="105" height="205"/>';
    return s + "</svg>";
  }
  window.ART = { kidImg: kidImg, kidSrc: kidSrc, mapImg: mapImg, heroImg: heroImg, yaeliImg: function () { return '<img class="yaeli" src="img/yaeli.webp" alt="יעלי היעלה" draggable="false">'; }, dagoni: dagoniImg, dagoniSVG: dagoni, climber: climber, yaeliSVG: yaeli, mailbox: mailbox, arenaBg: arenaBg, mapSVG: mapSVG, heroSVG: heroSVG };
})();
