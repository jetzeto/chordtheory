import numpy as np,json,sys,os,time
from sklearn.ensemble import HistGradientBoostingClassifier
from scipy.fft import rfft
from threadpoolctl import threadpool_limits
threadpool_limits(limits=3)
rng=np.random.default_rng(777)
D={i:{int(k):v for k,v in np.load(f'v{i}.npz').items()} for i in [4,8,12]}
N=8192
midi=np.arange(21,97)
freq=440*2**((midi-69)/12)
ratios=[1,2,3,4,5,6,7,8,.5,1/3,.25,1.5,2/3,.75,1.25,5/3,2.5,3.5,2**(1/12),2**(-1/12),2**(2/12),2**(-2/12)]
def features(db,sr,cents):
 f=freq[:,None]*np.array(ratios)[None,:]*N/sr*2**(cents/1200)
 k=np.rint(f).astype(int)
 k=np.clip(k,4,len(db)-5)
 peak=db[3:int(4300*N/sr)].max()
 cols=[(midi-50),np.ones(76)*peak]
 a,b,c=db[k-1],db[k],db[k+1]
 strength=np.maximum(np.maximum(a,b),c)
 vals=np.clip(strength-peak,-68,6)
 cols+=list(vals.T)
 idx=k[:,:6]+(c[:,:6]>b[:,:6]).astype(int)-(a[:,:6]>b[:,:6]).astype(int)
 a,b,c=db[idx-1],db[idx],db[idx+1]
 dif=np.clip(idx+.5*(a-c)/(a+c-2*b+1e-6)-f[:,:6],-3,3)
 cols+=list(np.clip(dif*1200/np.maximum(f[:,:6],20),-80,80).T)
 cols+=list(np.clip(b-np.maximum(db[idx-3],db[idx+3]),-30,45).T)
 cols+=[np.mean(vals[:,:3],axis=1),np.mean(vals[:,3:6],axis=1),np.max(vals[:,:4],axis=1)]
 return np.stack(cols,axis=1)
def sample(n,v,sr,cents,offset,length):
 k=min(D[v],key=lambda m:abs(m-n));rate=44100/sr*2**((n-k+cents/100)/12)
 x=D[v][k]
 return np.interp((np.arange(length)+offset)*rate,np.arange(min(len(x),int((length+offset)*rate)+5)),x[:int((length+offset)*rate)+5])
def generate(num):
 X=[];y=[];window=np.blackman(N)
 for i in range(num):
  sr=int(rng.choice([44100,48000]));cents=rng.normal(0,12)
  base=rng.integers(28,78);ns=np.unique(np.clip(base+rng.choice([-24,-12,-7,0,3,4,5,7,9,10,11,12,14,15,16,19,21,24,28],rng.integers(1,9)),21,96))
  if rng.random()<.32:ns=np.unique(rng.integers(24,93,rng.integers(1,7)))
  tone=rng.random();amp=rng.uniform(-30,-9);wave=rng.normal(size=N)*10**(rng.uniform(-72,-31)/20)
  if tone<.035:ns=[]
  tilt=rng.uniform(-6,5)
  for n in ns:
   if tone<.21:
    p=np.arange(N)*(2*np.pi*440/sr*2**((n-69+cents/100)/12))+rng.uniform(0,6)
    z=np.sin(p)
    for j in range(2,6):z+=np.sin(p*j)*rng.random()*.85/j
   else:z=sample(n,int(rng.choice([4,12])),sr,cents,rng.integers(700,35000),N)
   wave+=z/(np.std(z)+1e-8)*10**((amp+rng.uniform(-11,1))/20)
  db=20*np.log10(abs(rfft(wave*window)/N)+1e-9)
  db+=np.clip(np.log2(np.maximum(1,np.arange(len(db))*sr/N)/440),-3,3)*tilt
  db+=np.interp(np.arange(len(db)),np.arange(0,len(db),6),rng.normal(0,2,len(np.arange(0,len(db),6))))
  X.append(features(db,sr,cents+rng.normal(0,5)));y.append(np.isin(midi,ns))
  if i%1500==0:print(i,flush=True)
 return np.vstack(X),np.concatenate(y)
if __name__=='__main__':
 X,y=generate(6300);print('fitting',X.shape,flush=True)
 model=HistGradientBoostingClassifier(max_iter=85,max_leaf_nodes=17,learning_rate=.15,early_stopping=False,l2_regularization=1,random_state=1).fit(X,y)
 def tree(t):
  return [[int(v['feature_idx']),round(float(v['num_threshold']),5),int(v['left']),int(v['right']),round(float(v['value']),6)] for v in t.nodes]
 json.dump([float(model._baseline_prediction[0,0]),[tree(p[0]) for p in model._predictors]],open('weights.json','w'),separators=(',',':'))
 print('finished')
