const bar=document.createElement('div')
bar.id='soundbar'
bar.innerHTML='<button id="readSwitch"></button><button id="repeatLine">↻ לשמוע שוב</button><button id="pauseLine">עצירה</button><button id="fxSwitch"></button><small role="status"></small>'
app.before(bar)
const readButton=bar.children[0],repeatButton=bar.children[1],stopButton=bar.children[2],fxButton=bar.children[3],statusText=bar.children[4]
function pref(name){try{return localStorage.getItem('fan.'+name)!=='off'}catch{return true}}
let reading=pref('voice'),sounds=pref('fx'),context,serial=0,active,queue=[],ready=false
const cache=new Map()
function controls(){
 for(const [btn,key,label,on] of [[readButton,'voice','קריינות',reading],[fxButton,'fx','אפקטים',sounds]]){
 btn.textContent=label+(on?' ✓':' כבוי'+(key==='voice'?'ה':'ים'))
 btn.setAttribute('aria-pressed',on)
 try{localStorage.setItem('fan.'+key,on?'on':'off')}catch{}
 }
 stopButton.disabled=!active
}
function unlock(){
 ready=true
 if(!context)context=new (window.AudioContext||window.webkitAudioContext)()
 if(context.state==='suspended')context.resume().catch(()=>{})
}
function silence(){
 serial++
 if(active){active.onended=null;try{active.stop()}catch{}active=null}
 document.querySelectorAll('.speaking').forEach(el=>el.classList.remove('speaking'))
 statusText.textContent=''
 controls()
}
function loadVoice(key){
 if(!cache.has(key))cache.set(key,fetch('voice/'+key+'.mp3').then(r=>{if(!r.ok)throw Error(key);return r.arrayBuffer()}).then(a=>context.decodeAudioData(a)).catch(()=>{cache.delete(key);return null}))
 return cache.get(key)
}
function speak(items,manual=false){
 silence();queue=items
 if(!ready||(!reading&&!manual)||!items.length)return
 const lock=serial
 async function play(j){
 if(j>=items.length||lock!==serial)return
 const [key,el]=items[j]
 let buffer=await loadVoice(key)
 if(lock!==serial)return
 if(!buffer){statusText.textContent='ההקראה לא נטענה. אפשר לנסות שוב.';return}
 let src=context.createBufferSource();active=src;src.buffer=buffer;src.connect(context.destination)
 if(el)el.classList.add('speaking')
 src.onended=()=>{if(lock!==serial)return;active=null;el?.classList.remove('speaking');controls();play(j+1)}
 src.start();controls()
 if(items[j+1])loadVoice(items[j+1][0])
 }
 play(0);stopButton.disabled=false
}
function sound(kind){
 if(!ready||!sounds)return
 const bursts={fan:[[0,.18,2100],[.055,.14,2800],[.11,.13,3500],[.17,.08,1100]],win:[[0,.085,1150],[.098,.12,1750]],again:[[0,.15,750]],turn:[[0,.15,2200],[.07,.1,1200]],tap:[[0,.065,1050]]}
 for(const [delay,len,f] of bursts[kind]){
 let n=Math.floor(context.sampleRate*len),b=context.createBuffer(1,n,context.sampleRate),a=b.getChannelData(0)
 for(let j=0;j<n;j++)a[j]=(Math.random()*2-1)*Math.min(1,j/110)*Math.pow(1-j/n,kind==='fan'?1:3)
 const s=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain()
 filter.type='bandpass';filter.frequency.value=f;filter.Q.value=kind==='fan'?.8:2;gain.gain.value=kind==='fan'?.16:.34
 s.buffer=b;s.connect(filter).connect(gain).connect(context.destination);s.start(context.currentTime+delay)
 }
}
const seq=(...ids)=>ids.map(x=>[x])
function describe(){
 const root='g'+m+'.'+i+'.',opts=current()[2],story=()=>current()[1].split('|').map((_,j)=>[root+'story.'+j,app.querySelectorAll('.stage p')[j]])
 const list=(selector,keys)=>keys.map((v,j)=>[v,app.querySelectorAll(selector)[j]])
 let lines=[],fx='tap'
 if(page==='home')lines=[...seq('ui.home'),...list('.grid button',['ui.first','ui.second'])]
 if(page==='map')lines=[...seq(m?'ui.introB':'ui.introA'),...list('.path button',games[m].map((_,j)=>'g'+m+'.'+j+'.title'))]
 if(page==='story'){fx='turn';lines=[...seq(root+'title'),...story(),...seq('ui.open')]}
 if(page==='case'){fx='fan';lines=[...seq(...(m?['ui.pickB',root+'goal']:['ui.pickA'])),...list('.wingbox button',opts.map((_,j)=>root+'pick.'+j))]}
 if(page==='idea')lines=seq(...(ideas[id()]?['ui.what']:['ui.try','ui.speak']))
 if(page==='predict')lines=seq(root+'pick.'+k,m?'ui.predictB':'ui.predictA')
 if(page==='result'){fx='turn';lines=seq(root+'out.'+k);if(m)lines.push(['ui.ask'],...list('.grid button',order.map(v=>'choice.'+v)))}
 if(page==='solved'){
 const type=opts[k][2]
 fx=type===3?'win':'again'
 lines=type===3?seq('meaning.3','ui.success',root+'pick.'+k):seq('meaning.'+type,type===2?'ui.compromise':'ui.retry',root+'hint')
 }
 if(page==='end')lines=seq('ui.end','ui.transfer')
 sound(fx);speak(lines)
 for(const d of app.querySelectorAll('details')){
 let text=d.querySelector('summary').textContent
 let rows=[...d.querySelectorAll('.line')]
 let extra=text.startsWith('מה קרה')?story():text.startsWith('ואם')?seq(root+'change'):text.startsWith('מה בדיוק')?rows.map((el,j)=>[root+'detail.'+j,el]):text.startsWith('מה מסמלות')?rows.map((el,j)=>['meaning.'+j,el]):text.startsWith('הסופים')?rows.map((el,j)=>[root+'out.'+seen[id()][j],el]):[]
 d.ontoggle=()=>{if(!d.isConnected)return;if(d.open){if(extra.length)speak(extra);else silence()}else if(queue===extra){silence();queue=lines}}
 }
}
document.addEventListener('click',unlock,true)
readButton.onclick=()=>{reading=!reading;controls();if(reading)speak(queue);else silence()}
repeatButton.onclick=()=>speak(queue,true)
stopButton.onclick=silence
fxButton.onclick=()=>{sounds=!sounds;controls();if(sounds)sound('tap')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
describe()
window.fanRead=describe;window.fanHint=()=>{sound('again');speak(seq('ui.hint'))}
