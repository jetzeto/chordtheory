from fit import *
def db(x,n):return np.round(20*np.log10(abs(rfft(x[-n:]*np.blackman(n))/n)+1e-8),3).tolist()
cases=[]
for i in range(24,54):
 for shape in [[0,12],[0,7],[0,7,12],[0],[0,19],[0,12,19]]:
  for sr in [44100,48000]:
   ns=[i+x for x in shape];offset=rng.integers(500,14000);shift=rng.uniform(-10,10)
   x=rng.normal(0,.001,16384)
   for n in ns:
    z=sample(n,8,sr,shift,offset,len(x));x+=z/np.std(z)*rng.uniform(.05,.13)
   cases.append([ns,sr,db(x,8192),db(x,16384)[:1700]])
json.dump(cases,open('/tmp/bass.json','w'))
