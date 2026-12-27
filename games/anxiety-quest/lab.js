(()=>{
const cases=[
["בהפסקה","עידו מתקרב לספסל. שני חברים מסתכלים בטלפון וצוחקים. עידו חושב ״הם צוחקים עליי״.",
"ניורו מדגים • מצלמה הייתה קולטת צחוק וטלפון. היא לא הייתה מגלה מה הצחיק אותם.",
["הם צוחקים מול הטלפון","הם מנסים להביך את עידו"],"עוד לא שמענו מה הם אומרים. מה אפשר לראות או לשמוע?",
["לשאול ״מה מצחיק?״","לנופף לשלום ולראות איך יגיבו","להחליט שאין טעם לנסות לדבר איתם השבוע"],
["אחד החברים מראה לעידו סרטון של חתול. השאלה עזרה לברר מה קרה.","אחד החברים מנופף בחזרה. עוד לא ברור למה צחקו, אבל נוצר קשר."],"החלטה לכל השבוע משאירה את הניחוש בלי בדיקה. איזו פעולה קטנה תיתן לעידו מידע?"],
["מול הכיתה","מחר נועה מציגה עבודה בזוג. בחזרה היום היא נעצרה באמצע משפט וחשבה ״מחר אשכח הכול״.",
"מה כבר קרה ומה עדיין שייך למחר?",
["נועה תשכח את כל ההצגה","נועה נעצרה באמצע משפט בחזרה"],"המילה ״מחר״ מסמנת כאן תחזית. מה קרה היום?",
["להתחיל רק כשהלחץ ייעלם","לתרגל את משפט הפתיחה עם בת הזוג","לנסות להמשיך מהכותרת הבאה בדף"],
["נועה אמרה את המשפט בקול רועד. בת הזוג הבינה אותו והמשיכה בחלק שלה.","נועה נעצרה שוב, הסתכלה בדף והמשיכה. עכשיו יש לה דרך לחזור להצגה אחרי הפסקה."],"קשה לדעת מתי הלחץ יעבור. מה אפשר לתרגל כבר עכשיו, בקצב של נועה?"],
["במגרש","שני תלמידים חוסמים לדניאל את הדרך ואומרים ״אם תעבור נדחוף אותך״. הוא חושב ״אף אחד לא יעזור לי״.",
"אילו מילים נאמרו בקול?",
["שני תלמידים חסמו את הדרך ואיימו לדחוף","אף אחד לא יעזור לדניאל"],"דניאל חושש שלא יקבל עזרה. האיום עצמו נאמר בקול וחשוב להתייחס אליו.",
["לנסות לעבור ביניהם כדי להוכיח אומץ","להתרחק לכיוון המורה התורנית ולספר על האיום","לקרוא למבוגר קרוב ממרחק בטוח"],
["המורה ניגשת ומפנה דרך בטוחה. דניאל מספר בדיוק מה נאמר.","מבוגר מגיע ונשאר עם דניאל. אם אין מענה, ממשיכים לפנות למבוגר אחר עד שמקבלים עזרה."],"יש כאן איום מפורש. כדאי לשמור מרחק ולקבל עזרה. אין צורך לבדוק אם יממשו אותו."]
]
const d=document.querySelector('#lab'),buttons=document.querySelectorAll('.field')
let n,s,done
try{done=JSON.parse(localStorage.questField||'[]')}catch{}
if(!Array.isArray(done))done=[]
function label(){buttons.forEach(b=>b.textContent='◎ משימות שטח · '+done.length+' מתוך 3')}
function page(title,html){
d.innerHTML='<nav><span>◎ משימות שטח</span><button id="exit">חזרה למשחק</button></nav><div class="track">'+cases.map((_,i)=>'<i class="'+(done.includes(i)?'on':'')+'"></i>').join('')+'</div><h2 tabindex="-1" id="mission">'+title+'</h2>'+html+'<footer></footer>'
d.querySelector('#exit').onclick=()=>d.close()
d.querySelector('h2').focus();d.scrollTop=0
}
function btn(t,f,c='pick'){
let b=document.createElement('button');b.textContent=t;b.className=c;b.onclick=f
d.querySelector('footer')[c==='pick'?'before':'append'](b)
}
function menu(){
label()
page(done.length===3?'פענחתם את שלושת המצבים!':'איפה נבדוק את האזעקה?',done.length===3?'מה ידוע לי? מה אני מנחש או מנחשת? איזה צעד בטוח אפשר לנסות?':'<p>אפשר להתחיל בהדגמה עם ניורו או לבחור מצב אחר.</p>')
cases.forEach(([t],i)=>btn((done.includes(i)?'✓ ':'')+t+' · '+['הדגמה','תרגול','אתגר'][i],()=>{n=i;s=0;play()}))
}
function play(){
const [t,scene,hint,facts,why,actions,outcomes,again]=cases[n]
page(t+' · '+(s?'בחירת צעד':'בדיקת עובדות'),'<div class="scene">'+scene+'</div>'+(n===0&&!s?'<small>'+hint+'</small>':'')+'<p>'+(s?'מה אפשר לעשות עכשיו?':'מה ידוע בוודאות?')+'</p><p role="status"></p>')
const say=x=>d.querySelector('[role=status]').textContent=x
;(s?actions:facts).forEach((a,i)=>btn(a,()=>{
if(!s){
if(i!==Number(n===1))return say(why)
s=1;play();say(['נכון, הסיבה לצחוק עדיין לא ידועה.','נכון, עצירה אחת לא קובעת מה יקרה מחר.','נכון, יש איום ממשי. קודם כול שומרים על בטיחות.'][n]);return
}
if(i===(n?0:2))return say(again)
if(!done.includes(n))done.push(n)
try{localStorage.questField=JSON.stringify(done)}catch{}
label()
page(t+' · המשך אפשרי','<small>'+a+'</small><div class="scene">'+outcomes[n?i-1:i]+'</div>'+['אפשר לבדוק ניחוש גם בלי לדעת מראש מה תהיה התשובה.','אפשר להתקדם גם כשהלחץ עדיין מורגש.','גם לבקש עזרה זה צעד אמיץ.'][n])
btn('לנסות צעד אחר',play,'alt');btn(done.length===3?'לסיכום':'למשימה הבאה',done.length===3?menu:()=>{n=cases.findIndex((_,j)=>!done.includes(j));s=0;play()},'go')
}))
btn('רמז',()=>say(s?again:hint),'alt');btn('דילוג לבחירה',menu,'alt')
}
buttons.forEach(b=>b.onclick=()=>{d.showModal();menu()});label()
})()
const panel=document.querySelector('#lab')
new MutationObserver(()=>{
const photo=i=>'<div class="photo" style="--y:'+ [0,50,100][i]+'%"></div>'
const heading=panel.querySelector('h2')
if(!heading||panel.querySelector('.photo'))return
const i=['בהפסקה','מול הכיתה','במגרש'].findIndex(t=>heading.textContent.startsWith(t))
if(i>=0)heading.insertAdjacentHTML('afterend',photo(i))
else panel.querySelectorAll('.pick').forEach((b,k)=>{b.classList.add('gallery');b.innerHTML=photo(k)+'<strong>'+b.textContent+'</strong>'})
}).observe(panel,{childList:true})
