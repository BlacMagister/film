import sys
from scipy.io import wavfile
from scipy.signal import resample_poly
import json,glob
from faster_whisper import WhisperModel
from difflib import SequenceMatcher
import re
m=WhisperModel('models/whisper',device='cpu',compute_type='int8',cpu_threads=2)
clean=lambda s:re.sub('[^a-z]','',s.lower().replace('enggak','nggak'))
for k,t in json.load(open('audio/text.json')).items():
 if sys.argv[1:] and k not in sys.argv[1:]:continue
 out=' '.join(x.text for x in m.transcribe(resample_poly(wavfile.read(f'audio/lines/{k}.wav')[1].astype('float32')/32768,320,441),language='id',beam_size=2,condition_on_previous_text=False)[0])
 print(round(SequenceMatcher(None,clean(t),clean(out)).ratio(),2),k,out,flush=True)
