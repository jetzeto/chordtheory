let fs=require('fs'),src=fs.readFileSync('model-training/baseline.js','utf8'),pianoWeights=require('./weights.json')
eval(src.split('let liveSession')[0]+fs.readFileSync('dist/piano.js','utf8')+';global.check=function(fft,wide,bins,sr){let tuning=trackTuning(bins,sr/16384)||0,ctx={sampleRate:sr},analyser={fftSize:4096},deep={fftSize:16384},sensitivity={value:48};'+src.slice(src.indexOf('let raw=spectrum'),src.indexOf('let max=-100;'))+'return [raw,pianoScores(wide,sr,tuning)]}')
let cases=require('./'+(process.argv[2]||'bench')+'.json').map(([sr,ns,fft,wide,bins])=>[ns,...check(fft,wide,bins,sr)])
for(let gate of [0,.5]){
let exact=0,tp=0,fp=0,fn=0
for(let [ns,raw,scores] of cases){
let guess=gate?scores.filter(([n,p])=>p>=gate).map(x=>x[0]):raw
if(String(ns)==String(guess))exact++
tp+=guess.filter(x=>ns.includes(x)).length;fp+=guess.filter(x=>!ns.includes(x)).length;fn+=ns.filter(x=>!guess.includes(x)).length}
console.log({gate,exact,tp,fp,fn,f1:2*tp/(2*tp+fp+fn)})}
