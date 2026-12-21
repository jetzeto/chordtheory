const harmonicShapes=[
['','Major',[0,4,7]],['m','Minor',[0,3,7]],['maj7','Major seventh',[0,4,7,11]],['7','Dominant seventh',[0,4,7,10]],['m7','Minor seventh',[0,3,7,10]],['6','Major sixth',[0,4,7,9]],['m6','Minor sixth',[0,3,7,9]],['6/9','Sixth / ninth',[0,2,4,7,9]],['maj9','Major ninth',[0,2,4,7,11]],['9','Dominant ninth',[0,2,4,7,10]],['m9','Minor ninth',[0,2,3,7,10]],['sus4','Suspended fourth',[0,5,7]],['sus2','Suspended second',[0,2,7]],['dim','Diminished',[0,3,6]],['aug','Augmented',[0,4,8]],['m7♭5','Half diminished',[0,3,6,10]],['dim7','Diminished seventh',[0,3,6,9]],['add9','Added ninth',[0,2,4,7]],['m(maj7)','Minor major seventh',[0,3,7,11]],['5','Perfect fifth',[0,7]]]
function identify(pitches){
let pc=[...new Set(pitches.map(n=>n%12))]
for(let r of pc)for(let [suffix,q,intervals] of harmonicShapes)if(intervals.length===pc.length&&intervals.every(x=>pc.includes((r+x)%12)))return [r,name(r)+suffix+(r==pc[0]?'':'/'+name(pc[0])),q]
return pc.length==1?[pc[0],name(pc[0]),'Single pitch']:[null,pc.length?pc.length+' notes':'—',pc.length?'Pitch collection':'Ready to play']
}
// A short-window spectrum provides immediate visual feedback. The separate Studio model handles offline transcription.
function spectrum(db,hz,gate,cents=0,top=4300){
let candidates=[],max=-Infinity
for(let i=4;i<db.length-1&&i*hz<top;i++){
if(db[i]<-85||db[i]<db[i-1]||db[i]<=db[i+1])continue
let a=db[i-1],b=db[i],c=db[i+1],offset=.5*(a-c)/(a+c-2*b)
let f=hz*(i+(offset||0)),m=69+12*Math.log2(f/440)-cents/100,n=Math.round(m)
if(n<21||n>96||Math.abs(m-n)>.43)continue
max=Math.max(max,b);candidates.push({n,b,f})
}
if(max< -42-gate*.28)return []
let accepted=[]
for(let p of candidates){
if(p.b<Math.max(-53-gate*.25,max-9-gate*.23))continue
let overtone=accepted.some(q=>{
let ratio=p.f/q.f,h=Math.round(ratio)
return h>=2&&h<=10&&Math.abs(ratio/h-1)<.022&&p.b<q.b-(h==2?6:3)
})
if(!overtone)accepted.push(p)
}
return accepted.sort((a,b)=>b.b-a.b).slice(0,8).map(p=>p.n).sort((a,b)=>a-b)
}
function trackTuning(db,hz) {
let peaks=[],loud=-90
for(let i=4;i<db.length-1&&i*hz<1400;i++){
let b=db[i],a=db[i-1],c=db[i+1]
if(b<-62||a>=b||c>b||i*hz<125)continue
let f=hz*(i+(.5*(a-c)/(a+c-2*b)||0))
peaks.push([b,2*Math.PI*12*Math.log2(f/440)]);loud=Math.max(loud,b)
}
let x=0,y=0,z=0
for(let [b,p] of peaks){let w=10**((b-loud)/15);x+=Math.cos(p)*w;y+=Math.sin(p)*w;z+=w}
return z&&Math.hypot(x,y)/z>.62?Math.atan2(y,x)*50/Math.PI:null
}
let liveSession=null
function closeLive(){if(liveSession)liveSession.dispose();liveSession=null}
const pitchLabel=n=>name(n)+String(Math.floor(n/12)-1)
function live(){
let deep,bins,tuning=0,tuned=false,studyRec,studyTimer,studyTarget,studyTick
let source=null,bus=null,analyser=null,fft=null,raf=0,serial=0,midiAccess=null,wake=null
let mode='idle',shown=[],held=new Map(),lastSeen=new Map(),attack=new Map(),history=[],open=new Map(),now=performance.now(),lastUpdate=0,historyEnd=now,recordAt=0,clip=[],clipOpen=new Map(),replayStart=0,sequence=[],demoAt=0,lastDemo=-1,rootAngle=0,dest=0,preview=true,manual=new Map(),rangeFrom=36,rangeTo=96,stationary=false
let drawPoints=[],targetPoints=[];let positions=fifths.map((v,i)=>[160+126*Math.sin(i*Math.PI/6),160-126*Math.cos(i*Math.PI/6)])
const demo=[[48,55,64,71],[45,52,60,67],[50,57,65,72],[43,50,59,65],[48,55,64,69,74]]
main.innerHTML=`<div id=desk>
<div class=toolbar><div class=rack><h1>Live piano</h1><span id=state>Preview</span><div class=signal aria-hidden=true>${'<i></i>'.repeat(15)}</div></div>
<div class=tools><select id=inputMode aria-label="Audio input"><option value=mic>Microphone</option>${navigator.mediaDevices?.getDisplayMedia?'<option value=tab>Tab audio</option>':''}<option value=midi>MIDI keyboard</option></select><button id=startLive class=primary>${icon(2)} Start listening</button><button id=demoLive>${icon(11)} Demo</button></div></div>
<section class=case><div class=readings><div class=harmony><div id=chord></div><div><span id=quality></span><small id=bass></small></div></div><div class=voices></div></div><div class=piano aria-label="Playable keyboard"></div></section>
<div class=lower><section class=case><div class=strip><span class=title>Circle of fifths</span><small><b style="color:#ff8190">●</b> Root &nbsp; <b style="color:#74e5b5">●</b> Tones</small></div>
<svg id=orb viewBox="0 0 320 320" text-anchor="middle"><circle cx="160" cy="160" r="126" fill="none" stroke="#3c3e49" stroke-width="1.4"/><circle cx="160" cy="160" r="89" stroke="#333540" fill="none" stroke-dasharray="2 5"/><g id=needle><path d="M160 160L132 37Q160 29 188 37Z" fill="#ff6b8015"/><circle cx="160" cy="70" r="4" fill="#ff8190"/></g>
<g id=web style="transition:opacity .18s"><polygon stroke="#67e5b096" fill="#67e5b018" stroke-width="2"/></g><circle cx="160" cy="160" r="52" fill="#171820" stroke="#393b44"/><text id=hubText x="160" y="160" fill="#fff" font-size="24" font-weight="650"></text><text id=hubSub x="160" y="179" fill="#b3b4c0" font-size="10" letter-spacing="1.5">CHORD</text>
${positions.map(([x,y],i)=>`<g role="button" aria-label="Play ${wheelKeys[i]} major" tabindex="0" class="bead" transform="translate(${x} ${y})"><circle r="21"/><text y="5">${wheelKeys[i]}</text></g>`).join('')}</svg></section>
<section class="case history"><div class=strip><span class=title>Note history</span><small id=range>Last 8 seconds</small></div><div class=scope><canvas id=trace aria-label="Scrolling note history"></canvas></div>
<div class=transport><div class=tools><button id=recLive>● Record</button><button id=listenBack disabled>▷ Replay</button><button id=toStudio disabled>Save to Studio</button></div><small id=clockLive>0:00</small></div></section></div>
<div class="case studytools"><button id=studyLive>Study clip</button><small id=studyInfo>Capture up to 20 seconds for slow playback and voicing analysis in Studio.</small><label><input type=checkbox id=tune checked> Follow tuning</label><small id=detune>0 cents</small></div><div class=foot><small id=explain role=status></small><label class=sensitivity>Sensitivity <input type=range min=0 max=100 value=48 id=gainLive></label></div></div>`
const state=$('#state'),explain=$('#explain'),startBtn=$('#startLive'),choice=$('#inputMode'),sensitivity=$('#gainLive'),rec=$('#recLive'),playback=$('#listenBack'),toStudio=$('#toStudio'),beads=[...document.querySelectorAll('.bead')],bars=[...document.querySelectorAll('.signal i')],canvas=$('#trace'),g=canvas.getContext('2d'),needle=$('#needle'),piano=$('.piano')
function hintInput(){explain.textContent=choice.value=='mic'?'Place your phone or laptop near the piano. Tap Start listening, then play. For a song, use a separate speaker.':choice.value=='tab'?'Choose the music tab and enable Share tab audio. Only audio is analyzed. Some players or browsers restrict capture.':'Connect a USB keyboard, then start listening. If MIDI is unavailable, choose Microphone.'}
hintInput()
function buildKeys(){
let size=piano.clientWidth,span=size<530?36:size<820?48:72
let lo=span==36?48:36
if(shown.length){let min=shown[0],max=shown.at(-1);lo=Math.max(12,Math.min(lo,Math.floor(min/12)*12));span=Math.min(96,Math.max(span,12*Math.ceil((max+1-lo)/12)))}
rangeFrom=lo;rangeTo=lo+span;let w=0,total=span/12*7+1,html=''
for(let n=lo;n<=rangeTo;n++){
let black=name(n).length>1
html+=`<button class="${black?'dark':''} ${shown.includes(n)?'played':''}" data-note="${n}" aria-label="${pitchLabel(n)}" style="${black?'width:'+65/total+'%;left:'+(w-.325)*100/total+'%':''}">${n%12==0?pitchLabel(n):''}</button>`
if(!black)w++
}
piano.innerHTML=html}
let ro=new ResizeObserver(()=>{buildKeys();fit()});ro.observe(piano);ro.observe(canvas)
function fit(){let d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(canvas.clientWidth*d);canvas.height=Math.round(canvas.clientHeight*d);g.setTransform(d,0,0,d,0,0);stationary=false}
function update(a,t){
a=[...new Set(a)].sort((a,b)=>a-b)
if(shown.join()==a.join()&&$('#chord').textContent)return
shown=a
for(let [n,h] of open)if(!a.includes(n)){h.end=t;open.delete(n)}
for(let n of a)if(!open.has(n)){let h={n,start:t,end:null};open.set(n,h);history.push(h)}
if(recordAt)track(a,t)
let [root,chord,q]=identify(a),pc=a.map(n=>n%12)
$('#chord').textContent=chord;$('#quality').textContent=q;$('#bass').textContent=a.length?'Bass · '+pitchLabel(a[0]):'No active notes'
$('.voices').innerHTML=a.map(n=>`<span>${pitchLabel(n)}<em>${root==null?"·":['1','♭2',chord.includes('9')?'9':'2','♭3','3','4','♭5','5','♭6','6','♭7','7'][(n-root+120)%12]}</em></span>`).join('')
if(a[0]<rangeFrom||a.at(-1)>rangeTo)buildKeys()
for(let k of piano.children)k.classList.toggle('played',a.includes(+k.dataset.note))
let dots=[]
beads.forEach((b,i)=>{let on=pc.includes(fifths[i]);b.classList.toggle('glowing',on);b.classList.toggle('root',root==fifths[i]);if(on)dots.push(positions[i])})
targetPoints=positions.map(([x,y])=>dots.length>1?dots.reduce((out,p)=>p[0]*x+p[1]*y-160*(p[0]+p[1])>out[0]*x+out[1]*y-160*(out[0]+out[1])?p:out):[160,160])
if(!drawPoints.length)drawPoints=targetPoints
$('#web').style.opacity=dots.length>1?1:0
$('#hubText').textContent=chord;$('#hubText').setAttribute('font-size',chord.length>5?'16':'24');$('#hubSub').textContent=a.length>1?'CHORD':'PITCH'
needle.style.opacity=root==null?'0':'1'
if(root!=null)dest+=((fifths.indexOf(root)*30-dest)%360+540)%360-180
}
function plot(t){
let width=canvas.clientWidth,height=canvas.clientHeight
history=history.filter(h=>!h.end||h.end>t-8000)
let lo=Math.min(36,...history.map(h=>h.n-2)),hi=Math.max(78,...history.map(h=>h.n+2)),dh=height/(hi-lo+1),x=time=>32+(time-t+8000)/8000*(width-48),y=n=>(hi-n+.5)*dh
g.clearRect(0,0,width,height);g.font='11px system-ui'
for(let n=lo;n<=hi;n++)if(n%12==0){g.fillStyle='#838594';g.fillText(pitchLabel(n),7,y(n)+4);g.fillStyle='#252631';g.fillRect(32,y(n),width-45,1)}
for(let i=0;i<16;i++){g.fillStyle=i%2?'#1a1b22':'#272831';g.fillRect(x(t-(t%500)-i*500),0,1,height)}
for(let h of history){let x1=Math.max(32,x(h.start)),x2=x(h.end??t);g.fillStyle=h.end?'#e95a70':'#ff8292';g.beginPath();g.roundRect(x1,y(h.n)-dh*.41,Math.max(2,x2-x1),Math.max(2,dh*.82),2);g.fill()}
g.fillStyle='#ff87999c';g.fillRect(width-16,0,1,height)
}
function track(notes,t){
for(let n of notes)if(!clipOpen.has(n)){let event=[Math.max(0,Math.round(t-recordAt)),n-60,100,.8];clip.push(event);clipOpen.set(n,event)}
for(let [n,e] of clipOpen)if(!notes.includes(n)){e[2]=Math.max(55,Math.round(t-recordAt-e[0]));clipOpen.delete(n)}
}
function endTake(){
if(!recordAt)return
track([],performance.now());recordAt=0;rec.textContent='● Record';rec.classList.remove('running')
playback.disabled=toStudio.disabled=!clip.length
if(clip.length)explain.textContent='Take ready. Replay it here or save it to the Studio piano roll. Saving replaces the previous Studio take.'
}
function clearBoard(){
history=[];open.clear();lastSeen.clear();attack.clear();held.clear();manual.clear();preview=false;stationary=false;historyEnd=performance.now();update([],historyEnd)
}
function statusLive(label){state.textContent=label;state.classList.toggle('running',mode!='idle')
startBtn.innerHTML=mode=='idle'?icon(2)+' Start listening':'■ Stop'
}
const study=$('#studyLive'),studyInfo=$('#studyInfo')
function exitStudy(){
clearTimeout(studyTimer);clearInterval(studyTick)
if(studyRec){studyRec.onstop=null;if(studyRec.state!='inactive')studyRec.stop();studyRec=null}
if(studyTarget){try{bus.disconnect(studyTarget)}catch{}studyTarget.stream.getTracks().forEach(t=>t.stop());studyTarget=null}
study.textContent="Study clip";study.classList.remove("taking");rec.disabled=false
}
study.onclick=async()=>{
if(studyRec){if(studyRec.state!='inactive')studyRec.stop();return}
if(recordAt){studyInfo.textContent="Finish the note recording first.";return}
if(mode=='midi'||(mode=='idle'&&choice.value=='midi')){studyInfo.textContent="For MIDI, use Record, then Save to Studio.";return}
if(!analyser)await startInput()
if(!analyser||!bus)return
try{
studyTarget=ctx.createMediaStreamDestination();bus.connect(studyTarget)
let chunks=[],r=studyRec=new MediaRecorder(studyTarget.stream),at=performance.now()
r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
r.onstop=()=>{if(studyRec!==r)return;let blob=new Blob(chunks,{type:r.mimeType});exitStudy();go(2);decodeClip(blob)}
r.start();study.textContent='Finish clip';study.classList.add('taking');rec.disabled=true
function updateClock(){studyInfo.textContent='Capturing audio locally · '+Math.floor((performance.now()-at)/1000)+' / 20 s. Finish to analyze and replace the Studio take.'}
updateClock();studyTick=setInterval(updateClock,500);studyTimer=setTimeout(()=>{if(r.state=='recording')r.stop()},20000)
}catch{exitStudy();studyInfo.textContent="Clip capture unavailable. Try Open audio in Studio."}
}
function release(){
if(studyRec)studyInfo.textContent="Clip canceled. Tap Finish clip before stopping input."
exitStudy()
deep?.disconnect();deep=null;tuned=false;tuning=0;$('#detune').textContent='0 cents'

serial++;endTake();mode='idle';source?.getTracks().forEach(t=>t.stop());source=null
bus?.disconnect();bus=null;analyser?.disconnect();analyser=null
if(midiAccess)for(let m of midiAccess.inputs.values())m.onmidimessage=null
midiAccess=null;wake?.release().catch(()=>{});wake=null
held.clear();attack.clear();lastSeen.clear();manual.clear()
if(!preview){historyEnd=performance.now();update([],historyEnd);stationary=false}
bars.forEach(b=>b.classList.remove('up'));statusLive('Stopped')
}
async function power(token){try{let w=await navigator.wakeLock?.request('screen');if(token!=serial)w?.release();else wake=w}catch{}}
function unlock(){ctx??=new AudioContext({latencyHint:'interactive'});ctx.resume()}
function setupAnalyser(){
analyser=ctx.createAnalyser();analyser.fftSize=ctx.sampleRate>64000?8192:4096;analyser.smoothingTimeConstant=.16;fft=new Float32Array(analyser.frequencyBinCount);bus.connect(analyser)
deep=ctx.createAnalyser();deep.fftSize=analyser.fftSize*4;deep.smoothingTimeConstant=0;bins=new Float32Array(deep.frequencyBinCount);bus.connect(deep)
}
async function startInput(){
release();clearBoard();unlock();let token=serial,kind=choice.value;mode='waiting';statusLive('Connecting');hintInput()
try{
if(kind=='midi'){
let access=await navigator.requestMIDIAccess();if(token!==serial)return
if(!access.inputs.size)throw Error('No device')
midiAccess=access
for(let input of access.inputs.values())input.onmidimessage=({data:[cmd,n,v]})=>{
if((cmd&240)==144&&v)held.set(n,v);else if([128,144].includes(cmd&240))held.delete(n);else if((cmd&240)==176&&[120,123].includes(n))held.clear()
update([...held.keys()],performance.now());level(held.size/4)}
}else{
let captured=kind=='mic'?await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,autoGainControl:false,noiseSuppression:false}}):await navigator.mediaDevices.getDisplayMedia({video:true,audio:true})
if(token!=serial){captured.getTracks().forEach(t=>t.stop());return}
source=captured
if(!source.getAudioTracks().length)throw Error('No audio')
for(let t of source.getVideoTracks())t.enabled=false
for(let t of source.getTracks())t.onended=()=>{if(token==serial)release()}
bus=ctx.createMediaStreamSource(new MediaStream(source.getAudioTracks()));setupAnalyser()
}
mode=kind;statusLive(kind=='midi'?'MIDI connected':kind=='tab'?'Tab audio':'Listening');power(token)
explain.textContent=kind=='midi'?'Play chords on your keyboard.':'Live estimates · Use one instrument for clearer results. Raise sensitivity for missed notes, lower it for extra notes.'
}catch(e){if(token!=serial)return;release();statusLive('Input unavailable');explain.textContent=kind=='mic'?'Allow microphone access in your browser and open Keytrail directly. You can also try Demo.':kind=='tab'?'Choose a browser tab with audio sharing enabled. If unavailable, try a separate speaker and the microphone.':'Connect a keyboard and try a MIDI-compatible browser, or choose Microphone.'}
}
function level(v){bars.forEach((b,i)=>b.classList.toggle('up',i<Math.min(15,Math.round(15*v))))}
function synth(ns){
let len=ctx.sampleRate*1.45,b=ctx.createBuffer(1,len,ctx.sampleRate),a=b.getChannelData(0)
for(let n of ns){let f=440*2**((n-69)/12)
for(let i=0;i<a.length;i++){let t=i/ctx.sampleRate,p=2*Math.PI*f*t;a[i]+=.12*Math.min(1,t*100)*Math.exp(-1.65*t)*Math.min(1,(1.45-t)*15)*(Math.sin(p)+.29*Math.sin(2*p)+.17*Math.sin(3*p)+.08*Math.sin(4*p))}}
let s=ctx.createBufferSource();s.buffer=b;s.connect(bus);s.start()
}
function startDemo(){release();clearBoard();unlock();mode='demo';statusLive('Demo audio');demoAt=performance.now();lastDemo=-1
bus=ctx.createGain();setupAnalyser();let output=ctx.createGain();bus.connect(output);output.connect(ctx.destination);bus.output=output
explain.textContent='Live audio test · Cmaj7, Am7, Dm7, G7, C6/9. The detector hears the synthesized chords. Press Stop to finish.'}
function sampleLive(){
let t=performance.now()
if(mode=='demo'){let i=Math.floor((t-demoAt)/1650);bus.output.gain.value=muted?0:.58;if(i>=0&&i!=lastDemo){synth(demo[i%demo.length]);lastDemo=i}}
if(analyser&&t-lastUpdate>=21){
lastUpdate=t;analyser.getFloatFrequencyData(fft)
deep.getFloatFrequencyData(bins)
let shift=trackTuning(bins,ctx.sampleRate/deep.fftSize)
if(!$('#tune').checked){tuning=0;tuned=false}
else if(shift!=null){
if(!tuned){tuning=shift;tuned=true}
else {let diff=shift-tuning;if(Math.abs(diff)<55)tuning+=diff*.13}
}
let display=(Math.round(tuning)>0?'+':'')+Math.round(tuning)+' cents'
if($('#detune').textContent!=display)$('#detune').textContent=display
let raw=spectrum(fft,ctx.sampleRate/analyser.fftSize,+sensitivity.value,tuning)
let bass=spectrum(bins,ctx.sampleRate/deep.fftSize,+sensitivity.value,tuning,650).filter(n=>n<=62)
if(bass.length)raw=raw.filter(n=>n>62||bass.includes(n)).concat(bass.filter(n=>!raw.includes(n)))
else raw=raw.filter(n=>n>32)
raw=[...new Set(raw)].sort((a,b)=>a-b).slice(0,10)
let max=-100;for(let i=2;i<Math.min(fft.length,500);i++)max=Math.max(max,fft[i]);level((max+65)/52)
for(let n of raw){let hits=(attack.get(n)||0)+1;attack.set(n,hits);if(hits>=2||lastSeen.has(n))lastSeen.set(n,t)}
for(let n of attack.keys())if(!raw.includes(n))attack.delete(n)
for(let [n,ts] of lastSeen)if(t-ts>100)lastSeen.delete(n)
update([...lastSeen.keys()],t)
}
if(mode=='replay'){
let a=[];for(let e of sequence){if(t-replayStart>=e[0]&&!e[4]){e[4]=1;sound(e[1],e[2]/1000)}if(e[4]&&t-replayStart<e[0]+e[2])a.push(e[1]+60)}
update(a,t);if(sequence.every(e=>e[4])&&!a.length)release()
}
if(mode=='touch'){
for(let [n,until] of manual)if(until<t)manual.delete(n)
update([...manual.keys()],t)
if(!manual.size&&!recordAt){historyEnd=t;mode='idle';statusLive('Ready');stationary=false}
}
if(recordAt){let s=Math.max(0,Math.floor((t-recordAt)/1000));$('#clockLive').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(s>=60)endTake()}
}
const poll=setInterval(sampleLive,32)
function tick(t){
raf=requestAnimationFrame(tick)
if(targetPoints.length&&drawPoints.some((a,i)=>Math.abs(a[0]-targetPoints[i][0])+Math.abs(a[1]-targetPoints[i][1])>.15)||!$('#web polygon').hasAttribute('points')){
drawPoints=drawPoints.map((a,i)=>a.map((v,k)=>v+.25*(targetPoints[i][k]-v)))
$('#web polygon').setAttribute('points',drawPoints.map(a=>a.join(',')).join(' '))
}
if(Math.abs(dest-rootAngle)>.01){rootAngle+=(dest-rootAngle)*.16;needle.setAttribute('transform','rotate('+rootAngle+' 160 160)')}
if(mode!='idle'||!stationary){plot(mode=='idle'?historyEnd:t);stationary=true}
}
function manualHit(ns){if(['mic','tab','midi','waiting'].includes(mode)){explain.textContent='Stop listening to try the on-screen keys.';return}if(mode!='touch'){release();clearBoard();mode='touch';statusLive('On screen')}
if(ns.length>1)manual.clear()
for(let n of ns){manual.set(n,performance.now()+(ns.length>1?1350:670));sound(n-60)}
update([...manual.keys()],performance.now())}
piano.onpointerdown=e=>{if(e.target.dataset.note)manualHit([+e.target.dataset.note])}
piano.onclick=e=>{if(!e.detail&&e.target.dataset.note)manualHit([+e.target.dataset.note])}
beads.forEach((b,i)=>{b.onclick=()=>manualHit([0,4,7].map(n=>n+fifths[i]+48));b.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();b.onclick()}}})
choice.onchange=()=>{release();hintInput()}
startBtn.onclick=()=>{if(mode=='idle')startInput();else{release();if(!clip.length)hintInput()}}
$('#demoLive').onclick=startDemo
rec.onclick=async()=>{if(recordAt)return endTake();if(mode=='idle'||mode=='replay')await startInput();if(['idle','waiting'].includes(mode))return
clip=[];recordAt=performance.now();track(shown,recordAt);playback.disabled=toStudio.disabled=true;rec.textContent='■ Finish';rec.classList.add('running');explain.textContent='Recording detected notes · up to one minute. Raw audio is never saved.'}
playback.onclick=()=>{release();clearBoard();unlock();sequence=clip.map(e=>[e[0]-clip[0][0],e[1],e[2],e[3],0]);replayStart=performance.now();mode='replay';statusLive('Replay')}
toStudio.onclick=()=>{data.take=clip;save();go(2);$('.roll').scrollIntoView({block:'center'})}
function hide(){if(document.hidden&&!['waiting','tab','idle'].includes(mode)){release();explain.textContent='Paused when the page was hidden. Start listening to resume.'}}
document.addEventListener('visibilitychange',hide)
liveSession={dispose(){release();clearInterval(poll);ro.disconnect();cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',hide)}}
buildKeys();fit()
demo.forEach((ns,i)=>ns.forEach((n,j)=>{let ts=now-7360+i*1590+j*52;history.push({n,start:ts,end:i==4?now:ts+1230-j*53})}))
update(demo[4],now);open.clear();history=history.filter(h=>h.end!==null);tick(now)
}
go(5)
