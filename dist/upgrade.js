let step=0,route=[],keyIndex=0,quizKey,answerKey,points=0,tries=0
const wheelKeys='C G D A E B G♭ D♭ A♭ E♭ B♭ F'.split(' '), relatives='A E B F♯ C♯ G♯ E♭ B♭ F C G D'.split(' '),fifths=wheelKeys.map((_,i)=>i*7%12)
function wheel(active,mini=false){
return `<div class="wheel ${mini?'mini':''}">${wheelKeys.map((k,i)=>{
let angle=i*Math.PI/6,done=mini&&route.indexOf(fifths[i])<step
return `<button style="left:${50+41*Math.sin(angle)}%;top:${50-41*Math.cos(angle)}%" class="${i==active?'active':done?'passed':''}" ${mini?'disabled':`onclick="chooseKey(${i})"`}>${k}${mini?'':'<small>'+relatives[i]+'m</small>'}</button>`}).join('')}<div class=hub>${mini?step+'/12':quizKey!=null?'?':wheelKeys[active]+' major'}<small>${mini?'keys':quizKey!=null?'Pick a key':active==0?'No sharps or flats':active<6?active+' ♯':(12-active)+' ♭'}</small></div></div>`}
function chooseKey(i){
if(quizKey!=null){if(!$('#again').hidden)return;
let ok=i==answerKey
if(!$('#reply').textContent){tries++;points+=+ok;log('Circle of fifths',ok)}
if(!ok){$('#reply').textContent='Try again. Find '+wheelKeys[quizKey]+' and move one position clockwise.';return}
$('#reply').textContent='Yes! '+wheelKeys[i]+' is seven half steps above '+wheelKeys[quizKey]+'.';$('#again').hidden=false;play([fifths[quizKey],fifths[quizKey]+7]);return
}
keyIndex=i;circle();chord(0)
}
function circle(test=false){
quizKey=test?Math.floor(Math.random()*12):null;answerKey=(quizKey+1)%12
let i=keyIndex,k=wheelKeys[i],scale=[0,2,4,5,7,9,11].map(n=>n+fifths[i]),labels=scale.map(n=>i<6?'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[n%12]:i==6&&n%12==11?'C♭':name(n))
main.innerHTML=`<h1>Circle of fifths</h1><p>Each clockwise step goes up a perfect fifth. The smaller names show relative minors.</p>
<div class="panel duo">${wheel(test?-1:i)}<section>${test?`<div class=tag>First try · ${points}/${tries}</div><h2 class=big>What’s a fifth above ${wheelKeys[quizKey]}?</h2><p>Tap your answer on the circle.</p><p id=reply aria-live=polite></p><div class=actions><div id=again hidden><button class=primary onclick="circle(true)">Next question</button></div><button onclick="circle()">Explore</button></div>`:`
<div class=tag>${k} major · ${relatives[i]} minor</div><h2 class=big>${labels.join(' ')}</h2><p>Pick a key, then listen to its chords. Try the V chord followed by I. Hear how it feels like coming home?</p>
<div class="actions chords">${['I','ii','iii','IV','V','vi','vii°'].map((s,j)=>`<button onclick="chord(${j})"><small>${s}</small>${labels[j]+(['','m','m','','','m','°'][j])}</button>`).join('')}</div><div class=actions><button class=primary onclick="cadence()">${icon(11)} I · IV · V · I</button><button onclick="circle(true)">Quiz me</button></div><p id=playing></p>`}</section></div>`
}
function chord(j,auto=false){if(!auto){seq.forEach(clearTimeout);seq=[]}
let s=[0,2,4,5,7,9,11,12,14,16,17]
let r=fifths[keyIndex];if(r>5)r-=12
;[j,j+2,j+4].forEach(n=>sound(r+s[n],1.2))
document.querySelectorAll('.chords button').forEach((b,n)=>b.classList.toggle('active',n==j))}
function cadence(){seq.forEach(clearTimeout);seq=[0,3,4,0].map((j,i)=>setTimeout(()=>chord(j,true),i*950))}
const polyPanel=`<section id=poly class=panel><div class=tag>Polyphonic transcription · Beta</div><h2>Learn from a recording</h2><p>Choose up to 20 seconds of audio or video. Check the estimated notes, then practice from memory. New results replace the current take. Saved lessons stay in this browser.</p><div class=actions><button class=primary id=listen onclick="listen()">Record chords</button><button onclick="$('#file').click()">Open audio or video</button><input type=file id=file hidden accept="audio/*,video/*,.mov,.m4a" onchange="if(this.files[0])chooseMedia(this.files[0]);this.value=''"><button onclick="transcribe(sample())">Try C then F</button></div><div id=trim hidden></div><p id=polymsg aria-live=polite>Use a solo instrument for best results.</p><div id=filter hidden><label>Minimum note strength <input type=range min=0 max=85 step=1 value=40 oninput="threshold=+this.value/100;draw()"><output></output></label><label><input type=checkbox id=join checked onchange="draw()"> Join adjacent notes of the same pitch</label><label><input id=overtones type=checkbox checked onchange="draw()"> Reduce likely overtones <small id=overCount></small></label></div><div class=actions><button id=original disabled onclick="sourcePlay()">Hear source</button><button id=export disabled onclick="downloadMidi()">Save MIDI</button></div><p><small>Powered by Spotify Basic Pitch · <a style="color:inherit" href="basic-pitch-license.txt">License</a></small></p></section>`
let srcPCM,worker,recorder,limit,threshold=.4,job=0,original
function cancelPoly(){dismissStudy();job++;original?.stop();original=null;worker?.terminate();worker=null;clearTimeout(limit);if(recorder){recorder.onstop=null;if(recorder.state=='recording')recorder.stop();recorder.stream.getTracks().forEach(t=>t.stop());recorder=null}srcPCM=null}
function msg(t){if($('#polymsg'))$('#polymsg').textContent=t}
function sourcePlay(){silenceStudy();if(muted)return;original?.stop();ctx??=new AudioContext;ctx.resume();let b=ctx.createBuffer(1,srcPCM.length,22050);b.copyToChannel(srcPCM,0);original=ctx.createBufferSource();original.buffer=b;original.connect(ctx.destination);original.start()}
function ready(){endMedia();if($('#inspect'))$('#inspect').hidden=true;if(record)finish();off();$('#mic').textContent='Single-note mic';cancelPoly();$('#listen').textContent='Record chords';$('#original').disabled=true;return job}
async function listen(){
$('#micHelp')?.remove()
if(recorder){if(recorder.state=='recording')recorder.stop();return}
let id=ready(),s
try{s=await requestMic()
if(job!==id){s.getTracks().forEach(t=>t.stop());return}
let chunks=[],r=recorder=new MediaRecorder(s)
r.ondataavailable=e=>chunks.push(e.data)
r.onstop=()=>{s.getTracks().forEach(t=>t.stop());recorder=null;clearTimeout(limit);if(id===job)decodeClip(new Blob(chunks,{type:r.mimeType}))}
r.start();$('#listen').textContent='Stop & transcribe';msg('Listening… play your chords now.');limit=setTimeout(()=>{if(r.state=='recording')r.stop()},20000)
}catch(e){if(s)s.getTracks().forEach(t=>t.stop());recorder=null;if($('#poly'))msg(micHelp(e,$('#polymsg')))}}
async function decodeClip(blob){
let id=ready();msg('Reading audio…')
try{if(blob.size>25000000)throw Error()
let decoder=new OfflineAudioContext(1,1,22050),b=await decoder.decodeAudioData(await blob.arrayBuffer())
if(job!==id)return
let a=new Float32Array(Math.min(b.length,441000))
for(let j=0;j<b.numberOfChannels;j++){let c=b.getChannelData(j);for(let i=0;i<a.length;i++)a[i]+=c[i]/b.numberOfChannels}
transcribe(a)
}catch{if(job===id)msg('Could not read this clip. Try a shorter WAV or MP3 under 25 MB.')}}
function transcribe(a){
ready();srcPCM=a;$('#original').disabled=false;msg('Loading the model…')
let w=worker=new Worker('pitch.js')
function end(t){if(!sourceMatches&&take.length){msg(t+' Showing previous take.');renderStudy(true)}else msg(t);w.terminate();worker=null}
w.onerror=()=>end('Model failed to load. Refresh and try again.')
w.onmessage=({data:d})=>{if(d.error)return end('Analysis failed. Try a shorter clip. '+d.error)
if(!d.notes)return msg('Analyzing chords · '+Math.round(100*d.p)+'%')
if(!d.notes.length)return end('No notes detected. Try a clearer or louder take.')
take=d.notes;markOvertones(take,srcPCM);data.take=take;save();attachPCM(srcPCM);draw();renderStudy(true);end('Ready. Choose Make a lesson below, or adjust the note filter first.')}
w.postMessage(a)}
function visibleTake(){let out=[],prior={}
for(let x of take.filter(x=>(x[5]==='midi'||x.length<4||x[3]>=threshold)&&(!x[4]||!$('#overtones').checked))){
let y=prior[x[1]]
if(x[5]!=='midi'&&y?.[5]!=='midi'&&x.length>=4&&$('#join').checked&&y&&Math.abs(y[0]+y[2]-x[0])<=15){y[2]=x[0]+x[2]-y[0];continue}
prior[x[1]]=x.slice();out.push(prior[x[1]])}
return out}
function draw(){
let a=visibleTake(),w=Math.max(1000,...a.map(([t,n,d])=>t+(d||240))),low=Math.min(0,...a.map(x=>x[1])),high=Math.max(23,...a.map(x=>x[1]))
let flagged=take.filter(e=>e[4]&&e[3]>=threshold).length
$('#overCount').textContent=flagged?flagged+($('#overtones').checked?' hidden':' possible'):''
$('#filter').hidden=!take.some(x=>x.length>3&&x[5]!=='midi');$('#filter input').value=threshold*100;$('output').textContent=Math.round(threshold*100)+'%'
$('.roll').innerHTML=a.map(([t,n,d])=>`<i title="${name(n)}${Math.floor(n/12)+4}" style="left:${100*t/w}%;bottom:${3+(n-low)*92/(high-low)}%;width:${Math.max(.35,(d||240)*100/w)}%"></i>`).join('')
$('#readout').textContent=a.length?a.length+' notes · '+spell(a.slice(-12).map(x=>x[1])):take.length?'Lower the filter to show more notes.':'Waiting for notes'
$('#export').disabled=$('#replay').disabled=record||!a.length;renderStudy(false)}
function replay(){silenceStudy();original?.stop();seq.forEach(clearTimeout);let a=visibleTake();seq=a.map(([t,n,d])=>setTimeout(()=>{sound(n,d?Math.max(.045,Math.min(5,d/850)):.85);light(a.filter(x=>x[0]<=t&&x[0]+(x[2]||250)>t).map(x=>(x[1]+120)%24))},t-a[0][0]))}
function downloadMidi(){
let e=[],track=[],last=0
for(let [t,n,d,v,,source] of visibleTake()){e.push([t,144,n+60,Math.round((v||.75)*(source==='midi'?127:120))],[t+(d||300),128,n+60,0])}
for(let [t,...rest] of e.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){let delta=t-last,bytes=[delta&127];while(delta>>=7)bytes.unshift(128|(delta&127));track.push(...bytes,...rest);last=t}
track.push(0,255,47,0);let size=track.length,bytes=new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,244,77,84,114,107,0,size>>16,size>>8,size,...track]),link=document.createElement('a');link.href=URL.createObjectURL(new Blob([bytes],{type:'audio/midi'}));link.download='Keytrail.mid';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)}
