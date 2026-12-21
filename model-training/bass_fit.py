from fit import *
def features(n,sr,shift,x):
 db=20*np.log10(abs(rfft(x*np.blackman(len(x)))/len(x))+1e-9)
 center=440*2**((n-69+shift/100)/12)*len(x)/sr
 f=center*np.array([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,18,20,21,24,27,30,33,36,1.5,4.5,7.5,10.5,13.5,16.5])
 k=np.rint(f).astype(int);k=np.minimum(k,len(db)-4)
 pk=np.maximum.reduce([db[k+j] for j in [-2,-1,0,1,2]])
 v=np.clip(pk-pk.max(),-62,0)
 return [n,*v,*[v[i]-v[i+1] for i in range(11)]]
X=[];Y=[]
for i in range(6300):
 sr=int(rng.choice([44100,48000]));shift=rng.normal(0,11);root=rng.integers(21,54)
 ns=[[0,12],[0,12],[0,12],[0],[0,19],[0,12,19],[0,7],[0,12,7],[0,12,24],[0,12,28],[0,12,31],[0,12,16,19]][i%12]
 x=rng.normal(0,10**rng.uniform(-4,-2),16384)
 for j in ns:
  z=sample(root+j,int(rng.choice([4,12])),sr,shift,rng.integers(10,20000),len(x))
  x+=z/(np.std(z)+1e-9)*10**rng.uniform(-1.5,-.84)
 if rng.random()<.45:
  d=rng.integers(200,1800);x[d:]+=x[:-d]*rng.uniform(-.55,.55)
 X.append(features(root,sr,shift+rng.normal(0,3),x));Y.append(ns==[0,12])
model=HistGradientBoostingClassifier(max_iter=70,max_leaf_nodes=12,learning_rate=.13,random_state=42).fit(X,Y)
def tree(t):
 return [[int(v['feature_idx']),round(float(v['num_threshold']),5),int(v['left']),int(v['right']),round(float(v['value']),6)] for v in t.nodes]
open('../dist/bass.js','w').write('const bassWeights='+json.dumps([float(model._baseline_prediction[0,0]),[tree(p[0]) for p in model._predictors]],separators=(',',':'))+';\n')
