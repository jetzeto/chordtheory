from fit import *
import ctypes as c
lib=c.CDLL('libfluidsynth.so.3')
def fn(k,ret,*args):
 f=getattr(lib,k);f.restype=ret;f.argtypes=args;return f
p,i,s=c.c_void_p,c.c_int,c.c_char_p
sett=fn('new_fluid_settings',p)()
synth=fn('new_fluid_synth',p,p)(sett)
assert fn('fluid_synth_sfload',i,p,s,i)(synth,b'/usr/share/sounds/sf2/TimGM6mb.sf2',1)>0
play=fn('fluid_synth_noteon',i,p,i,i,i)
off=fn('fluid_synth_all_sounds_off',i,p,i)
write=fn('fluid_synth_write_float',i,p,i,p,i,i,p,i,i)
def render(k):
 x=np.zeros((k,2),'f');write(synth,k,x.ctypes.data,0,2,x.ctypes.data,1,2);return x.mean(1)
shapes=[[0],[0,4,7],[0,3,7],[0,4,7,11],[0,3,7,10],[0,7,16,23],[0,7,16],[0,4,9,14,19],[0,7,12,16],[0,3,8],[0,5,9],[0,12],[0,7,16,22],[0,7,14,17,21],[0,12,19,28]]
out=[]
def db(x,n):return np.round(20*np.log10(abs(rfft(x[-n:]*np.blackman(n))/n)+1e-8),3).tolist()
for j in range(120):
 off(synth,0);render(22050)
 ns=(rng.integers(33,65)+np.array(shapes[j%15])).tolist()
 for n in ns:play(synth,0,n,int(rng.integers(72,112)))
 wave=render(int(rng.integers(16500,33500)))
 wave=wave*.12/np.std(wave)
 out.append([44100,ns,db(wave,4096)[:450],db(wave,8192),db(wave,16384)[:800]])
json.dump(out,open('equal.json','w'))
