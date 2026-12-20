global.window={};require(process.argv[2]);const G=window.GAME_DATA,M=G.meta;const fs=require('fs');const OUT=process.argv[3];
const ORD=["ראשון","שני","שלישי"];
const clean=t=>t.replace(/["״“”]/g,'"').replace(/\s+/g,' ').trim();
// ---------- recording ----------
const L=[];const add=(k,t)=>L.push([k,clean(t)]);
add("u_start","מה הייתי עושה? משחק דילמות חברתיות. יוצאים לדרך!");
add("u_cast","נעים להכיר! אני השועל. ואלה החברים מהכיתה: דובי הדובון, נוני הארנבת, קיפי הקיפוד, והמורה ינשופה.");
add("u_how","איך משחקים? קוראים מצב קצר. בוחרים מה הייתי עושה באמת. רואים מה קורה אחר כך, ומה כל אחד מרגיש. ומדברים יחד: מה עוד אפשר לעשות?");
add("u_choose","מה הייתי עושה?");
add("u_reflect","ומה עוד אפשר לעשות? עצרו רגע, ודברו על זה יחד.");
M.worlds.forEach((w,i)=>add("u_w"+i,`עולם ${ORD[i]}: ${w.name}. ${w.sub}.`));
G.dilemmas.forEach((d,di)=>{
  add("s_"+d.id,d.title+" "+d.text);
  d.opts.forEach(o=>add(`o_${d.id}_${o.k}`,o.t));
  d.opts.forEach(o=>add(`r_${d.id}_${o.k}`,o.out+" "+o.why));
  add("i_"+d.id,d.idea);
  if(!G.dilemmas[di+1]||G.dilemmas[di+1].w!==d.w) add("u_wd"+d.w,`כל הכבוד! סיימנו את עולם ${M.worlds[d.w].name}.`);
});
M.badgeOrder.forEach(k=>add("b_"+k,`קיבלנו תג ${M.badges[k].name}! ${M.badges[k].tip}`));
add("u_tools","זה ארגז הכלים החברתי. אלה הכלים שאספנו.");
add("u_cert","איזה יופי! הנה התעודה. אפשר לכתוב שם ולהדפיס.");
const STYLE="קול נשי חם וברור, למספרת לילדים בכיתות ג׳ עד ו׳. קצב רגוע, לא מהיר, עם חיוך בקול. משפטים בתוך מירכאות נקראים קצת כמו הדמות שאומרת אותם, בלי להגזים. בין שורה לשורה עוצרים שנייה אחת.";
fs.writeFileSync(OUT+"/recording-script.txt",STYLE+"\n\n"+L.map(x=>x[1]).join("\n\n")+"\n");
fs.writeFileSync(OUT+"/recording-order.json",JSON.stringify(L.map(x=>x[0]),null,0));
// ---------- image prompts ----------
const CH={me:"השועל (אני): שועל כתום קטן עם בטן לבנה וצעיף צהוב",dubi:"דובי: דובון חום רך ומעט מגושם",nuni:"נוני: ארנבת לבנה-סגלגלה עם פפיון ורוד על האוזניים",kipi:"קיפי: קיפוד חום וביישן עם קוצים רכים",owl:"המורה ינשופה: ינשופה ירקרקה-טורקיז עם משקפיים עגולות"};
const NM={me:"השועל",dubi:"דובי",nuni:"נוני",kipi:"קיפי",owl:"המורה ינשופה"};
const MOOD=["בוכה","עצוב","מודאג","רגוע","שמח"];const FEM={nuni:1,owl:1};const g=(k,w)=>FEM[k]?({"בוכה":"בוכה","עצוב":"עצובה","מודאג":"מודאגת","רגוע":"רגועה","שמח":"שמחה","כועס":"כועסת","סקרן":"סקרנית","צוחק":"צוחקת"}[w]||w):w;
const MOODN={cry:"בוכה",sad:"עצוב",worried:"מודאג",calm:"רגוע",happy:"שמח",angry:"כועס",curious:"סקרן",laugh:"צוחק"};
const BG={class:"בכיתה: לוח, שולחנות, חלון",yard:"בחצר בית הספר בהפסקה",park:"בפינה שקטה בחצר, ליד ספסל ועץ",phone:"בבית, ליד טלפון; הודעות הקבוצה מוצגות כבועות צבעוניות בלי טקסט קריא"};
const P=[];const img=(f,t)=>P.push(`${f}\n${t}`);
const STYLE_IMG="סגנון לכל התמונות: איור דיגיטלי צבעוני לילדים בגילי 8 עד 11, קווים רכים ועגולים, צבעים חמים ובהירים, רקע פשוט ולא עמוס, הבעות פנים ברורות וגדולות שנראות טוב גם במקרן בכיתה. אותן דמויות בדיוק בכל התמונות. בלי שום טקסט, אותיות או מספרים בתוך התמונה. פורמט רוחבי 16:9, אלא אם כתוב אחרת.";
img("characters.png","דף דמויות (פורמט רוחבי): חמש הדמויות של המשחק עומדות בשורה, מחייכות, על רקע לבן. "+Object.values(CH).join(". ")+". כל דמות בגוף מלא, מאותו גובה מבט.");
img("cover.png","תמונת פתיחה: חמש הדמויות יחד בחצר בית ספר שמשית, השועל במרכז מחייך ומנופף לשלום, דובי, נוני וקיפי סביבו, והמורה ינשופה מאחור. אווירה חמה ומזמינה. להשאיר שטח ריק למעלה לכותרת.");
M.worlds.forEach((w,i)=>img(`world-${i+1}.png`,`תמונה ריבועית קטנה (1:1) לעולם "${w.name}": ${["כיתה מוארת עם לוח ושולחנות","חצר בית ספר עם כדור, גדר וקלאס","טלפון עם בועות הודעה צבעוניות וספסל בחצר"][i]}. בלי דמויות.`));
G.dilemmas.forEach(d=>{
  const moods=d.scene.chars.map(c=>`${NM[c[0]]} ${g(c[0],MOODN[c[2]]||c[2])}`).join(", ");
  img(`scene-${d.id}.png`,`${BG[d.scene.bg]}. ${clean(d.text)} רגשות: ${moods}. הדמויות: ${d.scene.chars.map(c=>NM[c[0]]).join(", ")}.`);
  d.opts.forEach(o=>{
    const inS=d.scene.chars.map(c=>c[0]);const f=d.roles.map((r,ri)=>[r,ri]).filter(([r])=>inS.includes(r)||o.out.includes(r==="owl"?"המורה":NM[r])).map(([r,ri])=>`${NM[r]} ${g(r,MOOD[o.m[ri]])}`).join(", ");
    img(`out-${d.id}-${o.k}.png`,`${BG[d.scene.bg]}. מה קרה אחרי שהשועל בחר "${clean(o.t)}": ${clean(o.out)} רגשות: ${f}.`);
  });
});
M.badgeOrder.forEach(k=>img(`badge-${k}.png`,`מדליה עגולה זהובה (1:1, רקע שקוף) עם סמל פשוט ל"${M.badges[k].name}": ${{assert:"מגפון קטן ולב",empathy:"לב חם בין שתי כפות",compromise:"מאזניים מאוזנים",help:"יד קטנה ויד גדולה",sorry:"פרח צבעוני שמוגש",include:"חלקי פאזל שמתחברים"}[k]}.`));
img("think.png","המורה ינשופה חושבת, כנף מתחת לסנטר ובועת מחשבה ריקה מעל הראש. רקע לבן או שקוף, פורמט ריבועי (1:1).");
img("world-done.png","השועל, דובי ונוני קופצים משמחה עם כוכבים וקונפטי סביבם. רקע בהיר.");
Object.keys(NM).forEach(k=>[["cry","בכי עם דמעה"],["sad","עצב"],["worried","דאגה"],["calm","רוגע"],["happy","שמחה גדולה"]].forEach(([m,t])=>img(`face-${k}-${m}.png`,`ראש בלבד של ${CH[k]}, הבעה: ${t}. עיגול (1:1), רקע שקוף.`)));
const HEAD=`פרומפטים לתמונות החדשות של "מה הייתי עושה?"\n\n${STYLE_IMG}\n\nבתיאורים, "אני" או "לי" זה תמיד השועל.\n\nבכל שורה ראשונה כתוב שם הקובץ. כדאי לשמור כל תמונה בשם הזה, כדי שאדע איפה לשים אותה.\n\nסדר עדיפות: characters, cover, 12 תמונות scene, ואז השאר.\n\n`;
fs.writeFileSync(OUT+"/image-prompts.txt",HEAD+P.join("\n\n")+"\n");
console.log(L.length,"lines,",P.length,"images");
