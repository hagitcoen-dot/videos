// Split the social-dilemmas narration by character.
// node scripts/social_dilemmas_voices.js <data.js> <outdir>
global.window = {}; require(require('path').resolve(process.argv[2]));
const G = window.GAME_DATA, M = G.meta, fs = require('fs'), OUT = process.argv[3];
const clean = t => t.replace(/["״“”]/g, '"').replace(/\s+/g, ' ').trim();
// quotes said by another character get their own clip in that character's voice
const SPK = {"אפשר להעתיק ממך": "dubi", "אנחנו כבר מספיק": "dubi", "נו, מה היא סיפרה לך": "dubi", "טוב, בסיבוב הבא": "dubi", "תודה שכתבת": "nuni"};
const segs = [], seq = {}, n = {};
function clip(screen, voice, text) {
  n[voice] = (n[voice] || 0) + 1;
  const k = voice + "_" + String(n[voice]).padStart(3, "0");
  segs.push({k, voice, text: clean(text)});
  (seq[screen] = seq[screen] || []).push(k);
}
function story(screen, text, voice) {
  const t = clean(text), re = /"([^"]+)"/g; let last = 0, m, buf = "";
  while ((m = re.exec(t))) {
    const who = Object.keys(SPK).find(s => m[1].startsWith(s)); if (!who) continue;
    buf += t.slice(last, m.index); if (buf.trim()) clip(screen, voice, buf.trim());
    buf = ""; clip(screen, SPK[who], m[1]); last = m.index + m[0].length;
  }
  buf += t.slice(last); if (buf.trim().replace(/^[.,!?\s]+$/, "")) clip(screen, voice, buf.trim());
}
const ORD = ["ראשון", "שני", "שלישי"];
clip("u_start", "narr", "מה הייתי עושה? משחק דילמות חברתיות. יוצאים לדרך!");
clip("u_cast", "me", "נעים להכיר! אני השועל. ואלה החברים שלי מהכיתה: דובי הדובון, נוני הארנבת, קיפי הקיפוד, והמורה ינשופה.");
clip("u_how", "narr", "איך משחקים? קוראים מצב קצר. בוחרים מה הייתי עושה באמת. רואים מה קורה אחר כך, ומה כל אחד מרגיש. ומדברים יחד: מה עוד אפשר לעשות?");
clip("u_choose", "narr", "מה הייתי עושה?");
clip("u_reflect", "owl", "ומה עוד אפשר לעשות? עצרו רגע, ודברו על זה יחד.");
M.worlds.forEach((w, i) => clip("u_w" + i, "narr", `עולם ${ORD[i]}: ${w.name}. ${w.sub}.`));
G.dilemmas.forEach((d, di) => {
  clip("s_" + d.id, "narr", d.title); story("s_" + d.id, d.text, "me");
  d.opts.forEach(o => clip(`o_${d.id}_${o.k}`, "narr", o.t));
  d.opts.forEach(o => { story(`r_${d.id}_${o.k}`, o.out, "me"); clip(`r_${d.id}_${o.k}`, "owl", o.why); });
  clip("i_" + d.id, "owl", d.idea);
  if (!G.dilemmas[di + 1] || G.dilemmas[di + 1].w !== d.w) clip("u_wd" + d.w, "narr", `כל הכבוד! סיימנו את עולם ${M.worlds[d.w].name}.`);
});
M.badgeOrder.forEach(k => clip("b_" + k, "owl", `קיבלנו תג ${M.badges[k].name}! ${M.badges[k].tip}`));
clip("u_tools", "narr", "זה ארגז הכלים החברתי. אלה הכלים שאספנו.");
clip("u_cert", "narr", "איזה יופי! הנה התעודה. אפשר לכתוב שם ולהדפיס.");
const PAUSE = " בין שורה לשורה עוצרים שנייה אחת.";
const V = {
  narr: ["מספרת", "קול נשי חם, ברור ומזמין, כמו מדריכה טובה שמובילה ילדים במשחק. קצב רגוע, טון שמח בלי להיות מתקתק. את האפשרויות לבחירה קוראים באותו טון, בלי לרמוז איזו מהן נכונה."],
  me: ["השועל (אני)", "קול של ילד או ילדה בני 10, טבעי ואמיתי, כמו ילד שמספר מה קרה לו היום. לפעמים מתלבט, לפעמים נבוך, לפעמים שמח, לפי מה שקורה. מספר בגוף ראשון, בקצב של דיבור רגיל ולא של הקראה."],
  dubi: ["דובי הדובון", "קול של ילד בן 10, נמוך ורך, קצת מגושם וחביב. כשהוא לחוץ הוא מדבר מהר ובלחישה. גם כשהוא דוחה מישהו, זה בלי רוע, כמו ילד שלא שם לב."],
  nuni: ["נוני הארנבת", "קול של ילדה בת 10, עדין ומתוק, קצת שקט. מדברת בכנות ומהלב."],
  owl: ["המורה ינשופה", "קול של מורה מבוגרת, חכמה, רגועה ומחבקת. מדברת לאט ובחום, כמו מורה שמאמינה בילדים. המשפטים שלה הם מסקנות ושאלות לשיחה: מדגישים את המילה החשובה, ואחרי שאלה עוצרים רגע כדי לתת לה להישאר באוויר."]
};
const MAX = 2400, files = [];
Object.keys(V).forEach((v, vi) => {
  const L = segs.filter(s => s.voice === v); const parts = [[]]; let len = 0;
  const tot = L.reduce((a, s) => a + s.text.length + 2, 0), cap = tot / Math.ceil(tot / MAX);
  L.forEach(s => { if (len + s.text.length > cap + 40 && parts[parts.length - 1].length) { parts.push([]); len = 0; } parts[parts.length - 1].push(s); len += s.text.length + 2; });
  parts.forEach((p, i) => {
    const name = `${vi + 1}-${v}${parts.length > 1 ? "-part" + (i + 1) : ""}`;
    const head = `${V[v][0]}${parts.length > 1 ? ` (חלק ${i + 1} מתוך ${parts.length})` : ""}\nהנחיות הקראה: ${V[v][1]}${PAUSE}`;
    fs.writeFileSync(`${OUT}/${name}.txt`, head + "\n\n" + p.map(s => s.text).join("\n\n") + "\n");
    fs.writeFileSync(`${OUT}/keys/${name}.json`, JSON.stringify(p.map(s => s.k)));
    files.push([name, p.length, p.reduce((a, s) => a + s.text.length, 0)]);
  });
});
fs.writeFileSync(`${OUT}/keys/sequence.json`, JSON.stringify(seq));
console.log(files.map(f => f.join(" ")).join("\n"));
