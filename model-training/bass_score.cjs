const fs=require('fs'), D=require('/tmp/bass.json'),src=fs.readFileSync('dist/live.js','utf8')
eval(['dist/bass.js','dist/weights.js','dist/piano.js'].map(x=>fs.readFileSync(x,'utf8')).join('\n')+'\n'+src.split('let liveSession')[0]+';global.analyze=(sr,d,w)=>{let tune=trackTuning(d,sr/16384)||0,s=pianoScores(w,sr,tune),raw=s.filter(x=>x[1]>=.5).map(x=>x[0]);return typeof refineBass=="function"?refineBass(raw,s,d,sr/16384,tune):raw}')
let stat={}
for(let [ns,sr,w,d] of D){
let raw=analyze(sr,d,w),shape=ns.map(n=>n-ns[0]).join(','),v=stat[shape]??={hit:0,bad:0,examples:[]}
if(String(raw)==String(ns))v.hit++
else {v.bad++;if(v.examples.length<8)v.examples.push(ns[0]+':'+raw.join('-'))}
}
console.log(stat)
