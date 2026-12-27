const stories=[
['המסירה','דן מסר את הכדור ליובל','נראה לי שדן לא רוצה לשחק איתי','אכזבה','אולי הוא לא ראה אותי','תקווה'],
['בפתח הכיתה','שתי בנות צחקו','נדמה לי שהן צוחקות עליי','מבוכה','אולי הן סיפרו בדיחה','סקרנות'],
['הכיסא','נטע הניחה תיק על הכיסא','אולי היא שומרת מקום לחברה','אכזבה','אולי הרצפה רטובה','סקרנות'],
['שלום בחצר','נועה נופפה ומאיה המשיכה ללכת','נראה לי שמאיה מתעלמת ממני','עצב','אולי היא לא ראתה אותי','הקלה']]
function picture(i){return '<div role="img" aria-label="'+stories[i][1]+'" class="scene s'+i+'"></div>'}
const levels=GAME_DATA.STAGES
const names=['מצב','פרשנות','רגש','תחפושות','התליון']
const keys=['situation','interpretation','emotion']
levels[0].layers={situation:stories[3][1],interpretation:stories[3][2],emotion:'אולי עצב'}
levels.forEach((l,i)=>{l.title=names[i];l.subtitle=['מה קמי רואה?','מה בועי חושבת?','מה לבבי מרגיש?','מה מסתתר במילים?','חברו שלוש חוליות'][i]})
const why=['אפשר לראות או לשמוע את זה.','זה הסבר אפשרי.','זו הרגשה.']
function make(i,k,text){const clues=["ראינו למי דן מסר. לא שמענו מה הוא רוצה.","שמענו צחוק. עוד לא יודעים למה.","ראינו תיק על הכיסא. לא ידוע למה נטע הניחה אותו שם.","מאיה המשיכה ללכת. לא ידוע אם ראתה את נועה."];return {group:i+1,pic:i,text:text||stories[i][k+1],answer:keys[k],why:k===1?clues[i]:why[k]}}
levels[1].cards=stories.flatMap((s,i)=>[make(i,0),make(i,1)])
levels[2].cards=stories.flatMap((s,i)=>[make(i,1,s[4]),make(i,2)])
levels[3].cards=[{...make(0,0,'דן אמר לי ״אני לא רוצה לשחק איתך״'),why:'שמענו את המילים של דן.'},{...make(0,1,'חשבתי שדן לא רוצה לשחק איתי'),why:'ראיתי מסירה. דן לא אמר מה הוא רוצה.'},make(0,2,'התאכזבתי'),make(1,0),make(1,1,'חשבתי שהן צוחקות עליי בכוונה'),make(1,2,'הרגשתי מבוכה'),make(2,2,'הרגשתי אכזבה'),make(2,1,'היא בטח תפסה לי את המקום'),make(3,0),make(3,1,'חשבתי שמאיה מתעלמת ממני')]
levels[4].cards=stories.map(([title,situation,interpretation,emotion,a,b],pic)=>({title,situation,interpretation,emotion,pic,why:'איזה עוד הסבר יש?',alt:{interpretation:a,emotion:b}}))
levels[4].cards[2].interpretation=levels[3].cards[7].text
function necklace(o){
let n=o.progress.stars.filter(Boolean).length
o.el.innerHTML='<h1>שרשרת הקסם</h1><div class="jewels"><svg viewBox="0 0 360 365" width="100%" aria-hidden="true"><defs><linearGradient id="gold"><stop stop-color="#b05a17"/><stop offset=".32" stop-color="#fff7bd"/><stop offset=".65" stop-color="#ef9f26"/><stop offset="1" stop-color="#fff1a1"/></linearGradient></defs><path id="thread" d="M310 -15 Q313 230 180 257 Q47 230 50 -15" fill="none"/></svg><div class="crown">✦<br>'+n+' / 5</div></div><div class="dest"></div>'
let box=o.el.querySelector('.jewels'),svg=box.querySelector('svg'),path=svg.querySelector('path'),len=path.getTotalLength()
for(let j=0;j<len;j+=13){let p=path.getPointAtLength(j),q=path.getPointAtLength(j+1),a=Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI
svg.insertAdjacentHTML('beforeend','<ellipse transform="translate('+p.x+' '+p.y+') rotate('+a+')" rx="11" ry="6" stroke="url(#gold)" fill="none" stroke-width="4"/>')}
;[[308,48],[280,171],[52,48],[80,171],[180,267]].forEach(([x,y],i)=>{
let b=document.createElement('button'),done=o.progress.stars[i],lock=i>n
b.disabled=lock;b.className='gem '+(lock?'locked':done?'lit':'current')+(o.justUnlocked===i+1?' won':'')
b.style.cssText='left:'+x/3.6+'%;top:'+y/3.65+'%;--j:'+['#0c97ec','#953ef4','#e53473','#147e85','#ce7720'][i]
b.innerHTML='<span>'+(i<3?'<img alt="" width="52" src="img/'+['kami','buei','levavi'][i]+'.svg">':i===3?'🎭':'💎')+'</span><b>'+names[i]+(done?' ✓':lock?' 🔒':'')+'</b>'
b.onclick=()=>o.onPick(i);box.append(b)})
let go=document.createElement('button');go.className='btn primary';go.textContent=n===5?'לתעודה שלי ✨':'לחוליה הבאה · '+names[n];go.onclick=n===5?o.onFinal:()=>o.onPick(n);o.el.querySelector('.dest').append(go)
if(n===5&&o.justUnlocked)FUN.confetti(100)
}



function portrait(row,emotion){
  const extra=row<3 && ['הקלה','סקרנות','כמה רגשות','רגש אחר'].includes(emotion)
  const col=extra?({'הקלה':0,'סקרנות':1}[emotion]??2):({'עצב':0,'אכזבה':0,'מבוכה':1,'כעס':2,'תקווה':3,'סקרנות':3,'הקלה':3}[emotion])
  if(col===undefined)return picture(row)
  const n=extra?3:4, zoom=n*104
  const pos=i=>100*((i+.5)*104-50)/(zoom-100)
  return '<div role="img" class="scene portrait" aria-label="'+['אורי','מאיה','רוני','נועה'][row]+' · '+emotion+'" style="background-image:url(img/'+(extra?'more-':'')+'faces.webp);background-size:'+zoom+'% '+zoom+'%;background-position:'+pos(col)+'% '+pos(row)+'%"></div>'
}
