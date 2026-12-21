from fit import *
rng=np.random.default_rng(88011)
def db(x,n):
 return np.round(20*np.log10(abs(rfft(x[-n:]*np.blackman(n))/n)+1e-8),3).tolist()
def tests():
 out=[]
 shapes=[[0,4,7],[0,3,7],[0,4,7,11],[0,3,7,10],[0,7,16,23],[0,7,16],[0,4,9,14,19],[0,7,12,16],[0,3,8],[0,5,9],[0,12],[0],[0,7,16,22],[0,7,14,17,21],[0,12,19,28]]
 for i in range(150):
  ns=(rng.integers(33,65)+np.array(shapes[i%len(shapes)])).tolist();sr=int(rng.choice([44100,48000]));shift=rng.uniform(-25,25)
  amp=rng.uniform(-25,-15);offset=rng.integers(1500,22500)
  wave=np.zeros(16384)
  for n in ns:
   z=sample(n,8,sr,shift,offset,16384)
   wave+=z/(np.std(z)+1e-8)*10**((amp+rng.uniform(-8,0))/20)
  if i%2:
   for delay,g in [(401,.42),(937,-.31),(1991,.22)]:wave[delay:]+=g*wave[:-delay]
   wave+=rng.normal(0,.006,size=len(wave))
  out.append([sr,ns,db(wave,4096)[:450],db(wave,8192),db(wave,16384)[:800]])
 json.dump(out,open('verify.json','w'))
tests()
