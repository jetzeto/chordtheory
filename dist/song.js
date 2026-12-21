// A song owns its route. The note inspector stays available as a side trip.
const shopStages=['Right hand','Left hand','Both hands','Opening chords']
const shopGoals=['Learn two short phrases and join them from memory.','Play the five left-hand shapes under the melody.','Bring the melody and its accompaniment together.','Go back to the earlier groove and follow the moving inner voice.']
function shopNext(){return shopStages.findIndex((_,j)=>!data.shopChecks?.[j])}
function shopTitle(){return shopStages[shopNext()]||'Review both excerpts'}
function shopDone(j,manual=false){
 data.shopChecks??={}
 data.shopChecks[j]=manual?'self':'played'
 if(!manual)data.days[day()]=(data.days[day()]||0)+1
 save()
}
function shopName(n){return 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[pc(n)]+(Math.floor(n/12)-1)}
function shopSong(stage=-1,carry=null,custom=null){
 silenceStudy();original?.stop();seq.forEach(clearTimeout);off()
 if(midi)for(let p of midi.inputs.values())p.onmidimessage=null
 let box=document.createElement('dialog');box.id='musicLab';box.className='guide songBook'
 document.body.append(box);box.showModal()
 let pulse=null,testing=false
 let one=s=>box.querySelector(s),ports=carry,alive=true,waiting=false,timers=[],demo=false,idx=0,found=new Set(),frames=[],memory=false
 function quiet(){pulse?.stop();pulse=null;testing=false;timers.forEach(clearTimeout);timers=[];demo=false}
 function detach(){if(ports)for(let p of ports.inputs.values())p.onmidimessage=null}
 function close(){
  if(!alive)return
  alive=false;quiet();detach();box.remove();practiceClose=null
  if(tab===0){home();showShelf()}else if(tab===2){$('.shelf')?.remove();showShelf()}
 }
 practiceClose=close
 box.oncancel=e=>{e.preventDefault();if(stage<0||custom)leave();else overview()}
 function leave(){close();custom?.back()}
 function head(){
  box.innerHTML='<div class="flex labHead"><b>Piano shop</b><button id=exitSong aria-label="Close song">×</button></div>'
  one('#exitSong').onclick=leave;box.scrollTop=0
 }
 function overview(){
  quiet();detach();stage=-1;head()
  let next=shopNext()
  box.insertAdjacentHTML('beforeend',`<section class="idea songNow"><small>${next<0?'Review':'Up next · '+(next<3?'0:32–0:35':'0:14–0:17')}</small>
  <h2>${shopTitle()}</h2><p>${shopGoals[next]||'You’ve covered the two available excerpts. Try each one without the highlights.'}</p>
  <button class=primary id=continueSong>${next<0?'Review both hands':next===0&&data.shopPart?'Continue right hand':'Start '+shopTitle().toLowerCase()}</button>
  ${next===0?'<button id=already>I can play the right hand from memory</button>':''}</section>
  <button class=songRow id=shapeStart><b>Learn the three chords</b><span>Shapes and timing →</span></button>
  <p>Two simplified excerpts are ready. The rest of the performance, including the transitions, is still missing.</p>
  <h3>Melody · 0:32–0:35</h3>
  ${shopStages.map((s,j)=>`${j===3?'<h3>Earlier groove · 0:14–0:17</h3>':''}<button class="songRow" data-stage="${j}"><b>${j+1} &nbsp; ${s}</b><span>${data.shopChecks?.[j]?'✓ Review':j===next?'Up next →':'Practice →'}</span></button>`).join('')}
  <details><summary>Optional · Notes, theory and quizzes</summary><p>Inspect one note or chord at a time, edit the notes or transpose. Your guided progress stays here.</p>
  <div class=lessonBar><button id=anMel>Right-hand melody</button><button id=anGroove>Descending line</button></div></details>`)
  one('#shapeStart').onclick=()=>goStage(3)
  one('#continueSong').onclick=()=>goStage(next<0?2:next)
  if(one('#already'))one('#already').onclick=()=>{shopDone(0,true);goStage(1)}
  box.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>goStage(+b.dataset.stage))
  one('#anMel').onclick=()=>{close();openExample(0)}
  one('#anGroove').onclick=()=>{close();openExample(1)}
 }
 function goStage(j){
  if(j===0&&!custom){close();startGuide(data.shopChecks?.[0]?0:data.shopPart||0);return}
  stage=j;memory=!!custom;exercise()
 }
 function exercise(){
  quiet();head();idx=0;found.clear()
  frames=custom?custom.frames:stage===3?examples[1][2].map((ns,j)=>({t:j*1000,left:ns.slice(0,1),right:ns.slice(1)})):shopPhrase.map(([t,right,left],j)=>({t,left,right:stage===1?[]:right,j})).filter(f=>f.left.length||f.right.length)
  box.insertAdjacentHTML('beforeend',`<button id=mapBack>‹ ${custom?'Back to analysis':'Song overview'}</button>
  <section class=idea><small>${custom?'Phrase practice':stage===3?'0:14–0:17 · E major':'0:32–0:35 · E major'}</small>
  <h2>${custom?'Play the whole melody':shopStages[stage]}</h2>
  <p id=taskIntro>${custom?'Play the entire phrase in order. Each correct strike advances the exercise.':stage===1?'Listen once, then play each group with your left hand. B2–F♯3–A3 appears twice. Release and strike it again.':stage===2?'Start the two hands together. When only the melody changes, let the left hand ring.': 'Play three chords. Listen for A♯ → A → G♯ below the repeating high E.'}</p>
   ${custom?'':'<div class=lessonBar id=modeBar><button class=primary id=rhythm>Practice timing</button><button id=quizShapes>Name the shape</button></div><div id=pulse hidden></div><div id=harmony></div><div id=nameTest hidden></div>'}
  <div class=lessonBar><button id=demoSong>Hear slowly</button><button id=attach>Connect MIDI</button><button id=hideKeys></button></div>
  <progress max="${frames.length}" value=0></progress><div class=guideCue aria-live=polite></div>
  <div id=hands></div><p id=response aria-live=polite></p>
  <small id=pitchOnly>${!custom&&stage!==3?'Suggested fingers in parentheses, from 1 (thumb) to 5 (little). ':''}Play together or tap one key at a time. Only pitches and order are checked.</small></section>
  <div class=lessonBar><button id=again>Start again</button><button class=primary id=advance hidden></button></div>`)
  one('#mapBack').onclick=custom?leave:overview
  one('#again').onclick=exercise
  if(!custom){
   function switchMode(){
    quiet();found.clear();memory=false
    for(let q of ['#modeBar','#demoSong','#hideKeys','#again','#pitchOnly','#taskIntro'])one(q).hidden=true
    box.scrollTop=0
   }
   one('#rhythm').onclick=()=>{
    switchMode();one('#pulse').hidden=false
    pulse=pulsePractice(box,stage,frames,paint,exercise);paint(0)
   }
   one('#quizShapes').onclick=()=>{
    switchMode();testing=true;one('#nameTest').hidden=false
    shapeQuiz(box,frames,stage,paint,exercise)
   }
  }
  one('#hideKeys').onclick=()=>{quiet();memory=!memory;paint(idx)}
  one('#demoSong').onclick=listen
  one('#advance').onclick=custom?leave:()=>{let next=shopNext();if(next>=0&&next===stage+1)goStage(next);else overview()}
  one('#attach').onclick=async()=>{
   if(ports||waiting)return
   waiting=true
   try{let p=await keyboardAccess();if(!alive||stage<0)return;ports=p;bind()}
   catch(err){if(alive&&one('#response'))one('#response').textContent=midiIssue(err).join(' · ')}
   finally{waiting=false}
  }
  for(let hand of ['left','right']){
   let ns=frames.flatMap(f=>f[hand]);if(!ns.length)continue
   let lo=12*Math.floor(Math.min(...ns)/12),hi=12*Math.ceil((Math.max(...ns)+1)/12)-1
   if(!custom&&hand==='left'&&stage!==3)hi=62
   let total=Math.floor((hi-lo+1)/12)*7+(hi===62?2:0),pos=0
   let row=document.createElement('div');row.className='songHand '+hand
   row.innerHTML='<b></b><div class=keyScroll><div class=keybed></div></div>'
   let board=row.querySelector('.keybed');board.style.minWidth=total*20+'px'
   for(let n=lo;n<=hi;n++){
    let black=shopName(n).includes('♯'),b=document.createElement('button')
    b.className=black?'blackKey':'';b.dataset.pitch=n;b.setAttribute('aria-label',(hand==='left'?'Left ':'Right ')+shopName(n))
    b.style.left=100*(pos-(black?.32:0))/total+'%';b.style.width=100*(black?.64:1)/total+'%'
    b.onclick=()=>{if(!demo&&idx<frames.length){sound(n-60);strike(n)}}
    if(!black)pos++;board.append(b)
   }
   one('#hands').append(row)
  }
  bind();paint(0)
 }
 function bind(){
  if(!ports)return
  one('#attach').textContent='MIDI connected';one('#attach').dataset.ready='yes'
  for(let p of midiInputs(ports))p.onmidimessage=({data:[c,n,v],timeStamp})=>{if((c&240)===144&&v){if(pulse)pulse.strike(n,timeStamp||performance.now());else strike(n)}}
 }
 function paint(j){
  let f=frames[j],hidden=memory&&!demo
  one('progress').value=j
  one('#demoSong').textContent=demo?'Stop':'Hear slowly'
  one('#hideKeys').textContent=memory?'Show notes':'Hide notes'
  one('#advance').hidden=!!f
  one('.guideCue').textContent=f?(demo?'Listen':'Play')+' · '+(j+1)+' of '+frames.length:'Passage complete'
  for(let hand of ['left','right']){
   let row=one('.'+hand+'.songHand');if(!row)continue
   let ns=f?.[hand]||[],label=hand==='left'?'Left':'Right'
   let fingers=f&&!custom&&stage!==3?(hand==='left'?shopLH[f.j]:[shopRH[f.j]]):[]
   row.querySelector('b').textContent=label+' · '+(!f?'Done':hidden?'From memory':ns.length?ns.map((n,k)=>shopName(n)+(fingers[k]?' ('+fingers[k]+')':'')).join('  '):'Let it ring')
   for(let b of row.querySelectorAll('button')){
    let n=+b.dataset.pitch,lit=ns.includes(n)&&!hidden,hit=!demo&&found.has(n)
    b.classList.toggle('target',lit);b.classList.toggle('hit',hit)
    b.textContent=hit?'✓':lit?shopName(n).replace(/\d/g,''):n%12===0?shopName(n):''
   }
  }
  one('#response').textContent=demo?'Follow the highlighted notes.':!f?custom?'You played the entire phrase.':stage===1?'Now put these shapes under the melody.':stage===2?'You joined the hands. Try it once more with the notes hidden.':'The inner line moves down in half steps.':hidden?'Play from memory. Show notes for a hint.':!custom&&stage!==3&&f.j===9?'If the octave feels wide, tap each note separately.':'Play all the highlighted keys to continue.'
  if(!custom&&f){
   let chord=lessonChord(stage,f,j)
   one('#harmony').innerHTML='<b>'+chord[0]+'</b>'+(pulse||hidden?'':'<p>'+chord[1]+'</p>')
  }else if(!custom)one('#harmony').textContent=''
  if(pulse){one('#response').textContent='';one('.guideCue').textContent='';return}
  if(!f)one('#advance').textContent=custom?'Back to analysis':shopNext()===stage+1?'Next · '+shopStages[stage+1]:'Song overview'
 }
 function strike(n){
  if(pulse||testing||demo||idx>=frames.length)return
  let f=frames[idx],ns=f.left.concat(f.right)
  if(!ns.includes(n)){one('#response').textContent='You played '+shopName(n)+'. Try again. Your place is saved for this attempt.';return}
  found.add(n)
  if(ns.every(k=>found.has(k))){
   idx++;found.clear()
   if(idx===frames.length&&!custom)shopDone(stage)
  }
  paint(idx)
 }
 function listen(){
  if(demo){quiet();paint(idx);return}
  if(muted){one('#response').textContent='Turn sound on in the main header first.';return}
  demo=true;let delay=0
  frames.forEach((f,j)=>{
   let hit=()=>{paint(j);f.left.forEach(n=>sound(n-60,1.25,.72));f.right.forEach(n=>sound(n-60,.65))}
   if(!delay)hit();else timers.push(setTimeout(hit,delay))
   delay+=Math.max(400,Math.min(1700,((frames[j+1]?.t??f.t+550)-f.t)*1.9))
  })
  timers.push(setTimeout(()=>{quiet();paint(idx)},delay))
 }
 if(stage<0)overview();else goStage(stage)
}
