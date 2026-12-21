// Piano model. Trained with transposed, mixed, noise-augmented Salamander Grand Piano V3
// recordings by Alexander Holm, CC BY 3.0. https://archive.org/details/SalamanderGrandPianoV3
const pianoRatios=[1,2,3,4,5,6,7,8,.5,1/3,.25,1.5,2/3,.75,1.25,5/3,2.5,3.5,2**(1/12),2**(-1/12),2**(2/12),2**(-2/12)]
function pianoScores(db,sr,cents,floor=-68){
 const clip=(x,a,b)=>Math.min(b,Math.max(a,x))
 let peak=-150
 for(let i=3;i<Math.floor(4300*8192/sr);i++)peak=Math.max(peak,db[i])
 if(peak<floor)return []
 let strong=0; for(let k=3;k<4300*8192/sr;k++)if(db[k]>peak-3&&db[k]>db[k-1]&&db[k]>db[k+1])strong++
 const x=new Float64Array(39),out=[],read=i=>Math.max(-160,db[i])
 for(let n=21;n<=96;n++){
 let f=440*8192/sr*2**((n-69+cents/100)/12)
 x[0]=n-50;x[1]=peak
 for(let j=0;j<pianoRatios.length;j++){
 let center=f*pianoRatios[j],k=clip(Math.round(center),4,db.length-5)
 let a=read(k-1),b=read(k),c=read(k+1)
 x[2+j]=clip(Math.max(a,b,c)-peak,-68,6)
 if(j<6){
 let idx=k+Number(c>b)-Number(a>b)
 a=read(idx-1);b=read(idx);c=read(idx+1)
 let dif=clip(idx+.5*(a-c)/(a+c-2*b+1e-6)-center,-3,3)
 x[24+j]=clip(dif*1200/Math.max(center,20),-80,80)
 x[30+j]=clip(b-Math.max(read(idx-3),read(idx+3)),-30,45)
 }}
 x[36]=(x[2]+x[3]+x[4])/3;x[37]=(x[5]+x[6]+x[7])/3;x[38]=Math.max(x[2],x[3],x[4],x[5])
 if(x[38]<-44)continue
 let value=pianoWeights[0]
 for(let tree of pianoWeights[1]){
 let node=tree[0]
 while(node[2])node=tree[x[node[0]]<=node[1]?node[2]:node[3]]
 value+=node[4]
 }
 // Reject suboctave guesses with no fundamental and a strong second harmonic.
// Keep strong, well-centered fundamentals when overlapping partials disagree.
if(x[2]<-35&&x[3]>-12)value-=3.4
if(strong>=3&&x[2]>-3&&x[36]<-5&&value>-2.15&&Math.abs(x[24])<15&&x[30]>9)value+=2.5
if(value>-5)out.push([n,1/(1+Math.exp(-value))])
 }
 return out
}
function refineBass(raw,scores,db,hz,cents){
if(!raw.length)return raw
let root=Math.min(...raw)
if(root>53||raw.length>6||raw.includes(root+7))return raw
// Only reconsider notes that could be overtones of an octave pair.
if(raw.some(n=>![0,12,19,24,28,31,36,40,43,48].includes(n-root)))return raw
if(raw.length===2&&raw.includes(root+12))return raw
let f=440*2**((root-69+cents/100)/12)/hz
let peaks=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,18,20,21,24,27,30,33,36,1.5,4.5,7.5,10.5,13.5,16.5].map(h=>{
 let k=Math.min(db.length-4,Math.round(h*f))
 return Math.max(-160,db[k-2],db[k-1],db[k],db[k+1],db[k+2])
})
let peak=Math.max(...peaks),v=peaks.map(p=>Math.max(-62,p-peak))
let features=[root,...v,...v.slice(0,11).map((x,j)=>x-v[j+1])]
let total=bassWeights[0]
for(let tree of bassWeights[1]){
 let node=tree[0]
 while(node[2])node=tree[features[node[0]]<=node[1]?node[2]:node[3]]
 total+=node[4]
}
if(total>1.3&&(raw.includes(root+12)||scores.some(([n,p])=>n==root+12&&p>.12)))return [root,root+12]
return raw
}
