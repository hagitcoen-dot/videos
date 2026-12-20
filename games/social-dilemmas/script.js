
(function(){
"use strict";
var G = window.GAME_DATA, M = G.meta, DL = G.dilemmas, A = window.ART;
var $ = function(id){ return document.getElementById(id); };
var SCREENS = ["s-start","s-cast","s-howto","s-map","s-scene","s-choose","s-out","s-badge","s-reflect","s-world","s-tools","s-cert"];
var FACES = ["😢","😟","😐","🙂","😄"];
function BI(k){ return IMG["badge-"+k] ? pic("badge-"+k,"","bimg") : BICON0[k]; }
var MOODS = ["cry","sad","worried","calm","happy"];
var BICON0 = {assert:"📣", empathy:"💛", compromise:"⚖️", help:"🦉", sorry:"🌷", include:"🧩"};
var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
var S = {i:0, tried:{}, badges:{}, stars:0, cur:null, muted:false};
try { S.muted = localStorage.getItem("sd-muted")==="1"; } catch(e){}

function shuffle(a){ a=a.slice(); for (var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }

/* ---------- sound: effects, music, narration ---------- */
var AC=null, MASTER=null, MUS=null, SFXG=null;
try { S.music = localStorage.getItem("sd-music")!=="0"; S.voice = localStorage.getItem("sd-voice")!=="0"; } catch(e){ S.music=true; S.voice=true; }
function ac(){
  if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)();
    MASTER=AC.createDynamicsCompressor(); MASTER.connect(AC.destination);
    SFXG=AC.createGain(); SFXG.gain.value=1; SFXG.connect(MASTER);
    MUS=AC.createGain(); MUS.gain.value=0; MUS.connect(MASTER);
  }catch(e){} }
  if(AC&&AC.state==="suspended") AC.resume(); return AC;
}
function tone(f, t0, dur, type, vol, dest, glide){
  var c=ac(); if(!c) return; if(!dest && S.muted) return;
  var o=c.createOscillator(), g=c.createGain(), t=c.currentTime+(t0||0); dur=dur||0.25;
  o.type=type||"sine"; o.frequency.setValueAtTime(f,t); if(glide) o.frequency.exponentialRampToValueAtTime(glide,t+dur);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol||0.12,t+0.012); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(dest||SFXG); o.start(t); o.stop(t+dur+0.05);
}
/* marimba-like note: sine + soft overtone */
function mallet(f, t0, vol, dest){ tone(f,t0,0.55,"sine",vol,dest); tone(f*4,t0,0.09,"sine",(vol||0.1)*0.25,dest); }
function noise(t0, dur, vol, hp){
  var c=ac(); if(!c||S.muted) return; var n=Math.floor(c.sampleRate*dur), buf=c.createBuffer(1,n,c.sampleRate), d=buf.getChannelData(0);
  for(var i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
  var src=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain(), t=c.currentTime+(t0||0);
  f.type="bandpass"; f.frequency.setValueAtTime(hp||900,t); f.frequency.exponentialRampToValueAtTime((hp||900)*3,t+dur); f.Q.value=0.8;
  g.gain.setValueAtTime(vol||0.08,t); src.buffer=buf; src.connect(f); f.connect(g); g.connect(SFXG); src.start(t);
}
var SND = {
  tap: function(){ mallet(880,0,0.07); },
  whoosh: function(){ noise(0,0.28,0.05,500); },
  choose: function(){ mallet(523,0,0.1); mallet(784,0.07,0.09); mallet(1047,0.14,0.07); },
  star: function(){ [1319,1568,2093].forEach(function(f,i){ tone(f,i*0.06,0.35,"sine",0.06); }); },
  good: function(){ [523,659,784].forEach(function(f){ tone(f,0,0.9,"triangle",0.045); }); mallet(1047,0.12,0.07); },
  hmm: function(){ tone(392,0,0.35,"triangle",0.06,null,349); tone(330,0.22,0.5,"triangle",0.05,null,294); },
  badge: function(){ [523,659,784,1047].forEach(function(f,i){ mallet(f,i*0.09,0.1); }); [1568,2093,2637].forEach(function(f,i){ tone(f,0.4+i*0.07,0.4,"sine",0.04); }); },
  fanfare: function(){ [392,523,659,784,659,784,1047].forEach(function(f,i){ mallet(f,i*0.11,0.09); }); [523,659,784].forEach(function(f){ tone(f,0.77,1.1,"triangle",0.04); }); },
  page: function(){ mallet(1175,0,0.05); mallet(1568,0.05,0.04); }
};
/* gentle background loop: I-V-vi-IV, soft pads + marimba */
var musT=null, musStep=0, musOn=false;
var CH=[[261.6,329.6,392],[196,246.9,293.7],[220,261.6,329.6],[174.6,220,261.6]];
var MEL=[[784,0,659,0,587,659,0,523],[587,0,494,0,587,0,392,0],[523,0,659,0,784,0,659,0],[698,0,659,0,587,0,523,0]];
function musTick(){
  if(!AC||!musOn) return; var bar=Math.floor(musStep/8)%4, b=musStep%8, beat=0.33;
  if(b===0){ CH[bar].forEach(function(f){ tone(f,0,beat*8,"triangle",0.05,MUS); }); tone(CH[bar][0]/2,0,beat*3,"sine",0.12,MUS); }
  if(b===4) tone(CH[bar][0]/2,0,beat*3,"sine",0.09,MUS);
  var n=MEL[bar][b]; if(n && (Math.floor(musStep/32)%2===0 || b%2===0)) mallet(n,0,0.07,MUS);
  musStep++; musT=setTimeout(musTick, beat*1000);
}
function musicLevel(){ if(!AC) return; var v = !S.music ? 0 : (V.busy ? 0.18 : 0.55);
  MUS.gain.cancelScheduledValues(AC.currentTime); MUS.gain.setTargetAtTime(v, AC.currentTime, 0.25); }
function startMusic(){ if(!S.music||musOn||!ac()) return; musOn=true; musTick(); musicLevel(); }
function stopMusic(){ musOn=false; clearTimeout(musT); if(MUS&&AC) MUS.gain.setTargetAtTime(0,AC.currentTime,0.2); }

/* narration (recorded mp3, audio/<key>.mp3) */
var HAVE=(window.SD_AUD&&window.SD_AUD.have)||{};
/* Hagit's own recordings (audio/rec/<clip>.mp3), per character; a line uses them only when every clip of it exists */
var REC=window.SD_REC||{seq:{},have:{}};
function expand(it){
  var seq=REC.seq[it.k];
  if(seq&&seq.length&&seq.every(function(c){ return REC.have[c]; })) return seq.map(function(c){ return {src:"audio/rec/"+c+".mp3", el:it.el}; });
  return HAVE[it.k]?[{src:"audio/"+it.k+".mp3", el:it.el}]:[];
}
var V={a:null, q:[], busy:false, last:[], t:0};
function vClear(){ [].forEach.call(document.querySelectorAll(".reading"), function(e){ e.classList.remove("reading"); }); }
function vStop(){ clearTimeout(V.t); V.q=[]; if(V.a){ V.a.pause(); } V.busy=false; vClear(); musicLevel(); }
function vNext(){
  vClear(); if(!V.q.length||!S.voice){ V.busy=false; musicLevel(); return; }
  var it=V.q.shift();
  if(!V.a){ V.a=new Audio(); V.a.addEventListener("ended", function(){ V.t=setTimeout(vNext, 350); }); V.a.addEventListener("error", function(){ V.t=setTimeout(vNext, 30); }); }
  V.a.src=it.src; if(it.el) it.el.classList.add("reading");
  V.busy=true; musicLevel(); var p=V.a.play(); if(p&&p.catch) p.catch(function(){ V.busy=false; vClear(); musicLevel(); });
}
/* say([key | [key, element]], ...) */
function say(list, delay){ vStop(); V.last=list; if(!S.voice) return;
  V.q=[].concat.apply([], list.map(function(x){ return expand(typeof x==="string"?{k:x}:{k:x[0],el:x[1]}); })); V.t=setTimeout(vNext, delay==null?450:delay); }
function setIcons(){
  $("muteBtn").textContent = S.muted?"🔇":"🔊"; $("muteBtn").setAttribute("aria-label", S.muted?"הפעלת צלילים":"השתקת צלילים"); $("muteBtn").setAttribute("aria-pressed", S.muted?"true":"false");
  $("musicBtn").classList.toggle("off", !S.music); $("musicBtn").setAttribute("aria-label", S.music?"כיבוי מוזיקה":"הפעלת מוזיקה"); $("musicBtn").setAttribute("aria-pressed", S.music?"false":"true");
  $("voiceBtn").classList.toggle("off", !S.voice); $("voiceBtn").setAttribute("aria-label", S.voice?"כיבוי הקראה":"הפעלת הקראה"); $("voiceBtn").setAttribute("aria-pressed", S.voice?"false":"true");
}
function store(k,v){ try{ localStorage.setItem(k, v?"1":"0"); }catch(e){} }
$("muteBtn").addEventListener("click", function(){ S.muted=!S.muted; try{ localStorage.setItem("sd-muted", S.muted?"1":"0"); }catch(e){} setIcons(); if(!S.muted) SND.tap(); });
$("musicBtn").addEventListener("click", function(){ S.music=!S.music; store("sd-music", S.music); setIcons(); if(S.music) startMusic(); else stopMusic(); });
$("voiceBtn").addEventListener("click", function(){ S.voice=!S.voice; store("sd-voice", S.voice); setIcons(); if(S.voice){ var l=V.last; say(l,100); } else vStop(); });
setIcons();

/* ---------- confetti ---------- */
var CV=$("confetti"), CX=CV.getContext("2d"), parts=[], raf=0;
function sizeCv(){ var d=window.devicePixelRatio||1; CV.width=innerWidth*d; CV.height=innerHeight*d; CX.setTransform(d,0,0,d,0,0); }
sizeCv(); addEventListener("resize", sizeCv);
var COLS=["#f6c945","#df710f","#7cc8a4","#8fb8f0","#f48fb1","#b9a3e3"];
function confetti(n, stars){
  if (reduce) return; n=n||90;
  for (var k=0;k<n;k++) parts.push({x:innerWidth*(0.15+Math.random()*0.7), y:innerHeight*0.32, vx:(Math.random()-0.5)*9, vy:-Math.random()*9-3, r:4+Math.random()*5, c:COLS[k%COLS.length], a:Math.random()*6, va:(Math.random()-0.5)*0.3, star:stars&&k%3===0, life:0});
  if(!raf) raf=requestAnimationFrame(step);
}
function step(){
  CX.clearRect(0,0,innerWidth,innerHeight);
  parts=parts.filter(function(p){ return p.life<170 && p.y<innerHeight+30; });
  parts.forEach(function(p){ p.life++; p.vy+=0.22; p.vx*=0.99; p.x+=p.vx; p.y+=p.vy; p.a+=p.va; CX.save(); CX.translate(p.x,p.y); CX.rotate(p.a); CX.fillStyle=p.c;
    if(p.star){ CX.font=(p.r*3.2)+"px sans-serif"; CX.fillText("★",-p.r,p.r); } else CX.fillRect(-p.r,-p.r/2,p.r*2,p.r); CX.restore(); });
  raf = parts.length ? requestAnimationFrame(step) : 0;
  if(!raf) CX.clearRect(0,0,innerWidth,innerHeight);
}

/* ---------- action bar + fit ---------- */
var BAR=$("actbar"), BIN=$("actbarIn"), PARK=$("park");
function setBar(ids){
  while(BIN.firstChild) PARK.appendChild(BIN.firstChild);
  ids.forEach(function(id){ var b=$(id); if(b) BIN.appendChild(b); });
  BAR.hidden = !BIN.children.length; BIN.className="actbar-in n"+BIN.children.length; queueFit();
}
var fr=0; function queueFit(){ if(fr) return; fr=requestAnimationFrame(function(){ fr=0; fit(); }); }
function fit(){
  var bh = BAR.hidden?0:Math.ceil(BAR.getBoundingClientRect().height);
  document.documentElement.style.setProperty("--barh", bh+"px");
  var scr=document.querySelector("#app > .screen:not([hidden])"); if(!scr) return;
  scr.style.zoom=""; scr.style.minHeight="";
  var top=document.querySelector(".topbar").getBoundingClientRect().height;
  var app=$("app"), cs=getComputedStyle(app);
  var avail = innerHeight - top - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - bh;
  var need = scr.getBoundingClientRect().height, z=1;
  if (need>avail){ z=Math.max(0.6, avail/need); scr.style.zoom=z.toFixed(3);
    for (var k=0;k<5;k++){ var h=scr.getBoundingClientRect().height; if(h<=avail+0.5||z<=0.6) break; z=Math.max(0.6,z*avail/h-0.004); scr.style.zoom=z.toFixed(3); } }
  var de=document.documentElement;
  for (var q=0;q<8 && de.scrollHeight>innerHeight && z>0.6;q++){ z=Math.max(0.6,z-0.02); scr.style.zoom=z.toFixed(3); }
  if (z>=0.999){ scr.style.zoom=""; scr.style.minHeight=Math.floor(innerWidth>=900 ? Math.min(avail-2, 640) : avail-2)+"px"; }
  window.__fit={id:scr.id, need:Math.round(need), avail:Math.round(avail), z:+z.toFixed(3)};
}
if (window.ResizeObserver){ var RO=new ResizeObserver(queueFit); SCREENS.forEach(function(s){ RO.observe($(s)); }); RO.observe(BAR); }
addEventListener("resize", queueFit); addEventListener("orientationchange", function(){ setTimeout(queueFit,250); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueFit);

function show(id, bar){
  vStop(); if (id!=="s-start") SND.whoosh();
  SCREENS.forEach(function(s){ var e=$(s); e.hidden = s!==id; });
  var e=$(id); e.classList.remove("enter"); void e.offsetWidth; e.classList.add("enter");
  document.body.setAttribute("data-screen", id);
  setBar(bar||[]); window.scrollTo(0,0); queueFit(); setTimeout(queueFit,60);
}
function addStar(n){ S.stars+=n; $("starCount").textContent=S.stars; var t=$("tbStars"); t.classList.remove("pop"); void t.offsetWidth; t.classList.add("pop"); SND.star(); }
function title(t){ $("tbTitle").textContent=t; }

/* quotes in the text become little speech bubbles */
function quoteHTML(t){ return esc(t).replace(/(&quot;|״)([^"״]+?)(&quot;|״)/g, '<q class="say">$2</q>'); }
function replayBtn(){ return ' <button type="button" class="replay" aria-label="להקשיב שוב">🔈</button>'; }
document.addEventListener("click", function(e){
  var b=e.target.closest && e.target.closest(".replay"); if(!b) return;
  var scr=b.closest(".screen").id, d=DL[S.i];
  if(!S.voice){ S.voice=true; store("sd-voice", true); setIcons(); }
  if(scr==="s-scene") say([["s_"+d.id, $("sceneText")]],50); else if(scr==="s-out"&&S.cur) say([["r_"+d.id+"_"+S.cur.k, $("outText")]],50);
});

/* drawn pictures (img/*.webp) win over the built-in SVG art */
var IMG=(window.SD_IMG&&window.SD_IMG.have)||{};
function pic(name, alt, cls){ return '<img class="'+(cls||"pic")+'" src="img/'+name+'.webp" alt="'+esc(alt||"")+'" decoding="async">'; }
function sceneArt(d, o, moods){
  if (o && IMG["out-"+d.id+"-"+o.k]) return pic("out-"+d.id+"-"+o.k, o.out);
  if (IMG["scene-"+d.id]) return pic("scene-"+d.id, d.title);
  return A.scene(d, moods);
}
function charArt(k, mood){ return IMG["char-"+k] ? pic("char-"+k, M.cast[k], "charpic") : A.charSVG(k, mood); }

/* ---------- screens ---------- */
function startScreen(){
  if (IMG.cover) $("startCast").innerHTML = pic("cover", "השועל, דובי, נוני, קיפי והמורה ינשופה בחצר בית הספר", "cover");
  else $("startCast").innerHTML = ["dubi","nuni","me","kipi","owl"].map(function(k,i){ return '<div class="sc sc'+i+'">'+A.charSVG(k, k==="me"?"happy":(i%2?"calm":"happy"))+'</div>'; }).join("");
  title("מה הייתי עושה?"); show("s-start", ["b-start"]);
}
function castScreen(){
  $("castGrid").innerHTML = ["me","dubi","nuni","kipi","owl"].map(function(k){ return '<div class="cast-item'+(k==="me"?" me":"")+'">'+charArt(k,"happy")+'<b>'+esc(M.cast[k])+'</b><span>'+esc(M.castDesc[k])+'</span></div>'; }).join("");
  show("s-cast", ["b-cast"]); say(["u_cast"]);
}
function worldOf(i){ return DL[i] ? DL[i].w : 3; }
function inWorld(w){ return DL.filter(function(d){ return d.w===w; }); }
function mapScreen(){
  var cw = worldOf(S.i);
  var html = M.worlds.map(function(w, wi){
    var ds=inWorld(wi), done=ds.filter(function(d){ return S.tried[d.id]; }).length;
    var st = wi<cw ? "done" : wi===cw ? "now" : "locked";
    var stars=""; for (var k=0;k<4;k++) stars+='<span class="'+(k<done?"on":"")+'">★</span>';
    return '<div class="world '+st+'"><div class="w-ico">'+worldIcon(wi)+'</div><div class="w-txt"><b>'+(wi+1)+'. '+esc(w.name)+'</b><span>'+esc(w.sub)+'</span><div class="w-stars">'+stars+'</div></div>'+(st==="done"?'<div class="w-check">✓</div>':st==="locked"?'<div class="w-lock">🔒</div>':'<div class="w-here">◀</div>')+'</div>';
  }).join("");
  $("worlds").innerHTML = html;
  if (cw>=3){ $("mapKicker").textContent="סיימנו את כל העולמות!"; $("mapTitle").textContent="12 מתוך 12 🎉"; $("b-map").textContent="לארגז הכלים ▶"; }
  else { $("mapKicker").textContent= cw===0?"המסע":"ממשיכים"; $("mapTitle").textContent= cw===0?"שלושה עולמות":"העולם הבא"; $("b-map").textContent="לעולם "+(cw+1)+": "+["בכיתה","בהפסקה","עם חברים"][cw]+" ▶"; }
  title("המפה"); show("s-map", ["b-map"]);
  if (cw<3) say([["u_w"+cw, document.querySelector(".world.now")]]);
}
function worldIcon(wi){
  if (IMG["world-"+(wi+1)]) return pic("world-"+(wi+1),"","wimg"); var ic=["🏫","⚽","📱"][wi]; return '<span>'+ic+'</span>';
}
function kick(d){ var ds=inWorld(d.w); return M.worlds[d.w].name+" · "+(ds.indexOf(d)+1)+" מתוך 4"; }
function sceneScreen(){
  var d=DL[S.i]; S.cur=null;
  $("sceneKicker").textContent = kick(d);
  $("sceneTitle").textContent = d.title;
  $("sceneArt").innerHTML = sceneArt(d);
  $("sceneText").innerHTML = quoteHTML(d.text) + replayBtn();
  title("דילמה "+(S.i+1)+" מתוך 12"); show("s-scene", ["b-scene"]);
  say([["s_"+d.id, $("sceneText")]], 650);
}
function chooseScreen(){
  var d=DL[S.i], tried=S.tried[d.id]||[];
  $("chooseKicker").textContent = d.title;
  $("chooseRecap").textContent = d.text;
  var box=$("options"); box.innerHTML="";
  shuffle(d.opts).forEach(function(o){
    var b=document.createElement("button"); b.type="button"; b.className="opt"+(tried.indexOf(o.k)>=0?" tried":"");
    b.setAttribute("data-k", o.k);
    b.innerHTML='<span class="o-t">'+esc(o.t)+'</span>'+(tried.indexOf(o.k)>=0?'<span class="o-tag">כבר ניסינו</span>':'');
    b.addEventListener("click", function(){ pick(o, b); });
    box.appendChild(b);
  });
  show("s-choose", []);
  say(["u_choose"].concat([].map.call(box.children, function(b){ return ["o_"+d.id+"_"+b.getAttribute("data-k"), b]; })), 500);
}
var picking=false;
function pick(o, btn){
  if (picking) return; picking=true; vStop(); SND.choose();
  btn.classList.add("picked");
  setTimeout(function(){ picking=false; outcome(o); }, reduce?50:380);
}
function outcome(o){
  var d=DL[S.i]; var first = !S.tried[d.id];
  S.tried[d.id] = S.tried[d.id]||[]; var fresh = S.tried[d.id].indexOf(o.k)<0; if (fresh) S.tried[d.id].push(o.k);
  S.cur=o;
  var moods={}; d.roles.forEach(function(r,ri){ moods[r]=MOODS[o.m[ri]]; });
  $("outArt").innerHTML = sceneArt(d, o, moods);
  $("outText").innerHTML = quoteHTML(o.out) + replayBtn();
  $("meters").innerHTML = '<p class="m-head">מה כל אחד אולי מרגיש?</p>' + d.roles.map(function(r,ri){
    var v=o.m[ri];
    return '<div class="meter"><div class="m-who">'+(IMG['face-'+r+'-'+MOODS[v]]?pic('face-'+r+'-'+MOODS[v],'','head'):A.headSVG(r, MOODS[v]))+'<span>'+esc(M.castShort[r])+'</span></div><div class="m-track" role="img" aria-label="'+esc(M.castShort[r])+': '+(v+1)+' מתוך 5"><div class="m-fill lv'+v+'" style="--w:'+((v+1)*20)+'%"></div><span class="m-face" style="--p:'+(v*25)+'%">'+FACES[v]+'</span></div></div>';
  }).join("");
  $("outWhy").innerHTML = '<span class="why-ic">💡</span>'+esc(o.why);
  var skill = o.k==="skill"||o.k==="alt";
  var earn = skill && fresh && !(S.tried[d.id].filter(function(k){return k!==o.k&&(k==="skill"||k==="alt");}).length);
  $("b-out").textContent = earn ? "קיבלנו תג! ▶" : "ומה עוד אפשר? ▶";
  $("b-out").onclick = function(){ SND.tap(); if (earn) badgeScreen(d.skill); else reflectScreen(); };
  title("מה יכול לקרות אחר כך?"); show("s-out", ["b-out"]);
  setTimeout(function(){ if (skill) SND.good(); else SND.hmm(); }, 250);
  var art=$("outArt"); art.classList.remove("react"); void art.offsetWidth; art.classList.add("react");
  say([["r_"+d.id+"_"+o.k, $("outText")]], 1100);
  if (first) addStar(1); else if (fresh) addStar(1);
  setTimeout(function(){ [].forEach.call(document.querySelectorAll("#meters .meter"), function(m,ix){ setTimeout(function(){ m.classList.add("go"); }, 120*ix); }); }, 80);
}
function badgeScreen(key){
  var b=M.badges[key]; S.badges[key]=(S.badges[key]||0)+1;
  $("badgeBig").innerHTML = '<div class="medal"><span>'+BI(key)+'</span></div>'+(S.badges[key]>1?'<div class="lvl">פעם '+S.badges[key]+'</div>':'');
  $("badgeName").textContent = "תג "+b.name;
  $("badgeTip").textContent = b.tip;
  title("תג חדש!"); show("s-badge", ["b-badge"]); say(["b_"+key], 900);
  SND.badge(); confetti(110, true);
}
function reflectScreen(){
  var d=DL[S.i], tried=S.tried[d.id]||[];
  $("thinkArt").innerHTML = IMG["think"] ? pic("think","","charpic") : charArt("owl","curious");
  $("ideaText").hidden=true; $("ideaText").textContent=d.idea; $("ideaBtn").hidden=false;
  var left = d.opts.length - tried.length;
  var last = S.i===DL.length-1, endWorld = !DL[S.i+1] || DL[S.i+1].w!==d.w;
  $("b-next").textContent = last ? "לסיום העולם ▶" : endWorld ? "לסיום העולם ▶" : "לדילמה הבאה ▶";
  title("רגע של שיחה");
  show("s-reflect", left>0 ? ["b-retry","b-next"] : ["b-next"]);
  say(["u_reflect"]);
}
$("ideaBtn").addEventListener("click", function(){ SND.tap(); $("ideaText").hidden=false; $("ideaBtn").hidden=true; queueFit(); say([["i_"+DL[S.i].id, $("ideaText")]], 200); });
function worldDone(w){
  var ds=inWorld(w);
  $("worldDoneArt").innerHTML = IMG["world-done"] ? pic("world-done","","wdpic") : ["dubi","me","nuni"].map(function(k){ return charArt(k,"happy"); }).join("");
  $("worldDoneTitle").textContent = "עולם "+M.worlds[w].name;
  var s=""; for (var k=0;k<4;k++) s+='<span style="--d:'+(k*0.15)+'s">★</span>'; $("worldStars").innerHTML=s;
  var got=ds.filter(function(d){ var t=S.tried[d.id]||[]; return t.indexOf("skill")>=0||t.indexOf("alt")>=0; }).length;
  $("worldDoneSub").textContent = got ? ("בעולם הזה אספנו "+(got===1?"תג אחד":got+" תגים")+" לארגז הכלים.") : "חשבנו יחד על 4 מצבים. זה כבר המון!";
  $("b-world").textContent = w===2 ? "לארגז הכלים ▶" : "למפה ▶";
  title("כל הכבוד!"); show("s-world", ["b-world"]); SND.fanfare(); confetti(140, true); say(["u_wd"+w], 1500);
}
function toolsScreen(){
  $("tools").innerHTML = M.badgeOrder.map(function(k){
    var b=M.badges[k], n=S.badges[k]||0;
    return '<div class="tool'+(n?" on":"")+'"><div class="t-ic">'+BI(k)+'</div><div class="t-tx"><b>'+esc(b.name)+(n?' <i>✓</i>':'')+'</b><span>'+esc(b.tip)+'</span></div></div>';
  }).join("");
  title("ארגז הכלים"); show("s-tools", ["b-tools"]); SND.star(); say(["u_tools"]);
}
function certScreen(){
  var keys=M.badgeOrder.filter(function(k){ return S.badges[k]; });
  $("certBadges").innerHTML = M.badgeOrder.map(function(k){ return '<span class="cb'+(S.badges[k]?" on":"")+'" title="'+esc(M.badges[k].name)+'">'+BI(k)+'</span>'; }).join("");
  var dt=new Date(); var ds=dt.getDate()+"."+(dt.getMonth()+1)+"."+dt.getFullYear();
  $("certMeta").textContent = "★ "+S.stars+" כוכבים · "+keys.length+" מתוך 6 תגים · "+ds;
  title("התעודה"); show("s-cert", ["b-print","b-again"]); SND.fanfare(); confetti(160, true); say(["u_cert"], 1500);
}

/* ---------- wiring ---------- */
$("b-start").onclick=function(){ ac(); SND.tap(); startMusic(); castScreen(); };
$("b-cast").onclick=function(){ SND.tap(); show("s-howto", ["b-howto"]); title("איך משחקים?"); say(["u_how"]); };
$("b-howto").onclick=function(){ SND.tap(); mapScreen(); };
$("b-map").onclick=function(){ SND.tap(); if (S.i>=DL.length) toolsScreen(); else sceneScreen(); };
$("b-scene").onclick=function(){ SND.tap(); chooseScreen(); };
$("b-badge").onclick=function(){ SND.tap(); reflectScreen(); };
$("b-retry").onclick=function(){ SND.tap(); chooseScreen(); };
$("b-next").onclick=function(){ SND.tap(); var d=DL[S.i]; S.i++; if (!DL[S.i] || DL[S.i].w!==d.w) worldDone(d.w); else sceneScreen(); };
$("b-world").onclick=function(){ SND.tap(); if (S.i>=DL.length) toolsScreen(); else mapScreen(); };
$("b-tools").onclick=function(){ SND.tap(); certScreen(); };
$("b-print").onclick=function(){ window.print(); };
$("b-again").onclick=function(){ SND.tap(); S.i=0; S.tried={}; S.badges={}; S.stars=0; $("starCount").textContent="0"; $("certName").value=""; startScreen(); };
$("certName").addEventListener("input", queueFit);
window.__S=S;
startScreen();
})();
