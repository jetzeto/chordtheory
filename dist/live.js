const harmonicShapes=[
['','Major',[0,4,7]],['m','Minor',[0,3,7]],['maj7','Major seventh',[0,4,7,11]],['7','Dominant seventh',[0,4,7,10]],['m7','Minor seventh',[0,3,7,10]],['6','Major sixth',[0,4,7,9]],['m6','Minor sixth',[0,3,7,9]],['6/9','Sixth / ninth',[0,2,4,7,9]],['maj9','Major ninth',[0,2,4,7,11]],['9','Dominant ninth',[0,2,4,7,10]],['m9','Minor ninth',[0,2,3,7,10]],['9sus4','Suspended ninth',[0,2,5,10]],['sus4','Suspended fourth',[0,5,7]],['sus2','Suspended second',[0,2,7]],['dim','Diminished',[0,3,6]],['aug','Augmented',[0,4,8]],['m7♭5','Half diminished',[0,3,6,10]],['dim7','Diminished seventh',[0,3,6,9]],['add9','Added ninth',[0,2,4,7]],['m(maj7)','Minor major seventh',[0,3,7,11]],['5','Perfect fifth',[0,7]]]
// Index complete pitch-class sets once. Doubling a note does not change a chord.
harmonicShapes.push(
 ['m(add9)','Minor added ninth',[0,2,3,7]],['m6/9','Minor six with ninth',[0,2,3,7,9]],
 ['add11','Major with added fourth',[0,4,5,7]],['m(add11)','Minor with added fourth',[0,3,5,7]],
 ['7sus4','Dominant seventh, suspended fourth',[0,5,7,10]],['7sus2','Dominant seventh, suspended second',[0,2,7,10]],
 ['maj7sus4','Major seventh, suspended fourth',[0,5,7,11]],['9sus4','Suspended ninth',[0,2,5,7,10]],
 ['7♭5','Dominant seventh, flat fifth',[0,4,6,10]],['7♯5','Dominant seventh, sharp fifth',[0,4,8,10]],
 ['maj7♯5','Major seventh, sharp fifth',[0,4,8,11]],['maj7♭5','Major seventh, flat fifth',[0,4,6,11]],
 ['7♭9','Dominant seventh, flat ninth',[0,1,4,7,10]],['7♯9','Dominant seventh, sharp ninth',[0,3,4,7,10]],
 ['7♯11','Dominant seventh, sharp eleventh',[0,4,6,7,10]],['maj7♯11','Major seventh, sharp eleventh',[0,4,6,7,11]],
 ['7♭13','Dominant seventh, flat thirteenth',[0,4,7,8,10]],['7(add13)','Dominant seventh with thirteenth',[0,4,7,9,10]],
 ['m(maj9)','Minor triad with major seventh and ninth',[0,2,3,7,11]],
 ['11','Dominant eleventh',[0,2,4,5,7,10]],['m11','Minor eleventh',[0,2,3,5,7,10]],
 ['m7(add11)','Minor seventh with eleventh',[0,3,5,7,10]],
 ['maj9♯11','Major ninth, sharp eleventh',[0,2,4,6,7,11]],['9♯11','Dominant ninth, sharp eleventh',[0,2,4,6,7,10]],
 ['13','Dominant thirteenth',[0,2,4,7,9,10]],['maj13','Major thirteenth',[0,2,4,7,9,11]],['m13','Minor thirteenth',[0,2,3,7,9,10]],
 ['13','Dominant thirteenth',[0,2,4,5,7,9,10]],['m13','Minor thirteenth',[0,2,3,5,7,9,10]],
 ['7(no3)','Seventh shape without a third',[0,7,10]],['maj7(no3)','Major seventh without a third',[0,7,11]]
)
const shapeIndex=new Map()
function indexShape(s,q,ints,rank){
 for(let r=0;r<12;r++){
  let mask=ints.reduce((m,n)=>m|(1<<((n+r)%12)),0)
  if(!shapeIndex.has(mask))shapeIndex.set(mask,[])
  shapeIndex.get(mask).push({r,s,q,rank})
 }
}
for(let [s,q,ints] of harmonicShapes){
 if(ints.length<3)continue
 indexShape(s,q,ints,s.includes('no3')?2:0)
 if(ints.length>=4&&ints.includes(7)&&(ints.includes(4)||ints.includes(3))&&(ints.includes(10)||ints.includes(11)))
  indexShape(s+'(no5)',q+' · fifth omitted',ints.filter(n=>n!==7),1)
}
function intervalText(gap){
 let basic=['Unison','Minor second','Major second','Minor third','Major third','Perfect fourth','Tritone','Perfect fifth','Minor sixth','Major sixth','Minor seventh','Major seventh','Octave','Minor ninth','Major ninth','Minor tenth','Major tenth','Perfect eleventh','Octave + tritone','Perfect twelfth','Minor thirteenth','Major thirteenth','Minor fourteenth','Major fourteenth']
 if(gap<24)return basic[gap]
 let oct=Math.floor(gap/12)
 return oct+' octaves'+(gap%12?' + '+basic[gap%12].toLowerCase():'')
}
function identify(pitches){
 let distinct=[...new Set(pitches)].sort((a,b)=>a-b)
 let tones=[...new Set(distinct.map(n=>n%12))],bass=tones[0],gap=distinct.at(-1)-distinct[0]
 if(!tones.length)return [null,'—','Ready to play']
 if(tones.length===1)return [bass,name(bass),gap?intervalText(gap):'Single pitch']
 if(tones.length===2){
  let distance=distinct.length===2?gap:distinct.find(n=>n%12!==bass)-distinct[0]
  return [bass,name(bass)+'–'+name(tones[1]),intervalText(distance)+(distinct.length>2?' · octave doubling':''),{distance}]
 }
 let mask=tones.reduce((m,n)=>m|(1<<n),0)
 let matches=(shapeIndex.get(mask)||[]).slice().sort((a,b)=>a.rank-b.rank||tones.indexOf(a.r)-tones.indexOf(b.r))
 let upper=shapeIndex.get(mask^(1<<bass))?.find(x=>!x.rank&&['','m','maj7','7','m7','dim','aug'].includes(x.s))
 let slash=upper?name(upper.r)+upper.s+'/'+name(bass):null
 if(matches.length){
  let symbol=x=>name(x.r)+x.s+(x.r===bass?'':'/'+name(bass))
  let best=matches[0],alts=[best.s==='9sus4'?slash:null,...matches.slice(1).filter(x=>x.rank===best.rank).map(symbol)].filter(x=>x&&x!==symbol(best))
  return [best.r,symbol(best),best.q,{alternate:alts[0]}]
 }
 if(slash)return [null,slash,upper.q+' over '+name(bass)+' bass',{slash:true}]
 return [null,tones.map(name).join(' · '),'From bass · '+tones.slice(1).map(n=>(n-bass+12)%12).join(', ')+' half steps within the octave',{set:true}]
}
function liveReading(a){
 let [root,symbol,quality,info={}]=identify(a)
 if(symbol==='B9sus4'&&info.alternate==='A/B'){symbol='A/B';quality='A major over B · B9sus4 (no fifth)';info.alternate=null}
 if(symbol==='G♭7'||symbol==='G♭7/E'){symbol=symbol.replace('G♭','F♯');info.alternate=null}
 const preferSharp=root!=null&&([2,4,9,11].includes(root)||symbol.startsWith('F♯')||symbol==='A/B')
 function spellLive(n){
  let d=(n-root+12)%12
  if(!preferSharp||d===3&&!symbol.includes('♯9')||d===10&&root!==11||d===8&&!symbol.includes('♯5'))return pitchLabel(n)
  return 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[n%12]+(Math.floor(n/12)-1)
 }
 if(root!=null&&symbol.includes('/')&&!symbol.includes('6/9'))symbol=symbol.replace(/\/[A-G]♭?$/,()=>'/'+spellLive(a[0]).replace(/-?\d+$/,''))
 if(info.distance!=null)symbol=[a[0],a.find(n=>n%12!==root)].map(n=>spellLive(n).replace(/-?\d+$/,'')).join('–')
 let gaps=a.slice(1).map((n,i)=>n-a[i])
 let details=a.map(spellLive).join(' → ')+(gaps.length?' · Half steps between keys · '+gaps.join(' + ')+'.':'')
 if(info.distance!=null){
  quality+=' · '+info.distance+' half step'+(info.distance===1?'':'s')
  details+=' The pair can belong to several chords. Add another chord tone to narrow it down.'
  if(info.distance===7)details+=' As a power chord, this is '+name(root)+'5.'
 }else if(info.alternate){
  details+=' Another reading is '+info.alternate+'. The surrounding chords help decide.'
 }else if(info.set)details+=' No single chord label matched. Try releasing the pedal to isolate the shape.'
 return {root,symbol,quality,details,info,spellLive}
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
let mode='idle',shown=[],midiTake=new MidiTake(),lastSeen=new Map(),attack=new Map(),history=[],open=new Map(),now=performance.now(),lastUpdate=0,historyEnd=now,recordAt=0,clip=[],clipOpen=new Map(),replayStart=0,sequence=[],demoAt=0,lastDemo=-1,rootAngle=0,dest=0,preview=true,manual=new Map(),rangeFrom=36,rangeTo=96,stationary=false
let drawPoints=[],targetPoints=[];let positions=fifths.map((v,i)=>[160+126*Math.sin(i*Math.PI/6),160-126*Math.cos(i*Math.PI/6)])
const demo=[[48,55,64,71],[45,52,60,67],[50,57,65,72],[43,50,59,65],[48,55,64,69,74]]
main.innerHTML=`<div id=desk>
<div class=toolbar><div class=rack><h1>Live piano</h1><span id=state>Preview</span><div class=signal aria-hidden=true>${'<i></i>'.repeat(15)}</div></div>
<div class=tools><select id=inputMode aria-label="Audio input"><option value=mic>Microphone</option>${navigator.mediaDevices?.getDisplayMedia?'<option value=tab>Tab audio</option>':''}<option value=midi>MIDI keyboard</option></select><button id=startLive class=primary>${icon(2)} Start listening</button><button id=demoLive>${icon(11)} Demo</button></div></div>
<div class=tech><select id=engine aria-label="Detector"><option value=piano>Piano model</option><option value=general>General audio</option></select><select id=device hidden aria-label="Microphone device"></select><small id=meterText>Ready</small><button id=checkMic>Check mic</button><button id=retryMidi hidden>Reconnect MIDI</button>
<div id=cal hidden><strong id=calHead></strong><span id=calMsg role=status></span><div class=line><i id=calLine></i></div><div class=actions><button id=calNext class=primary hidden>Start chord test</button><button id=calClose>Close</button></div></div></div>
<section class=case><div class=readings><div class=harmony><div id=chord></div><div><span id=quality></span><small id=bass></small></div></div><div class=voices></div><details id=readMore hidden><summary>Notes and spacing</summary><p></p></details></div><div class=piano aria-label="Playable keyboard"></div></section>
<div class=lower><section class=case><div class=strip><span class=title>Circle of fifths</span><small><b style="color:#ff8190">●</b> Root &nbsp; <b style="color:#74e5b5">●</b> Tones</small></div>
<svg id=orb viewBox="0 0 320 320" text-anchor="middle"><circle cx="160" cy="160" r="126" fill="none" stroke="#3c3e49" stroke-width="1.4"/><circle cx="160" cy="160" r="89" stroke="#333540" fill="none" stroke-dasharray="2 5"/><g id=needle><path d="M160 160L132 37Q160 29 188 37Z" fill="#ff6b8015"/><circle cx="160" cy="70" r="4" fill="#ff8190"/></g>
<g id=web style="transition:opacity .18s"><polygon stroke="#67e5b096" fill="#67e5b018" stroke-width="2"/></g><circle cx="160" cy="160" r="52" fill="#171820" stroke="#393b44"/><text id=hubText x="160" y="160" fill="#fff" font-size="24" font-weight="650"></text><text id=hubSub x="160" y="179" fill="#b3b4c0" font-size="10" letter-spacing="1.5">CHORD</text>
${positions.map(([x,y],i)=>`<g role="button" aria-label="Play ${wheelKeys[i]} major" tabindex="0" class="bead" transform="translate(${x} ${y})"><circle r="21"/><text y="5">${wheelKeys[i]}</text></g>`).join('')}</svg></section>
<section class="case history"><div class=strip><span class=title>Note history</span><small id=range>Last 8 seconds</small></div><div class=scope><canvas id=trace aria-label="Scrolling note history"></canvas></div>
<div class=transport><div class=tools><button id=recLive>● Record</button><button id=listenBack disabled>▷ Replay</button><button id=toStudio disabled>Save to Studio</button></div><small id=clockLive>0:00</small></div></section></div>
<div class="case studytools"><button id=studyLive>Study clip</button><small id=studyInfo>Capture up to 20 seconds for slow playback and voicing analysis in Studio.</small><label><input type=checkbox id=tune checked> Follow tuning</label><small id=detune>0 cents</small></div><div class=foot><small id=explain role=status></small><label class=sensitivity>Sensitivity <input type=range min=0 max=100 value=48 id=gainLive></label></div><details><summary>About the detectors</summary><p>Piano model estimates notes from a solo piano. General audio uses spectral peaks for other instruments. Neither separates a full band. The level meter shows the digital input level, not loudness in the room. Check mic adjusts the noise threshold until this view is closed. No audio leaves your browser.</p><p>Training audio includes pitch-shifted and mixed <a href="https://archive.org/details/SalamanderGrandPianoV3">Salamander Grand Piano V3</a> samples by Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.</p></details></div>`
const state=$('#state'),explain=$('#explain'),startBtn=$('#startLive'),choice=$('#inputMode'),sensitivity=$('#gainLive'),rec=$('#recLive'),playback=$('#listenBack'),toStudio=$('#toStudio'),beads=[...document.querySelectorAll('.bead')],bars=[...document.querySelectorAll('.signal i')],canvas=$('#trace'),g=canvas.getContext('2d'),needle=$('#needle'),piano=$('.piano')
const engine=$('#engine'),meter=$('#meterText'),checkMic=$('#checkMic'),device=$('#device'),cal=$('#cal'),heading=$('#calHead'),guide=$('#calMsg'),progressBar=$('#calLine'),continueCal=$('#calNext')
let pianoNode,wide,wave,gateDb=-67,roomDb=null,phase='',startTime=0,quiet=[],trials=[],clipCount=0,peakHold=-110,meterAt=0,currentDevice='',lastScores=[]
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
function clearAudio(){
pianoNode?.disconnect();pianoNode=null
phase='';cal.hidden=true;meter.textContent='Ready';peakHold=-110
lastScores=[]
}
async function devices(){
let token=serial,track=source?.getAudioTracks()[0]
if(!track)return
let id=track.getSettings().deviceId||track.label
if(currentDevice!==id){roomDb=null;gateDb=-67;currentDevice=id}
navigator.mediaDevices.enumerateDevices().then(list=>{
if(serial!==token||!device.isConnected)return
let inputs=list.filter(e=>e.kind=='audioinput'&&e.deviceId)
if(!inputs.length)return
device.replaceChildren(...inputs.map((d,i)=>new Option(d.label||'Microphone '+(i+1),d.deviceId)))
if(inputs.some(d=>d.deviceId==id))device.value=id
device.hidden=false
}).catch(()=>{})
}
const retryMidi=$('#retryMidi')
let boundInputs=new Set(),midiNotes=0
function clearMidiNotes(){
 let t=performance.now()
 midiTake.message([176,120,0],t);update([],t);level(0)
}
function readMidi(ev){
 if(mode!=='midi'||document.hidden)return
 let t=ev.timeStamp||performance.now(),strike=midiTake.message(ev.data,t)
 if(strike!=null){
  midiNotes++
  meter.textContent=(ev.currentTarget?.name||'MIDI')+' · '+pitchLabel(strike)+' · '+(recordAt?clip.length:midiNotes)+((recordAt?clip.length:midiNotes)===1?' attack':' attacks')
  if(midiNotes===1){statusLive('Receiving MIDI');if(!recordAt)explain.textContent='MIDI notes are arriving.'}
 }
 update([...midiTake.ringing.keys()],t,strike==null?[]:[strike]);level(midiTake.ringing.size/4)
}
function refreshMidi(){
 if(mode!=='midi'||!midiAccess||document.hidden)return
 let inputs=midiInputs(midiAccess)
 let removed=false
 for(let port of boundInputs)if(!inputs.includes(port)){port.onmidimessage=null;boundInputs.delete(port);removed=true}
 if(removed){clearMidiNotes();midiNotes=0}
 for(let port of inputs)if(!boundInputs.has(port)||port.onmidimessage!==readMidi){
  boundInputs.add(port);port.onmidimessage=readMidi
 }
 if(!inputs.length){
  if(recordAt)endTake()
  statusLive('Waiting for MIDI')
  meter.textContent='No MIDI input found. Plug the piano back in. Listening will resume automatically.'
  explain.textContent='If the piano stays missing, check the USB connection and try Reconnect MIDI.'
 }else if(!midiNotes){
  statusLive('MIDI ready')
  meter.textContent=inputs.map(p=>p.name||'MIDI input').join(', ')+' · Play a key'
  if(!recordAt)explain.textContent='Waiting for the first note. If nothing changes when you play, try Reconnect MIDI.'
 }
}
retryMidi.onclick=()=>{if(!recordAt)startInput();else explain.textContent='Finish the recording before reconnecting.'}
function settings(){
retryMidi.hidden=choice.value!=='midi'
engine.hidden=choice.value==='midi'
checkMic.hidden=choice.value!='mic'
device.hidden=choice.value!='mic'||!device.options.length
engine.disabled=choice.value=='midi'
}
device.onchange=()=>{if(mode=='mic')startInput()}
engine.onchange=()=>{phase='';cal.hidden=true;lastScores=[];attack.clear();lastSeen.clear();if(analyser)update([],performance.now())}
function beginQuiet(){
cal.hidden=false;quiet=[];phase='quiet';startTime=performance.now();progressBar.style.width='0%';continueCal.hidden=true
heading.textContent='1 / 2 · Listen to the room'
guide.textContent='Stay quiet for three seconds. Let the keys ring out first.'
}
checkMic.onclick=async()=>{
if(studyRec||recordAt){explain.textContent='Finish the current recording before checking your mic.';return}
if(mode!='mic')await startInput()
if(mode=='mic'){engine.value='piano';engine.onchange();beginQuiet()}
}
$('#calClose').onclick=()=>{phase='';cal.hidden=true}
continueCal.onclick=()=>{
if(phase=='result'){beginQuiet();return}
phase='play';startTime=performance.now();trials=[];clipCount=0;continueCal.hidden=true
heading.textContent='2 / 2 · Play C4, E4 and G4 together'
guide.textContent='Hold the chord for two seconds. Use middle C and the two white keys a third apart above it.'
}
function measure(t,scores){
if(!pianoNode)return
pianoNode.getFloatTimeDomainData(wave)
let sum=0,peak=0,clips=0
for(let v of wave){sum+=v*v;peak=Math.max(peak,Math.abs(v));if(Math.abs(v)>.985)clips++}
let db=10*Math.log10(sum/wave.length+1e-12)
peakHold=Math.max(20*Math.log10(peak+1e-7),peakHold-1.8)
if(t-meterAt>185){
meterAt=t
meter.textContent=(peakHold>-1?'Near clipping':db<-66?'Very quiet':db<-43?'Quiet':'Signal')+' · '+Math.round(db)+' dBFS'+(mode=='mic'&&roomDb!=null?' · Room '+Math.round(roomDb)+' dBFS':'')
}
if(phase=='quiet'){
quiet.push(db);progressBar.style.width=clamp((t-startTime)/30,0,100)+'%'
if(t-startTime>3000){
roomDb=quiet.sort((a,b)=>a-b)[Math.floor(.7*quiet.length)]
gateDb=clamp(roomDb+3,-81,-43)
phase='waiting';heading.textContent='2 / 2 · Find middle C, E and G'
guide.textContent='Room level '+Math.round(roomDb)+' dBFS. '+(roomDb>-38?'The room is loud. Try moving closer to the piano. ':'')+'When ready, start the test and play C4, E4 and G4 together without the pedal.'
progressBar.style.width='0%';continueCal.hidden=false;continueCal.textContent='Start chord test'
}
}else if(phase=='play'){
progressBar.style.width=clamp((t-startTime)/55,0,100)+'%'
if(t-startTime>180){trials.push({db,scores});if(clips>=2)clipCount++}
if(t-startTime>5500){
let loud=trials.sort((a,b)=>b.db-a.db).slice(0,30)
let delta=Math.round((loud[Math.floor(loud.length/2)]?.db??-120)-roomDb)
let expected=[60,64,67],counts=new Map()
for(let row of loud)for(let [n,p] of row.scores)if(p>=.5)counts.set(n,(counts.get(n)||0)+1)
let found=[...counts.keys()].filter(n=>counts.get(n)>=loud.length*.35).sort((a,b)=>a-b)
let missed=expected.filter(n=>!found.includes(n)),extras=found.filter(n=>!expected.includes(n))
let advice=clipCount>1?'Possible clipping. Lower the piano volume or move the mic back.':delta<12?'The piano barely rises above room noise. Move closer or reduce background sound.':missed.length||extras.length?'Signal is clear enough to retry. Check the octave and try without pedal. If the same notes are wrong on both devices, the detector may be the limit.':'All three pitches matched. Try this same check on your other device.'
heading.textContent='Heard '+(found.length?found.map(pitchLabel).join(' · '):'no steady notes')
guide.textContent='Level above room '+delta+' dB. '+(missed.length?'Missing '+missed.map(pitchLabel).join(', ')+'. ':'')+(extras.length?'Extra '+extras.map(pitchLabel).join(', ')+'. ':'')+advice
continueCal.textContent='Run again';continueCal.hidden=false;phase='result'
}
}}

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
function update(a,t,strikes=[]){
for(let n of strikes)if(open.has(n)){open.get(n).end=t;open.delete(n)}

a=[...new Set(a)].sort((a,b)=>a-b)
if(!strikes.length&&shown.join()==a.join()&&$('#chord').textContent)return
shown=a
for(let [n,h] of open)if(!a.includes(n)){h.end=t;open.delete(n)}
for(let n of a)if(!open.has(n)){let h={n,start:t,end:null};open.set(n,h);history.push(h)}
if(recordAt&&!midiTake.out)track(a,t)
let {root,symbol:chord,quality:q,info,details,spellLive}=liveReading(a),pc=a.map(n=>n%12)
$('#readMore').hidden=a.length<2;$('#readMore p').textContent=details
$('#chord').classList.toggle('wideLabel',chord.length>7)
$('#chord').textContent=chord;$('#quality').textContent=q;$('#bass').textContent=a.length?'Bass · '+spellLive(a[0]):'No active notes'
$('.voices').innerHTML=a.map(n=>`<span>${spellLive(n)}<em>${root==null?(n===a[0]?'bass':'+'+(n-a[0])):info.distance!=null?(n===a[0]?'bass':'+'+(n-a[0])):n>a[0]&&(n-a[0])%12==0&&pc.every(x=>x==pc[0])?'8va':['1','♭2',chord.includes('9')?'9':'2','♭3','3','4','♭5','5','♭6','6','♭7','7'][(n-root+120)%12]}</em></span>`).join('')
if(a[0]<rangeFrom||a.at(-1)>rangeTo)buildKeys()
for(let k of piano.children)k.classList.toggle('played',a.includes(+k.dataset.note))
let dots=[]
beads.forEach((b,i)=>{let on=pc.includes(fifths[i]);b.classList.toggle('glowing',on);b.classList.toggle('root',root==fifths[i]);if(on)dots.push(positions[i])})
targetPoints=positions.map(([x,y])=>dots.length>1?dots.reduce((out,p)=>p[0]*x+p[1]*y-160*(p[0]+p[1])>out[0]*x+out[1]*y-160*(out[0]+out[1])?p:out):[160,160])
if(!drawPoints.length)drawPoints=targetPoints
$('#web').style.opacity=dots.length>1?1:0
let center=info.set?name(a[0])+' bass':chord
$('#hubText').textContent=center;$('#hubText').setAttribute('font-size',Math.min(24,Math.floor(110/Math.max(1,center.length))));$('#hubSub').textContent=info.set?'PITCHES':info.distance!=null||a.length>=2&&new Set(pc).size===1?'INTERVAL':a.length>2?'CHORD':'PITCH'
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
for(let h of history){let x1=Math.max(32,x(h.start)),x2=x(h.end??t);g.fillStyle=h.end?'#e95a70':'#ff8292';g.beginPath();g.roundRect(x1,y(h.n)-dh*.41,Math.max(2,x2-x1-1.5),Math.max(2,dh*.82),2);g.fill()}
g.fillStyle='#ff87999c';g.fillRect(width-16,0,1,height)
}
function track(notes,t){
for(let n of notes)if(!clipOpen.has(n)){let event=[Math.max(0,Math.round(t-recordAt)),n-60,100,.8];clip.push(event);clipOpen.set(n,event)}
for(let [n,e] of clipOpen)if(!notes.includes(n)){e[2]=Math.max(55,Math.round(t-recordAt-e[0]));clipOpen.delete(n)}
}
function endTake(){
if(!recordAt)return
if(midiTake.out)midiTake.finish(performance.now());else track([],performance.now());recordAt=0;rec.textContent='● Record';rec.classList.remove('running')
playback.disabled=toStudio.disabled=!clip.length
if(clip.length)explain.textContent=clip.length+' note attacks recorded. Replay it here or save it to the Studio piano roll. Saving replaces the previous Studio take.'
}
function clearBoard(){
history=[];open.clear();lastSeen.clear();attack.clear();midiTake.ringing.clear();manual.clear();preview=false;stationary=false;historyEnd=performance.now();update([],historyEnd)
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
function release(){midiHelp(null);document.querySelector('#micHelp')?.remove();clearAudio();
if(studyRec)studyInfo.textContent="Clip canceled. Tap Finish clip before stopping input."
exitStudy()
deep?.disconnect();deep=null;tuned=false;tuning=0;$('#detune').textContent='0 cents'

serial++;endTake();mode='idle';source?.getTracks().forEach(t=>t.stop());source=null
bus?.disconnect();bus=null;analyser?.disconnect();analyser=null
midiAccess?.removeEventListener?.('statechange',refreshMidi)
for(let p of boundInputs)p.onmidimessage=null
boundInputs.clear();midiNotes=0
midiAccess=null;wake?.release().catch(()=>{});wake=null
midiTake.reset();attack.clear();lastSeen.clear();manual.clear()
if(!preview){historyEnd=performance.now();update([],historyEnd);stationary=false}
bars.forEach(b=>b.classList.remove('up'));statusLive('Stopped')
}
async function power(token){try{let w=await navigator.wakeLock?.request('screen');if(token!=serial)w?.release();else wake=w}catch{}}
function unlock(){if(!ctx||ctx.state=='closed')ctx=new AudioContext();ctx.resume().catch(()=>{})}
function setupAnalyser(){
pianoNode=ctx.createAnalyser();pianoNode.fftSize=ctx.sampleRate>64000?16384:8192;pianoNode.smoothingTimeConstant=0;wide=new Float32Array(pianoNode.frequencyBinCount);wave=new Float32Array(2048);bus.connect(pianoNode)
analyser=ctx.createAnalyser();analyser.fftSize=ctx.sampleRate>64000?8192:4096;analyser.smoothingTimeConstant=.16;fft=new Float32Array(analyser.frequencyBinCount);bus.connect(analyser)
deep=ctx.createAnalyser();deep.fftSize=analyser.fftSize*4;deep.smoothingTimeConstant=0;bins=new Float32Array(deep.frequencyBinCount);bus.connect(deep)
}
async function startInput(){
release();clearBoard();let token=serial,kind=choice.value;mode='waiting';statusLive('Connecting');hintInput()
try{
if(kind!='midi')unlock()
if(kind=='midi'){
let access=await keyboardAccess(true);if(token!==serial)return
midiAccess=access;mode='midi'
access.addEventListener?.('statechange',refreshMidi)
if(document.hidden)hide();else{refreshMidi();power(token)}
return
}else{
let captured=kind=='mic'?await requestMic(device.value):await navigator.mediaDevices.getDisplayMedia({video:true,audio:true})
if(token!=serial){captured.getTracks().forEach(t=>t.stop());return}
source=captured
if(!source.getAudioTracks().length)throw Error('No audio')
for(let t of source.getVideoTracks())t.enabled=false
for(let t of source.getTracks())t.onended=()=>{if(token==serial)release()}
if(ctx.state==='suspended')await ctx.resume()
if(token!==serial)return
bus=ctx.createMediaStreamSource(source);setupAnalyser()
}
mode=kind;if(kind=='mic')devices().catch(()=>{});statusLive(kind=='tab'?'Tab audio':'Listening');power(token)
explain.textContent='Live estimates · Use one instrument for clearer results. Raise sensitivity for missed notes, lower it for extra notes.'
}catch(e){if(token!=serial)return;release();if(kind=='midi'){let issue=midiIssue(e);statusLive(issue[0]);midiHelp(issue);explain.textContent='';return}if(kind=='mic'){statusLive(micHelp(e,$('.toolbar')));explain.textContent='';return}statusLive('Input unavailable');explain.textContent=kind=='mic'?'Allow microphone access in your browser and open Keytrail directly. You can also try Demo.':kind=='tab'?'Choose a browser tab with audio sharing enabled. If unavailable, try a separate speaker and the microphone.':'Connect a keyboard and try a MIDI-compatible browser, or choose Microphone.'}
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
let raw,fast=new Set()
if(engine.value=='piano'){
pianoNode.getFloatFrequencyData(wide)
let gain=+sensitivity.value
let scores=pianoScores(wide,ctx.sampleRate*8192/pianoNode.fftSize,tuning,(mode=='mic'?gateDb:-78)+(48-gain)*.18)
let cutoff=clamp(.50+(48-gain)*.008,.10,.87)
if(phase=='play')cutoff=.5
raw=scores.filter(([n,p])=>p>=(lastSeen.has(n)?cutoff*.64:cutoff)).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([n,p])=>{if(p>.94)fast.add(n);return n})
raw=refineBass(raw,scores,bins,ctx.sampleRate/deep.fftSize,tuning)
lastScores=scores
}else{
raw=spectrum(fft,ctx.sampleRate/analyser.fftSize,+sensitivity.value,tuning)
let bass=spectrum(bins,ctx.sampleRate/deep.fftSize,+sensitivity.value,tuning,650).filter(n=>n<=62)
if(bass.length)raw=raw.filter(n=>n>62||bass.includes(n)).concat(bass.filter(n=>!raw.includes(n)))
else raw=raw.filter(n=>n>32)
raw=[...new Set(raw)].sort((a,b)=>a-b).slice(0,10)
 }
measure(t,lastScores)
let max=-100;for(let i=2;i<Math.min(fft.length,500);i++)max=Math.max(max,fft[i]);level((max+65)/52)
for(let n of raw){
 let hits=(attack.get(n)||0)+1;attack.set(n,hits)
 // A bass note and its octave can briefly mimic an additional lower key during the attack.
 let verifyLow=engine.value=='piano'&&((n<52&&raw.includes(n+12))||raw.some(b=>b<=53&&[19,31].includes(n-b)&&raw.includes(b+12)))
 if(hits>=(verifyLow?4:2)||(!verifyLow&&fast.has(n))||lastSeen.has(n))lastSeen.set(n,t)
}
for(let n of attack.keys())if(!raw.includes(n))attack.delete(n)
for(let [n,ts] of lastSeen)if(t-ts>(engine.value=="piano"?74:100))lastSeen.delete(n)
update([...lastSeen.keys()],t)
}
if(mode=='replay'){
let a=[],strikes=[];for(let e of sequence){if(t-replayStart>=e[0]&&!e[4]){e[4]=1;strikes.push(e[1]+60);sound(e[1],Math.max(.045,e[2]/1000))}if(e[4]&&t-replayStart<e[0]+e[2])a.push(e[1]+60)}
update(a,t,strikes);if(sequence.every(e=>e[4])&&!a.length)release()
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
choice.onchange=()=>{release();settings();hintInput();statusLive('Ready');if(choice.value=='midi'){meter.textContent='Press Start listening to connect your keyboard.';let issue=midiIssue();midiHelp(issue);if(issue){statusLive(issue[0]);explain.textContent=''}}}
startBtn.onclick=()=>{if(mode=='idle')startInput();else{release();if(choice.value==='midi')meter.textContent='Press Start listening to resume MIDI.';if(!clip.length)hintInput()}}
$('#demoLive').onclick=startDemo
rec.onclick=async()=>{if(recordAt)return endTake();if(mode=='idle'||mode=='replay')await startInput();if(['idle','waiting'].includes(mode)||(mode==='midi'&&!boundInputs.size))return
clip=[];recordAt=performance.now();if(mode=="midi")midiTake.start(clip,recordAt);else track(shown,recordAt);playback.disabled=toStudio.disabled=true;rec.textContent='■ Finish';rec.classList.add('running');explain.textContent='Recording detected notes · up to one minute. Raw audio is never saved.'}
playback.onclick=()=>{release();clearBoard();unlock();sequence=clip.map(e=>[e[0]-clip[0][0],e[1],e[2],e[3],0]);replayStart=performance.now();mode='replay';statusLive('Replay')}
toStudio.onclick=()=>{data.take=clip;save();go(2);$('.roll').scrollIntoView({block:'center'})}
function hide(){
if(mode==='midi'){
 if(document.hidden){
  if(recordAt)endTake()
  clearMidiNotes();midiNotes=0;statusLive('MIDI paused')
 }else{
  refreshMidi()
  if(!wake||wake.released)power(serial)
 }
 return
}
if(document.hidden&&!['waiting','tab','idle'].includes(mode)){release();explain.textContent='Paused when the page was hidden. Start listening to resume.'}}
document.addEventListener('visibilitychange',hide)
liveSession={dispose(){release();clearInterval(poll);ro.disconnect();cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',hide)}}
buildKeys();fit()
demo.forEach((ns,i)=>ns.forEach((n,j)=>{let ts=now-7360+i*1590+j*52;history.push({n,start:ts,end:i==4?now:ts+1230-j*53})}))
update(demo[4],now);open.clear();history=history.filter(h=>h.end!==null);tick(now)
}
go(5)
