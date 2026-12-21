let mediaClean=null,practiceClose=null
function endMedia(){
 mediaClean?.();mediaClean=null;practiceClose?.();practiceClose=null
}
function chooseMedia(blob){
 if(recorder||record){msg('Finish recording before opening a file.');return}
 ready()
 let container=$('#trim'),url=URL.createObjectURL(blob),alive=true,path,processor,source
 container.hidden=false
 container.innerHTML=`<video controls playsinline preload="metadata"></video><p>Find the start of a phrase, then tap Use current time. Try 4–8 seconds for your first lesson.</p><div class=lessonBar><label>Start (seconds) <input id=from type=number min=0 step=.1 value=0></label><button id=here>Use current time</button><label>Length (seconds) <input type=number id=len min=.5 max=20 step=.5 value=8></label></div><div class=lessonBar><button id=analyse class=primary disabled>Analyze selection</button><button id=cancelTrim>Cancel</button></div>`
 let video=container.querySelector('video'),from=$('#from'),len=$('#len'),analyze=$('#analyse')
 mediaClean=()=>{alive=false;processor?.disconnect();source?.disconnect();video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url);container.hidden=true;container.innerHTML=''}
 $('#cancelTrim').onclick=()=>{endMedia();renderStudy(true);msg('Selection canceled.')}
 function fail(){if(alive){endMedia();renderStudy(true);msg('Could not read this media. Try a short MP4 with audio, MP3 or WAV.')}}
 video.onerror=fail
 video.onloadedmetadata=()=>{if(!alive)return;if(!video.videoHeight)video.style.height='56px';len.value=Math.min(8,video.duration||8).toFixed(2);analyze.disabled=false;msg('Only the audio is analyzed. Your file stays on this device.')}
 video.src=url
 $('#here').onclick=()=>{video.pause();from.value=video.currentTime.toFixed(2)}
 analyze.onclick=async()=>{
  video.pause()
  let start=Math.max(0,+from.value),seconds=Math.min(20,+len.value,(video.duration||Infinity)-start)
  if(!(seconds>=.3)){msg('Pick a start within the clip and at least half a second of audio.');return}
  analyze.disabled=true;msg('Reading selection…')
  ctx??=new AudioContext;ctx.resume()
  function finish(a){if(!alive)return
   if(!a.some(x=>Math.abs(x)>.0002)){msg('This section is silent. Pick a different start or check the audio track.');analyze.disabled=false;return}
   transcribe(a)
  }
  // Decode short files directly. For long files or video-only containers supported by
  // the media element, capture just the selected audio without decoding the whole movie.
  if(blob.size<=45000000&&video.duration<150){
   try{
    let b=await new OfflineAudioContext(1,1,22050).decodeAudioData(await blob.arrayBuffer())
    if(!alive)return
    let first=Math.floor(start*22050),a=new Float32Array(Math.max(0,Math.min(b.length-first,Math.round(seconds*22050))))
    for(let j=0;j<b.numberOfChannels;j++){let c=b.getChannelData(j);for(let i=0;i<a.length;i++)a[i]+=c[i+first]/b.numberOfChannels}
    if(a.length){finish(a);return}
   }catch{}
  }
  if(!alive)return
  try{
   video.controls=false;video.currentTime=start;video.playbackRate=1;video.muted=false
   let a=new Float32Array(Math.ceil(ctx.sampleRate*seconds)),pos=0,done=false
   source=ctx.createMediaElementSource(video);processor=ctx.createScriptProcessor(2048,1,1)
   source.connect(processor);processor.connect(ctx.destination)
   let complete=async()=>{
    if(done||!alive)return;done=true;video.pause();source.disconnect();processor.disconnect()
    let offline=new OfflineAudioContext(1,Math.ceil(seconds*22050),22050),b=offline.createBuffer(1,a.length,ctx.sampleRate)
    b.copyToChannel(a,0);let node=offline.createBufferSource();node.buffer=b;node.connect(offline.destination);node.start()
    let result=await offline.startRendering();if(alive){let samples=result.getChannelData(0);if(!samples.some(x=>Math.abs(x)>.0002))fail();else finish(samples)}
   }
   processor.onaudioprocess=e=>{
    if(!alive||done||video.paused||video.seeking||video.currentTime<=start)return
    let block=e.inputBuffer.getChannelData(0)
    a.set(block.subarray(0,a.length-pos),pos);pos+=block.length
    msg('Extracting audio · '+Math.min(100,Math.floor(pos/a.length*100))+'%')
    if(pos>=a.length||video.currentTime>=start+seconds)complete().catch(fail)
   }
   video.onended=()=>complete().catch(fail)
   await video.play()
  }catch{fail()}
 }
}
data.lessons??=[]
function showShelf(){
 let slot=document.createElement('section');slot.className='panel shelf'
 slot.innerHTML='<div class=flex><h2>My lessons</h2><button onclick="go(2);document.querySelector(\'#file\').click()">Open a clip</button></div>'
 if(!data.lessons.length)slot.insertAdjacentHTML('beforeend','<p>Turn a video, audio file or piano recording into a short lesson.</p>')
 let examplesRow=document.createElement('div');examplesRow.className='lessonBar'
 let song=document.createElement('button');song.className='songRow mainSong'
 song.innerHTML='<b>Piano shop</b><span>'+Object.keys(data.shopChecks||{}).length+'/4 · '+shopTitle()+' →</span>'
 song.onclick=()=>shopSong();slot.append(song)
 examples.forEach(([title],i)=>{if(i<2)return;let b=document.createElement('button');b.textContent=title;b.onclick=()=>openExample(i);examplesRow.append(b)})
 slot.insertAdjacentHTML('beforeend','<p>Other theory exercises</p>')
 slot.append(examplesRow)
 for(let l of data.lessons){
  let button=document.createElement('button');button.className='row'
  let label=document.createElement('b');label.textContent=l.title
  let stat=document.createElement('small');stat.textContent=l.steps.length+' steps · '+(l.tried?l.hits+'/'+l.tried+' first try':'Start')
  button.append(label,stat);button.onclick=()=>practice(l);slot.append(button)
 }
 if(tab==0)$('.hero').after(slot);else $('#inspect').after(slot)
}
function stepNotes(frames,begin,end,omit){
 let candidates=frames.filter(x=>!omit.has(x[1]+60)&&x[0]<end&&x[0]+(x[2]||280)>begin)
 let groups=[]
 for(let e of candidates){
  let t=Math.max(begin,e[0])
  if(!groups.length||t-groups.at(-1).at>85||(e[5]==='midi'&&groups.at(-1).notes.includes(e[1]+60)))groups.push({at:t,notes:[]})
  groups.at(-1).notes.push(e[1]+60)
 }
 return groups.map((g,i)=>{
  let at=g.at+Math.min(90,((groups[i+1]?.at??end)-g.at)*.8)
  let held=candidates.filter(e=>e[0]<g.at&&e[0]+(e[2]||280)>at).map(e=>e[1]+60)
  return {at:g.at,notes:[...new Set([...held,...g.notes])].sort((a,b)=>a-b)}
 }).filter(s=>s.notes.length)
}
function buildPractice(single=false){
 if(worker||recorder||record)return msg('Finish the current take first.')
 let a=sourceMatches?selectionA:0,b=sourceMatches?selectionB:durationMs
 let steps=single?[{at:cursorMs,notes:activeKeys.filter(n=>!skipped.has(n))}]:stepNotes(events,a,b,skipped)
 if(!steps.length||!steps[0].notes.length){$('#partInfo').textContent='No notes here. Move the playhead, unmute notes or lower the strength filter.';return}
 practice({title:'Phrase '+(data.lessons.length+1),steps,at:0},true)
}
const shopPhrase=[[0,[76],[52,54,58,61]],[285,[78],[]],[475,[78],[47,54,57]],[545,[79],[]],[604,[80],[]],[982,[71],[]],[1400,[73],[]],[1725,[76],[]],[1990,[78],[47,54,57]],[2370,[76],[40,47,52]],[2850,[71],[52,56]]]
const examples=[
 ['Piano shop · right-hand melody',4,shopPhrase.map(x=>x[1])],
 ['Piano shop · the descending line',4,[[42,58,61,64],[47,57,61,64],[40,56,59,64]]],
 ['Why G7 wants to come home',0,[[48,55,60,64],[45,57,60,64],[41,57,60,65],[43,55,59,62,65],[48,55,60,64]]],
 ['A bass line that walks down',0,[[48,55,60,64],[47,55,59,62],[45,52,57,60],[43,52,55,60],[41,53,57,60]]],
 ['The minor IV sound',0,[[48,55,60,64],[41,53,57,60],[41,53,56,60],[48,52,55,60]]],
 ['A temporary dominant',0,[[48,55,60,64],[50,57,60,66],[43,55,59,62],[48,55,60,64]]],
 ['Jazz turnaround · ii–V–I',0,[[50,57,60,65],[43,55,59,62,65],[48,55,59,64]]],
 ['The raised seventh in minor',21,[[45,52,57,60],[50,53,57,62],[40,52,56,59,62],[45,52,57,60]]]
]
function openExample(i){
 let [title,key,ns]=examples[i]
 practice({title,key,melody:i===0,steps:ns.map((notes,j)=>({notes:[...notes],left:i===0?[...shopPhrase[j][2]]:[],at:i===0?shopPhrase[j][0]:j*1100})),at:0},true,false,i<2)
}
const pc=n=>(n%12+12)%12,pcs=ns=>[...new Set(ns.map(pc))],namesOf=ns=>ns.map(pitchLabel).join(' · ')
const majorSet=[0,2,4,5,7,9,11],minorSet=[0,2,3,5,7,8,10]
function inferKey(steps){
 let winner=0,best=-1e9
 for(let key=0;key<24;key++){
  let scale=key<12?majorSet:minorSet,score=0
  steps.forEach(({notes:ns},i)=>{
   let [r,,q]=identify(ns),degrees=pcs(ns).map(n=>pc(n-key))
   score+=degrees.reduce((s,x)=>s+(scale.includes(x)?1:-1.35),0)/degrees.length
   if(r!=null&&pc(r-key)==0&&degrees.includes(key<12?4:3))score+=.65+(i==0?.5:0)+(i==steps.length-1?1.3:0)
   if(r!=null&&pc(r-key)==7&&degrees.includes(11))score+=q=='Dominant seventh'?1.2:.45
  })
  if(score>best){best=score;winner=key}
 }
 return winner
}
function studyName(n,key,raised=false){
 let d=pc(n-key),letter=('CDEFGAB'.indexOf(name(key)[0])+[0,1,1,2,2,3,3,4,5,5,6,6][d])%7
 if(raised)letter=(letter+6)%7
 let diff=pc(n-majorSet[letter])
 return diff===0?'CDEFGAB'[letter]:diff===1?'CDEFGAB'[letter]+'♯':diff===11?'CDEFGAB'[letter]+'♭':name(n)
}
function theory(ns,key,next){
 let [root,symbol,q]=identify(ns),minor=key>=12,scale=minor?minorSet:majorSet,tones=pcs(ns),outside=tones.filter(n=>!scale.includes(pc(n-key)))
 let degrees=(minor?['1','♭2','2','♭3','3','4','♭5','5','♭6','6','♭7','7']:['1','♭2','2','♭3','3','4','♯4','5','♭6','6','♭7','7'])
 let raised=ns.length>=3&&root!=null&&next&&identify(next)[0]!=null&&pc(identify(next)[0]-root)==5&&[1,3,8,10].includes(pc(root+4-key))&&outside.includes(pc(root+4))
 let label=n=>studyName(n,key,raised&&pc(n-root)==4)
 if(raised)degrees[pc(root+4-key)]='♯'+({1:1,3:2,8:5,10:6})[pc(root+4-key)]
 if(root!=null&&tones.length>=3)symbol=label(root)+symbol.slice(name(root).length).replace(/\/[A-G]♭?$/,()=>'/'+label(ns[0]))
 if(tones.length===1)symbol=label(ns[0]);let home=name(key),result={label,root,symbol,q,outside,degrees,role:'',roman:'',why:''}
 if(root==null||tones.length<3){
  let n=ns.at(-1),d=pc(n-key)
  result.role=tones.length>2?'Pitch collection':ns.length>1?'Interval':'Melody'
  result.why=ns.length>1?'The outer notes span '+(n-ns[0])+' half steps. Play the lower note first, then add the upper one.':'Hear '+home+' as home, then play '+label(n)+(Math.floor(n/12)-1)+'. '+(d===0?'You’re back on the tonic.':d===11?'It sits one half step below home. Try moving up to it.':'Its distance above home within an octave is '+d+' half steps.')
  return result
 }
 let d=pc(root-key),rel=tones.map(n=>pc(n-root)),little=rel.includes(3),strong=rel.includes(4),seven=rel.includes(10),dim=rel.includes(6)&&little
 let text=(minor?['I','♭II','II','III','♯III','IV','♯IV','V','VI','♯VI','VII','♯VII']:['I','♭II','II','♭III','III','IV','♯IV','V','♭VI','VI','♭VII','VII'])[d]
 let roman=(little?text.toLowerCase():text)+(dim?'°':'')+(q.includes('ninth')?(q.startsWith('Major')?'maj9':'9'):q.includes('sixth')?'6':rel.includes(11)?'maj7':seven?'7':q.startsWith('Suspended')?'sus':'')
 let nextRoot=next?identify(next)[0]:null,resolves=nextRoot!=null&&pc(nextRoot-root)==5
 let role='In this key',why='Start on '+name(root)+' and listen to the color of the other notes against it.'
 if(q==='Suspended ninth'&&d===7&&resolves){
  role='Suspended dominant';roman='V9sus4'
  why='Play the top three notes as a major triad over the bass. Hold '+home+' on top and move '+label(key+5)+' down to '+label(key+4)+' as you return home.'
 }else if(d==0&&(minor?little:strong)&&!(seven&&strong&&resolves)){
  role='Tonic · home';why='Try ending the phrase here. The root is '+home+', the note you chose as home. Listen for how settled the bass feels.'
 }else if(d==7&&strong){
  role='Dominant';why=label(key+11)+' is a half step below '+home+'. '+(seven?'The seventh, '+label(key+5)+', can fall to '+label(key+(minor?3:4))+' while the leading tone rises.':'Try moving that note up to hear the pull toward home.')
  if(minor)why+=' That raised seventh gives minor a stronger pull.'
 }else if(!minor&&d==5&&strong&&nextRoot===root&&pcs(next).includes(pc(root+3))){
  role='Major IV to minor iv';why='Hold '+label(root)+' and '+home+'. Lower '+label(key+9)+' by one half step to '+label(key+8)+'. Listen for the change of color as the third moves.'
 }else if(!minor&&d==5&&little){
  role='Borrowed minor iv';why='The major IV would have '+label(key+9)+'. Lower it to '+label(key+8)+' and you borrow the iv chord from '+home+' minor. Try letting that note fall again to '+label(key+7)+'.'
 }else if(strong&&resolves&&outside.length&&scale.includes(pc(nextRoot-key))){
  role='Possible secondary dominant';let target=theory(next,key,null).roman
  if(target)roman=(seven?'V7':'V')+'/'+target.replace(/(maj)?[679].*$/,'')
  why='Hear '+label(nextRoot)+' as a temporary home. The third of '+symbol+', '+label(root+4)+', sits just below '+label(nextRoot)+'. Play those two notes in order.'
 }else if(!outside.length&&(d==2||d==5)){
  role='Predominant option';why='This chord can lead toward the dominant, '+label(key+7)+'. Play the two in sequence and listen for the change in tension.'
 }else if(!minor&&d==9&&little){
  role='Relative minor';why='Compare this with '+home+' major. Both triads contain '+home+' and '+label(key+4)+'. Change the bass to '+name(root)+' and listen to the same notes take on a different color.'
 }else if(outside.length){
  role='Chromatic color';why='Try the note outside the scale on its own, then move it by a half step. The surrounding chords can suggest why it is there.'
 }
 if(ns[0]%12!=root)why+=' The bass is '+label(ns[0])+(Math.floor(ns[0]/12)-1)+', so this is an inversion.'
 return {...result,roman,role,why}
}
function practice(source,fresh=false,withSource=fresh,fromShop=false,draft=null){
 silenceStudy();original?.stop();seq.forEach(clearTimeout);off()
 if(midi)for(let m of midi.inputs.values())m.onmidimessage=null
 let l=JSON.parse(JSON.stringify(draft||source)),steps=l.steps,i=Math.min(l.at||0,steps.length-1),key=l.key??inferKey(steps),mode='listen',pending=[],alive=true,access=null,quiz=null,edit=[],player=null,dirty=fresh||!!draft,shift=0
 let box=document.createElement('dialog');box.id='musicLab';document.body.append(box)
 let one=q=>box.querySelector(q)
 const written=n=>studyName(n,key)+(Math.floor(n/12)-1)
 function transpose(target){
  let all=steps.flatMap(s=>s.notes.concat(s.left||[]))
  let offset=pc(target-pc(key)+shift+6)-6
  let delta=[offset,offset+12,offset-12].map(v=>v-shift).find(d=>all.every(n=>n+d>=21&&n+d<=108))
  if(delta==null){render();one('#response').textContent='This range would extend past the piano.';return}
  for(let step of steps){
   step.notes=step.notes.map(n=>n+delta)
   if(step.left)step.left=step.left.map(n=>n+delta)
  }
  shift+=delta;key=target+(key>=12?12:0);dirty=true;move(i)
 }
 const songAudio=withSource&&sourceMatches?srcPCM:null
 const formatKey=k=>name(k)+(k>=12?' minor':' major')
 function hush(){pending.forEach(clearTimeout);pending=[];player?.stop();player=null}
 function disconnect(){if(access)for(let port of access.inputs.values())port.onmidimessage=null;access=null}
 function close(){if(!alive)return;alive=false;hush();disconnect();box.remove();practiceClose=null;if(tab==0||tab==2){$('.shelf')?.remove();showShelf()}}
 practiceClose=close
 box.oncancel=e=>{e.preventDefault();close()}
 box.showModal()
 function later(cb,ms){pending.push(setTimeout(()=>{if(alive)cb()},ms))}
 function hear(ns,delay=0){hush();if(muted){one('#response').textContent='Sound is muted. Close the lesson and turn on sound in the top bar.';return}
 ctx??=new AudioContext;ctx.resume();ns.forEach((n,j)=>later(()=>sound(n-60,1.05),delay*j))}
 function originalClip(){
  hush();if(!songAudio||muted)return
  ctx??=new AudioContext;ctx.resume()
  let b=ctx.createBuffer(1,songAudio.length,22050);b.copyToChannel(songAudio,0)
  player=ctx.createBufferSource();player.buffer=b;player.connect(ctx.destination)
  let at=steps[i].at;player.start(0,Math.max(0,at-35)/1000,Math.max(.25,((steps[i+1]?.at??(at+1600))-at+35)/1000))
 }
 function move(j){hush();i=j;mode='listen';quiz=null;if(!dirty){source.at=i;save()}render()}
 function persist(){
  l.title=one('#lessonTitle').value.trim().slice(0,65)||'My phrase';l.at=i;l.key=key
  if(fresh){source={};data.lessons.unshift(source);fresh=false}
  Object.assign(source,JSON.parse(JSON.stringify(l)));dirty=false;save();one('#keep').textContent='Saved ✓'
 }
 function answer(n){
  if(mode=='edit'){edit=edit.includes(n)?edit.filter(x=>x!=n):[...edit,n].sort((a,b)=>a-b);paint();return}
  if(!quiz||quiz.solved)return
  if(quiz.full&&quiz.found.includes(n))return
  let ok=quiz.full?quiz.listen.includes(n):pc(n)==pc(quiz.goal)
  if(quiz.full&&ok){
   quiz.found.push(n);paint()
   if(quiz.found.length<quiz.listen.length){one('#response').textContent=quiz.found.length+' of '+quiz.listen.length+' keys found.';return}
  }
  if(!quiz.attempted){quiz.attempted=true;l.tried=(l.tried||0)+1;l.hits=(l.hits||0)+Number(ok);data.days[day()]=(data.days[day()]||0)+1;if(!fresh){source.tried=l.tried;source.hits=l.hits}save()}
  one('.tag').textContent='Recall · '+l.hits+'/'+l.tried+' first try'
  if(!ok){let match=quiz.full&&quiz.listen.find(x=>pc(x)==pc(n)&&!quiz.found.includes(x))
   one('#response').textContent='You played '+written(n)+'. '+(match?'Right note name. Try it '+(match>n?'higher.':'lower.'):quiz.hint);return}
  quiz.solved=true;one('#response').textContent='Yes · '+(quiz.full?'All keys found':quiz.label(n))+'. '+quiz.explain
  one('#another').hidden=false;paint()
 }
 function paint(){
  let ns=mode=='edit'?edit:steps[i].notes
  let keys=one('#labKeys'),lit=quiz?quiz.full?quiz.found:quiz.solved?[48+pc(quiz.goal),60+pc(quiz.goal)]:[]:ns
  for(let b of keys.querySelectorAll('[data-k]'))b.classList.toggle('lit',lit.includes(+b.dataset.k))
  if(mode=='edit'){one('#edited').textContent=ns.length?ns.map(written).join(' · '):'Select at least one note.';one('#apply').disabled=!ns.length}
 }
 function question(){
  let a=steps[i].notes,b=steps[i+1]?.notes,h=theory(a,key,b),top=a.at(-1),home=48+pc(key),types=[]
  if(l.melody&&b)types.push({q:'What melody note follows '+written(a[0])+'?',goal:b[0],hint:b[0]===a[0]?'Play the same key again.':'Move '+(b[0]>a[0]?'up ':'down ')+Math.abs(b[0]-a[0])+' half steps.',explain:written(a[0])+' → '+written(b[0])+'.',listen:a})
  if(b&&h.q==='Suspended ninth'&&pc(h.root-key)===7&&pcs(b).includes(pc(key+4)))types.push({q:'Where does the seventh of this suspended chord fall by a half step?',goal:key+4,hint:'Move down one key from '+h.label(key+5)+'.',explain:'You found the major third of the home chord. Keep the top note still and listen to the inner line.',pair:true})
  if(b&&h.roman==='IV'&&theory(b,key,null).roman==='iv'){
   types.push({q:'Keep the root and fifth. Which new note turns IV into minor iv?',goal:key+8,hint:'Lower the major third of the chord by one half step.',explain:h.label(key+9)+' falls to '+h.label(key+8)+'. That is the lowered sixth degree of the home key.',pair:true})
  }
  if(b&&h.role==='Borrowed minor iv'&&pcs(b).includes(pc(key+7)))types.push({q:'Where can the lowered sixth move down by a half step in the next chord?',goal:key+7,hint:'Start on '+h.label(key+8)+' and move to the next key on the left.',explain:'The lowered sixth resolves to scale degree five. Try the line '+[9,8,7].map(x=>h.label(key+x)).join(' → ')+'.',pair:true})
  if(b&&['Possible secondary dominant','Dominant'].includes(h.role)&&identify(b)[0]===pc(h.root+5))types.push({q:'Which note in the first chord sits a half step below the next root?',goal:h.root+4,hint:'Find the major third of the first chord.',explain:h.label(h.root+4)+' leads up to '+h.label(h.root+5)+'. Try singing that move as you play both chords.',pair:true})
  if(!l.melody&&b&&b[0]!=a[0])types.push({q:'Where does the bass go after '+written(a[0])+'? Play the next bass note.',goal:b[0],hint:'The bass moves '+(b[0]>a[0]?'up':'down')+' by '+Math.abs(b[0]-a[0])+' half steps.',explain:'The bass moves from '+written(a[0])+' to '+written(b[0])+'.',listen:[a[0],b[0]]})
  if(h.root!=null&&pcs(a).length>=3)types.push({q:'Which note is the root of this chord?',goal:48+h.root,hint:'Try stacking the chord tones in thirds. The lowest sounding note can be different from the root.',explain:h.symbol+' has '+h.label(h.root)+' as its root and '+written(a[0])+' in the bass.',listen:a})
  if(b){let same=a.filter(n=>b.includes(n));if(same.length===1)types.push({q:'Which one note stays on the exact same piano key in both shapes?',goal:same[0],hint:'Listen to the two shapes and find the pitch they share in the same octave.',explain:written(same[0])+' can stay under one finger.',pair:true})}
  types.push({q:'In '+formatKey(key)+', play the fifth degree of the scale.',goal:home+7,hint:'Count seven half steps up from '+name(key)+'.',explain:h.label(home+7)+' is a perfect fifth above '+name(key)+'.',listen:[home,home+7]})
  if(top!=a[0])types.push({q:'What’s the highest note you hear in this voicing?',goal:top,hint:'Listen to the last note of the broken chord.',explain:'The top voice is '+written(top)+'. Try following that voice through the whole phrase.',listen:a})
  let which=(steps[i].turn||0)%types.length
  quiz=types[which];quiz.label=h.label;steps[i].turn=which+1;if(!fresh&&!dirty)source.steps[i].turn=which+1
  mode='quiz';render();cue()
 }
 function recall(){
  let listen=steps[i].notes
  quiz={full:true,found:[],listen,q:'Rebuild this voicing from memory.',explain:'You matched the spacing and octaves.',hint:'Listen again from the bass upward.'}
  mode='quiz';render();cue()
 }
 function cue(){
  if(quiz?.pair){pair();return}
  let a=quiz?.listen||steps[i].notes;hear(a,quiz?.full||quiz?.q.includes('highest')||quiz?.q.includes('bass go')?430:0)
 }
 function pair(){hear(steps[i].notes);if(steps[i+1])later(()=>steps[i+1].notes.forEach(n=>sound(n-60,1.1)),1050)}
 function render(){
  let a=steps[i].notes,b=steps[i+1]?.notes,h=theory(a,key,b),shared=b?a.filter(n=>b.includes(n)):[],common=b?pcs(a).filter(n=>pcs(b).includes(n)):[],delta=b?b[0]-a[0]:0
  let intro=b?(shared.length?'Keep '+shared.map(written).join(' · ')+' under the same fingers. ':common.length?'Both shapes use '+common.map(h.label).join(' and ')+', in different octaves. ':'No shared pitch classes. ')+(delta?'The bass moves '+(delta>0?'up':'down')+' '+Math.abs(delta)+' half step'+(Math.abs(delta)==1?'':'s')+' from '+written(a[0])+' to '+written(b[0])+'.':'The bass stays on '+written(a[0])+'.'):'Play the first chord again. Does this last sound feel settled or does it want to continue?'
  if(b){
   let moves=a.filter(n=>!shared.includes(n)).map(n=>[n,b.find(x=>!shared.includes(x)&&Math.abs(x-n)===1)]).filter(m=>m[1]!=null)
   if(moves.length)intro+=' Try these half steps separately. '+moves.map(m=>m.map(x=>h.label(x)+(Math.floor(x/12)-1)).join(' → ')).join(' · ')+'.'
  }
  if(l.melody)intro=b?'Next melody note · '+(delta===0?'Repeat the key.':(delta>0?'Up ':'Down ')+Math.abs(delta)+' half step'+(Math.abs(delta)===1?'':'s')+'.'):'Now try playing the phrase without looking.'
  let fingers=mode==='listen'&&l.melody&&originalShop(steps)
  let title=one('#lessonTitle')?.value??l.title
  box.innerHTML=`${fromShop||l.melody?'<button id=backSong>‹ Piano shop overview</button><p>Optional analysis · Use the arrows to inspect one step. Return to the song for guided practice.</p>':''}<div class="flex labHead"><input id=lessonTitle maxlength=65 aria-label="Lesson title"><button id=keep>Save lesson</button><button id=leave aria-label="Close lesson">×</button></div>
  <div class="flex homeKey"><label>Home key <select id=homeKey ${mode==='edit'?'disabled':''}>${Array.from({length:24},(_,j)=>`<option value="${j}" ${key==j?'selected':''}>${formatKey(j)}</option>`).join('')}</select></label><label>Transpose to <select id=transpose ${mode==='edit'?'disabled':''}>${Array.from({length:12},(_,j)=>`<option value="${j}" ${j===pc(key)?'selected':''}>${formatKey(j+(key>=12?12:0))}</option>`).join('')}</select></label><small>${i+1} of ${steps.length} · ${(steps[i].at/1000).toFixed(2)}s</small></div>
  ${mode!='quiz'?`<div id=sequence>${steps.map((s,j)=>{let x=theory(s.notes,key,steps[j+1]?.notes);return `<button data-j="${j}" class="${j==i?'current':''}"><strong>${x.symbol}</strong><small>${x.roman||written(s.notes[0])}</small></button>`}).join('')}</div>`:''}
  ${l.melody&&mode==='listen'?`<p>0:32–0:35 · Simplified excerpt. ${fingers?'Try the guide first for a slower, note-by-note start.':'Finger suggestions are available for the original notes in E.'}</p>${fingers?'<button id=guided>Guided practice</button>':''}<p></p><div class=lessonBar><button id=rightSlow class=primary>Right hand slow</button><button id=leftSlow>Left hand slow</button><button id=together>Both slow</button><button id=tempo>Both at tempo</button></div>`:''}
  <section class=idea>${mode=='quiz'?`<div class=tag>Recall · ${l.hits||0}/${l.tried||0} first try</div><h2>${quiz.q}</h2><p>${quiz.full?'Find all '+quiz.listen.length+' keys in the original octaves, one at a time.':'Play one note in any octave, or tap a key.'}</p><div class=lessonBar><button id=cue>Hear again</button><button id=hint>Hint</button><button id=another hidden>Another question</button></div>`:
  mode=='edit'?`<h2>Correct this voicing</h2><p>Tap keys to add or remove exact pitches. MIDI works here too.</p><p id=edited></p><div class=lessonBar><button id=apply class=primary>Apply</button><button id=audition>Hear edit</button><button id=remove ${steps.length<2?'disabled':''}>Skip this step</button></div>`:
  `<div class=tag>${h.roman?h.roman+' · ':''}${h.role}</div><h2>${h.symbol} · ${h.q}</h2><p>${l.melody?'Right hand · '+a.map(written).join(' · ')+(steps[i].left?.length?' &nbsp; / &nbsp; Left hand · '+steps[i].left.map(written).join(' · '):' · Let the left hand ring'):h.why}</p>
  ${fingers?`<div class=handTips><b>Suggested fingers</b><p>Right · ${shopNames[i]} · ${shopRH[i]} ${fingerNames[shopRH[i]]}</p>${steps[i].left.length?`<p>Left · ${steps[i].left.map((n,j)=>written(n)+' ('+shopLH[i][j]+')').join(' · ')}</p>`:''}<small>1 thumb · 2 index · 3 middle · 4 ring · 5 little. ${i===9?'If the octave feels wide, play just the low E.':i===5?'Release and move left for B4.':i===2?'Lift and repeat F♯ with the same finger.':'Use a comfortable reach.'}</small></div>`:''}
  <div class=lessonBar>${a.map(n=>`<button data-tone="${n}">${h.label(n)}${Math.floor(n/12)-1} <small>${h.degrees[pc(n-key)]}</small></button>`).join('')}</div>
  <small>Note · degree relative to ${name(key)}${h.outside.length?' · Outside the '+(key>=12?'natural minor':'major')+' scale: '+h.outside.map(h.label).join(', '):''}</small>
  <div class=lessonBar><button class=primary id=pair>${b?'Hear the change':'Hear chord'}</button><button id=broken>One by one</button><button id=all ${l.melody?"hidden":""}>Play progression</button><button id=recall>${l.melody?'Recall this note':'Play from memory'}</button>${l.melody?'<button id=singleQ>Single-note quiz</button>':''}<button id=edit>Edit notes</button></div>
  <p>${intro}</p>`}
  ${songAudio&&!shift?'<div class=lessonBar><button id=ref>Hear original here</button></div>':''}</section>
  <div id=labKeys></div><p id=response aria-live=polite></p>
  <div class=lessonBar><button id=back ${i==0?'disabled':''}>Previous</button><button id=forward>${b?'Next step':'Start over'}</button><button id=toggle class=primary>${mode=='listen'?'Quiz me':'Explore'}</button><button id=midiLesson>${access?'Disconnect MIDI':'Connect MIDI'}</button></div>
  <small id=labNote>${access?'MIDI on. ':''}Key and chord names are suggestions. Home key changes the analysis. Transpose moves the notes. Saved lessons keep notes and scores on this device, without the source recording.</small>`
  if(one('#guided'))one('#guided').onclick=()=>{close();go(0);startGuide()}
  if(one('#rightSlow')){
   for(let [id,rate,right,left] of [['rightSlow',2.2,true,false],['leftSlow',2.2,false,true],['together',2.2,true,true],['tempo',1,true,true]]){
    one('#'+id).onclick=()=>{
     hush()
     if(muted){one('#response').textContent='Turn sound on in the top bar first.';return}
     let buttons=[...box.querySelectorAll('[data-j]')]
     steps.forEach((step,j)=>later(()=>{
      buttons.forEach((btn,k)=>btn.classList.toggle('sounding',k===j))
      buttons[j].scrollIntoView({block:'nearest',inline:'nearest'})
      let keys=right?[...step.notes]:[]
      if(left)keys.push(...(step.left||[]))
      if(right)step.notes.forEach(n=>sound(n-60,Math.max(.09,((steps[j+1]?.at??3400)-step.at)*rate/900)))
      if(left)step.left?.forEach(n=>sound(n-60,1.3*rate,.55))
      if(keys.length)one('#response').textContent=fingers?[right?'Right · '+shopNames[j]+' ('+shopRH[j]+')':'',left&&step.left.length?'Left · '+step.left.map((n,k)=>written(n)+' ('+shopLH[j][k]+')').join(' · '):''].filter(Boolean).join(' / '):keys.map(written).join(' · ')
      for(let k of one('#labKeys').querySelectorAll('[data-k]'))k.classList.toggle('lit',keys.includes(+k.dataset.k))
     },(step.at-steps[0].at)*rate))
     later(()=>{buttons.forEach(btn=>btn.classList.remove('sounding'));paint();one('#response').textContent='Try the first five notes from memory.'},(steps.at(-1).at-steps[0].at+580)*rate)
    }
   }
  }
  one('#lessonTitle').value=title;one('#lessonTitle').oninput=()=>dirty=true
  if(one('#backSong'))one('#backSong').onclick=()=>{close();shopSong()}
  one('#leave').onclick=close;one('#keep').onclick=persist
  one('#transpose').onchange=e=>transpose(+e.target.value)
  one('#homeKey').onchange=e=>{key=+e.target.value;dirty=true;move(i)}
  one('#back').onclick=()=>move(i-1);one('#forward').onclick=()=>move((i+1)%steps.length)
  if(one('#singleQ'))one('#singleQ').onclick=question
  if(one('#recall'))one('#recall').onclick=recall
  if(mode==='listen'&&l.melody){
   one('#toggle').textContent='Play whole melody'
   one('#toggle').onclick=()=>{
    l.title=one('#lessonTitle').value;l.at=i;l.key=key
    let frames=steps.map(s=>({t:s.at,left:[],right:s.notes.slice()}))
    let resume=()=>practice(fresh?l:source,fresh,withSource,fromShop,fresh?null:l)
    close();shopSong(0,access,{frames,back:resume})
   }
  }else one('#toggle').onclick=()=>mode=='listen'?question():move(i)
  one('#midiLesson').onclick=async()=>{
   if(access){disconnect();render();return}
   try{let m=await keyboardAccess();if(!alive)return;access=m
    for(let port of midiInputs(m))port.onmidimessage=({data:[cmd,n,v]})=>{if((cmd&240)==144&&v){answer(n);one('#labNote').textContent='MIDI · '+written(n)}}
    render()
   }catch(e){if(alive)one('#response').textContent=midiIssue(e).join(' · ')}
  }
  if(songAudio&&!shift)one('#ref').onclick=originalClip
  box.querySelectorAll('[data-j]').forEach(btn=>btn.onclick=()=>{move(+btn.dataset.j);cue()})
  one('.current')?.scrollIntoView({block:'nearest',inline:'center'})
  if(mode=='quiz'){
   one('#cue').onclick=cue;one('#hint').onclick=()=>one('#response').textContent=quiz.hint
   one('#another').hidden=!quiz.solved;one('#another').onclick=question
  }else if(mode=='edit'){
   one('#apply').onclick=()=>{steps[i].notes=edit.slice();dirty=true;move(i)}
   one('#audition').onclick=()=>hear(edit)
   one('#remove').onclick=()=>{steps.splice(i,1);dirty=true;move(Math.min(i,steps.length-1))}
  }else{
   one('#pair').onclick=pair;one('#broken').onclick=()=>hear(a,350)
   one('#edit').onclick=()=>{hush();edit=a.slice();mode='edit';render()}
   one('#all').onclick=()=>{hush();steps.forEach((s,j)=>later(()=>{box.querySelectorAll('[data-j]').forEach((btn,k)=>btn.classList.toggle('sounding',k==j));s.notes.forEach(n=>sound(n-60))},j*900));later(()=>box.querySelector('.sounding')?.classList.remove('sounding'),steps.length*900)}
   box.querySelectorAll('[data-tone]').forEach(btn=>btn.onclick=()=>hear([+btn.dataset.tone]))
  }
  let lo=mode=='edit'?21:Math.min(48,12*Math.floor((a[0]??48)/12)),hi=mode=='edit'?108:Math.max(71,12*Math.ceil((a.at(-1)+1)/12)-1)
  if(l.melody&&mode==='listen'){
   let all=steps.flatMap(step=>step.notes.concat(step.left||[]))
   lo=12*Math.floor(Math.min(...all)/12);hi=12*Math.ceil((Math.max(...all)+1)/12)-1
  }
  if(quiz&&!quiz.full){lo=48;hi=71}
  let parent=one('#labKeys'),count=0
  for(let n=lo;n<=hi;n++)if(name(n).length===1)count++
  let pos=0,board=document.createElement('div');board.style.minWidth=count*22+'px';parent.append(board)
  for(let n=lo;n<=hi;n++){
   let blk=name(n).length>1,k=document.createElement('button');k.dataset.k=n;k.className=blk?'ebony':'';k.style.left=100*(pos-(blk?.32:0))/count+'%';k.style.width=100*(blk?.64:1)/count+'%';k.textContent=blk?'':name(n)+(n%12?'':Math.floor(n/12)-1);k.setAttribute('aria-label',written(n))
   k.onclick=()=>{sound(n-60);answer(n)};board.append(k);if(!blk)pos++
  }
  paint();parent.scrollLeft=Math.max(0,(a[0]-lo)*12-42)
 }
 render()
}
