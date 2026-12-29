/* vo.js: הקראה מוקלטת (רמת פרדי). say(["@key" או טקסט שמופיע במסך, ...], done)
   Web Audio קודם; אם נחסם, נגן <audio> אחד שחוזר על עצמו. VOD = הקלטות מוטמעות (רק בעותק של claude.ai). */
(function () {
  "use strict";
  var VO = window.VO || { have: [], alias: {}, txt: {} }, VOD = window.VOD || null;
  var HAVE = {}; VO.have.forEach(function (k) { HAVE[k] = 1; });
  var actx = null, buf = {}, noWA = false, src = null, tok = 0, last = [];
  var el = new Audio(); el.preload = "auto";
  function norm(t) { return String(t).replace(/<[^>]+>/g, " ").replace(/[^\u05d0-\u05ea0-9]/g, ""); }
  function key(x) {
    if (!x) return null; if(/^@summary_[0-7]$/.test(x))return "rec_"+x.slice(1); if(/^@rec_/.test(x))return x.slice(1);
    const own=RECORDED[x.startsWith('@')?x:norm(x)];
    if(own)return own;
    if(VOX.dragon && !["@right","@s1_no","@exact","@s2_close","@s2_small","@in","@out","@slower","@f_calm","@f_same","@f_dk","@s5_calm","@s5_same","@s3_hard","@s5_countok","@try","@well"].includes(x))return null;
    var k = x.charAt(0) === "@" ? x.slice(1) : VO.txt[norm(x)];
    if (k && VO.alias[k]) k = VO.alias[k];
    return k && HAVE[k] ? k : null;
  }
  function url(k) { if(k.startsWith("rec_"))return "recordings/"+k+".wav"; return VOD && VOD[k] ? "data:audio/mpeg;base64," + VOD[k] : "audio/" + k + ".mp3"; }
  function hush(){
    ++tok
    el.onended=el.onerror=null
    el.pause()
    VOX.again=()=>{}
    VOX.resumeScene=null
  }
  function muted(){return window.FUN && FUN.isMuted && FUN.isMuted()}
  function sequence(parts,render,finish,isScene){
    hush()
    const ticket=tok
    let finished=false,serial=0
    function start(){
      if(ticket!==tok)return
      let at=0
      function row(){
        if(ticket!==tok)return
        if(at===parts.length){
          if(!finished){finished=true;if(finish)finish()}
          return
        }
        const part=parts[at++]
        render(part,at-1)
        const keys=part.clips.flat(Infinity).map(key).filter(Boolean)
        let n=0
        function next(){
          if(ticket!==tok)return
          if(!VOX.on||muted()||n===keys.length){
            if(part.ms&&(!VOX.on||muted()||!keys.length)){
              const pending=++serial
              setTimeout(()=>{if(ticket===tok&&serial===pending)row()},part.ms)
            }else row()
            return
          }
          const id=++serial
          function end(){
            if(ticket!==tok||serial!==id)return
            ++serial
            next()
          }
          const clip=keys[n++]
          el.pause()
          el.onended=el.onerror=end
          el.src=url(clip==="rec_25_0"?"rec_tower_0515":clip);el.muted=false
          const p=el.play()
          if(p)p.catch(end)
        }
        next()
      }
      ++serial
      el.pause()
      row()
    }
    VOX.again=start
    if(isScene)VOX.resumeScene=start
    start()
  }
  function say(list,done){sequence([{clips:list||[]}],()=>{},done,false)}
  function scene(parts,render,finish){sequence(parts,render,finish,true)}
  const VOX=window.VOX={on:false,scene,say,hush,again:()=>{},has:x=>!!key(x)}
})();
