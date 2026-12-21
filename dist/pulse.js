// Teaching grid for the simplified excerpts, not a tempo estimate from the video.
const lessonBeats=[0,.5,1,1.25,1.5,2,3,3.5,4,5,6]
const grooveChords=[
 ['F♯7','F♯ in the bass. A♯ is the major third, C♯ the fifth and E the minor seventh. Listen for the pull toward B.'],
 ['A/B','Play A major (A, C♯, E) over a B bass. Keep C♯ and E in place and lower A♯ to A. This also sounds like B9sus4 without its fifth.'],
 ['E','Keep E on top. Move A down to G♯ and C♯ down to B. G♯ is the major third that makes this sound like E major.']
]
function lessonChord(stage,f,j){
 if(stage===3)return grooveChords[j]
 if(f.j<2)return ['F♯7/E','E is the lowest note. The seventh is in the bass, so this is third inversion. Find F♯, A♯ and C♯ above it.']
 if(f.j<9)return ['B7 shell','B, F♯ and A give the root, fifth and minor seventh. The third is missing. Listen to how the melody colors this open shape.']
 if(f.j===9)return ['E octave + fifth','E, B and E give a root and fifth. There’s no third yet. Listen for G♯ in the next shape.']
 return ['E major','The left hand gives E and G♯. The melody adds B to complete the major triad.']
}
function pulseScore(targets,hits,beat,tap){
 let extra=0,missing=0,spread=0,early=0,late=0,good=0
 let windowMs=Math.min(255,beat*.32),tolerance=Math.min(125,beat*.135)
 let groups=targets.map(x=>({...x,got:[],need:tap?[0]:x.left.concat(x.right)}))
 for(let h of hits){
  let g=groups.filter(x=>x.need.includes(h.n)&&Math.abs(h.t-x.t)<=windowMs).sort((a,b)=>Math.abs(h.t-a.t)-Math.abs(h.t-b.t))[0]
  if(!g||g.got.some(y=>y.n===h.n)){extra++;continue}
  g.got.push(h)
 }
 let results=groups.map((g,i)=>{
  let delta=g.got.map(h=>h.t-g.t),mean=delta.reduce((a,b)=>a+b,0)/(delta.length||1)
  let missed=g.need.filter(n=>!g.got.some(h=>h.n===n))
  let label='On time'
  if(missed.length){missing++;label=tap?'Missed':'Missing '+missed.map(shopName).join(' ')}
  else if(Math.max(...delta)-Math.min(...delta)>100){spread++;label='Keys apart by '+Math.round(Math.max(...delta)-Math.min(...delta))+' ms'}
  else if(mean< -tolerance){early++;label=Math.round(-mean)+' ms early'}
  else if(mean>tolerance){late++;label=Math.round(mean)+' ms late'}
  else good++
  return label
 })
 let tip=missing?'Slow down and listen for the missing entries.':spread?'Play each highlighted group as one sound. Let both hands land together.':early>late?'Wait a little longer for the click.':late?'Prepare the next shape before the click.':extra?'Leave space between attacks.': 'Try it again without watching the beat strip.'
 return {good,extra,results,tip}
}
function pulsePractice(root,stage,frames,paint,exit){
 const one=s=>root.querySelector(s)
 let running=false,mode='',hits=[],beat=1000,start=0,tasks=[],bus=null,targets=[],endBeat
 let looping=false,passes=0,total=0,best=0,extras=0,session=0,issues=[],last=null
 let settings=one('#pulse')
 settings.innerHTML=`<div class=lessonBar><button id=free>‹ Free practice</button><label>Tempo <select id=bpm>${[40,50,60,70,80,90,100].map(n=>'<option '+(n===50?'selected':'')+'>'+n+'</option>').join('')}</select> BPM</label></div>
 ${stage===2?'<label><input type=checkbox id=landings checked> Only where both hands land</label>':''}
 <label class=loopChoice><input type=checkbox id=repeatMidi checked> Loop MIDI · count in once</label>
 <p id=pulseIntro></p><div class=beatStrip></div>
 <div id=loopReport aria-live=polite hidden></div>
 <div id=pulseCue aria-live=polite></div><small id=upNext></small>
 <div class=lessonBar><button id=hearTime>Listen first</button><button id=tapTime>Tap rhythm</button><button id=playTime>Play on MIDI</button><button id=cancelTime hidden>Stop</button></div>
 <button class=primary id=pad hidden>Tap here</button><div id=timingResult></div>`
 one('#repeatMidi').checked=data.loopMidi!==false
 one('#repeatMidi').onchange=()=>{data.loopMidi=one('#repeatMidi').checked;save()}
 const solo=()=>stage===2&&one('#landings').checked
 function arrange(){
  beat=60000/(+one('#bpm').value)
  targets=frames.map((f,j)=>({...f,j,beat:stage===3?j*2:lessonBeats[f.j]})).filter(f=>!solo()||f.left.length)
  endBeat=stage===3?6:8
  for(let f of targets)f.t=f.beat*beat
  one('#pulseIntro').textContent='Four clicks count you in. '+(stage===3?'Change chords every two beats.':stage===1||solo()?'Play on beats 1 and 2, then 1, 2 and 3 of the next bar.':'Follow the short run on beat 2. Blue marks the left hand and green the right.')+' This is a simplified practice rhythm.'
  one('.beatStrip').innerHTML=Array.from({length:endBeat},(_,i)=>`<span>${i%4+1}${targets.filter(f=>Math.floor(f.beat)===i).map(f=>['left','right'].map(h=>f[h].length?`<i class=${h} style="left:${6+(f.beat-i)*90}%"></i>`:'').join('')).join('')}</span>`).join('')
  one('#pulseCue').textContent='Tap once per marked moment, even when two dots line up.'
  one('#loopReport').hidden=true;one('#timingResult').innerHTML='';one('#upNext').textContent=''
 }
 function stop(){
  running=false;session++;document.removeEventListener('visibilitychange',pauseHidden);one('#upNext').textContent='';tasks.forEach(clearTimeout);tasks=[]
  if(bus)bus.disconnect();bus=null
  for(let b of settings.querySelectorAll('button,select,input'))b.disabled=false
  for(let b of settings.querySelectorAll('.beatStrip span'))b.classList.remove('on')
  one('#cancelTime').hidden=one('#pad').hidden=true
  for(let b of settings.querySelectorAll('#hearTime,#tapTime,#playTime'))b.hidden=false
 }
 function strike(n,t){
  if(!running||mode==='hear')return
  let rel=t-start
  if(rel>=-Math.min(255,beat*.32)){
   hits.push({n:mode==='tap'?0:n,t:rel})
   if(mode==='tap')one('#pad').textContent='Tap · '+hits.length
  }
 }
 function tone(when,hz,volume,duration){
  let o=ctx.createOscillator(),g=ctx.createGain()
  o.frequency.value=hz;g.gain.setValueAtTime(.00001,when);g.gain.exponentialRampToValueAtTime(volume,when+.006);g.gain.exponentialRampToValueAtTime(.00001,when+duration)
  o.connect(g).connect(bus);o.start(when);o.stop(when+duration+.01)
 }
 function later(fn,ms){
  let token=session
  let id=setTimeout(()=>{tasks=tasks.filter(x=>x!==id);if(running&&token===session)fn()},Math.max(0,start+ms-performance.now()))
  tasks.push(id)
 }
 function chordAt(i){let f=targets[i];return lessonChord(stage,f,f.j)[0]}
 function details(r){
  one('#timingResult').innerHTML='<p>'+r.tip+'</p><details><summary>Check each entry</summary>'+r.results.map((s,i)=>'<p>'+(i+1)+' · '+chordAt(i)+' · '+s+'</p>').join('')+'</details>'
 }
 function finishPass(pass){
  let length=endBeat*beat,base=pass*length,cut=base+length-(looping?beat*.5:0)
  // Reserve the pickup just before the next downbeat for the next pass.
  let played=hits.filter(h=>h.t<cut).map(h=>({n:h.n,t:h.t-base}))
  hits=hits.filter(h=>h.t>=cut)
  let r=pulseScore(targets,played,beat,mode==='tap')
  if(!looping){
   stop();paint(targets[0].j)
   one('#pulseCue').textContent=r.good+' / '+targets.length+' on time · '+r.extra+(r.extra===1?' extra strike':' extra strikes')
   details(r);return
  }
  last=r;passes++;total+=r.good;extras+=r.extra;best=Math.max(best,r.good)
  r.results.forEach((label,i)=>{if(label!=='On time')issues[i]++})
  let k=r.results.findIndex(label=>label!=='On time')
  let advice=r.extra?'One strike per key. Avoid extra notes.':'Keep the same pulse.'
  if(k>=0){
   let label=r.results[k]
   let tip=label.startsWith('Missing')?'Include '+label.slice(8):label.startsWith('Keys')?'Land the keys together':label.endsWith('early')?'Wait for the beat':'Prepare a little sooner'
   advice='#'+(k+1)+' · '+chordAt(k)+' · '+tip+(label.startsWith('Missing')?'':' ('+label+')')
  }
  if(!played.length)advice='Come back in on 1 with '+chordAt(0)+'.'
  one('#loopReport').innerHTML='<b>Pass '+passes+' · '+r.good+'/'+targets.length+' on time'+(r.extra?' · '+r.extra+' extra':'')+'</b><br>'+advice
 }
 function halt(){
  stop();paint(targets[0].j)
  if(looping&&last){
   one('#pulseCue').textContent=passes+(passes===1?' pass':' passes')+' · Best '+best+'/'+targets.length+' · '+Math.round(100*total/(passes*targets.length))+'% on time · '+extras+' extra'
   let i=issues.indexOf(Math.max(...issues))
   details({...last,tip:issues[i]?'Focus on entry '+(i+1)+' ('+chordAt(i)+'). It needed work on '+issues[i]+' of '+passes+' passes.':last.tip})
   one('#timingResult summary').textContent='Last completed pass'
  }else{arrange();one('#pulseCue').textContent='Stopped. Ready when you are.'}
 }
 function pauseHidden(){if(document.hidden&&running)halt()}
 function schedule(pass,t0){
  const base=pass*endBeat*beat
  for(let i=pass===0?-4:0;i<endBeat;i++){
   tone(t0+(base+i*beat)/1000,i%4===0?1350:910,.095,.065)
   later(()=>{
    one('#pulseCue').textContent=i<0?'Get ready · '+(-i):(looping?'Pass '+(pass+1):mode==='tap'?'Tap':mode==='midi'?'Play':'Listen')+' · Beat '+(i%4+1)
    settings.querySelectorAll('.beatStrip span').forEach((b,j)=>b.classList.toggle('on',j===i))
   },base+i*beat)
  }
  targets.forEach((f,i)=>{
   if(mode==='hear')for(let n of f.left.concat(f.right))tone(t0+f.t/1000,440*2**((n-69)/12),.12,Math.min(1.55,((targets[i+1]?.t??beat*endBeat)-f.t)/750))
   later(()=>{
    paint(f.j)
    let next=targets[i+1]||(looping?targets[0]:null)
    one('#upNext').textContent=next?'Next · '+(stage===2&&!solo()?next.right.map(shopName).join(' '):lessonChord(stage,next,next.j)[0])+' · '+(Number.isInteger(next.beat)?'beat '+(next.beat%4+1):'between beats'):'Last entry'
   },base+f.t)
  })
  let end=base+endBeat*beat
  if(looping)later(()=>schedule(pass+1,t0),end-beat)
  later(()=>{
   if(mode==='hear'){stop();paint(targets[0].j);one('#pulseCue').textContent='Your turn. Tap once for each group you heard.';return}
   finishPass(pass)
  },end-(looping?beat*.5:0))
 }
 async function run(which){
  if(running)return
  if(muted){one('#pulseCue').textContent='Turn sound on in the main header first.';return}
  if(which==='midi'&&!root.querySelector('#attach').dataset.ready){one('#pulseCue').textContent='Connect MIDI below or use Tap rhythm.';return}
  looping=which==='midi'&&one('#repeatMidi').checked
  let token=++session
  passes=total=best=extras=0;last=null
  document.addEventListener('visibilitychange',pauseHidden)
  running=true;mode=which;hits=[];arrange();one('#pad').textContent='Tap here'
  issues=targets.map(()=>0)
  if(looping){one('#loopReport').hidden=false;one('#loopReport').textContent='Keep playing through each repeat. Press Stop for your summary.'}
  for(let b of settings.querySelectorAll('select,input,#free'))b.disabled=true
  for(let b of settings.querySelectorAll('#hearTime,#tapTime,#playTime'))b.hidden=true
  one('#cancelTime').hidden=false;one('#pad').hidden=which!=='tap'
  try{
   ctx??=new AudioContext();await ctx.resume()
   if(token!==session||!running||!settings.isConnected)return
   bus=ctx.createGain();bus.connect(ctx.destination)
   let t0=ctx.currentTime+.12+4*beat/1000
   start=performance.now()+(t0-ctx.currentTime+(ctx.outputLatency||0))*1000
   schedule(0,t0)
  }catch(e){stop();one('#pulseCue').textContent='Audio could not start. Try again.'}
 }
 one('#pad').onpointerdown=e=>{e.preventDefault();strike(0,e.timeStamp)}
 one('#pad').onkeydown=e=>{if(!e.repeat&&[' ','Enter'].includes(e.key)){e.preventDefault();strike(0,e.timeStamp)}}
 one('#cancelTime').onclick=halt
 one('#free').onclick=exit
 one('#bpm').onchange=arrange
 if(one('#landings'))one('#landings').onchange=arrange
 one('#hearTime').onclick=()=>run('hear');one('#tapTime').onclick=()=>run('tap');one('#playTime').onclick=()=>run('midi')
 arrange()
 return {strike,stop}
}
function shapeQuiz(box,frames,stage,paint,exit){
 let one=s=>box.querySelector(s),area=one('#nameTest'),score=0,idx=0
 let choices=stage===3?[0,1,2]:[0,1,frames.length-2,frames.length-1],order=choices.slice()
 for(let k=order.length-1;k>0;k--){let r=Math.floor(Math.random()*(k+1));[order[k],order[r]]=[order[r],order[k]]}
 function ask(){
  let j=order[idx],f=frames[j],correct=lessonChord(stage,f,j),tried=false
  paint(j)
  one('#harmony').hidden=true
  one('.guideCue').textContent='Shape '+(idx+1)+' of '+order.length
  one('#response').textContent='Which name fits the highlighted notes?'
  area.innerHTML='<b>Name this shape</b><div class=lessonBar></div><p aria-live=polite></p><div class=lessonBar><button id=hearShape>Hear shape</button><button id=nextShape class=primary hidden>Next shape</button><button id=exitQuiz>Free practice</button></div>'
  for(let k of choices){
   let btn=document.createElement('button'),choice=lessonChord(stage,frames[k],k)
   btn.textContent=choice[0];area.querySelector('.lessonBar').append(btn)
   btn.onclick=()=>{
    if(k!==j){
     tried=true;btn.disabled=true
     area.querySelector('p').textContent='Try again. Compare the bass and the other notes with '+choice[0]+' ('+frames[k].left.concat(frames[k].right).map(shopName).join(' ')+').';return
    }
    if(!tried)score++
    for(let b of area.querySelector('.lessonBar').children)b.disabled=true
    area.querySelector('p').textContent='Yes · '+correct[0]+'. '+correct[1]
    one('#response').textContent=score+' of '+(idx+1)+' named on the first try.'
    one('#nextShape').hidden=false
    if(idx===order.length-1)one('#nextShape').textContent='Practice these shapes'
   }
  }
  one('#hearShape').onclick=()=>f.left.concat(f.right).forEach(n=>sound(n-60,1.25))
  one('#exitQuiz').onclick=exit
  one('#nextShape').onclick=()=>{idx++;if(idx===order.length)exit();else ask()}
 }
 ask()
}
