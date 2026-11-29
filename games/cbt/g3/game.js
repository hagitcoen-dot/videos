(function(){
"use strict";
var G=window.GAME, app=document.getElementById("app");
var $=function(id){return document.getElementById(id);};
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function center(n){var r=n.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
var GUFI='<img class="gufi" src="img/gufi.svg" alt="גופי">';

/* ---------- sound ---------- */
var actx=null,master=null,soundOn=true;
try{soundOn=localStorage.getItem("bs_sound")!=="0";}catch(e){}
function ac(){if(!actx){try{actx=new(window.AudioContext||window.webkitAudioContext)();master=actx.createGain();master.gain.value=.5;master.connect(actx.destination);}catch(e){actx=null;}}if(actx&&actx.state==="suspended")actx.resume();return actx;}
function note(f,t,d,type,v,g2){var a=ac();if(!a||!soundOn)return;var o=a.createOscillator(),g=a.createGain(),t0=a.currentTime+t;o.type=type||"sine";o.frequency.setValueAtTime(f,t0);if(g2)o.frequency.exponentialRampToValueAtTime(g2,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v||.15,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+d+.05);}
function noise(t,d,freq,v){var a=ac();if(!a||!soundOn)return;var b=a.createBuffer(1,a.sampleRate*d,a.sampleRate),c=b.getChannelData(0);for(var i=0;i<c.length;i++)c[i]=Math.random()*2-1;var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),t0=a.currentTime+t;s.buffer=b;f.type="bandpass";f.frequency.value=freq;g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);s.connect(f);f.connect(g);g.connect(master);s.start(t0);}
var SFX={
 tap:function(){note(880,0,.06,"triangle",.08);},
 flip:function(){noise(0,.12,1800,.15);note(660,.03,.15,"sine",.12,990);},
 right:function(){[523,659,784].forEach(function(f,i){note(f,i*.08,.22,"triangle",.15);});note(1568,.24,.35,"sine",.06);},
 combo:function(n){var b=523*Math.pow(1.06,Math.min(n,12));note(b,0,.12,"square",.05);note(b*1.5,.08,.2,"triangle",.12);},
 soft:function(){note(330,0,.18,"sine",.13,260);note(262,.12,.22,"sine",.1,220);},
 star:function(i){var f=[784,988,1319][i]||1319;note(f,0,.3,"triangle",.16);note(f*2,.04,.3,"sine",.05);},
 whoosh:function(){noise(0,.3,900,.15);},
 fanfare:function(){[[523,0],[659,.12],[784,.24],[1047,.36]].forEach(function(p){note(p[0],p[1],.3,"square",.05);note(p[0],p[1],.35,"triangle",.14);});[523,659,784,1047].forEach(function(f){note(f,.55,1.1,"triangle",.08);});}
};
function buzz(p){try{if(navigator.vibrate)navigator.vibrate(p);}catch(e){}}
function setSound(on){soundOn=on;FUN.setMuted(!on);$("soundBtn").textContent=on?"🔊":"🔇";$("soundBtn").setAttribute("aria-pressed",on?"true":"false");try{localStorage.setItem("bs_sound",on?"1":"0");}catch(e){}}
$("soundBtn").addEventListener("click",function(){setSound(!soundOn);if(soundOn)SFX.combo(3);else stopSpeak();});
setSound(soundOn);
document.addEventListener("pointerdown",function(){if(soundOn)ac();},{passive:true});

/* ---------- speech ---------- */
/* ההקראה כבויה לפי בקשת חגית: קול ממוחשב לא ברור לילדים. משחקים עם מבוגר שמקריא. */
var synth=null, heVoice=null;
var heFemale=false;
function pickVoice(){if(!synth)return;var v=synth.getVoices().filter(function(x){return /^he|^iw/i.test(x.lang);});
 /* מעדיפים קול נשי ורך: הילה (Edge), כרמית, או הקול העברי של גוגל. מדלגים על קולות גבריים (אסף, אברי) */
 function score(x){var n=x.name;var sc=0;if(/hila|הילה|carmit|כרמית|female|google/i.test(n))sc+=10;if(/natural|online|neural/i.test(n))sc+=5;if(/asaf|אסף|avri|אברי|male/i.test(n)&&!/female/i.test(n))sc-=20;return sc;}
 v.sort(function(a,b){return score(b)-score(a);});heVoice=v[0]||null;heFemale=!!heVoice&&score(heVoice)>0;}
if(synth){pickVoice();synth.onvoiceschanged=pickVoice;}
function stopSpeak(){if(synth)synth.cancel();document.querySelectorAll(".speak.on").forEach(function(b){b.classList.remove("on");});}
function speak(text,btn){if(!synth)return;stopSpeak();var u=new SpeechSynthesisUtterance(text.replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F\u200D←]/gu,""));u.lang="he-IL";if(heVoice)u.voice=heVoice;u.rate=heFemale?.85:.82;u.pitch=heFemale?1.12:1.08;u.volume=.9;if(btn){btn.classList.add("on");u.onend=u.onerror=function(){btn.classList.remove("on");};}synth.speak(u);}
function speakBtn(text){return synth?'<button class="speak" type="button" aria-label="הקראה" data-say="'+esc(text)+'">🔈</button>':"";}
app.addEventListener("click",function(e){var b=e.target.closest(".speak");if(b&&b.dataset.say){speak(b.dataset.say,b);}});

/* ---------- fx ---------- */
var cv=$("fx"),cx=cv.getContext("2d"),parts=[],dpr=1,running=false;
function size(){dpr=Math.min(window.devicePixelRatio||1,2);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;}
size();addEventListener("resize",size);
var COLS=["#ffc23d","#5ed3c0","#ee446c","#2a9b5f","#7aa7ff","#ff9f43"];
function spawn(x,y,n,o){o=o||{};for(var i=0;i<n;i++){var a=Math.random()*Math.PI*2,s=(o.speed||6)*(.4+Math.random());parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.up||2),life:o.life||60,max:o.life||60,sz:(o.size||7)*(.6+Math.random()*.8),c:COLS[i%COLS.length],r:Math.random()*6,vr:(Math.random()-.5)*.3,star:o.star&&Math.random()<.5,g:o.g==null?.18:o.g});}if(!running){running=true;requestAnimationFrame(tick);}}
function starPath(c,r){c.beginPath();for(var i=0;i<10;i++){var a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.closePath();}
function tick(){cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,innerWidth,innerHeight);parts=parts.filter(function(p){return p.life>0;});parts.forEach(function(p){p.life--;p.vy+=p.g;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;cx.save();cx.globalAlpha=Math.min(1,p.life/(p.max*.4));cx.translate(p.x,p.y);cx.rotate(p.r);cx.fillStyle=p.c;if(p.star){starPath(cx,p.sz);cx.fill();}else cx.fillRect(-p.sz/2,-p.sz/4,p.sz,p.sz/2);cx.restore();});if(parts.length)requestAnimationFrame(tick);else{running=false;cx.clearRect(0,0,innerWidth,innerHeight);}}
function sparks(node,n){var c=center(node);spawn(c.x,c.y,n||22,{speed:6,life:50,size:8,star:true});}
function confetti(big){var w=innerWidth;spawn(w*.2,innerHeight*.3,big?70:35,{speed:9,life:90,size:9,up:5,g:.15});spawn(w*.8,innerHeight*.3,big?70:35,{speed:9,life:90,size:9,up:5,g:.15});if(big)setTimeout(function(){spawn(w/2,innerHeight*.25,80,{speed:10,life:100,size:9,star:true,g:.12});},400);}
function clearToast(){var t=$("toast");if(!t)return;clearTimeout(toast._t);t.classList.remove("show");t.textContent="";}
function toast(m){var t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(toast._t);toast._t=setTimeout(function(){t.classList.remove("show");setTimeout(function(){if(!t.classList.contains("show"))t.textContent="";},400);},1500);}
function flyStar(from){var s=document.createElement("div");s.className="fly";s.textContent="⭐";var a=center(from),b=center($("starPill"));s.style.left=(a.x-17)+"px";s.style.top=(a.y-17)+"px";document.body.appendChild(s);requestAnimationFrame(function(){requestAnimationFrame(function(){s.style.left=(b.x-17)+"px";s.style.top=(b.y-17)+"px";s.style.transform="scale(.6)";});});setTimeout(function(){s.remove();stars++;saveP();$("stars").textContent=stars;var p=$("starPill");p.classList.remove("pop");void p.offsetWidth;p.classList.add("pop");SFX.star(2);},820);}

/* ---------- state ---------- */
FUN.clickSound=false;
var stars=0,streak=0,stageStars=[0,0,0],unlocked=1;
(function(){var p=FUN.load("bs-progress",null);if(p){stageStars=p.s||[0,0,0];unlocked=p.u||1;stars=p.t||0;}})();
function saveP(){FUN.save("bs-progress",{s:stageStars,u:unlocked,t:stars});}
function render(h){stopSpeak();if(typeof stopTimer==="function")stopTimer();app.innerHTML='<section class="screen">'+h+'</section>';window.scrollTo(0,0);}
function dots(n,i){var s='<div class="dots">';for(var k=0;k<n;k++)s+='<span class="'+(k===i?"on":"")+'"></span>';return s+'</div>';}

/* ---------- class / team mode (draft, ?teams) ---------- */
var TEAMS_ON=/[?&]teams/.test(location.search);
var TEAM={on:false,mode:"teams",names:["🔵 הכחולים","🟠 הכתומים"],score:[0,0],shown:[0,0],q:0,turn:0,per:5,secs:20,dbl:-1,stolen:false,timer:null,left:0,best:0};
try{TEAM.best=+localStorage.getItem("bs_class_best")||0;}catch(e){}
SFX.tick=function(hi){note(hi?1320:990,0,.05,"square",.06);};
SFX.buzzer=function(){note(140,0,.5,"sawtooth",.12,110);note(147,0,.5,"square",.06,115);};
SFX.drum=function(d){for(var i=0;i<d*14;i++)noise(i/14,.06,300+i*8,.12+i*.004);};
SFX.zap=function(){note(220,0,.35,"sawtooth",.08,1760);noise(0,.25,3000,.12);};
function isTeams(){return TEAM.on&&TEAM.mode==="teams";}
function teamBar(){var b=$("teamBar");document.body.classList.toggle("arena",TEAM.on);$("mapBtn").hidden=TEAM.on;
 if(!TEAM.on){if(b)b.remove();$("starPill").hidden=false;return;}
 $("starPill").hidden=true;
 if(!b){b=document.createElement("div");b.id="teamBar";b.className="teambar";document.querySelector(".hud").prepend(b);}
 b.innerHTML=isTeams()?[0,1].map(function(i){return '<span class="tpill t'+i+(TEAM.turn===i?" now":"")+'">'+TEAM.names[i].split(" ")[0]+' <b class="sc" data-i="'+i+'">'+TEAM.shown[i]+'</b></span>';}).join(""):'<span class="tpill tc now">⚡ <b class="sc" data-i="0">'+TEAM.shown[0]+'</b></span>';
 var r=$("rope");if(r)paintRope();}
function countUp(){ [0,1].forEach(function(i){var from=TEAM.shown[i],to=TEAM.score[i];if(from===to)return;var t0=performance.now();(function st(t){var k=Math.min(1,(t-t0)/700);TEAM.shown[i]=Math.round(from+(to-from)*k);var e=document.querySelector('.sc[data-i="'+i+'"]');if(e)e.textContent=TEAM.shown[i];if(k<1)requestAnimationFrame(st);else{var el=document.querySelector('.sc[data-i="'+i+'"]');if(el){el.parentNode.classList.remove("bump");void el.offsetWidth;el.parentNode.classList.add("bump");}}})(t0);}); setTimeout(paintRope,50);}
function ropeHTML(){if(isTeams())return '<div class="rope" id="rope"><span class="rl t0">🔵</span><div class="rtrack"><i class="rmid"></i><b class="knot" id="knot">🪢</b></div><span class="rl t1">🟠</span></div>';
 return '<div class="rope energy" id="rope"><span class="rl">🔋</span><div class="rtrack"><i class="efill" id="efill"></i></div><span class="rl">🔧</span></div>';}
function maxPts(){return G.STAGES.length*TEAM.per*150+G.STAGES.length*150;}
function paintRope(){if(isTeams()){var k=$("knot");if(!k)return;var d=TEAM.score[0]-TEAM.score[1];var x=Math.max(-44,Math.min(44,d/40));k.style.left=(50+x)+"%";}
 else{var f=$("efill");if(f)f.style.width=Math.min(100,Math.round(100*TEAM.score[0]/maxPts()*1.25))+"%";}}
function stopTimer(){clearInterval(TEAM.timer);TEAM.timer=null;}
function startTimer(onEnd){stopTimer();TEAM.left=TEAM.secs*10;var bar=$("tbar");
 TEAM.timer=setInterval(function(){TEAM.left--;var k=TEAM.left/(TEAM.secs*10);if(bar){bar.style.width=(k*100)+"%";bar.className=k<.25?"hot":k<.5?"warm":"";}
  if(TEAM.left%10===0&&TEAM.left<=50&&TEAM.left>0)SFX.tick(TEAM.left<=30);
  if(TEAM.left<=0){stopTimer();onEnd();}},100);}
function speedBonus(){return Math.round(50*Math.max(0,TEAM.left)/(TEAM.secs*10)/10)*10;}
function flashBanner(t,cls){var d=document.createElement("div");d.className="flashban "+(cls||"");d.innerHTML=t;document.body.appendChild(d);setTimeout(function(){d.remove();},1500);}
function modeSelect(){
 render(GUFI+'<h1>איך משחקים?</h1><div class="modes"><button class="mode" id="mSolo" type="button"><span>🧑</span>משחק רגיל<small>לבד או בפרטני</small></button><button class="mode" id="mClass" type="button"><span>🙌</span>כל הכיתה<small>יחד נגד השעון</small></button><button class="mode" id="mTeams" type="button"><span>⚔️</span>שתי קבוצות<small>מי תנצח?</small></button></div>');
 $("mSolo").onclick=function(){TEAM.on=false;teamBar();SFX.whoosh();if(stageStars.some(Boolean))map();else explain(0);};
 function go(m){TEAM.on=true;TEAM.mode=m;TEAM.score=[0,0];TEAM.shown=[0,0];TEAM.q=0;TEAM.turn=0;teamBar();SFX.zap();explain(0);}
 $("mClass").onclick=function(){go("class");};$("mTeams").onclick=function(){go("teams");};
}
function teamFinal(){
 stopTimer();
 if(!isTeams()){var pc=Math.min(100,Math.round(100*TEAM.score[0]/maxPts()*1.25)),rec=TEAM.score[0]>TEAM.best;if(rec){TEAM.best=TEAM.score[0];try{localStorage.setItem("bs_class_best",TEAM.best);}catch(e){}}
  render('<div class="cert"><span class="medal">'+(pc>=80?"🏆":pc>=50?"🥈":"🔧")+'</span><h2>'+(pc>=80?"החיישן תוקן לגמרי!":pc>=50?"החיישן כמעט תוקן!":"תיקנתם חלק מהחיישן")+'</h2><div class="finalscore"><span class="tpill tc now">⚡ <b>'+TEAM.score[0]+'</b></span></div>'+ropeHTML()+'<p class="lead">'+(rec?"🎉 שיא חדש לכיתה!":"השיא: "+TEAM.best)+'</p></div><div class="tip">💡 '+esc(G.TIP)+'</div><div class="grow"></div><button class="btn" id="again" type="button">עוד פעם 🔄</button>');
  setTimeout(paintRope,100);confetti(true);SFX.fanfare();
 }else{
  render('<div class="drum"><span class="medal">🥁</span><h1>ו...המנצחים הם</h1></div>');SFX.drum(2.2);
  setTimeout(function(){var a=TEAM.score[0],b=TEAM.score[1],w=a===b?-1:(a>b?0:1);
   render('<div class="cert winner'+(w>=0?" w"+w:"")+'"><span class="medal">🏆</span><h2>'+(w<0?"תיקו! כולם מנצחים":TEAM.names[w]+"!")+'</h2><div class="finalscore"><span class="tpill t0'+(w===0?" now":"")+'">'+TEAM.names[0]+' <b>'+a+'</b></span><span class="tpill t1'+(w===1?" now":"")+'">'+TEAM.names[1]+' <b>'+b+'</b></span></div><p class="lead">🔧 ביחד תיקנתם את החיישן של גופי!</p></div><div class="tip">💡 '+esc(G.TIP)+'</div><div class="grow"></div><button class="btn" id="again" type="button">עוד פעם 🔄</button>');
   confetti(true);setTimeout(function(){confetti(true);},900);SFX.fanfare();buzz([40,60,40,60,120]);
   $("again").onclick=function(){TEAM.on=false;teamBar();intro();};},2300);
  return;}
 $("again").onclick=function(){TEAM.on=false;teamBar();intro();};
}
/* ---------- intro ---------- */
function intro(){
 streak=0;$("stars").textContent=stars;
 render(GUFI+'<h1>אותות הגוף</h1><p class="lead">מה הגוף שלי אומר לי?</p><div class="story">📡 אוי! <b>החיישן של גופי התקלקל</b>. הגוף שלו שולח סימנים, והוא לא מבין אם הסימנים באים <b>כי הגוף צריך משהו</b>, או <b>בגלל רגש שהוא מרגיש</b>. תעזרו לו?</div><div class="row"><span class="chip need">🍎 הגוף צריך משהו</span><span class="chip feel">❤️ אני מרגיש משהו</span></div><div class="grow"></div>'+speakBtn("שלום, אני גופי! החיישן שלי התקלקל. תעזרו לי?")+'<button class="btn pulse" id="go" type="button">מתחילים ▶</button><p class="foot">חגית כהן · CBT</p>');
 $("go").onclick=function(){SFX.whoosh();if(TEAMS_ON)modeSelect();else if(stageStars.some(Boolean))map();else explain(0);};
}
/* ---------- explain ---------- */
var EX=[
 function(){return{h:'<div class="titlebar"><h2>הגוף שולח סימנים 📡</h2></div>'+GUFI.replace('class="gufi"','class="gufi happy"')+'<p class="lead">לב שדופק, בטן שמקרקרת, גוש בגרון... <b>אותו סימן</b> יכול לבוא <b>משתי סיבות שונות</b>:</p><div class="grid"><div class="face" style="position:relative;height:110px;background:var(--needbg);color:var(--need)"><span class="em">🍎</span><span class="lb" style="font-size:22px;font-weight:800">הגוף צריך משהו</span><span class="lb">אוכל, שתייה, שינה, מנוחה</span></div><div class="face" style="position:relative;height:110px;background:var(--feelbg);color:var(--feel)"><span class="em">❤️</span><span class="lb" style="font-size:22px;font-weight:800">אני מרגיש משהו</span><span class="lb">כי קרה משהו</span></div></div>',say:"הגוף שולח סימנים. אותו סימן יכול לבוא משתי סיבות: הגוף צריך משהו, או שקרה משהו ואני מרגיש משהו."};},
 function(){var c=G.NEEDS.map(function(n){return flip(n.e,n.s,n.a,n.n,"");}).join("");return{h:'<div class="titlebar"><h2>🍎 כשהגוף צריך משהו</h2></div><p class="hint">לחצו על כרטיס 👆</p><div class="grid">'+c+'</div>',say:"כשהגוף צריך משהו. "+G.NEEDS.map(function(n){return n.s+": "+n.n;}).join(". "),cards:true};},
 function(){var c=G.FEELS.map(function(n){return flip(n.e,n.f,"",n.s,"feel",true);}).join("");return{h:'<div class="titlebar"><h2>❤️ כשקרה משהו ואני מרגיש</h2></div><p class="hint">לחצו על כרטיס 👆</p><div class="grid">'+c+'</div>',say:"כשקרה משהו ואני מרגיש. "+G.FEELS.map(function(n){return n.f+": "+n.s;}).join(". "),cards:true};},
 function(){
  function pane(id,cls){return '<div class="twin" id="'+id+'"><div class="twin-pic"><img src="img/gufi.svg" alt="גופי"><span class="twin-beat">💓</span></div><b class="twin-sig">הלב דופק מהר</b><button type="button" class="btn small before-btn">🔍 מה קרה רגע לפני?</button><div class="twin-why" hidden></div></div>';}
  return{h:'<div class="titlebar"><h2>🤔 אותו סימן, סיבה אחרת</h2></div><p class="lead">שני גופים, <b>אותו סימן בדיוק</b>. איך נדע למה?</p><div class="twins">'+pane("tw1")+pane("tw2")+'</div><div class="bothcase" id="bothCase" hidden><b>ולפעמים... גם וגם! 🎭</b><span>רצתי כדי להגיע בזמן להצגה, וגם התרגשתי ממנה: הגוף מתאמץ <b>וגם</b> יש רגש.</span></div><div class="lookbox">🔍 כדי לדעת למה, בודקים מה קרה רגע לפני</div>',
  twins:[{id:"tw1",se:"🏃",sit:"רצתי בהפסקה",why:"🍎 הגוף התאמץ וצריך לנוח",cls:"need"},{id:"tw2",se:"📝",sit:"קיבלתי מבחן מהמורה",why:"❤️ הרגשתי לחץ",cls:"feel"}],
  say:"",cards:true};}
];
function flip(e,l,be,bl,cls,tall){return '<button type="button" class="flip'+(tall?" tall":"")+'" aria-label="'+esc(l)+'"><span class="flip-in"><span class="face"><span class="q">❔</span><span class="em">'+e+'</span><span class="lb">'+esc(l)+'</span></span><span class="face back '+cls+'">'+(be?'<span class="em">'+be+'</span>':'<span class="em">'+e+'</span>')+'<span class="lb">'+esc(bl)+'</span></span></span></button>';}
function explain(i){
 var x=EX[i]();
 render(x.h+'<div class="grow"></div><div class="row" style="align-items:center">'+speakBtn(x.say)+'<button class="btn'+(x.cards?"":" pulse")+'" id="nx" type="button">'+(i<EX.length-1?"הבא ←":"לחידון! 🎮")+'</button></div>'+dots(EX.length,i));
 var fl=app.querySelectorAll(".flip"),opened=0;
 fl.forEach(function(f){f.onclick=function(){if(f.classList.contains("open")){f.classList.remove("open");SFX.tap();return;}f.classList.add("open");SFX.flip();buzz(12);sparks(f,10);var lb=f.querySelectorAll(".lb");speak(lb[0].textContent+". "+lb[1].textContent);opened++;if(opened===fl.length){$("nx").classList.add("pulse");SFX.right();}};});
 if(x.twins){var seen=0;x.twins.forEach(function(t){var box=$(t.id),bb=box.querySelector(".before-btn");bb.onclick=function(){
   bb.hidden=true;var w=box.querySelector(".twin-why");w.innerHTML='<span class="twin-sit"><b>'+t.se+'</b>'+esc(t.sit)+'</span><span class="chip '+t.cls+'">'+esc(t.why)+'</span>';w.hidden=false;
   box.classList.add("done",t.cls);SFX.flip();sparks(box,14);seen++;
   if(seen===2){setTimeout(function(){if(!$("bothCase"))return;$("bothCase").hidden=false;SFX.right();sparks($("bothCase"),24);$("nx").classList.add("pulse");},700);}
  };});}
 $("nx").onclick=function(){SFX.whoosh();if(i<EX.length-1)explain(i+1);else if(TEAM.on)stageIntro(0);else map();};
}
/* ---------- map ---------- */
function map(just){
 render('<div id="mapBox"></div>');
 FUN.renderMap({el:$("mapBox"),title:G.MAP.title,story:G.MAP.story,guide:"img/gufi.svg",stations:G.MAP.stations,
  progress:{stars:stageStars,unlocked:unlocked},finalIcon:"🏅",finalName:"התעודה",justUnlocked:just,
  onPick:function(i){stageIntro(i);},onFinal:cert});
}
$("mapBtn").onclick=function(){if(TEAM.on)return;$("sheet").hidden=true;map();};
/* ---------- stages ---------- */
var cur=null;
function stageIntro(s){
 var st=G.STAGES[s];
 render('<p class="lead">שלב '+(s+1)+' מתוך 3</p><div class="stagecard">'+st.icon+'</div><h1>'+st.title+'</h1><p class="lead" style="font-size:34px">'+st.sub+'</p>'+GUFI.replace('class="gufi"','class="gufi sm"')+'<div class="grow"></div><div class="row" style="align-items:center">'+speakBtn("שלב "+(s+1)+". "+st.title)+'<button class="btn pulse" id="go" type="button">יאללה! ▶</button></div>');
 SFX.fanfare();
 $("go").onclick=function(){var it=shuffle(st.items);if(TEAM.on){it=it.slice(0,TEAM.per);TEAM.dbl=1+Math.floor(Math.random()*(TEAM.per-1));}cur={s:s,i:0,miss:0,items:it};question();};
}
function question(){
 clearToast();
 var st=G.STAGES[cur.s],it=cur.items[cur.i],n=cur.items.length;
 var opts=st.opts;
 if(st.show){var right=opts.filter(function(o){return o.k===it.a;})[0];opts=shuffle([right].concat(shuffle(opts.filter(function(o){return o.k!==it.a;})).slice(0,st.show-1)));}
 var cls=opts.length===2?"two":opts.length===3?"three":"four";
 if(TEAM.on){TEAM.turn=isTeams()?TEAM.q%2:0;TEAM.stolen=false;teamBar();}
 var say=it.s+". "+it.sit+". "+st.ask;
 var oh=opts.map(function(o){return '<button type="button" class="opt'+(st.id==="A"?" "+o.k:"")+'" data-k="'+o.k+'"><span class="oe">'+o.e+'</span>'+esc(o.t)+'</button>';}).join("");
 var isDbl=TEAM.on&&cur.i===TEAM.dbl;
 render((TEAM.on?ropeHTML()+'<div class="turn t'+(isTeams()?TEAM.turn:'c')+(isDbl?' dbl':'')+'" id="turnBox">'+(isTeams()?'תור '+TEAM.names[TEAM.turn]:'🙌 כל הכיתה')+(isDbl?' · ⚡x2':'')+'</div><div class="tbarw"><i id="tbar"></i></div>':'')+'<div class="qtop"><span class="lv">'+st.icon+' '+(cur.i+1)+'/'+n+'</span><div class="bar"><i id="bar" style="width:'+Math.round(100*cur.i/n)+'%"></i></div></div>'+
  '<div class="qcard">'+speakBtn(say)+'<span class="sem">'+it.e+'</span><span class="stx">'+esc(it.s)+'</span>'+(st.before?'<button type="button" class="btn small before-btn pulse" id="beforeBtn">🔍 מה קרה רגע לפני?</button><span class="sit" id="sitBox" hidden><b>'+it.se+'</b>'+esc(it.sit)+'</span>':'<span class="sit"><b>'+it.se+'</b>'+esc(it.sit)+'</span>')+'</div>'+
  '<p class="ask">'+st.ask+'</p><div class="opts '+cls+(st.before?' locked':'')+'" id="optsBox">'+oh+'</div>');
 if(st.before){$("beforeBtn").onclick=function(){this.hidden=true;$("sitBox").hidden=false;$("optsBox").classList.remove("locked");SFX.flip();sparks($("sitBox"),12);};}
 var tried=false;
 if(TEAM.on){setTimeout(paintRope,30);if(isDbl){flashBanner("⚡ שאלה כפולה! ⚡","dbl");SFX.zap();}
  var timeUp=function(){SFX.buzzer();buzz([80]);
   if(isTeams()&&!TEAM.stolen){TEAM.stolen=true;tried=true;TEAM.turn=1-TEAM.turn;teamBar();var tb=$("turnBox");tb.className="turn t"+TEAM.turn;tb.textContent="⏰ הזמן נגמר! "+TEAM.names[TEAM.turn]+" עונים";startTimer(timeUp);return;}
   flashBanner("⏰ הזמן נגמר!");var r=app.querySelector('.opt[data-k="'+it.a+'"]');app.querySelectorAll(".opt").forEach(function(o){o.disabled=true;});$("optsBox").classList.remove("locked");if(r)r.classList.add("right");
   setTimeout(function(){if(it.ch)chain(it);else feedback(it.x);},900);};
  startTimer(timeUp);}
 app.querySelectorAll(".opt").forEach(function(b){b.onclick=function(){
  if(b.disabled)return;
  if($("optsBox").classList.contains("locked")){toast("קודם בודקים: מה קרה רגע לפני? 🔍");FUN.shake&&FUN.shake($("beforeBtn"));return;}
  if(b.dataset.k===it.a){
   clearToast();b.classList.add("right");
   if(TEAM.on){stopTimer();var pts=(tried?50:100+speedBonus())*(isDbl?2:1);TEAM.score[TEAM.turn]+=pts;FUN.floatText("+"+pts,b);if(!tried&&speedBonus()>=30)flashBanner("⚡ מהיר!","fast");countUp();}SFX.right();buzz([20,40,30]);sparks(b,26);if(!TEAM.on){flyStar(b);FUN.floatText("+1 ⭐",b);}
   if(!tried&&!TEAM.on){streak++;if(streak>=2)SFX.combo(streak);if(streak>=3&&streak%3===0){setTimeout(function(){FUN.bigBanner("🔥 רצף "+streak+"!");confetti(false);},250);}}
   app.querySelectorAll(".opt").forEach(function(o){o.disabled=true;});
   $("bar").style.width=Math.round(100*(cur.i+1)/n)+"%";
   setTimeout(function(){if(it.ch)chain(it);else feedback(it.x);},650);
  }else{
   tried=true;streak=0;cur.miss++;b.classList.add("wrong");b.disabled=true;SFX.soft();buzz([12,50,12]);if(TEAM.on){SFX.buzzer();if(isTeams()&&!TEAM.stolen){TEAM.stolen=true;TEAM.turn=1-TEAM.turn;teamBar();var tb=$("turnBox");tb.className="turn t"+TEAM.turn;tb.textContent="🔁 "+TEAM.names[TEAM.turn]+" גונבים!";toast("כמעט! הקבוצה השנייה יכולה לגנוב");startTimer(timeUp);}else toast("כמעט! נסו שוב 💪");}else toast("כמעט! נסו שוב 💪");
  }
 };});
}
function feedback(text){
 var sh=$("sheet");$("sheetTitle").textContent=["נכון! 🎉","יופי! ⭐","מצוין! 👏","בדיוק! ✨"][Math.floor(Math.random()*4)];
 $("sheetText").textContent=text;
 $("sheetSpeak").hidden=!synth;
 sh.hidden=false;
 var nb=$("sheetNext");nb.classList.remove("pulse");nb.style.visibility="hidden";
 setTimeout(function(){nb.style.visibility="visible";nb.classList.add("pulse");},900);
 if(soundOn)speak(text,$("sheetSpeak"));
}
/* שלב א: שרשרת בשלבים — מה מרגישים בגוף → למה → מה צריך → מה עושים (בקשת חגית) */
var chainNext=null;
function chain(it){
 var rows=[["🫀","בגוף",it.s],["🔍","למה?",it.ch[0]],["🎯","מה אני צריך?",it.ch[1]],["👣","מה עושים?",it.ch[2]]];
 var cls=it.a==="feel"?"feel":it.a==="both"?"both":"need";
 var sh=$("sheet");$("sheetTitle").textContent=["נכון! 🎉","יופי! ⭐","מצוין! 👏","בדיוק! ✨"][Math.floor(Math.random()*4)];
 var tx=$("sheetText");tx.classList.add("chain-box");
 tx.innerHTML=rows.map(function(r,i){return '<span class="crow '+cls+'"'+(i>1?' hidden':'')+'><span class="ce">'+r[0]+'</span><span class="cl">'+r[1]+'</span><span class="ct">'+esc(r[2])+'</span></span>';}).join("");
 $("sheetSpeak").hidden=!synth;sh.hidden=false;
 var shown=2,nb=$("sheetNext");nb.textContent="ומה עכשיו? ←";nb.style.visibility="visible";nb.classList.add("pulse");
 chainNext=function(){var r=tx.querySelectorAll(".crow");r[shown].hidden=false;sparks(r[shown],12);SFX.flip();shown++;if(shown>=r.length){chainNext=null;nb.textContent="הבא ←";}};
}
$("sheetSpeak").onclick=function(){speak($("sheetText").textContent,this);};
$("sheetNext").onclick=function(){
 if(chainNext){chainNext();return;}
 $("sheetText").classList.remove("chain-box");$("sheetNext").textContent="הבא ←";
 $("sheet").hidden=true;SFX.tap();cur.i++;if(TEAM.on)TEAM.q++;
 if(cur.i<cur.items.length)question();else stageEnd();
};
function stageEnd(){
 if(TEAM.on){var sN=cur.s,last=sN>=G.STAGES.length-1;
  if(!isTeams()){render(GUFI.replace('class="gufi"','class="gufi happy"')+'<h1>סוף שלב '+(sN+1)+'!</h1><div class="finalscore"><span class="tpill tc now">⚡ <b>'+TEAM.score[0]+'</b></span></div>'+ropeHTML()+'<p class="lead">🔧 תיקנתם חלק '+(sN+1)+' מתוך 3 בחיישן של גופי!</p><div class="grow"></div><button class="btn pulse" id="go" type="button">'+(last?"התוצאה 🏆":"לשלב הבא ▶")+'</button>');setTimeout(paintRope,50);confetti(false);SFX.fanfare();$("go").onclick=function(){if(last)teamFinal();else stageIntro(sN+1);};return;}
  render(GUFI.replace('class="gufi"','class="gufi happy"')+'<h1>סוף שלב '+(sN+1)+'!</h1>'+ropeHTML()+'<div class="finalscore"><span class="tpill t0">'+TEAM.names[0]+' <b>'+TEAM.score[0]+'</b></span><span class="tpill t1">'+TEAM.names[1]+' <b>'+TEAM.score[1]+'</b></span></div><p class="lead">🔧 תיקנתם חלק '+(sN+1)+' מתוך 3 בחיישן של גופי!</p><div class="grow"></div><button class="btn pulse" id="go" type="button">'+(last?"מי ניצחה? 🏆":"לשלב הבא ▶")+'</button>');
  setTimeout(paintRope,50);confetti(false);SFX.fanfare();
  $("go").onclick=function(){if(last)teamFinal();else stageIntro(sN+1);};return;}
 var m=cur.miss,k=m<=1?3:m<=3?2:1;var s=cur.s;var first=!stageStars[s];stageStars[s]=Math.max(stageStars[s]||0,k);unlocked=Math.max(unlocked,s+2);saveP();
 var allDone=stageStars.filter(Boolean).length>=G.STAGES.length;
 render(GUFI.replace('class="gufi"','class="gufi happy"')+'<h1>כל הכבוד!</h1><p class="lead">סיימתם את "'+G.STAGES[s].title+'"</p><div class="bigstars"><span>⭐</span><span>⭐</span><span>⭐</span></div><p class="lead">🔧 תיקנתם חלק '+(s+1)+' מתוך 3 בחיישן של גופי!</p><div class="grow"></div><button class="btn pulse" id="go" type="button">'+(allDone?"לתעודה 🏅":"חזרה למפה 🗺️")+'</button>');
 confetti(true);SFX.fanfare();buzz([30,60,30,60,80]);
 var sp=app.querySelectorAll(".bigstars span");
 for(var j=0;j<k;j++)(function(j){setTimeout(function(){sp[j].classList.add("on");SFX.star(j);sparks(sp[j],16);},500+j*350);})(j);
 $("go").onclick=function(){if(allDone&&first)cert();else map(first?s+1:null);};
}
function cert(){
 var tot=stageStars.reduce(function(a,b){return a+b;},0);
 render('<div class="cert"><span class="medal">🏅</span><h2>תעודת אלוף/ת<br>סימני הגוף</h2><div class="row" style="font-size:22px;font-weight:800">'+G.STAGES.map(function(st,i){return '<span class="cs"><span>'+st.icon+'</span><span>'+"⭐".repeat(stageStars[i])+'</span></span>';}).join("")+'</div><p class="lead" style="font-size:20px">'+stars+' ⭐ נאספו</p></div>'+
  '<div class="tip">💡 '+esc(G.TIP).replace("מה הגוף שלי צריך","<b>מה הגוף שלי צריך</b>").replace("מה אני מרגיש","<b>מה אני מרגיש</b>")+'</div><div class="grow"></div><div class="row" style="align-items:center">'+speakBtn("כל הכבוד! "+G.TIP)+'<button class="btn" id="again" type="button">עוד פעם 🔄</button></div>');
 confetti(true);setTimeout(function(){confetti(true);},1200);SFX.fanfare();buzz([40,60,40,60,120]);
 $("again").onclick=function(){stageStars=[0,0,0];unlocked=1;stars=0;saveP();intro();};
}
$("homeBtn").onclick=function(){$("sheet").hidden=true;TEAM.on=false;teamBar();intro();};
/* debug hooks for screenshots */
window.__bs={intro:intro,explain:explain,stageIntro:stageIntro,stageEnd:function(s,m){cur={s:s,i:0,miss:m||0,items:G.STAGES[s].items};stageEnd();},cert:function(){stageStars=[3,2,3];stars=24;cert();},q:function(s,i){cur={s:s,i:i||0,miss:0,items:G.STAGES[s].items};question();}};
intro();
})();
