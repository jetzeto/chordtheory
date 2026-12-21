const inspector=`<section class="panel" id="inspect" hidden>
<div class="flex"><div class=tag>Voicing study · estimated</div><span id=stamp></span></div>
<div class="lessonBar"><button class=primary onclick="buildPractice()">Make a lesson</button><button onclick="buildPractice(true)">Practice this voicing</button></div><small id=partInfo></small><div id=voiceName></div><div id=description></div>
<div id=register></div>
<div class="flex"><small>Low to high · tap a note to hear it</small><button id=exclude>Mute notes</button></div>
<div id=tones></div>
<div id=tape><div id=lanes></div><div id=cursor></div><input type=range id=seek aria-label="Study position" min=0 step=10 value=0></div>
<div class=actions><button id=previous>‹ Previous</button><button id=nextNote>Next ›</button><button class=primary id=chordPlay>Hear voicing</button><button id=rollVoice>One by one</button></div>
<div id=sourceControls hidden><div class=actions><button id=srcPlay>Play original</button><select id=speed aria-label="Playback speed"><option value="1">1× speed</option><option value=".75">0.75×</option><option value=".5">0.5×</option></select><button id=markA>Set A</button><button id=markB>Set B</button><label><input type=checkbox id=repeat> Loop A–B</label></div><p id=loopLabel></p></div>
<small id=studyHelp>Octaves use C4 for middle C. Multiple instruments can appear in one voicing. A muted note only changes this preview.</small></section>`
let studyPlayer,studyPath,studyRAF,events=[],starts=[],cursorMs=0,durationMs=0,selectionA=0,selectionB=0,muting=false,skipped=new Set(),activeKeys=[],studyTimers=[],sourceMatches=false
function silenceStudy(){
cancelAnimationFrame(studyRAF);studyTimers.forEach(clearTimeout);studyTimers=[]
if(studyPlayer)studyPlayer.pause()
if($('#srcPlay'))$('#srcPlay').textContent='Play original'
}
function dismissStudy(){
silenceStudy();if(studyPath)URL.revokeObjectURL(studyPath);studyPlayer=studyPath=null;sourceMatches=false;if($("#partInfo"))$("#partInfo").textContent="";cursorMs=0;skipped.clear();muting=false
if($('#sourceControls'))$('#sourceControls').hidden=true
}
function attachPCM(pcm){
let wav=new ArrayBuffer(44+2*pcm.length),dv=new DataView(wav)
for(let [at,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])for(let j=0;j<s.length;j++)dv.setUint8(at+j,s.charCodeAt(j))
for(let [at,n] of [[4,wav.byteLength-8],[16,16],[24,22050],[28,44100],[40,pcm.length*2]])dv.setUint32(at,n,true)
for(let [at,n] of [[20,1],[22,1],[32,2],[34,16]])dv.setUint16(at,n,true)
for(let i=0;i<pcm.length;i++)dv.setInt16(44+2*i,Math.round(32767*Math.max(-1,Math.min(1,pcm[i]))),true)
studyPath=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));studyPlayer=new Audio(studyPath);studyPlayer.preservesPitch=true
sourceMatches=true;selectionA=0;selectionB=pcm.length/22.05;$('#sourceControls').hidden=false;$('#repeat').checked=false;loopInfo()
}
function loopInfo(){if($("#partInfo"))$("#partInfo").textContent="Lesson range · "+(selectionA/1000).toFixed(2)+"–"+(selectionB/1000).toFixed(2)+" s. Use Set A and Set B below to change it.";$('#loopLabel').textContent='A '+(selectionA/1000).toFixed(2)+'s   ·   B '+(selectionB/1000).toFixed(2)+'s'}
function playOriginal(){
if(!studyPlayer)return
if(!studyPlayer.paused){silenceStudy();return}
silenceStudy();original?.stop();seq.forEach(clearTimeout)
let player=studyPlayer,loop=$('#repeat').checked
player.currentTime=(loop?selectionA:cursorMs>=durationMs-60?0:cursorMs)/1000
player.playbackRate=+$('#speed').value;player.muted=muted
$('#srcPlay').textContent='Pause'
function stepSource(){
if(studyPlayer!==player)return
if($('#repeat').checked&&(player.currentTime*1000>=selectionB-12||player.ended)){player.currentTime=selectionA/1000;if(player.paused)player.play().catch(silenceStudy)}
inspectAt(player.currentTime*1000,false)
if(player.paused||player.ended){silenceStudy();return}
studyRAF=requestAnimationFrame(stepSource)}
player.play().then(stepSource).catch(()=>{silenceStudy();msg('Audio unavailable here. Use Hear source to compare.')})
}
function audition(split){
silenceStudy();original?.stop();seq.forEach(clearTimeout)
let notes=activeKeys.filter(n=>!skipped.has(n))
notes.forEach((n,i)=>studyTimers.push(setTimeout(()=>sound(n-60,split?.64:1.3),split?i*400:0)))
}
function inspectAt(ms,force=true){
cursorMs=Math.min(durationMs,Math.max(0,ms));$('#stamp').textContent=(cursorMs/1000).toFixed(2)+' s';$('#seek').value=cursorMs;$('#cursor').style.left=cursorMs/durationMs*100+'%'
let pitches=[...new Set(events.filter(([t,n,d])=>t<=cursorMs&&cursorMs<t+(d||280)).map(x=>x[1]+60))].sort((a,b)=>a-b)
if(!force&&pitches.join()==activeKeys.join())return
activeKeys=pitches
let kept=pitches.filter(n=>!skipped.has(n)),[root,label,quality]=identify(kept),bass=kept[0],top=kept.at(-1)
let order=root==null?[]:[...new Set(kept.map(n=>(n-root+12)%12))].sort((a,b)=>a-b)
let inv=order.indexOf((bass-root+12)%12)
$('#voiceName').textContent=kept.length?label+' · '+quality:'No active notes'
$('#description').textContent=kept.length?'Bass '+pitchLabel(bass)+(top!=bass?'   ·   Top '+pitchLabel(top)+'   ·   '+(top-bass)+' half steps':'')+([0,3,4].includes(order[1])&&(order.length==3||order.length==4)?'   ·   '+['Root position','1st inversion','2nd inversion','3rd inversion'][inv]:''):'Try Next or lower the strength filter.'
let bottom=Math.max(12,12*Math.floor(Math.min(48,pitches[0]??48)/12)),hi=12*Math.ceil((Math.max(71,pitches.at(-1)??71)+1)/12),white=(hi-bottom)/12*7,i=0,html=''
for(let n=bottom;n<hi;n++){
let b=name(n).length>1
html+='<i class="'+(b?'dk ':'')+(kept.includes(n)?n==bass?'lowest':'struck':'')+'" style="left:'+((i-(b?.32:0))*100/white)+'%;width:'+((b?.64:1)*100/white)+'%">'+(n%12?'':pitchLabel(n))+'</i>'
if(!b)i++
}
$('#register').innerHTML=html
$('#tones').innerHTML=pitches.map((n,i)=>`<button data-tone="${n}" class="${skipped.has(n)?'excluded':n==bass?'lowest':''}">${pitchLabel(n)}<small>${i?'+'+(n-pitches[i-1])+' st':'Low'}</small></button>`).join('')
$('#chordPlay').disabled=$('#rollVoice').disabled=!kept.length
}
function renderStudy(reset){
let panel=$('#inspect');if(!panel)return
panel.hidden=record||!take.length;if(panel.hidden)return
events=visibleTake().slice().sort((a,b)=>a[0]-b[0])
durationMs=sourceMatches?srcPCM.length/22.05:Math.max(500,...take.map(([t,n,d])=>t+(d||280)))
starts=[]
let groupKeys=new Set(),shortest=new Map()
for(let e of events){
 if(!starts.length||e[0]-starts.at(-1)>65||(e[5]==='midi'&&groupKeys.has(e[1]))){starts.push(e[0]);groupKeys.clear()}
 groupKeys.add(e[1])
 if(e[5]==="midi")shortest.set(e[0],Math.min(shortest.get(e[0])??140,e[2]))
}
let targets=starts.map((t,i)=>t+Math.min(70,((starts[i+1]??durationMs)-t)/2,(shortest.get(t)??140)/2))
let low=Math.min(0,...events.map(e=>e[1])),high=Math.max(12,...events.map(e=>e[1]))
$('#lanes').innerHTML=events.map(([t,n,d])=>`<i style="left:${100*t/durationMs}%;width:${100*(d||280)/durationMs}%;bottom:${5+88*(n-low)/(high-low)}%"></i>`).join('')
$('#seek').max=Math.ceil(durationMs)
if(reset){skipped.clear();cursorMs=targets[0]??0;muting=false}
$('#exclude').textContent=muting?'Done muting':'Mute notes'
$('#exclude').onclick=()=>{muting=!muting;$('#exclude').textContent=muting?'Done muting':'Mute notes'}
$('#tones').onclick=e=>{let b=e.target.closest('button');if(!b)return;let n=+b.dataset.tone
if(!muting){sound(n-60);return}
if(skipped.has(n))skipped.delete(n);else skipped.add(n);inspectAt(cursorMs)}
$('#seek').oninput=e=>{silenceStudy();inspectAt(+e.target.value)}
$('#previous').onclick=()=>{silenceStudy();inspectAt([...targets].reverse().find(t=>t<cursorMs)??targets[0]??0)}
$('#nextNote').onclick=()=>{silenceStudy();inspectAt(targets.find(t=>t>cursorMs)??targets[0]??0)}
$('#chordPlay').onclick=()=>audition(false);$('#rollVoice').onclick=()=>audition(true)
$('#srcPlay').onclick=playOriginal
$('#speed').onchange=e=>{if(studyPlayer)studyPlayer.playbackRate=+e.target.value}
$('#markA').onclick=()=>{selectionA=Math.min(cursorMs,durationMs-150);if(selectionB<selectionA+150)selectionB=durationMs;loopInfo()}
$('#markB').onclick=()=>{selectionB=Math.max(150,cursorMs);if(selectionA>selectionB-150)selectionA=0;loopInfo()}
inspectAt(cursorMs)
}
// Compare short, simultaneous windows in the source before suppressing a possible harmonic.
// Keep the model's full note list, including all suspected overtones, for manual review.
function markOvertones(list,pcm){
function strength(m,mid){
 let freq=440*2**((m-9)/12),len=Math.min(3800,pcm.length),start=Math.max(0,Math.min(pcm.length-len,Math.round(mid*22.05-len/2))),peak=0
 for(let cents of [-30,-15,0,15,30]){
 let w=2*Math.PI*freq*2**(cents/1200)/22050,k=2*Math.cos(w),p=0,q=0
 for(let i=0;i<len;i++){
 let v=pcm[start+i]*(1-Math.cos(2*Math.PI*i/len))+k*p-q
 q=p;p=v}
 peak=Math.max(peak,p*p+q*q-k*p*q)}
 return Math.sqrt(peak)
}
let active=[]
for(let x of list){
 let [t,n,d,v]=x
 active=active.filter(y=>t-y[0]<=85)
 let peers=active.filter(y=>[12,19,24,28,31].includes(n-y[1])&&y[3]>v&&y[2]>=Math.min(d*.55,130))
 if(peers.length){
 let mid=t+Math.min(d*.45,95),volume=strength(n,mid)
 for(let y of peers)if(volume<strength(y[1],mid)*(n-y[1]==12?.39:.26)){x[4]=1;break}
 }
 active.push(x)
}}
