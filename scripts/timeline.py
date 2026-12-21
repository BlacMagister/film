import json,numpy as np,re
from scipy.io import wavfile
from pathlib import Path
texts=json.load(open('audio/text.json'))
# Each number is the relative amount of breathing room after speech or the length of a silent shot.
chapters=[
(25,'dawn:3 N01:1 N02:1 sleep:3 N03:1 title:5'),
(62,'buzz:2 M01:1 dust:2 R01:1 flip:3 R02:1 S01:.4 R03:.6 S02:2.6 R04:1 clock:2 S03:1 help:2'),
(59,'stall:3 B01:.6 R05:.6 B02:.5 R06:.8 B03:1 eat:2 R07:.7 B04:.5 rope:1 fly:6 tea:1.6 P01:.5 R08:3.3 bill:2 R09:.8 clue:3'),
(56,'store:3 S04:.5 R10:.4 S05:.8 B05:1 R11:.5 S06:.6 B06:.7 R12:2.7 S07:.8 R13:1 catch:2 T01:.4 S08:.5 R14:.5 T02:1 boss:3'),
(76,'sea:4 R15:1 bird:3 U01:1 U02:.5 book:4 rain:6 pier:7 noodle:6 quiz:3 S09:.5 R16:.9 S10:.4 R17:.9 S11:.5 R18:.8 S12:.7 R19:2.5 R20:2 dead:3'),
(40,'race:4 R21:.5 traffic:4 parade:3 R22:1 sprint:5 leap:5 apple:3 count:3 tarp:3 black:3'),
(91,'drop:6 T03:1 B07:1 entrance:4 S13:.7 watch:2 R23:.6 S14:1 R24:1 S15:1 S16:2 R25:1.5 S17:1 lift:3 R26:.6 fall:2 U03:.9 bowls:2 P02:.7 S18:.5 R27:.7 S19:1 spin:3 R28:1 tok:1.5'),
(40,'album:6 photo:6 photo2:6 E01:2 draw:5 wish:5 credit:4'),
(25,'year:3 room:2 M02:1 S20:1 van:2 R29:1 B08:1.5 end:2')]
shots=[];subs=[];a=0
def stamp(f):
 ms=round(1000*f/30)
 return f'00:{ms//60000:02}:{ms//1000%60:02},{ms%1000:03}'
for ch,(sec,s) in enumerate(chapters):
 data=[];weights=0;total=0
 for item in s.split():
  k,w=item.split(':');w=float(w); weights+=w
  dur=0;lip=[]
  if k in texts:
   sr,y=wavfile.read(f'audio/lines/{k}.wav')
   dur=int(np.ceil(len(y)*30/sr))
   lip=[round(min(1,np.std(y[i:i+sr//12])/2600),2) for i in range(0,len(y),sr//12)]
  data.append((k,w,dur,lip));total+=dur
 start=a
 for k,w,dur,lip in data:
  span=dur+round(w*(sec*30-total)/weights)
  if k==data[-1][0]: span=start+sec*30-a
  assert span>=dur+4,(k,span,dur)
  b=a+span;on=a+min(6,(span-dur)//2);captions=[]
  if dur:
   words=texts[k].split();sections=[];part=''
   for word in words:
    if len(part+' '+word)>53 or (len(part)>14 and part[-1] in '.!?'):
     sections.append(part);part=''
    part=(part+' '+word).strip()
   sections.append(part)
   lengths=[len(x)+5 for x in sections];pos=on
   for i,line in enumerate(sections):
    stop=on+round((dur+min(9,b-on-dur))*sum(lengths[:i+1])/sum(lengths))
    captions.append([pos,stop,line]);subs.append(f'{len(subs)+1}\n{stamp(pos)} --> {stamp(stop)}\n{line}\n');pos=stop
  shots.append(dict(id=k,ch=ch,a=a,b=b,on=on,dur=dur,lip=lip,caps=captions))
  a=b
 print(ch,round(total/30,2),round((sec-total/30)/weights,2))
assert set(texts)=={s['id'] for s in shots if s['dur']}
Path('timeline.json').write_text(json.dumps(shots,ensure_ascii=False,indent=1))
Path('output/film.srt').write_text('\n'.join(subs))
