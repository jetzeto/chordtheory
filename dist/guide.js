// Suggestions for this arrangement only. Transposition changes the black-key layout.
const shopRH=[1,2,2,3,4,1,2,3,4,3,1]
const shopLH=[[5,4,2,1],[],[5,2,1],[],[],[],[],[],[5,2,1],[5,2,1],[5,1]]
const fingerNames=['','thumb','index','middle','ring','little']
const shopNames=['E5','F♯5','F♯5','G5','G♯5','B4','C♯5','E5','F♯5','E5','B4']
const fingerParts=['Your first five notes','Land on B4','Join the two parts','Try it from memory']
function originalShop(steps){
 return steps.length===shopPhrase.length&&steps.every((s,j)=>s.notes.join()===shopPhrase[j][1].join()&&s.left?.join()===shopPhrase[j][2].join())
}
function startGuide(part=data.shopPart||0){
 silenceStudy();off()
 let dlg=document.createElement('dialog');dlg.id='musicLab';dlg.className='guide'
 document.body.append(dlg)
 let access=null,waiting=false,at,first,end,done,preview=false,timers=[],revealed=false,active=true
 let el=s=>dlg.querySelector(s)
 function stopPlay(){timers.forEach(clearTimeout);timers=[];preview=false}
 function close(){
  active=false;stopPlay()
  if(access)for(let p of access.inputs.values())p.onmidimessage=null
  practiceClose=null;dlg.remove()
  if(tab===0)home(),showShelf()
 }
 practiceClose=close;dlg.oncancel=e=>{e.preventDefault();close()};dlg.showModal()
 function draw(){
  stopPlay();first=part===1?5:0;end=part===0?5:11;at=first;done=false;revealed=false
  data.shopPart=part;save()
  dlg.innerHTML=`<div class="flex labHead"><b>Piano shop · Right hand</b><button id=overviewGuide>Song overview</button><button id=leave aria-label="Close practice">×</button></div>
   <div class=lessonBar>${fingerParts.map((p,j)=>`<button data-part="${j}" aria-pressed="${part===j}">${['1 · Climb','2 · Leap','3 · Join','4 · Recall'][j]}</button>`).join('')}</div>
   <section class=idea><small>Step ${part+1} of 4 · E major</small><h2>${fingerParts[part]}</h2>
   <p>${['Listen once. Find middle C, then the next C to the right. E5 is two white keys beyond that. Start without pedal.','Release G♯5 and move your hand left. Land with your thumb on B4, the white key just below C5.','Play at your own speed. Let go of the repeated F♯ between strikes. Move your hand for the leap.','Play the same eleven notes without the numbers. Take as much time as you need.'][part]}</p>
   <div class=lessonBar><button id=hearGuide>▶ Hear slowly</button><button id=linkGuide>${access?'MIDI connected':'Connect MIDI'}</button>${part===3?'<button id=reveal>Show hint</button>':''}</div>
   <div class=guideLine>${shopNames.slice(first,end).map((n,j)=>`<span data-step="${j+first}"></span>`).join('')}</div>
   <div class=guideCue aria-live=polite></div><div id=labKeys><div></div></div>
   <p id=response aria-live=polite></p></section>
   <div class=lessonBar><button id=redo>Start again</button><button id=nextGuide class=primary>Next part</button></div>
   <small>Suggested fingers · 1 thumb · 2 index · 3 middle · 4 ring · 5 little. Choose a comfortable fingering. MIDI checks the keys you play. It can’t see your hands.</small>`
  el('#leave').onclick=close
  el('#overviewGuide').onclick=()=>{close();shopSong()}
  dlg.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{part=+b.dataset.part;draw()})
  let pos=0
  for(let n=60;n<=83;n++){
   let black=[1,3,6,8,10].includes(n%12),k=document.createElement('button')
   k.dataset.k=n;k.className=black?'ebony':''
   k.style.left=(pos-(black?.32:0))*100/14+'%';k.style.width=(black?.64:1)*100/14+'%'
   k.setAttribute('aria-label','C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[n%12]+(Math.floor(n/12)-1))
   k.onclick=()=>{if(!preview&&!done){sound(n-60);answer(n)}}
   el('#labKeys>div').append(k);if(!black)pos++
  }
  el('#redo').onclick=draw
  el('#nextGuide').onclick=()=>{if(part===3){close();shopSong(1,access)}else{part++;draw()}}
  if(el('#reveal'))el('#reveal').onclick=()=>{revealed=true;paint(at)}
  el('#linkGuide').onclick=async()=>{
   if(access||waiting)return
   waiting=true
   try{let a=await keyboardAccess();if(!active)return;access=a
    for(let p of midiInputs(a))p.onmidimessage=({data:[c,n,v]})=>{if((c&240)===144&&v)answer(n)}
    el('#linkGuide').textContent='MIDI connected';el('#response').textContent='Play on your keyboard. I’ll wait for each note.'
   }catch(e){if(active)el('#response').textContent=midiIssue(e).join(' · ')}finally{waiting=false}
  }
  el('#hearGuide').onclick=()=>{
   if(preview){stopPlay();paint(at);return}
   if(muted){el('#response').textContent='Turn on sound using the speaker in the main header.';return}
   preview=true;let delay=0
   for(let j=first;j<end;j++){
    const hit=()=>{paint(j);sound(shopPhrase[j][1][0]-60,.66)}
    if(!delay)hit();else timers.push(setTimeout(hit,delay))
    delay+=Math.max(405,Math.min(900,((shopPhrase[j+1]?.[0]??3400)-shopPhrase[j][0])*2.2))
   }
   timers.push(setTimeout(()=>{stopPlay();paint(at)},delay))
  }
  paint(at);dlg.scrollTop=0
 }
 function paint(j){
  let hidden=part===3&&!revealed&&!preview,finished=done&&!preview
  el('#hearGuide').textContent=preview?'Stop listening':'▶ Hear slowly'
  el('#nextGuide').hidden=!finished;el('#nextGuide').textContent=part===3?'Next · Left hand':'Next part'
  if(el('#reveal'))el('#reveal').hidden=finished||preview
  for(let item of dlg.querySelectorAll('[data-step]')){
   let n=+item.dataset.step
   item.className=n<j?'got':j===n?'now':''
   item.textContent=hidden&&n>=j?'·':shopNames[n]
  }
  for(let k of dlg.querySelectorAll('[data-k]')){
   let n=+k.dataset.k,lit=!hidden&&!finished&&n===shopPhrase[j][1][0]
   k.classList.toggle('lit',lit);k.textContent=lit?shopRH[j]:n===60?'C4':n===72?'C5':''
  }
  el('.guideCue').textContent=finished?'You played all '+(end-first)+' notes.':hidden?'Note '+(j+1)+' of '+end:(preview?'Listen · ':'Play · ')+shopNames[j]+' · '+shopRH[j]+' '+fingerNames[shopRH[j]]
  el('#response').textContent=finished?(part===0?'That quick G connects F♯ to G♯. This is a passing tone.':part===3?'Right hand complete. Next, learn the five shapes underneath it.':'Repeat if you want a smoother change.'):preview?'Watch the highlighted keys.':hidden?'Play from memory or reveal the next key.':j===2?'Lift your index finger and play F♯ again.':j===5?'Shift left and land on your thumb.':'Tap the highlighted key or play it on MIDI.'
 }
 function answer(n){
  if(preview||done)return
  let target=shopPhrase[at][1][0]
  if(n!==target){el('#response').textContent=(pc(n)===pc(target)?'Right note, different octave. ':'Try again. ')+(n<target?'Move right.':'Move left.');return}
  at++;revealed=false
  if(at===end){done=true;if(part===3)shopDone(0,true);data.days[day()]=(data.days[day()]||0)+1;data.shopPart=Math.min(3,part+1);save()}
  paint(at)
 }
 draw()
}
