(()=>{
const d=document.querySelector('#deck'), scenes=[
['כיתה ט׳ • 32 משתתפים','עדיף שלא תציגו מחר. בפעם הקודמת הרסתם לנו 😅','לפחות אנחנו עשינו משהו, בניגוד אליך','יש ביקורת בקבוצה והפנים מתחממות','כולם חושבים שאני כישלון','לבקש לדבר על המצגת בלי עלבונות','אפשר להגיד מה לשפר בלי לרדת עלינו?','הבקשה מציבה גבול ומשאירה מקום לתיקון.','ברור, כי אתה מושלם','העקיצה עלולה להפוך את הדיון במצגת לריב אישי.'],
['חברים • 8 משתתפים','היה שווה לצאת אתמול! 📸','תודה באמת שהזמנתם אותי 🙄','יש תמונה מבילוי שלא ידעתי עליו ויש לי גוש בגרון','הם החליטו להוציא אותי מהחבורה','לברר עם חברה מה קרה','ראיתי את התמונה וקצת נפגעתי. איך נקבע המפגש?','שיתפת במה שהרגשת ושאלת שאלה שיכולה להוסיף מידע.','הבנתי בדיוק מי החברים האמיתיים שלי','קשה להבין מה קרה כשהשיחה מתחילה בהאשמה.'],
['הודעות פרטיות • עידו','שלחתי את הסרטון שלך לקבוצה. כולם מתים מצחוק','חכה מה אני אפרסם עליך','עידו כתב ששלח את הסרטון והלסת שלי מתכווצת','כל בית הספר כבר ראה אותו','לעצור את הפצת הסרטון ולבקש עזרה','לא הסכמתי לשיתוף. תמחק ותבקש מכולם למחוק.','הגבול ברור. כדאי גם לפנות למבוגר שסומכים עליו כדי לקבל עזרה.','אני אשלח את הסרטון המביך שלך ונראה אותך','איום בפרסום עלול להסלים את המצב. אפשר לבקש עזרה כבר עכשיו.']
]
let i,s,a,timer,tool
function page(step,title,body){
 clearInterval(timer)
 d.innerHTML='<header><strong>⚓ רגע לפני ששולחים</strong><button aria-label="סגירה">✕</button></header><article><nav>'+['עצירה','מרחק','התבוננות','בחירה'].map((x,j)=>'<span class="'+(j<=step?'on':'')+'">'+x+'</span>').join('')+'</nav><h2 tabindex="-1" id="qtitle">'+title+'</h2>'+body+'</article>'
 a=d.querySelector('article');d.querySelector('button').onclick=()=>d.close()
 d.querySelector('h2').focus();d.scrollTop=0
}
function button(label,fn,cls='opt'){let b=document.createElement('button');b.className=cls;b.textContent=label;b.onclick=fn;a.append(b)}
function cue(x){return '<p class="cue">'+x+'</p>'}
function chat(draft=false){return '<div class="chat"><small>'+s[0]+'</small><p>'+s[1]+'</p>'+(draft?'<p class="draft"><small>טיוטה</small><br>'+s[2]+'</p>':'')+'</div>'}
function start(n){
 i=n;s=scenes[i];tool='לקחת רגע בלי המסך'
 page(0,'ההודעה כבר מוכנה. מה עכשיו?',chat(true)+(i===0?cue('אלביס מציע לעצור ולחשוב ״בא לי לענות מיד. אני מוריד את האצבע מכפתור השליחה.״'):''))
 button('לשלוח כמו שזה',()=>retry(0,'הטיוטה נשלחה בסיפור',s[9],()=>start(i)))
 button('להשאיר בטיוטות ולהניח את הטלפון',distance)
 button('למצב אחר',()=>start((i+1)%3),'')
}
function retry(k,title,msg,fn){page(k,title,cue(msg));button('לחזור רגע ולנסות שוב',fn,'opt go');button('למצב אחר',()=>start((i+1)%3),'')}
function distance(){
 page(1,'הטיוטה מחכה. מה מתאים כרגע?',cue('לקחנו צעד אחורה. אפשר להתנסות באחת משתי מיומנויות הגוף של TIPP, או להמשיך ישר להתבוננות.'))
 button('נשימה בקצב נוח',()=>practice(true))
 button('כיווץ ושחרור של כפות הידיים',()=>practice(false))
 button('להמשיך בלי תרגיל',observe,'')
}
function practice(b){
 tool=b?'לנשום בקצב נוח':'לכווץ בעדינות ולשחרר'
 page(1,tool,'<p>שני סבבים בקצב מוצע. אפשר לעצור בכל רגע אם לא נוח.</p><strong role="status"></strong><div class="wave"><div></div></div>')
 let k=0, status=a.querySelector('[role=status]')
 function tick(){
 if(k===16){clearInterval(timer);status.textContent='התרגיל הסתיים. גם אם עדיין סוער, אפשר לבחור מה לעשות.';return}
 status.textContent=(k%8<3?(b?'שאיפה נוחה':'כיווץ עדין בנשימה רגילה'):(b?'נשיפה איטית':'שחרור עם הנשיפה'))+' · '+(k<8?'1':'2')+' מתוך 2'
 k++
 }
 tick();timer=setInterval(tick,1000);button('להמשיך להתבוננות',observe,'opt go');button('לבחור תרגיל אחר',()=>{tool='לקחת רגע בלי המסך';distance()},'')
}
function pair(ok,no){for(const fn of Math.random()<.5?[ok,no]:[no,ok])fn()}
function observe(){
 page(2,'מה ידוע ומה הגוף מסמן?',chat())
 pair(()=>button(s[3],choose),()=>button(s[4],()=>retry(2,'זו מחשבה אפשרית','מההודעה לבדה אי אפשר לדעת את זה. חפשו תיאור של מה שקרה ושל תחושה בגוף.',observe)))
 button('רמז מאלביס',()=>{if(!a.querySelector('.cue'))a.querySelector('.chat').insertAdjacentHTML('afterend',cue('אפשר לשים לב לדופק או למתח בגוף בלי לנחש מה אחרים חושבים.'))},'')
}
function choose(){
 page(3,'איזו תגובה תקדם את המטרה?',chat()+cue('המטרה שלי היא '+s[5]+'.'))
 pair(()=>button(s[6],()=>end(s[6],s[7])),()=>button(s[8],()=>retry(3,'לאן השיחה עלולה להתגלגל?',s[9],choose)))
 button('לחכות ולדבר עם מבוגר שסומכים עליו',()=>end('לפנות לעזרה לפני שעונים','אפשר להראות את ההודעה למבוגר ולחשוב יחד איך '+s[5]+'.'))
}
function end(x,y){
 page(3,'הבחירה שלי',cue(y)+'<div class="chat recap">בפעם הבאה שיש דחף לשלוח<p>לעצור ← '+tool+' ← לבדוק מה ידוע</p><p>'+x+'</p></div>')
 button('לתרגל במצב חדש',()=>start((i+1)%3),'opt go');button('חזרה למסך הפתיחה',()=>d.close(),'')
}
d.onclose=()=>clearInterval(timer)
document.querySelector('#quick').onclick=()=>{d.showModal();start(0)}
})()

function horizon(){
 const art=document.getElementById('heroArt')
 if(art.offsetHeight)document.documentElement.style.setProperty('--line',Math.round(art.getBoundingClientRect().bottom-art.offsetHeight*.17)+'px')
}
new ResizeObserver(horizon).observe(document.querySelector('.hero'))
window.addEventListener('resize',horizon)
document.fonts.ready.then(horizon)
horizon()
