const fs=require('fs'),vm=require('vm'),assert=require('assert')
let source=fs.readFileSync('dist/live.js','utf8').split('// A short-window')[0]
let calls=[],ctx={window:{isSecureContext:true},navigator:{mediaDevices:{}},document:{},DOMException,name:n=>'C D♭ D E♭ E F G♭ G A♭ A B♭ B'.split(' ')[n%12]}
vm.runInNewContext(source+fs.readFileSync('dist/mic.js','utf8'),ctx)
for(let n=21;n<=63;n++){
for(let [gap,expected] of [[12,'Octave'],[7,'Perfect fifth'],[5,'Perfect fourth'],[19,'Perfect twelfth'],[24,'2 octaves']])assert.equal(ctx.identify([n,n+gap])[2],expected)
assert.equal(ctx.identify([n])[2],'Single pitch')
}
console.log('258 interval label tests passed')
;(async()=>{
const api=ctx.navigator.mediaDevices
await assert.rejects(ctx.requestMic(),{name:'NotSupportedError'})
api.getUserMedia=async o=>{calls.push(o);if(calls.length===1)throw new DOMException('constraints','OverconstrainedError');return true}
assert(await ctx.requestMic('mic1'));assert.equal(calls.length,2);assert.equal(calls[1].audio,true)
api.getUserMedia=async()=>{calls.push(false);throw new DOMException('denied','NotAllowedError')}
await assert.rejects(ctx.requestMic(),{name:'NotAllowedError'});assert.equal(calls.length,3)
assert.equal(ctx.micFailure({name:'NotAllowedError'})[0],'Mic blocked')
ctx.document.featurePolicy={allowsFeature:()=>false}
assert.equal(ctx.micFailure({name:'NotAllowedError'})[0],'Viewer blocks mic')
console.log('mic constraints, denial, unsupported, viewer policy passed')
})()
