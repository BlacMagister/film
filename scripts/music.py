import numpy as np,fluidsynth,json,mido,subprocess
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d,uniform_filter1d
np.random.seed(14)
shots=json.load(open('timeline.json'));ts={s['id']:s['a']/30 for s in shots}
sr=24000;N=int(shots[-1]['b']*sr/30)
mix=np.zeros(N,'f');duck=mix.copy();events=[]
def add(t,a):
 i=int(t*sr);j=min(N,i+len(a));mix[i:j]+=a[:j-i]
def fx(t,f,d,amp=.08,noise=0,fall=5,sweep=0):
 x=np.arange(int(sr*d))/sr
 a=np.sin(x*6.283*(f+x*sweep))+noise*np.random.randn(len(x))
 add(t,amp*a*np.minimum(1,x*140)*np.exp(-fall*x/d)*np.minimum(1,(d-x)*120))
for shot in shots:
 k=shot['id'];t=shot['on']/30
 if shot['dur']:
  a=wavfile.read('audio/lines/'+k+'.wav')[1].astype('float32')/32768
  a=np.interp(np.arange(int(len(a)*sr/22050))*22050/sr,np.arange(len(a)),a)
  add(t,a*.104/max(.02,np.std(a)));duck[int(t*sr):int(t*sr)+len(a)]=1
 if k in ('buzz','S04','boss','room','B01'):
  for j in [0,.51]:fx(t+j,113,.32,.068,.13,1)
 if k in ('help','M01','M02'):
  for j in range(13):fx(t+j*.105,1100,.045,.052,.7)
 if k in ('tok','R27','watch','tea','apple','bird','clue','fall','dead','S13'):fx(t+.08,790 if k=='tok' else 360,.21,.17,.1,8,-790)
 if k in ('title','clock','B06','B05','lift','drop','R01','R07','end'):fx(t,118,1,.23,.1,6,-56)
 if k in ('dawn','dust','flip','fly','catch','leap','drop','spin','album','photo','photo2','draw','sea','rain','pier','bowls','P02','black','sleep'):
  for i in range(3):
   d={'fly':1.5,'sea':1.6,'pier':2,'rain':2,'black':.74,'sleep':.81,'spin':.85}.get(k,.31)
   x=np.arange(int(sr*d))/sr
   a=np.random.randn(len(x))
   if k in ('sleep','black','sea','pier','rain','fly'):a=uniform_filter1d(a,18)*3
   if k in ('bowls','P02','spin','sleep'):a+=np.sin(6.28*x*(88 if k=='sleep' else 340+70*np.sin(x*33)))
   add(t+i*d,np.sin(np.pi*x/d)*a*.031)
 if k=='traffic':
  for j in [0,.55,1.6,2.8]:
   for f in [322,413]:fx(t+j,f,.45,.047,0,1)
 if k in ('sprint','count'):
  for j in range(3 if k=='count' else 20):fx(t+j*(1 if k=='count' else .22),840 if k=='count' else 98,.2,.12,.23)
def note(t,c,n,d,v):
 for time,vel in [(t,v),(t+d,0)]:events.append((round(time*960),c,n,vel))
mel=[[64,67,72,71],[69,67,64,62],[60,64,69,72],[71,67,62,64],[65,69,74,72],[71,67,64,67],[69,65,62,59],[60,67,72,72]]
def theme(start,end,instr,strings=False):
 beat=(end-start)/32
 for i,b in enumerate(mel):
  root=[48,43,45,40,41,40,43,48][i];a=start+i*4*beat
  for j,n in enumerate(b):
   time=a+j*beat
   note(time,instr,n+12,beat*.94,85-j*6)
   note(time,0,root+[0,7,12,7][j],beat*.92,59)
   if strings:note(time,1,n,beat,62)
  if strings:
   for key in [root-12,root,root+7]:note(a,1,key,beat*3.95,56)
def chase(a,b,dt,mode):
 i=0
 while a+dt<b:
  root=[38,38,34,36][i//8%4]
  note(a,2,root+[0,12,0,7,1,0,12,7][i%8],dt*.61,84)
  note(a,9,[36,42,38,42][i%4],.09,84)
  if i%8==0:
   note(a,mode,root+24,dt*5,68);note(a,mode,root+31,dt*5,55)
  if i%2==0 and mode==4:note(a,4,root+24+i%5,dt*.7,63)
  i+=1;a+=dt
for a,b,dt,mode in [('dawn','sleep',.47,3),('title','buzz',.33,3),('buzz','S02',.31,4),('stall','fly',.28,5),('fly','tea',.74,5),('store','boss',.55,3),('race','traffic',.16,4),('parade','black',.16,4)]:
 chase(ts[a],ts[b],dt,mode)
for a,b,ins,strings in [('book','quiz',0,0),('quiz','R19',0,0),('drop','entrance',0,1),('entrance','R25',0,1),('lift','R28',0,1),('album','wish',0,0),('year','end',6,0)]:
 theme(ts[a],ts[b],ins,strings)
for i,n in enumerate(mel[0]+mel[1]):
 note(ts['S03']+.48*i,0,n+12,.46,69);note(ts['sea']+.8*i,1,n,1,95);note(ts['sea']+.8*i,3,n-12,.91,80)
for i,n in enumerate([60,64,67,72]):note(ts['wish']+i*.72,0,n,2.4,70)
sf=fluidsynth.Synth(samplerate=float(sr),gain=.55)
sid=sf.sfload('/usr/share/sounds/sf2/TimGM6mb.sf2')
mid=mido.MidiFile();tr=mido.MidiTrack();mid.tracks.append(tr)
for c,p in enumerate([0,48,33,61,45,89,10,0,0,0]):
 sf.program_select(c,sid,128 if c==9 else 0,p);tr.append(mido.Message('program_change',channel=c,program=p))
last=0;music=np.zeros(N,'f')
for tick,c,n,v in sorted(events):
 a=last*25;b=min(N,tick*25)
 if b>a:music[a:b]=sf.get_samples(b-a)[::2]/32768
 (sf.noteon(c,n,v) if v else sf.noteoff(c,n))
 tr.append(mido.Message('note_on',channel=c,note=n,velocity=v,time=tick-last));last=tick
mid.save('sound/tema.mid')
duck=uniform_filter1d(maximum_filter1d(duck,sr//3),sr//3)
mix+=music*(.034/np.std(music))*(1-.65*duck)
wavfile.write('audio/master.wav',sr,np.tanh(mix).astype('float32'))
subprocess.run(['ffmpeg','-loglevel','error','-y','-i','audio/master.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=9','-ar','48000','-c:a','aac','-b:a','144k','sound/master.m4a'],check=True)
