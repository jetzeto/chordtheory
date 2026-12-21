import numpy as np, glob,subprocess,os,concurrent.futures as cf
def load(p):
 n=os.path.basename(p).split('v')[0];m=12*(int(n[-1])+1)+['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'].index(n[:-1])
 return m,np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',p,'-t','2','-ac','1','-ar','44100','-f','f32le','-']),np.float32)
with cf.ThreadPoolExecutor(5) as ex:
 for v in [4,8,12]:
  db=dict(ex.map(load,glob.glob(f'node_modules/@audio-samples/*velocity{v}/audio/*mp3')))
  np.savez(f'v{v}.npz',**{str(n):x for n,x in db.items()})
