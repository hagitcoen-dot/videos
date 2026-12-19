{
const G=window.GAME,$=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const center=n=>{const r=n.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};};
const store={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(e){}}};

/* ---------- sound ---------- */
let actx=null,master=null,soundOn=store.get("rgroad_sound")!=="0",eng=null;
function ac(){if(!actx){try{actx=new(window.AudioContext||window.webkitAudioContext)();master=actx.createGain();master.gain.value=soundOn?.5:0;master.connect(actx.destination);}catch(e){actx=null;}}if(actx&&actx.state==="suspended")actx.resume();return actx;}
function note(f,t,d,type,v,f2){const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t0=a.currentTime+t;o.type=type||"sine";o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v||.15,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+d+.05);}
function noise(t,d,f1,f2,v){const a=ac();if(!a)return;const b=a.createBuffer(1,Math.floor(a.sampleRate*d),a.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain(),t0=a.currentTime+t;s.buffer=b;fl.type="bandpass";fl.Q.value=4;fl.frequency.setValueAtTime(f1,t0);fl.frequency.exponentialRampToValueAtTime(f2,t0+d);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);s.connect(fl);fl.connect(g);g.connect(master);s.start(t0);}
const SFX={
 tap:()=>note(880,0,.06,"triangle",.08),
 click:()=>{note(1200,0,.04,"square",.05);note(600,.03,.05,"square",.04);},
 ding:()=>{note(1319,0,.18,"triangle",.14);note(1976,.06,.25,"sine",.07);},
 right:()=>{[523,659,784].forEach((f,i)=>note(f,i*.08,.22,"triangle",.15));note(1568,.24,.35,"sine",.06);},
 soft:()=>{note(330,0,.18,"sine",.13,260);note(262,.12,.22,"sine",.1,220);},
 honk:()=>{[0,.22].forEach(t=>{note(392,t,.18,"square",.07);note(494,t,.18,"square",.06);});},
 brake:()=>noise(0,.55,2600,700,.22),
 whoosh:()=>noise(0,.35,500,2000,.15),
 lights:()=>{note(660,0,.12,"triangle",.12);note(880,.35,.12,"triangle",.12);note(1175,.7,.3,"triangle",.16);},
 fanfare:()=>{[[523,0],[659,.12],[784,.24],[1047,.36]].forEach(p=>{note(p[0],p[1],.3,"square",.05);note(p[0],p[1],.35,"triangle",.14);});[523,659,784,1047].forEach(f=>note(f,.55,1.1,"triangle",.08));}
};
function engine(sp){const a=actx;if(!a)return;if(!eng){const o=a.createOscillator(),o2=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();o.type="sawtooth";o2.type="square";f.type="lowpass";f.frequency.value=380;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(master);o.start();o2.start();eng={o,o2,g};}
 const t=a.currentTime;eng.o.frequency.setTargetAtTime(48+sp*9,t,.08);eng.o2.frequency.setTargetAtTime(24+sp*4.5,t,.08);eng.g.gain.setTargetAtTime(sp>.2?.05+sp*.006:0,t,.12);}
function setSound(on){soundOn=on;if(!on&&typeof hush==="function")hush();if(master)master.gain.value=on?.5:0;$("soundBtn").textContent=on?"🔊":"🔇";$("soundBtn").setAttribute("aria-pressed",String(on));store.set("rgroad_sound",on?"1":"0");}
if($("sayBtn"))$("sayBtn").onclick=()=>{ac();again();};
$("soundBtn").onclick=()=>{ac();setSound(!soundOn);if(soundOn)SFX.ding();};
setSound(soundOn);

/* ---------- voice: her recorded narration (audio/*.mp3, list in audio.js) ---------- */
const VO=window.VO||{have:[],alias:{},acts:{}},HAVE=new Set(VO.have);
let voLast=[],voTok=0,voSrc=null,voNoWA=false;const voBuf={};
const vk=k=>VO.alias[k]||k;
/* one reusable <audio> element: once a tap has played it, changing src keeps working (new elements started from onended get blocked).
   Web Audio is tried first; if fetch/decoding is refused (sandboxed frame), we fall back to the element. */
const voEl=new Audio();voEl.preload="auto";
function voUnlock(){if(voEl.dataset.ok)return;voEl.dataset.ok="1";voEl.src=vURL(VO.have[0]||"go");voEl.muted=true;const p=voEl.play();if(p)p.then(()=>{voEl.pause();voEl.muted=false;}).catch(()=>{voEl.muted=false;delete voEl.dataset.ok;});}
addEventListener("pointerdown",voUnlock,true);addEventListener("keydown",voUnlock,true);
const VOD=window.VOD||null;const vURL=k=>VOD&&VOD[k]?"data:audio/mpeg;base64,"+VOD[k]:"audio/"+k+".mp3";
function vBytes(k){if(VOD&&VOD[k]){const b=atob(VOD[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return Promise.resolve(u.buffer);}return fetch("audio/"+k+".mp3").then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();});}
function voLoad(k){const a=ac();if(!a||voNoWA)return Promise.reject();return voBuf[k]||(voBuf[k]=vBytes(k).then(b=>new Promise((res,rej)=>a.decodeAudioData(b,res,rej))).catch(e=>{delete voBuf[k];voNoWA=true;window.__voErr="wa:"+(e&&e.message||e);throw e;}));}
function hush(){voTok++;if(voSrc){try{voSrc.onended=null;voSrc.stop();}catch(e){}voSrc=null;}voEl.onended=voEl.onerror=null;try{if(!voEl.muted)voEl.pause();}catch(e){}}
function say(keys,done){hush();const tok=voTok;keys=keys.filter(Boolean).map(vk).filter(k=>HAVE.has(k));voLast=keys.slice();
 if(!soundOn||!keys.length){if(done)done();return;}
 const a=ac();if(!voNoWA)keys.forEach(k=>{voLoad(k).catch(()=>{});});
 let i=0;
 const viaEl=k=>{voEl.muted=false;voEl.onended=()=>setTimeout(next,160);voEl.onerror=()=>{window.__voErr="el-err:"+(voEl.error&&voEl.error.code);next();};voEl.src=vURL(k);const p=voEl.play();if(p)p.catch(e=>{window.__voErr="el-play:"+(e&&e.name);});};
 const next=()=>{if(tok!==voTok)return;const k=keys[i++];if(!k){voSrc=null;if(done)done();return;}
  if(a&&!voNoWA){voLoad(k).then(b=>{if(tok!==voTok)return;const src=a.createBufferSource();src.buffer=b;src.connect(a.destination);voSrc=src;src.onended=()=>{if(voSrc===src)voSrc=null;setTimeout(next,160);};src.start();}).catch(()=>{if(tok===voTok)viaEl(k);});}
  else viaEl(k);};
 next();}
function again(){if(voLast.length)say(voLast.slice());}
const actKey=l=>VO.acts[l];
const rKey=r=>G.ROUNDS.indexOf(r)+1;
document.addEventListener("pointerdown",()=>ac(),{passive:true});
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p);}catch(e){}};

/* ---------- fx ---------- */
const cv=$("fx"),cx=cv.getContext("2d");let parts=[],dpr=1,fxOn=false;
function size(){dpr=Math.min(devicePixelRatio||1,2);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;}
size();addEventListener("resize",size);
const COLS=["#ffc21a","#22b05a","#e5383f","#4aa3ff","#ff8a3d","#b06bff"];
function spawn(x,y,n,o){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=(o.speed||6)*(.4+Math.random());parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.up||2),life:o.life||60,max:o.life||60,sz:(o.size||8)*(.6+Math.random()*.8),c:COLS[i%COLS.length],r:Math.random()*6,vr:(Math.random()-.5)*.3,star:o.star&&Math.random()<.5,g:o.g??.18});}if(!fxOn){fxOn=true;requestAnimationFrame(fx);}}
function starPath(r){cx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;cx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}cx.closePath();}
function fx(){cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,innerWidth,innerHeight);parts=parts.filter(p=>p.life>0);for(const p of parts){p.life--;p.vy+=p.g;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;cx.save();cx.globalAlpha=Math.min(1,p.life/(p.max*.4));cx.translate(p.x,p.y);cx.rotate(p.r);cx.fillStyle=p.c;if(p.star){starPath(p.sz);cx.fill();}else cx.fillRect(-p.sz/2,-p.sz/4,p.sz,p.sz/2);cx.restore();}if(parts.length)requestAnimationFrame(fx);else{fxOn=false;cx.clearRect(0,0,innerWidth,innerHeight);}}
const sparks=(n,k)=>{const c=center(n);spawn(c.x,c.y,k||24,{speed:6,life:50,star:true});};
function confetti(big){const w=innerWidth;spawn(w*.2,innerHeight*.3,big?70:35,{speed:9,life:90,size:9,up:5,g:.15});spawn(w*.8,innerHeight*.3,big?70:35,{speed:9,life:90,size:9,up:5,g:.15});if(big)setTimeout(()=>spawn(w/2,innerHeight*.25,80,{speed:10,life:100,size:9,star:true,g:.12}),400);}
let stars=0;
function flyStar(from){const s=document.createElement("div");s.className="fly";s.textContent="⭐";const a=center(from),b=center($("starPill"));s.style.left=(a.x-17)+"px";s.style.top=(a.y-17)+"px";document.body.appendChild(s);requestAnimationFrame(()=>requestAnimationFrame(()=>{s.style.left=(b.x-17)+"px";s.style.top=(b.y-17)+"px";s.style.transform="scale(.6)";}));setTimeout(()=>{s.remove();stars++;$("stars").textContent=stars;const p=$("starPill");p.classList.remove("pop");void p.offsetWidth;p.classList.add("pop");SFX.ding();},780);}
function bigword(t,green,ms){const b=$("bigword");b.textContent=t;b.classList.toggle("g",!!green);b.classList.add("show");clearTimeout(bigword.t);bigword.t=setTimeout(()=>b.classList.remove("show"),ms||1100);}

/* ---------- art ---------- */
const svgURL=s=>'url("data:image/svg+xml,'+encodeURIComponent(s)+'")';
function carSVG(c){return `<svg viewBox="0 0 240 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<ellipse cx="122" cy="130" rx="104" ry="7" fill="rgba(0,0,0,.2)"/>
<path d="M16 100Q12 70 40 64L72 58Q90 22 122 22L158 22Q186 24 202 58L216 64Q232 70 230 100Z" fill="${c}"/>
<path d="M16 100Q12 70 40 64L72 58Q90 22 122 22L158 22Q186 24 202 58L216 64Q232 70 230 100Z" fill="url(#sh)"/>
<defs><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>
<path d="M82 58Q96 32 120 30L134 30L134 58Z" fill="#d3f0ff"/><path d="M142 30L158 30Q180 32 192 58L142 58Z" fill="#d3f0ff"/>
<path d="M90 54Q100 38 114 35" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".8"/>
<circle cx="113" cy="46" r="9" fill="#ffd9b8"/><path d="M104 44Q106 34 116 35Q123 37 122 44Q116 39 104 44Z" fill="#6b4a2e"/><circle cx="109" cy="46" r="1.6" fill="#2b2b2b"/><path d="M106 51Q110 54 113 51" stroke="#2b2b2b" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<rect x="138" y="62" width="16" height="5" rx="2.5" fill="rgba(0,0,0,.25)"/>
<circle cx="25" cy="78" r="8" fill="#fff8b0" stroke="rgba(0,0,0,.15)" stroke-width="2"/>
<rect x="219" y="72" width="10" height="12" rx="3" fill="#ff5a4a"/>
<rect x="14" y="92" width="218" height="12" rx="6" fill="rgba(0,0,0,.22)"/>
<g class="wheel"><circle cx="66" cy="104" r="22" fill="#262a35"/><circle cx="66" cy="104" r="11" fill="#dfe3ea"/><path d="M66 93V115M55 104H77" stroke="#8d95a5" stroke-width="4"/></g>
<g class="wheel"><circle cx="182" cy="104" r="22" fill="#262a35"/><circle cx="182" cy="104" r="11" fill="#dfe3ea"/><path d="M182 93V115M171 104H193" stroke="#8d95a5" stroke-width="4"/></g>
</svg>`;}
const CARS=["#2f7bff","#ffb800","#a35cff","#ff7a1a"];
function scenery(){
 $("clouds").style.backgroundImage=svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="760" height="120"><g fill="#fff" opacity=".95"><ellipse cx="90" cy="60" rx="56" ry="22"/><ellipse cx="120" cy="44" rx="34" ry="24"/><ellipse cx="70" cy="48" rx="26" ry="18"/><ellipse cx="470" cy="34" rx="44" ry="16"/><ellipse cx="495" cy="24" rx="24" ry="16"/><ellipse cx="640" cy="80" rx="36" ry="13"/></g></svg>`);
 $("hills").style.backgroundImage=svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="170" preserveAspectRatio="none"><path d="M0 120Q120 40 260 90T520 70T780 90T900 120V170H0Z" fill="#b6dc8e"/><path d="M0 150Q150 90 330 130T640 120T900 150V170H0Z" fill="#94c870"/><g fill="#e9e2cf"><rect x="210" y="76" width="14" height="10"/><rect x="230" y="72" width="12" height="14"/><rect x="560" y="64" width="16" height="12"/></g></svg>`);
 const house=(x,w,h,wall,roof,sh)=>{let s=`<rect x="${x}" y="${230-h}" width="${w}" height="${h}" fill="${wall}"/><rect x="${x}" y="${230-h}" width="${w}" height="${h}" fill="url(#hs)"/><path d="M${x-10} ${232-h}L${x+w/2} ${190-h}L${x+w+10} ${232-h}Z" fill="${roof}"/><path d="M${x-10} ${232-h}L${x+w+10} ${232-h}" stroke="rgba(0,0,0,.15)" stroke-width="4"/>`;
  const cols=Math.max(1,Math.floor(w/48)),rows=Math.max(1,Math.floor((h-50)/52));
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const wx=x+14+c*((w-28)/cols)+((w-28)/cols-26)/2,wy=230-h+18+r*52;s+=`<rect x="${wx-6}" y="${wy}" width="8" height="30" fill="${sh}"/><rect x="${wx+24}" y="${wy}" width="8" height="30" fill="${sh}"/><rect x="${wx+2}" y="${wy}" width="22" height="30" fill="#8cc9e8"/><path d="M${wx+2} ${wy+10}H${wx+24}M${wx+2} ${wy+20}H${wx+24}" stroke="${sh}" stroke-width="3"/>`;}
  s+=`<rect x="${x+w/2-11}" y="202" width="22" height="28" rx="3" fill="#8a5a3c"/>`;return s;};
 const cyp=x=>`<rect x="${x-3}" y="196" width="6" height="34" fill="#6b4a2e"/><ellipse cx="${x}" cy="160" rx="14" ry="50" fill="#3f7d45"/>`;
 const olive=x=>`<path d="M${x-4} 230L${x-2} 190L${x+3} 190L${x+5} 230Z" fill="#7a5a3c"/><ellipse cx="${x}" cy="176" rx="34" ry="24" fill="#8fa86e"/><ellipse cx="${x-16}" cy="186" rx="18" ry="13" fill="#9db67c"/><ellipse cx="${x+18}" cy="182" rx="16" ry="12" fill="#7f9a60"/>`;
 const palm=x=>`<path d="M${x} 230Q${x+6} 180 ${x-2} 130" stroke="#8a6a44" stroke-width="9" fill="none"/>${[[-40,-6],[-30,18],[0,-26],[30,16],[40,-4]].map(p=>`<path d="M${x-2} 130Q${x-2+p[0]*.6} ${126+p[1]-16} ${x-2+p[0]} ${130+p[1]+10}" stroke="#3f9a4a" stroke-width="10" fill="none" stroke-linecap="round"/>`).join("")}`;
 const fence=(x,w)=>`<g>${Array.from({length:Math.floor(w/16)},(_,i)=>`<rect x="${x+i*16}" y="208" width="10" height="22" rx="3" fill="${COLS[i%COLS.length]}"/>`).join("")}<rect x="${x}" y="214" width="${w}" height="4" fill="#fff"/></g>`;
 $("town").style.backgroundImage=svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="980" height="230"><defs><linearGradient id="hs" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></linearGradient></defs>
 ${house(40,130,150,"#fbf3e2","#d9573b","#3d8f6a")}${cyp(200)}${olive(270)}${house(330,170,110,"#f6efe6","#c94a35","#4a7fb8")}${palm(540)}${house(590,120,170,"#efe6d2","#d9573b","#3d8f6a")}${fence(730,150)}${olive(910)}</svg>`);
 $("road").style.backgroundImage=svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="150" preserveAspectRatio="none"><rect width="240" height="150" fill="#4b505e"/><rect width="240" height="26" fill="#e8dcc4"/><path d="M0 13H240M60 0V26M120 0V26M180 0V26" stroke="#d3c4a6" stroke-width="2"/><rect y="26" width="120" height="10" fill="#e5383f"/><rect x="120" y="26" width="120" height="10" fill="#fff"/><rect x="30" y="88" width="100" height="8" rx="4" fill="#fff" opacity=".9"/><rect y="36" width="240" height="5" fill="rgba(0,0,0,.15)"/></svg>`);
 for(const id of ["clouds","hills","town","road"])$(id).style.backgroundSize="auto 100%";
}
const tlHTML=st=>`<div class="box"><span class="lamp r${st==="r"?" on":""}"></span><span class="lamp y${st==="y"?" on":""}"></span><span class="lamp g${st==="g"?" on":""}"></span></div><div class="pole"></div>`;
function setTL(el,st){el.querySelectorAll(".lamp").forEach(l=>l.classList.toggle("on",l.classList.contains(st)));}
const homeSVG=`<svg viewBox="0 0 190 200" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="70" width="150" height="130" fill="#fffaf0"/><path d="M8 74L95 10L182 74Z" fill="#e05a3a"/><rect x="78" y="140" width="34" height="60" rx="4" fill="#3d8f6a"/><rect x="34" y="96" width="34" height="34" fill="#8cc9e8"/><rect x="122" y="96" width="34" height="34" fill="#8cc9e8"/><rect x="26" y="96" width="8" height="34" fill="#4a7fb8"/><rect x="68" y="96" width="8" height="34" fill="#4a7fb8"/><rect x="114" y="96" width="8" height="34" fill="#4a7fb8"/><rect x="156" y="96" width="8" height="34" fill="#4a7fb8"/><path d="M95 30V-20" stroke="#6b5a4a" stroke-width="4"/><path d="M97 -20L140 -8L97 4Z" fill="#22b05a"/><circle cx="95" cy="52" r="10" fill="#ffd23f"/></svg>`;

/* ---------- world ---------- */
const N_STOPS=6,FIRST=850,SEG=1250;
const stopX=i=>FIRST+i*SEG, HOME_X=()=>stopX(N_STOPS-1)+SEG;
let rounds=[],sortItems=[],stopI=0,dist=0,speed=0,holding=false,mode="menu",things=[],stickers=[],carColor=CARS[+(store.get("rgroad_car")||0)]||CARS[0],placed=[];
const car=$("car");
const SLOTS=[[22,60],[38,64],[54,64],[70,62],[86,64],[47,50]];
const stkHTML=(fresh)=>stickers.map((s,i)=>`<span class="stk${fresh&&i===stickers.length-1?" new":""}" style="left:${SLOTS[i%SLOTS.length][0]}%;top:${SLOTS[i%SLOTS.length][1]}%">${s}</span>`).join("");
function drawCar(){car.innerHTML=carSVG(carColor)+stkHTML(false);}
function buildWorld(){
 const box=$("things");box.innerHTML="";things=[];
 for(let i=0;i<N_STOPS;i++){const el=document.createElement("div");el.className="thing tl";el.innerHTML=tlHTML("g");box.appendChild(el);things.push({el,x:stopX(i)+46,kind:"tl",i});
  const from=i?stopX(i-1):0;for(let k=1;k<=3;k++){const s=document.createElement("div");s.className="thing star-o";s.textContent="⭐";box.appendChild(s);things.push({el:s,x:from+k*(stopX(i)-from-300)/3.2,kind:"star"});}}
 const h=document.createElement("div");h.className="thing home-goal";h.innerHTML=homeSVG;box.appendChild(h);things.push({el:h,x:HOME_X()+60,kind:"home"});
 for(let k=1;k<=3;k++){const s=document.createElement("div");s.className="thing star-o";s.textContent="⭐";box.appendChild(s);things.push({el:s,x:stopX(N_STOPS-1)+k*260,kind:"star"});}
}
function trip(){let h="";for(let i=0;i<N_STOPS;i++){h+=`<span class="d${i<stopI?" ok":i===stopI&&mode!=="menu"?" cur":""}">${i===N_STOPS-1?"🚦":""}</span><span class="ln${i<stopI?" ok":""}"></span>`;}$("trip").innerHTML=h+'<span class="hm">🏁</span>';}
function target(){return stopI<N_STOPS?stopX(stopI):HOME_X();}
let last=performance.now();
function loop(t){const dt=Math.min(3,(t-last)/16.7);last=t;
 if(mode==="drive"){const rem=target()-dist;
  if(rem<330){speed=Math.max(1.4,Math.min(Math.max(speed,2.2),rem*.045));}
  else if(auto||holding)speed=Math.min(10,speed+.3*dt);else{speed*=Math.pow(.965,dt);if(speed<.08)speed=0;}
  dist=Math.min(target(),dist+speed*dt);
  if(target()-dist<=.5){arrive();}
 }else{speed*=.9;if(speed<.05)speed=0;}
 engine(mode==="drive"?speed:0);
 car.classList.toggle("moving",speed>.3);car.classList.toggle("idle",speed<=.3);
 for(const id of ["clouds","hills","town","road"]){const f={clouds:.08,hills:.22,town:.55,road:1}[id];$(id).style.backgroundPositionX=(dist*f)+"px";}
 const front=car.offsetLeft+6;
 for(const th of things){const sx=front-(th.x-dist);th.el.style.left=sx+"px";th.el.style.display=sx<-260||sx>innerWidth+260?"none":"";
  if(th.kind==="star"&&!th.got&&th.x<=dist+10){th.got=true;th.el.style.display="none";flyStarFrom(sx);}
  if(th.kind==="tl"&&th.i===stopI&&!th.done&&mode==="drive"){const rem=th.x-46-dist;setTL(th.el,rem<260?"r":rem<520?"y":"g");}}
 requestAnimationFrame(loop);}
function flyStarFrom(sx){const road=parseInt(getComputedStyle($("stage")).getPropertyValue("--road"))||150;const s=document.createElement("div");s.style.cssText=`position:fixed;left:${sx}px;top:${innerHeight-road-10}px;width:2px;height:2px`;document.body.appendChild(s);flyStar(s);setTimeout(()=>s.remove(),50);}
requestAnimationFrame(loop);

/* pedal: one tap/click drives to the next light */
const pedal=$("pedal");let auto=false;
const goTap=e=>{if(mode!=="drive"||auto)return;if(e)e.preventDefault();auto=true;ac();pedal.classList.add("down");const h=pedal.querySelector(".hand");if(h)h.remove();SFX.honk();};
pedal.addEventListener("click",goTap);pedal.addEventListener("pointerdown",goTap);
addEventListener("keydown",e=>{if((e.code==="Space"||e.code==="Enter"||e.code==="ArrowLeft")&&mode==="drive"){goTap(e);}});
car.addEventListener("click",()=>{SFX.honk();car.classList.remove("honk");void car.offsetWidth;car.classList.add("honk");});
function drive(){mode="drive";auto=false;$("ov").hidden=true;pedal.hidden=false;pedal.classList.remove("down");trip();if(stopI===0)say(["pedal"]);}
function arrive(){mode="stop";holding=false;auto=false;pedal.classList.remove("down");pedal.hidden=true;speed=0;SFX.brake();buzz(40);
 if(stopI<N_STOPS){const th=things.find(t=>t.kind==="tl"&&t.i===stopI);setTL(th.el,"r");bigword("✋ עוצרים!");setTimeout(()=>openStop(stopI),1100);}
 else{say(["arrive"]);bigword("🏁 הגענו!",true,1600);SFX.fanfare();confetti(true);setTimeout(decorate,1700);}}

/* ---------- overlay helpers ---------- */
const panel=$("panel");
function show(h){hush();$("ov").hidden=false;panel.innerHTML=h;panel.scrollTop=0;panel.style.animation="none";void panel.offsetWidth;panel.style.animation="";}
const F=(k,g)=>G.FEEL[k][g==="g"?1:0];
const fimg=(k,g)=>"img/f_"+(k==="impatient"?"angry":k)+"_"+(g==="g"?"g":"b")+".webp";
const miniTL=st=>`<span class="mini-tl" id="mtl"><span class="lamp r${st==="r"?" on":""}"></span><span class="lamp y${st==="y"?" on":""}"></span><span class="lamp g${st==="g"?" on":""}"></span></span>`;
const dots=s=>`<div class="dots">${[0,1,2,3].map(i=>`<i class="${i<s?"ok":i===s?"on":""}"></i>`).join("")}</div>`;
const head=(q,st,s)=>dots(s)+`<div class="qh">${miniTL(st)}<h2>${q}</h2></div>`;
const mini=r=>`<div class="mini"><img src="img/${r.img}.webp" alt=""><b>${esc(r.title)}</b></div>`;
function choose(opts,onRight,onWrong){panel.querySelectorAll(".opt").forEach((b,i)=>b.addEventListener("click",()=>{if(panel.dataset.lock==="1"||b.classList.contains("no"))return;
 if(opts[i]){panel.dataset.lock="1";b.classList.add("yes");SFX.right();buzz([20,30,20]);sparks(b);flyStar(b);onRight(b);}
 else{b.classList.add("no","wob");SFX.soft();buzz(30);setTimeout(()=>b.classList.remove("wob"),500);wrongs++;onWrong(b);}}));panel.dataset.lock="0";}
function fb(title,line,soft,btn,cb){panel.querySelector(".fb")?.remove();panel.querySelector(".go")?.remove();
 panel.insertAdjacentHTML("beforeend",`<div class="fb${soft?" soft":""}"><b>${title}</b>${line?`<p>${line}</p>`:""}</div>`+(btn?`<button class="go pulse" id="nx" type="button">${btn}</button>`:""));
 if(btn)$("nx").onclick=()=>{SFX.tap();cb();};
 panel.querySelector(".fb").scrollIntoView({behavior:"smooth",block:"nearest"});}

/* ---------- a stop ---------- */
let wrongs=0;
function openStop(i){wrongs=0;if(i===N_STOPS-1)junction();else what(rounds[i],i);}
function what(r,i){show(head("✋ עוצרים! מה קרה?","r",0)+`<figure class="scene"><img src="img/${r.img}.webp" alt="${esc(r.title)}"></figure><div class="ttl">${esc(r.title)}</div><p class="story">${esc(r.story)}</p>${i===0?'<p class="adult">👩‍👧 מבוגר מקריא את הסיפור, הילד/ה בוחר/ת</p>':""}<button class="go pulse" id="nx" type="button">הבנתי ←</button>`);
 say(["stop","story"+rKey(r)]);
 $("nx").onclick=()=>{SFX.tap();feel(r,i);};}
let felt=null;
function feel(r,i){const keys=shuffle(r.fits).slice(0,i<2?2:3);felt=null;
 const who=r.g==="g"?"הילדה בסיפור אולי הרגישה":"הילד בסיפור אולי הרגיש";
 show(head(`💛 מה ${who}?`,"r",1)+mini(r)+`<p class="adult">כמה רגשות יכולים להתאים. בוחרים אחד</p><div class="opts${keys.length===3?" n3":""}" style="--n:${keys.length}">${keys.map(k=>`<button class="opt" type="button"><img src="${fimg(k,r.g)}" alt=""><span>${F(k,r.g)}</span></button>`).join("")}</div>`);
 say([r.g==="g"?"q_feel_g":"q_feel_b"].concat(keys.map(k=>"fw_"+k+"_"+(r.g==="g"?"g":"b"))));
 panel.querySelectorAll(".opt").forEach((b,i)=>b.addEventListener("click",()=>{if(felt)return;felt=keys[i];b.classList.add("yes");panel.querySelectorAll(".opt").forEach(x=>{if(x!==b)x.style.opacity=".6";});SFX.right();sparks(b);flyStar(b);
  const others=keys.filter(k=>k!==felt).map(k=>G.NOUN[k]).join(" או ");
  const ok=keys.filter(k=>k!==felt);say(["fits","feel_"+felt,"also_"+ok[0],ok[1]?"or_"+ok[1]:null,"allowed"]);
  fb("זה יכול להתאים 💛",`אפשר להרגיש ${G.NOUN[felt]}. אפשר להרגיש גם ${others}. כל הרגשות מותרים.`,0,"הבא ←",()=>thought(r));}));}
function thought(r){const ord=shuffle(["red","green"]);
 show(head("✋ איזו מחשבה עוזרת?","r",2)+mini(r)+`<div class="opts" style="--n:2">${ord.map(c=>`<button class="opt bub" type="button"><span class="tag">${c==="green"?"🟢 מחשבה ירוקה":"🔴 מחשבה אדומה"}</span>${esc(r[c])}</button>`).join("")}</div>`);
 say(["q_thought"].concat(ord.map(c=>c+rKey(r))));
 choose(ord.map(c=>c==="green"),b=>{panel.querySelectorAll(".bub").forEach(x=>{if(x!==b)x.classList.add("no");});say(["green_ok"]);greenLight(()=>fb("מחשבה ירוקה!","➡️ עכשיו בוחרים צעד",0,"הבא ←",()=>act(r)));},
  ()=>{say(["red_no"]);fb("זאת מחשבה אדומה","היא מגדילה את הרגש הקשה. ננסה את השנייה?",1);});}
function greenLight(done){const m=$("mtl"),L=m.querySelectorAll(".lamp");SFX.lights();
 setTimeout(()=>{L[0].classList.remove("on");L[1].classList.add("on");},350);
 setTimeout(()=>{L[1].classList.remove("on");L[2].classList.add("on");sparks(L[2],18);const th=things.find(t=>t.kind==="tl"&&t.i===stopI);setTL(th.el,"g");},700);
 setTimeout(done,900);}
function act(r){const ord=shuffle([r.good,r.bad]);
 show(head("➡️ מה כדאי לעשות?","g",3)+mini(r)+`<div class="opts" style="--n:2">${ord.map(a=>`<button class="opt wide" type="button"><img src="img/${a[0]}.webp" alt=""><span>${esc(a[1])}</span></button>`).join("")}</div>`);
 say(["q_act"].concat(ord.map(a=>actKey(a[1]))));
 choose(ord.map(a=>a===r.good),()=>{say(["act_ok","when_"+(felt||r.fits[0]),"tip"+rKey(r)]);fb("צעד שעוזר! 💚",`גם כשיש ${G.NOUN[felt||r.fits[0]]}, אפשר לבחור צעד שעוזר. ${esc(r.tip)}`,0,"הבא ←",()=>reward());},()=>{say(["act_no"]);fb("זה לא עוזר לנו","ננסה את השני?",1);});}
function reward(big){const st=big?"🏅":G.STICKERS[stopI%G.STICKERS.length];stickers.push(st);const n=Math.max(1,3-wrongs);
 show(`<div class="reward"><h2 class="ttl">${big?"עברת את הצומת הגדול!":"הרמזור ירוק!"}</h2><div class="st">${[0,1,2].map(i=>`<span style="animation-delay:${.2+i*.2}s;${i<n?"":"filter:grayscale(1);opacity:.3"}">⭐</span>`).join("")}</div>${carBox(true)}<p class="sub">קיבלת מדבקה ${st} והיא כבר על המכונית! 🎉</p><button class="go pulse" id="nx" type="button">🚗 נוסעים הלאה!</button></div>`);
 SFX.fanfare();confetti(true);setTimeout(()=>say([big?"j_done":"reward"]),700);setTimeout(()=>{SFX.ding();const ns=panel.querySelector(".stk.new");if(ns)sparks(ns,20);},900);drawCar();
 $("nx").onclick=()=>{SFX.honk();const th=things.find(t=>t.kind==="tl"&&t.i===stopI);th.done=true;setTL(th.el,"g");stopI++;say(["go"]);bigword("➡️ ירוק! נוסעים",true);speed=5;drive();};}

/* ---------- junction: sort thoughts ---------- */
function junction(){sortItems=[];let k=0;for(const r of shuffle(G.ROUNDS.filter(x=>!rounds.includes(x))).slice(0,4)){sortItems.push({r,c:k++%2?"green":"red"});}sortItems=shuffle(sortItems);sortStep(0);}
function sortStep(j){if(j>=sortItems.length){reward(true);return;}const it=sortItems[j];
 show(`<div class="dots">${sortItems.map((_,i)=>`<i class="${i<j?"ok":i===j?"on":""}"></i>`).join("")}</div><div class="qh">${miniTL("y")}<h2>🚦 הצומת הגדול: אדומה או ירוקה?</h2></div>${j===0?'<p class="adult">מחשבה אדומה מגדילה את הרגש הקשה. מחשבה ירוקה עוזרת לבחור צעד.</p>':""}
 <div class="sortq"><img src="img/${it.r.img}.webp" alt=""><div><b>${esc(it.r.title)}</b></div><div class="bub opt">${esc(it.r[it.c])}</div></div>
 <div class="bins"><button class="bin r" type="button" data-c="red"><span class="lamp r on">✋</span>מחשבה אדומה</button><button class="bin g" type="button" data-c="green"><span class="lamp g on">➡️</span>מחשבה ירוקה</button></div>`);
 say((j===0?["j_t","j_rule"]:["j_q"]).concat([it.c+rKey(it.r)]));
 let lock=false;panel.querySelectorAll(".bin").forEach(b=>b.onclick=()=>{if(lock)return;
  if(b.dataset.c===it.c){lock=true;SFX.right();sparks(b,30);flyStar(b);const q=panel.querySelector(".sortq .bub");q.classList.add(it.c==="green"?"yes":"no");q.style.transition="transform .45s,opacity .45s";const a=center(q),c=center(b);q.style.transform=`translate(${c.x-a.x}px,${c.y-a.y}px) scale(.2)`;q.style.opacity="0";setTimeout(()=>sortStep(j+1),700);}
  else{wrongs++;SFX.soft();b.classList.add("wob");setTimeout(()=>b.classList.remove("wob"),500);say([it.c==="green"?"j_no_g":"j_no_r"]);fb("נחשוב שוב",it.c==="green"?"המחשבה הזאת עוזרת לבחור צעד?":"המחשבה הזאת מגדילה את הרגש הקשה?",1);}});}

/* ---------- finish: decorate + certificate ---------- */
let sel=0;
function carBox(fresh){return `<div class="carbox" id="cb">${carSVG(carColor)}${stkHTML(fresh)}${placed.map(p=>`<span class="stk" style="left:${p.x}%;top:${p.y}%">${p.s}</span>`).join("")}</div>`;}
function decorate(){mode="end";sel=0;placed=[];const D=G.DECOR;
 const render=()=>{show(`<h2 class="title" style="font-size:clamp(28px,6vw,40px)">🎨 מקשטים עוד את המכונית!</h2><p class="sub">כל המדבקות שאספת כבר עליה. בוחרים קישוט ולוחצים על המכונית</p>${carBox()}<div class="deck">${D.map((s,i)=>`<button type="button" class="${i===sel?"sel":""}" data-i="${i}">${s}</button>`).join("")}</div><button class="go" id="nx" type="button">לתעודה 🏆</button>`);
  panel.querySelectorAll(".deck button").forEach(b=>b.onclick=()=>{SFX.tap();sel=+b.dataset.i;panel.querySelectorAll(".deck button").forEach(x=>x.classList.toggle("sel",x===b));});
  $("cb").onclick=e=>{if(placed.length>=14)return;const r=$("cb").getBoundingClientRect();const x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;if(y>80)return;placed.push({s:D[sel],x,y});SFX.ding();const sp=document.createElement("span");sp.className="stk";sp.style.left=x+"%";sp.style.top=y+"%";sp.textContent=D[sel];$("cb").appendChild(sp);sparks(sp,10);};
  $("nx").onclick=()=>{SFX.tap();cert();};};
 render();say(["decorate"]);}
function cert(){show(`<div class="cert"><div style="font-size:54px">🏆</div><h2>תעודת נהג/ת<br>הרמזור הירוק</h2><input class="name" id="kidName" maxlength="18" placeholder="השם שלי" aria-label="השם שלי" value="${esc(store.get("rgroad_name")||"")}">${carBox()}<p class="sub">⭐ ${stars} כוכבים</p>
 <div class="mission"><b>המשימה שלי השבוע 🚦</b>כשקורה משהו קשה:<br>✋ עוצרים · 🟢 מחפשים מחשבה ירוקה · ➡️ בוחרים צעד שעוזר</div></div><button class="go" id="again" type="button">🔄 נוסעים שוב</button>`);
 SFX.fanfare();confetti(true);setTimeout(()=>confetti(true),900);setTimeout(()=>say(["cert","mission"]),600);
 $("kidName").oninput=e=>store.set("rgroad_name",e.target.value);$("again").onclick=()=>{SFX.tap();start();};}


/* ---------- short animated intro "ירוק בלב / אדום בלב" ---------- */
const HEART=c=>`<svg class="heart ${c}" viewBox="0 0 100 90" aria-hidden="true"><path d="M50 86C20 64 2 46 2 26 2 12 13 2 27 2c10 0 18 6 23 14C55 8 63 2 73 2c14 0 25 10 25 24 0 20-18 38-48 60z"/></svg>`;
const MV_KEYS=[["m1"],["m2"],["m3"],["m4"],["m5"],["m6"],["m7"]];
const MOVIE=[
 {p:["f_happy_g"],h:"g",t:"לפעמים ירוק לנו בלב 💚"},
 {p:["r_climb_g","s201"],h:"g",t:"כי הצלחנו במשהו, או כי קרה לנו משהו נעים"},
 {p:["f_sad_b"],h:"r",t:"ולפעמים אדום לנו בלב"},
 {p:["s410","s221"],h:"r",t:"כי משהו לא הצליח, או כי אמרו לנו ״לא״"},
 {p:["s420"],h:"r",b:["r","היא צוחקת עליי..."],t:"ולפעמים אדום בלב כי הראש מספר לנו סיפור"},
 {p:["s420"],h:"g",b:["g","אולי היא צחקה ממשהו אחר?"],t:"אבל אולי יש סיפור אחר?"},
 {car:1,h:"g",t:"כל הרגשות מותרים 💛 בואו נגלה מתי המחשבה אדומה, ומה אפשר לעשות!"}
];
function movie(done){let k=0,tm=null;
 const frame=()=>{clearTimeout(tm);const m=MOVIE[k],lastF=k===MOVIE.length-1;
  show(`<div class="mv" id="mv">${m.car?`<div class="mvcar"><div class="tl mvtl">${tlHTML("r")}</div>${carSVG(carColor)}</div>`:`<div class="pics">${m.p.map((x,i)=>`<img src="img/${x}.webp" alt="" style="animation-delay:${i*.7}s">`).join("")}</div>`}
   ${HEART(m.h)}${m.b?`<div class="tb ${m.b[0]}">${esc(m.b[1])}</div>`:""}<div class="cap">${esc(m.t)}</div></div>
   <div class="dots" style="margin-top:10px">${MOVIE.map((_,i)=>`<i class="${i<k?"ok":i===k?"on":""}"></i>`).join("")}</div>
   ${lastF?`<button class="go pulse" id="nx" type="button">🚗 יאללה!</button><button class="skip" id="again" type="button">🎬 לצפות שוב</button>`:`<button class="skip" id="skip" type="button">דילוג ⏭</button>`}`);
  m.h==="g"?note(784,.1,.3,"triangle",.1):note(330,.1,.35,"sine",.1);
  if(lastF){setTimeout(()=>{const L=panel.querySelectorAll(".mvtl .lamp");if(!L.length)return;SFX.lights();setTimeout(()=>{L[0].classList.remove("on");L[1].classList.add("on");},350);setTimeout(()=>{L[1].classList.remove("on");L[2].classList.add("on");sparks(L[2],18);},700);},900);
   $("nx").onclick=()=>{SFX.tap();done();};$("again").onclick=()=>{k=0;frame();};}
  else{$("skip").onclick=e=>{e.stopPropagation();SFX.tap();done();};$("mv").onclick=()=>{k++;frame();};const adv=()=>{clearTimeout(tm);tm=setTimeout(()=>{if($("mv")){k++;frame();}},1300);};
   if(soundOn&&MV_KEYS[k].every(x=>HAVE.has(x))){tm=setTimeout(()=>{if($("mv")){k++;frame();}},12000);say(MV_KEYS[k],adv);}else tm=setTimeout(()=>{if($("mv")){k++;frame();}},4600);}
  if(lastF)say(MV_KEYS[k]);};
 frame();}
/* ---------- start ---------- */
function start(){mode="menu";stopI=0;dist=0;speed=0;stars=0;stickers=[];placed=[];drawCar();$("stars").textContent=0;pedal.hidden=true;
 rounds=shuffle(G.ROUNDS).slice(0,N_STOPS-1);buildWorld();trip();
 const ci=Math.max(0,CARS.indexOf(carColor));
 show(`<h1 class="title"><span class="r">מחשבה אדומה,</span><br><span class="g">מחשבה ירוקה</span></h1><p class="sub">🚦 נוסעים בכביש הרמזורים</p><p class="sub" style="font-weight:800">איזו מכונית שלי?</p>
 <div class="cars">${CARS.map((c,i)=>`<button type="button" class="${i===ci?"sel":""}" data-i="${i}" aria-label="מכונית ${i+1}">${carSVG(c)}</button>`).join("")}</div><button class="go pulse" id="nx" type="button">▶ מתחילים</button>`);
 panel.querySelectorAll(".cars button").forEach(b=>b.onclick=()=>{carColor=CARS[+b.dataset.i];store.set("rgroad_car",b.dataset.i);drawCar();SFX.honk();panel.querySelectorAll(".cars button").forEach(x=>x.classList.toggle("sel",x===b));});
 say(["title","pick_car"]);
 $("nx").onclick=()=>{SFX.whoosh();movie(intro);};}
function intro(){show(`<h2 class="title" style="font-size:clamp(28px,6vw,40px)">איך נוסעים?</h2>
 <div class="rule"><span class="lamp r on">✋</span><div>אדום: עוצרים<small>מה קרה? מה אפשר להרגיש? איזו מחשבה עוזרת?</small></div></div>
 <div class="rule"><span class="lamp g on">➡️</span><div>ירוק: בוחרים צעד<small>מחשבה ירוקה עוזרת לבחור צעד שעוזר</small></div></div>
 <p class="heart">💛 כל הרגשות מותרים!</p><button class="go pulse" id="nx" type="button">🚗 יאללה, נוסעים!</button><button class="skip" id="rew" type="button">🎬 לסרטון</button>`);
 say(["rules_t","rule_r","rule_g","rule_heart"]);
 $("nx").onclick=()=>{SFX.honk();drive();};$("rew").onclick=()=>{SFX.tap();movie(intro);};}
$("homeBtn").onclick=()=>{SFX.tap();start();};
scenery();drawCar();start();
window.__rg={jump(i){stopI=i;dist=stopX(i)-5;drive();},end(){stickers=["🐣","🦋","🌟","🐢","🍓","🏅"];decorate();}};
}
