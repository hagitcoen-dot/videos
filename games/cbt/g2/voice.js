const voice=new Audio()
let lastLine=['film1','film2','film3']
function narrate(...ids){
 voice.pause();voice.onended=null
 lastLine=ids.filter(Boolean)
 document.getElementById("repeatVoice").disabled=!lastLine.length
 let list=lastLine.slice()
 function next(){
 if(!list.length||FUN.isMuted())return
 let id=list.shift()
 if(!recordings[id])throw Error(id)
 voice.src='voice/'+recordings[id]+'.wav'
 voice.onended=next
 voice.play().catch(()=>{})
 }
 next()
}
function replay(){if(FUN.isMuted())document.getElementById('soundBtn').click();else narrate(...lastLine)}
document.getElementById('repeatVoice').onclick=replay
