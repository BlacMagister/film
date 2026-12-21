import re, subprocess,sys,json,os
import numpy as np
from pathlib import Path
from piper_tts import PiperVoice,SynthesisConfig
import parselmouth as pm
from scipy.io import wavfile
text=Path('naskah.md').read_text()
lines={i:re.sub(r'\(.*?\) *','',s) for i,s in re.findall(r'^- \*\*([A-Z]\d\d) [^:]+:\*\* (.+)',text,re.M)}
lines['E01']=re.search('pesan_penutup: "(.*)"',text)[1]
Path('audio/lines').mkdir(parents=True,exist_ok=True)
Path('audio/text.json').write_text(json.dumps(lines,ensure_ascii=False,indent=2))
profiles={'N':(.78,106,1.16),'R':(.87,152,1.04),'S':(1,231,1.06),'B':(.93,190,1.01),'T':(.96,196,1.03),'P':(.79,115,1.17),'U':(.83,125,1.11)}
v=PiperVoice.load('models/id.onnx')
for id in sys.argv[1:] or lines:
 p='audio/lines/'+id+'.wav'
 if not sys.argv[1:] and os.path.exists(p):continue
 role={'M01':'T','M02':'R','E01':'R'}.get(id,id[0])
 form,hz,speed=profiles[role]
 if id in 'R04 R20 R25 R28 E01 S16 S19 S03 R09 R15 S17'.split():speed*=1.14
 if id in 'R10 R11 R12 B06'.split():speed*=.92
 s=lines[id].lower().replace('anniversary','eniversari').replace('sasha','sasa').replace('sha,','sa,').replace('nggak','enggak').replace('americano','amerikano').replace('...','. ').strip('. ')
 if id in ('S20','R16','R14','R12','S07','S06','R15'):speed*=1.10
 if id=='R25':s=s.replace('cuma satu.', 'cuma satu...')
 bits=[]
 for segment in re.split(r'(?<=[.?!]) +',s):
  if len(segment)<2:continue
  for chunk in v.synthesize(segment,SynthesisConfig(length_scale=speed,noise_scale=.48,noise_w_scale=.32)):
   a=chunk.audio_float_array
   nz=np.flatnonzero(abs(a)>.012)
   if not len(nz):continue
   a=a[max(0,nz[0]-950):nz[-1]+1900]
   sound=pm.Sound(a,22050)
   try:sound=pm.praat.call(sound,'Change gender',100,500,form,hz,1.,1.)
   except Exception as e:print(e)
   bits.extend([sound.values[0],np.zeros(int(22050*(.48 if id in ('N02','R01','E01','R25','R20','R28','R15') else .24)))])
 a=np.concatenate(bits[:-1]);a*=min(.94/max(abs(a)),.092/np.std(a))
 wavfile.write(p,22050,(a*32767).astype('int16'))
 if id.startswith('M'):
  subprocess.run(['ffmpeg','-loglevel','error','-y','-i',p,'-af','asetrate=19845,aresample=22050,highpass=f=350,lowpass=f=3400,acompressor=threshold=0.04:ratio=3:makeup=2','audio/radio.wav'],check=True)
  os.replace('audio/radio.wav',p)
 print(id,round(len(a)/22050,2),lines[id],flush=True)
