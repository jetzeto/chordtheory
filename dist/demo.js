function sample(){
let audio=new Float32Array(22050*4)
for(let i=0;i<audio.length;i++){
let t=i/22050%2
for(let n of (i<44100?[0,4,7]:[5,9,12])){
let a=2*Math.PI*261.626*2**(n/12)*t
audio[i]+=.18*Math.min(1,t*120)*Math.exp(-1.7*t)*(Math.sin(a)+.4*Math.sin(2*a)+.17*Math.sin(3*a)+.09*Math.sin(4*a))
}}
return audio}
