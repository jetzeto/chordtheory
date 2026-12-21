import {BasicPitch,noteFramesToTime,outputToNotesPoly} from '@spotify/basic-pitch'
import * as tf from '@tensorflow/tfjs'
self.onmessage=async ({data})=>{
try{
await tf.setBackend('cpu')
const model=new BasicPitch(new URL('./model/model.json',self.location.href).href)
const f=[],o=[]
await model.evaluateModel(data,(a,b)=>{f.push(...a);o.push(...b)},p=>postMessage({p}))
let notes=noteFramesToTime(outputToNotesPoly(f,o,.32,.28,7)).map(n=>[Math.max(0,Math.round(n.startTimeSeconds*1000)),n.pitchMidi-60,Math.round(n.durationSeconds*1000),n.amplitude]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
postMessage({notes})
}catch(e){postMessage({error:String(e)})}}
