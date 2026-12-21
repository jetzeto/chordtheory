// Keep physical keys separate from ringing notes. Each note-on starts a new
// attack, even if the pitch is already present in the harmonic display.
class MidiTake {
 constructor(){this.reset()}
 reset(){this.down=new Set();this.ringing=new Map();this.open=new Map();this.out=null;this.pedal=false}
 start(out,t){
  this.out=out;this.startTime=t
  for(let [n,v] of this.ringing)this.strike(n,v,t)
 }
 close(n,t){
  let e=this.open.get(n)
  if(e){e[2]=Math.max(1,Math.round(t-this.startTime)-e[0]);this.open.delete(n)}
 }
 finish(t){for(let n of this.open.keys())this.close(n,t);this.out=null}
 strike(n,v,t){
  this.ringing.set(n,v)
  if(!this.out)return
  this.close(n,t)
  // The fourth slot is model confidence in transcriptions. MIDI velocity
  // belongs to the performance and must never be used as a confidence score.
  let e=[Math.max(0,Math.round(t-this.startTime)),n-60,1,v/127,false,'midi']
  this.out.push(e);this.open.set(n,e)
 }
 message([cmd,n,v],t){
  let type=cmd&240
  if(type===144&&v){this.down.add(n);this.strike(n,v,t);return n}
  if(type===128||type===144)this.down.delete(n)
  else if(type===176&&n===64)this.pedal=v>=64
  else if(type===176&&(n===120||n===123)){this.down.clear();this.pedal=false}
  else if(type===176&&n===121)this.pedal=false
  else return
  if(!this.pedal)for(let k of this.ringing.keys())if(!this.down.has(k)){this.close(k,t);this.ringing.delete(k)}
 }
}
const studioMidi=new MidiTake()
