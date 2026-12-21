const directApp='https://keytrail-piano-7284.quartzfacet32.chatgpt.site/'
async function requestMic(id=''){
const api=navigator.mediaDevices
if(!window.isSecureContext||!api?.getUserMedia)throw new DOMException('Mic unavailable in viewer','NotSupportedError')
try{return await api.getUserMedia({audio:{...(id?{deviceId:{ideal:id}}:{}),echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
catch(e){
 if(!['OverconstrainedError','ConstraintNotSatisfiedError','NotFoundError','TypeError','AbortError','NotReadableError'].includes(e.name))throw e
 return api.getUserMedia({audio:true})
}}
function micFailure(e){
let policy=document.permissionsPolicy||document.featurePolicy
if(policy?.allowsFeature?.('microphone')===false)return ['Viewer blocks mic','This page cannot request the microphone here. Copy the link and paste it into Chrome or Safari.']
switch(e.name){
case 'NotAllowedError':case 'SecurityError':case 'PermissionDeniedError':
 return ['Mic blocked','Open Keytrail directly in Chrome or Safari and allow the microphone for this site. Check that your browser also has microphone permission in phone settings.']
case 'NotFoundError':case 'DevicesNotFoundError':return ['No mic found','Disconnect any headset, check your input device and try again.']
case 'NotReadableError':case 'AbortError':case 'TrackStartError':return ['Mic could not start','Close other apps using the mic, then try again.']
case 'NotSupportedError':return ['Mic unavailable here','Copy the link and paste it into Chrome or Safari. This viewer does not expose the microphone.']
default:return ['Audio could not start','Try a direct browser tab. If this persists, the error is '+(e.name||'unknown')+'.']
}}
function micHelp(e,anchor){
document.querySelector('#micHelp')?.remove()
let [title,message]=micFailure(e),el=document.createElement('div')
el.id='micHelp';el.className='case';el.setAttribute('role','alert')
el.innerHTML='<b></b><p></p><div><button id="copyLink">Copy link</button><button id="phoneClip">Record or choose audio</button><input type=file accept="audio/*" capture="user" hidden></div><small>Clip mode opens Studio for up to 20 seconds of audio. A successful analysis replaces the Studio take.</small>'
el.querySelector('b').textContent=title;el.querySelector('p').textContent=message
anchor.after(el)
let copy=el.querySelector('#copyLink'),file=el.querySelector('input')
copy.onclick=async()=>{try{await navigator.clipboard.writeText(directApp);copy.textContent='Copied · paste into browser'}catch{let field=document.createElement('input');field.readOnly=true;field.value=directApp;field.style.width='100%';el.prepend(field);field.focus();field.select()}}
el.querySelector('#phoneClip').onclick=()=>file.click()
file.onchange=()=>{let blob=file.files[0];if(blob){go(2);decodeClip(blob)}}
return title
}
function midiIssue(e){
 if(!window.isSecureContext||typeof navigator.requestMIDIAccess!=='function')
 return ['Web MIDI unavailable','This browser cannot access MIDI. Safari lacks native Web MIDI support. Open Keytrail directly in Google Chrome, select MIDI keyboard and allow access.']
 if((document.permissionsPolicy||document.featurePolicy)?.allowsFeature?.('midi')===false)
 return ['Viewer blocks MIDI','Open Keytrail directly in Chrome instead of this embedded viewer.']
 if(['SecurityError','NotAllowedError'].includes(e?.name))
 return ['MIDI access blocked','Allow MIDI for Keytrail in the browser’s site settings, then retry. If using an app viewer, open the link directly in Chrome.']
 if(e?.name==='NotFoundError')
 return ['No keyboard detected','Power on the piano and reconnect its USB TO HOST cable. On Mac, open Audio MIDI Setup → Window → Show MIDI Studio. Once the piano appears there, retry.']
 if(e)return ['MIDI connection failed','Reconnect the keyboard and retry. Browser error: '+(e.name||'unknown')+'.']
 return null
}
async function keyboardAccess(waitForPort=false){
 let problem=midiIssue()
 if(problem)throw new DOMException(problem[0],'NotSupportedError')
 let access=await navigator.requestMIDIAccess({sysex:false})
 if(!waitForPort&&!midiInputs(access).length)throw new DOMException('No MIDI input','NotFoundError')
 return access
}
function midiInputs(access){return [...access.inputs.values()].filter(i=>i.state!=='disconnected')}
function midiHelp(issue){
 document.querySelector('#midiIssue')?.remove()
 if(!issue)return
 const box=document.createElement('div')
 box.id='midiIssue';box.className='case';box.setAttribute('role','status')
 box.innerHTML='<b></b><p></p><button>Copy Keytrail link</button>'
 box.querySelector('b').textContent=issue[0];box.querySelector('p').textContent=issue[1]
 const copy=box.querySelector('button')
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(directApp);copy.textContent='Copied · paste into Chrome'}catch{let field=document.createElement('input');field.readOnly=true;field.value=directApp;copy.replaceWith(field);field.select()}}
 document.querySelector('#desk .toolbar')?.after(box)
}
