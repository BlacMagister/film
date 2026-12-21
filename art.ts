import timeline from './timeline.json'
let c:any,t=0,u=0,p=0,ch=0,k='',lip=0,who='',beat=0
const {PI,sin,cos,abs,min,max,floor}=Math, tau=2*PI
const ink='#271d36',hair='#352034',cream='#fff2ce',red='#f34946',gold='#ffc448',teal='#23cfb4',blue='#2072b1',skin='#ffb782',dark='#10152b'
function clamp(n:number){return min(1,max(0,n))}
function ease(n:number){return clamp(n)**2*(3-2*clamp(n))}
function rand(n:number){return (sin(n*321+4)*1e4%1+1)%1}
function go(x:number,y:number,s=1,a=0,sy=s){c.save();c.translate(x,y);c.rotate(a);c.scale(s,sy)}
function pop(){c.restore()}
function fill(col:any){c.fillStyle=col;c.fill()}
function box(x:number,y:number,w:number,h:number,col:any,r=0){c.beginPath();c.roundRect(x,y,w,h,r);fill(col)}
function o(x:number,y:number,w:number,h:number,col:any,a=0){c.beginPath();c.ellipse(x,y,w,h,a,0,tau);fill(col)}
function poly(col:any,...v:number[]){c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);fill(col)}
function stroke(col:string,w:number,...v:number[]){c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function arc(x:number,y:number,r:number,a:number,b:number,col:string,w:number){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function txt(v:string,x:number,y:number,size:number,col=cream,lim=940,face='DejaVu Sans'){c.fillStyle=col;c.font='bold '+size+'px "'+face+'"';c.textAlign='center';c.textBaseline='middle';c.fillText(v,x,y,lim)}
function grad(y:number,end:number,a:string,b:string){let g=c.createLinearGradient(0,y,0,end);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function glow(x:number,y:number,r:number,col:string){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');o(x,y,r,r,g)}
function star(x:number,y:number,r:number,col=cream){poly(col,x-r,y,x-r*.2,y-r*.2,x,y-1.4*r,x+r*.2,y-r*.2,x+r,y,x+r*.2,y+r*.2,x,y+1.4*r,x-r*.2,y+r*.2)}
function heart(x:number,y:number,s:number,col=red){go(x,y,s);o(-8,0,10,10,col);o(8,0,10,10,col);poly(col,-16,6,16,6,0,21);pop()}
function paper(x:number,y:number,w:number,h:number,col:string,r=4){box(x+4,y+7,w,h,'#11092440',r);box(x,y,w,h,col,r)}
function phone(x:number,y:number,s:number,a=0){go(x,y,s,a);paper(-72,-126,144,252,ink,17);box(-65,-117,130,230,'#132d44',12);box(-20,-115,40,7,ink,4);box(-18,103,36,3,cream,2);pop()}
function bowl(x:number,y:number,s=1,a=0){
 go(x,y,s,a);o(0,22,29,6,'#271d3644');box(-20,16,40,7,cream,2);arc(0,-12,32,0,PI,cream,12);poly(cream,-37,-11,37,-11,16,16,-16,16);o(0,-12,38,11,cream);o(0,-11,33,8,'#d78847')
 for(let i=-1;i<=1;i++){o(i*17,-14+3*cos(i*3),9,7,'#ad623d');o(i*17-2,-17+3*cos(i*3),6,4,'#e0a16e');stroke('#53915c',3,i*16+5,-9,i*17+10,-13)}
 arc(0,-19,31,.65,2.49,blue,3);heart(0,4,.35);pop()
}
function top(x:number,y:number,s=1,a=0){go(x,y,s,a);poly('#972a46',-47,0,47,0,0,52);box(-8,-40,16,50,red,6);o(0,0,48,18,red);o(0,3,34,9,gold);o(0,1,30,8,red);o(20*sin(t*15),0,6,3,cream);pop()}
const suits:any={R:'#ffb326',S:'#19b59e',P:'#f7ead4',U:'#296187',B:'#96c64f',T:'#ad4167'}
function actor(id:string,x:number,y:number,s:number,mood='happy',a=0,act='',dir=1){
 const r=id=='R',f=id=='S',b=id=='B',h=id=='T',old=id=='P'||id=='U',g=id=='U',female=f||h
 const cloth=suits[id],face=old?'#dc8d56':b?'#c67448':f?'#ffc397':skin,H=old?'#e5d4be':hair
 const v=beat+id.charCodeAt(0),run=act=='run',panic=mood=='panic',happy=mood=='happy',cry=mood=='cry',soft=mood=='soft',sleep=mood=='sleep',talk=who==id?lip:0
 go(x,y+(run?-abs(sin(v*11))*18:2*sin(v*3)),s,a+sin(v*2)*.024)
 for(let j of [-1,1]){
  let dx=run?j*44*sin(v*11):0
  stroke('#302c4a',22,j*18,139,j*21+dx,191-abs(dx)*.3);box(j*22-15+dx,182-abs(dx)*.3,33,16,ink,7)
 }
 if(female)box(-79,-39,158,f?136:118,H,42)
 if(b)o(0,30,99,112,'#567e43')
 for(let j of [-1,1]){
  const wave=act=='open'||(act=='call'&&j==dir)||(act=='raise'&&j==1)
  const xx=wave?j*(act=='call'?76:118):run?j*60*sin(v*11):j*48,yy=wave?(act=='open'?44:7):run?100:125
  stroke(cloth,24,j*32,79,(xx+j*46)/2, wave?82:104,xx,yy);o(xx,yy,13,14,face)
  if(act=='call'&&j==dir)phone(xx,yy,.23,j*.17)
 }
 box(-46,55,92,97,cloth,29)
 if(f){poly(cloth,-38,90,36,90,66,161,-66,161);stroke('#086862',5,-42,109,42,109);if(ch==6){for(let i=0;i<6;i++)star(i*18-45,140+7*sin(i),4);heart(0,85,.55,cream)}}
 if(r||b){o(0,72,49,19,b?'#64873d':'#d87c19');for(let j of [-1,1])stroke(cream,3,j*10,82,j*14,106);box(-26,116,52,24,b?'#84b345':'#e99716',8)}
 if(h||old){poly(cream,-18,65,18,65,0,100);if(h){box(-18,95,64,76,'#824329',3);box(-13,101,54,64,cream);box(0,94,25,10,ink);for(let i=0;i<4;i++)stroke(ink,2,-5,115+i*10,30,115+i*10)}
 if(g){arc(0,114,19,.3,2.84,cream,4);stroke(cream,4,0,99,0,131);stroke(cream,3,-9,109,9,109);arc(0,96,5,0,tau,cream,3)}
 if(id=='P'){if(ch==6)poly(ink,-18,73,18,92,18,73,-18,92);else{stroke('#9a522f',6,-61,58,-61,173);poly(gold,-68,157,-54,157,-42,197,-79,197)}}}
 go(0,0,1,.035*sin(v*2.8)+(panic?sin(v*16)*.045:soft?.09*dir:0))
 o(2,-6,82,76,'#170d2040');o(0,-13,81,76,H)
 for(let j of [-1,1]){o(j*70,17,15,17,face);o(j*72,18,7,9,'#db745a')}
 box(-70,-58,140,126,face,56)
 o(0,-42,74,25,'#a6494630',-.13)
 if(!old){
  o(-33,-53,56,29,H,-.56);o(44,-50,45,31,H,.6)
  if(r||b){for(let i=0;i<5;i++){go(i*26-52,-55-18*sin(i*.72),1,i*.25-.45);poly(H,-25,9,7,-44,20,14);pop()}o(2,-57,47,26,H,-.25)}
  else {o(-37,-43,52,24,H,-.51);o(54,-38,38,21,H,.85)}
  o(-37,-66,21,5,'#654053',-.51)
  if(f){stroke(gold,9,-67,-34,-43,-49);star(-48,-46,10);o(-71,33,5,7,gold);o(71,33,5,7,gold)}
  if(h)o(52,-76,34,33,H)
 }else{o(0,-57,76,18,H);o(-9,-68,32,18,H,-.25);if(g){box(-74,-100,148,50,cream,19);o(0,-54,87,15,ink);star(0,-78,13,gold)}}
 const blink=sleep||((v*1.03)%3.55)<.14||mood=='laugh'
 for(let j of [-1,1]){
  let ex=29*j+dir*5
  o(j*47,29,15,8,panic?'#f15b41':'#ef826a')
  if(blink)arc(ex,12,9,sleep?0:PI,sleep?PI:tau,ink,4)
  else{if(panic)o(ex,11,15,18,cream);o(ex+dir*2,11,panic?5:9,panic?9:13,ink);o(ex+dir*2+3,6,3.5,4,cream);if(female)stroke(ink,3,ex+j*6,6,ex+j*12,2)}
  stroke(H,5,ex-j*7,-14,ex+j*7,-14+(soft||cry?6:mood=='sus'?-7:panic?-3:0))
  if(r||h)arc(ex,10,r?25:21,0,tau,ink,4)
  if(cry||soft){o(ex,22,8,3,'#d1ffff');if(cry)o(ex+j*5,24+30*(v%1),4,7,'#a2ecff')}
  if(b){box(j*81-13,-20,26,57,ink,11);box(j*85-6,-10,12,35,gold,6)}
 }
 if(b){arc(0,-8,88,PI,tau,ink,9);stroke(ink,4,85,19,73,51,37,51);o(37,51,10,7,ink)}
 if(r||h)stroke(ink,4,-4+dir*5,9,4+dir*5,9)
 o(7*dir,26,5,3,'#da7650')
 go(dir*6,41)
 if(talk>.12||panic||sleep||mood=='laugh'){let w=panic||sleep?9:16,gh=max(5,talk*15,panic?12:0,mood=='laugh'?13:0);o(0,0,w,gh,ink);o(0,gh*.49,w*.65,gh*.32,'#f57571')}
 else if(happy||cry||soft)arc(0,-6,f?17:13,.39,2.75,ink,4)
 else stroke(ink,4,-8,1,7,0)
 if(old)for(let j of [-1,1])o(j*13,-7,18,7,id=='P'?hair:H,j*.25)
 if(sleep)stroke('#caeeff',5,6,2,9,30+4*sin(v*4))
 pop();pop();pop()
}
function sky(a:string,b:string){box(-400,-400,1800,1500,grad(0,530,a,b))}
function city(green=false){
 sky(green?'#042834':'#533654',green?'#50c68c':'#ffac61')
 o(680,245,98,98,'#ffe4a4');glow(680,245,260,'#ffe7a450')
 for(let l=0;l<3;l++){
 go(-l*12*t%130,0)
 for(let i=-1;i<21;i++){let x=i*65,y=145+l*100+rand(i+l*3)*142
 box(x,y,68,620,(green?['#258579','#13565e','#153546']:['#b76568','#743f5c','#362943'])[l])
 for(let j=0;j<6;j++)if(rand(i+j*l)>.35)box(x+11+j%3*17,y+12+floor(j/3)*21,7,10,'#ffdf8799')}
 if(!l){poly(cream,300,370,316,134,329,134,347,370);poly(cream,290,118,355,118,336,143,307,143);poly(gold,310,114,321,74,334,105,328,116)}
 pop()}
}
export function sheet(ctx:any){
 c=ctx;c.lineCap=c.lineJoin='round';sky('#f2bc80','#fcedce')
 txt('ANNIVERSARY: IMPOSSIBLE',480,48,32,ink)
 ;['R','S','B','T','P','U'].forEach((id,i)=>{let x=160+i%3*320,y=144+232*floor(i/3);actor(id,x,y,.64,['panic','laugh','sus','happy','sus','happy'][i]);txt(['RAKA','SASHA','BIMO','TIKA','PAK SLAMET','KAPTEN UDIN'][i],x,y+149,15,ink)})
}
function sign(v:string,x:number,y:number,w=400,h=70,bg=cream,col=ink){
 paper(x-w/2,y-h/2,w,h,bg,6);txt(v,x,y,h*.52,bg===ink?cream:col,w-32)
}
function logo(x:number,y:number,s=1){
 go(x,y,s,-.066)
 paper(-278,-96,556,79,red);txt('ANNIVERSARY:',0,-53,62,cream,520)
 paper(-357,-16,714,112,cream);txt('IMPOSSIBLE',0,46,101,ink,675)
 star(-319,-62,23,gold);star(317,-66,27,gold);pop()
}
function room(){
 sky('#182843','#436687');for(let i=0;i<13;i++)stroke('#ffffff0a',4,i*86,-30,i*86,620)
 box(58,40,340,320,ink);box(70,53,316,294,grad(43,360,'#6367ad','#ffa477'));o(165,180,58,58,cream)
 for(let i=0;i<9;i++)box(70+i*35,235+42*rand(i),36,119,'#513c60')
 stroke(ink,14,225,50,225,350);stroke(ink,14,60,210,397,210)
 box(625,55,230,170,cream);box(625,55,230,42,red);txt(ch==8||t>51?'JANUARI':'OKTOBER',740,78,22)
 for(let i=0;i<28;i++)box(640+i%7*30,110+floor(i/7)*27,19,16,ch==8?[red,teal,gold][i%3]:'#c8a78e')
}
function desk(y=376){box(-100,y,1160,300,'#713746');box(-100,y,1160,28,'#b66242');box(-100,y,1160,6,'#ec9853')}
function intro(){
 if(['dawn','N01','N02'].includes(k)){
  go(480,270,1+t*.039);go(-480,-270);city()
  for(let i=0;i<7;i++){let x=(i*179+t*16)%1150-80;stroke(ink,3,x-12,87+i*7,x,95+i*7,x+12,87+i*7)}
  pop();pop()
  if(k=='dawn')for(let i=0;i<100;i++){let hh=560*ease(1-p*1.45)+rand(i)*30;box(i*10,0,11,hh,dark);box(i*10,540-hh,11,hh,dark)}
  if(k=='N02'){let w=480*ease((p-.68)*3.15);box(0,0,w,540,ink);box(960-w,0,w,540,ink)}
 }else if(k=='title'){
  city();box(0,0,960,540,'#191126aa');logo(480,264,1+.9*(1-ease(p*7))+.05*p)
 }else{
  room();actor('R',470,284,1.32,'sleep',-1);desk(381);phone(296,376,.48,1.48);top(798,327,1)
  for(let i=0;i<3;i++)txt('Z',540+46*i,160-i*41+8*sin(t*3+i),23+i*8)
 }
}
export function frame(ctx:any,n:number){
 c=ctx;c.lineJoin=c.lineCap='round';t=n/30;beat=floor(t*12)/12
 let sh=timeline.find(q=>n>=q.a&&n<q.b)!
 k=sh.id;ch=sh.ch;p=(n-sh.a)/(sh.b-sh.a);u=(n-sh.a)/30;who=sh.dur?k[0]:'';lip=sh.lip[floor((n-sh.on)*.4)]||0
 go(480,270,1.027+.042*ease(p));go(-480+4*sin(t),-270+3*cos(t))
 if(!ch)intro();else story()
 pop();pop()
 for(let j=0;j<46;j++){let x=rand(j)*960,y=(rand(j+19)*540+t*(6+j%7))%540;o(x,y,1+j%3,1+j%3,'#fff4b32b')}
 for(const [start,end,cap] of sh.caps as [number,number,string][])if(n>=start&&n<end){
 let lines=[cap]
 if(cap.length>38){let split=cap.indexOf(' ',floor(cap.length/2)-3);if(split>0)lines=[cap.slice(0,split),cap.slice(split+1)]}
 lines.forEach((v,i)=>{let y=488-37*(lines.length-1-i);c.font='bold 30px "DejaVu Sans"';let w=min(892,c.measureText(v).width+38);box(480-w/2,y-20,w,40,'#100e20ed',9);txt(v,480,y+1,30,'#fffaf0',w-28)})
 }
 if(['black','tok','end'].includes(k))box(0,0,960,540,'#090911')
}
function tent(y=0){
 go(0,y);box(-100,-170,1160,260,blue)
 for(let i=-1;i<13;i++){box(i*91-25,-180,92,310,i%2?'#15619b':'#338dd0',37);stroke('#f8d293',4,i*91-20,87,i*91+60,87)}
 pop()
}
function curtain(y=0){
 go(0,y);for(let i=-1;i<=13;i++)box(i*82,-60,83,674,i%2?blue:'#195892',20);tent();pop()
}
function table(){
 desk(352);bowl(310,363,1.77);bowl(650,363,1.77)
 for(let x of [445,515]){box(x-12,305,24,57,ink,6);box(x-7,259,14,55,cream,3);o(x,249,6,12+2*sin(t*14),gold);glow(x,246,52,'#ffab2d9a')}
}
function lights(){
 sky('#23152f','#ab4135')
 for(let i=0;i<25;i++){let x=rand(i)*990,y=rand(i+11)*575;glow(x,y,62,'#ffb44444');o(x,y,9+rand(i)*20,9+rand(i)*20,'#ef853435')}
 for(let i=0;i<19;i++){let x=i*56,y=18+67*abs(sin(i*PI/9));stroke(ink,4,x-56,18+67*abs(sin((i-1)*PI/9)),x,y);stroke(ink,4,x,y,x,y+14);glow(x,y+22,62,'#ffbc49ad');o(x,y+22,9,12,cream)}
}
function sea(){
 sky('#ed776b','#ffe992');o(671,230,109,109,'#fff7bc');glow(671,230,230,'#fff8a090')
 for(let l=0;l<5;l++){
  let y=246+l*65+5*sin(t+l)
  box(-100,y,1220,143,['#efa44e','#e88a4e','#c35a50','#764258','#403b62'][l])
  for(let i=0;i<26;i++){let x=i*46-80+20*sin(t+l);o(x,y,44,10+6*sin(t+i+l),['#efa44e','#e88a4e','#c35a50','#764258','#403b62'][l]);stroke('#ffed9c99',4,x,y+20+15*rand(i),x+rand(i)*46,y+20+15*rand(i))}
 }
}
function rain(){
 for(let i=0;i<134;i++){let x=rand(i)*1060,y=(rand(i+8)*640+t*455)%640-50;stroke('#d8f6ff91',2,x,y,x-9,y+26)}
}
function memory(scene:string,q:number){
 if(scene=='pier'){
  sky('#384573','#f0b2a0');box(-80,270,1200,430,'#30628b');desk(414);sign('PULAU PARI  •  BATAL',300,102,378,59)
  let xx=14+ease(q)*416
  actor('S',618,193,1.15,q>.6?'happy':'soft',0,'',-1);actor('R',xx,215,1,q>.58?'happy':'panic',0,q<.6?'run':'')
  stroke(ink,6,xx+67,55,xx+67,320);arc(xx+67,105,165,PI,tau,red,5);o(xx+67,85,177,41,red);rain()
 }else{
  if(scene=='rain'){city(true);rain()}else{room();sign('02.00',170,139,170,60,ink,gold)}
  actor('R',342,223,1.12,scene=='rain'?'laugh':'soft',-.09)
  actor('S',608,224,1.12,'laugh',.09,'',-1);desk(372)
  if(scene=='rain'){tent();bowl(330,379,1.5);bowl(610,379,1.5)}
  else{bowl(560,385,1.96);for(let j=0;j<5;j++)stroke(gold,5,541+j*7,361,545+j*7,331,538+j*7,315+8*sin(4*t));stroke(ink,6,526,311+8*sin(t*4),652,285+8*sin(t*4))}
 }
}
function phoneMsg(){
 phone(480,246,1.81,.03*sin(t*6));txt('●   NOMOR TAK DIKENAL',480,93,14,teal)
 let text=k=='M01'?['Selamat pagi,','Raka.','Hari ini','anniversary','ketiga.','Kamu lupa.','Kami tahu.','Hadiahmu ada','di tempat aman.','Temukan sebelum','jam tujuh malam.','Pesan ini akan','meng…']:['Selamat pagi,','Sasha.','Hari ini','anniversary','keempat.','Kamu lupa.','Kami tahu.']
 let n=floor(p*text.join('').length*1.09)
 let cur=0;const scroll=max(0,floor(p*text.length)-7)
 text.forEach((l,i)=>{let v=l.slice(0,max(n-cur,0));cur+=l.length;if(i<scroll||i>scroll+7)return;txt(v,480,140+(i-scroll)*33,22,i==4||i==1?gold:cream,209)})
}
function first(){
 room()
 if(k=='buzz'){desk(300);phone(480+7*sin(80*t),268,1.6,.26);txt('07.00',480,225,47);txt('1 PESAN BARU',480,290,19,teal)}
 else if(k=='M01')phoneMsg()
 else if(k=='dust'){actor('R',480,230,1.52,'panic');for(let i=0;i<123;i++)txt('RAKA?'[i%5],480+(rand(i)-.5)*p*960,136+rand(i+1)*472*p,24,i%2?cream:gold)}
 else if(k=='flip'||k=='R02'){let j=k=='flip'?min(3,floor(p*4)):3
 go(k=='flip'?480:273,249,1,-.14*cos(p*8));paper(-173,-170,346,340,cream);box(-173,-170,346,79,red)
 txt(['OKTOBER','NOVEMBER','DESEMBER','JANUARI'][j],0,-130,36);txt('14',0,37,156,ink)
 if(j==3)arc(0,34,113,0,tau,red,9);pop();if(k=='R02')actor('R',679,247,1.72,'panic')}
 else if(['S01','R03','S02'].includes(k)){
 box(480,-40,600,650,'#f39a76');stroke(cream,10,480,-40,480,596)
 actor('R',228,234,1.65,'panic',.12,'call',-1);actor('S',728,227,1.65,'happy',-.12,'call',1)
 }else if(k=='clock'){sky(dark,ink);txt('WAKTU TERSISA',480,133,28);txt(u<1?'12:00:00':'11:59:59',480,228,126,red);top(480,374,1.55,-.2)}
 else if(k=='S03'){lights();actor('S',630,221,1.44,'soft',-.17,'',-1);actor('R',272,217,1.43);top(540-144*p,340,1.1)}
 else if(k=='help'){phone(480,250,1.91);txt('BIMO',480,118,26,teal);txt('BIM TOLONG'.slice(0,floor(15*p)),480,239,28,gold)}
 else{actor('R',480,245,k=='R04'?1.7+p:1.5+.6*ease(p*2),p<.27&&k=='R01'?'sleep':'panic');desk(452)}
}
function sweet(x:number,y:number,col:string,s=1){
 go(x,y,s,.18*sin(t*5));poly(col,-84,-31,0,0,-84,31);poly(col,84,-31,0,0,84,31);o(0,0,46,40,col);o(-15,-16,14,6,cream,-.54);pop()
}
function second(){
 city(true);curtain()
 if(k=='stall'){sign('BAKSO  •  PAK SLAMET',480,159,508);sign('TUTUP, ADA ACARA',480,259,472,68,red);actor('B',70+170*p,339,.9,'sus');box(35,-60,92,700,'#27445a');return}
 if(['bill','clue'].includes(k)){
 go(480,267,1.1,-.09+.14*p);paper(-260,-178,520,356,'#ffe494')
 if(k=='bill'){txt('BAKSO PAK SLAMET',0,-115,33,ink);txt('14 JANUARI  •  3 TAHUN LALU',0,-58,20,ink);stroke(ink,2,-208,-29,208,-29);txt('Bakso   2     /     Es teh   2',0,17,28,ink);txt('Kuah tambah 2×',0,95,39,'#b53035')}
 else ['TEMPAT DUA','TANGAN MERAIH','BUKU YANG SAMA'].forEach((l,i)=>{go(0,i*88-89,1,i==1?.05:-.038);sign(l,0,0,411,71,i==1?red:ink);pop()});pop();return}
 if(k=='fly'||k=='tea'||k=='rope'){
 let q=k=='fly'?p:k=='rope'?0:1
 actor('R',480+128*sin(q*PI),243,1.22,k=='fly'?'happy':'panic',k=='fly'?1.22*sin(q*PI):0,'open')
 stroke(cream,6,310,-40,337+q*105,283)
 if(k=='fly')for(let i=0;i<24;i++){let a=i*2.4+q*3,x=480+cos(a)*416,y=265+sin(a)*220
 if(i%4==0)bowl(x,y,1.4+sin(a)*.7,q*4);else{go(x,y,1,q*4);paper(-10,-10,23,23,'#b3fff2aa');pop()}}
 if(k=='tea'){let y=-100+237*ease(p*3);box(437,y-87,86,94,'#ae5a2c',9);box(429,y-10,102,15,cream);if(p>.31)for(let i=0;i<18;i++)o(480+107*sin(i),y+259*rand(i)*p,6,11,'#f59443')}
 return}
 if(k=='B02'){actor('B',480,199,1.5,'happy',0,'open');sweet(234,285,blue,1.24);sweet(725,287,red,1.24);return}
 if(['eat','R07'].includes(k)){actor('R',480,250,2,k=='eat'?'sus':'panic');if(k=='eat')sweet(230+252*p,337,red,1-p*.72);else glow(480,278,240,'#ff2000a9');return}
 const pak=['P01','R08','R09'].includes(k)
 actor('R',284,232,1.39,k=='R09'?'soft':k=='B04'?'panic':'sus',.08)
 actor(pak?'P':'B',703,220,1.39,pak?'sus':'happy',-.06,'',-1)
 if(k=='B01')phone(590+sin(t*66)*3,343,.45,-.1)
 if(k=='R09')paper(349,320,145,87,'#ffe494')
}
function third(){
 let l=['R11','S06','B06'].includes(k)?1:['R12','S07','R13','catch'].includes(k)?2:0
 go(480,270,1,l*.26);go(-480,-270);sky(l?'#182d5d':'#9d5740',l?'#338eb2':'#ffc477')
 for(let i=-2;i<6;i++){
 go(i*235,0,1,l==2?.14*sin(t+i):0)
 for(let j=-2;j<7;j++){box(-6,j*129,238,12,'#48253a')
 for(let m=0;m<10;m++){let x=m*23,y=j*129,h=60+53*rand(i+j*15+m)
 box(x,y-h,21,h,(l?['#7ea4c1','#254773','#376895']:['#d78643','#a13938','#194453','#eabb78'])[(m+j+20)%(l?3:4)],2);box(x+3,y-h+8,15,4,'#ffe6ad88')}}
 pop()}
 pop();pop()
 if(k=='store')sign('TOKO BUKU',480,62,394,75)
 if(k=='boss'){phone(486,258,1.84,0);txt('BOS',486,153,32,teal);txt('Sudah tahap',486,218,27);txt('berikutnya?',486,256,27);return}
 let tika=['catch','T01','S08','R14','T02'].includes(k)
 if(who=='S'){actor('S',476,220,1.7,k=='S07'?'sus':'happy',.08,'call');box(40,48,154,43,ink,18);txt('☎   SASHA',117,70,19)}
 else{
 actor('R',313,240,1.39,k=='R14'?'happy':'panic',l*.23,tika?'':'call')
 actor(tika?'T':'B',700,240,1.31,tika?'happy':'sus',0,k=='T01'?'call':'',-1)
 if(k=='catch')phone(410+200*p,220-163*sin(PI*p),.49,p*6)
 if(k=='store'){paper(415,250,53,152,red);heart(442,286,.87,cream)}}
 if(l==2)for(let i=0;i<65;i++)box(rand(i)*980,(rand(i+16)*610+t*93)%610-30,9,11,cream)
}
function fourth(){
 sea()
 if(['pier','noodle','rain'].includes(k)){memory(k,p);return}
 if(['book','quiz'].includes(k)){
 go(480,260,.9+p*.25,-.12+.17*p);paper(-228,-178,456,356,k=='book'?'#11605c':cream,17);if(k=='book'){stroke(gold,4,-197,-178,-197,178);heart(0,-50,3);txt('BUKU KITA',0,65,52,gold)}
 else {txt('Seberapa kamu',0,-62,40,ink);txt('kenal aku?',0,-10,46,ink);txt('Jawab tanpa mikir.',0,76,27,red)}
 pop();return}
 if(k=='dead'){phone(480,259,1.88);if(p<.81){txt('17.45',480,213,66);txt('▏1%',480,296,38,red)}return}
 if(k=='R20'){actor('R',481,235,2.12+.3*p,'cry');return}
 if(k.startsWith('S')||(/^R1[6-9]/.test(k))){
 paper(73,50,808,395,cream,12);stroke('#d6ac7e',5,480,53,480,439)
 actor('S',276,218,1.06,'happy',-.07);actor('R',686,217,1.06,'soft',.11,'',-1)
 if(k=='R16')sign('HIJAU TOSKA',480,338,268,54,teal,ink)
 if(k=='R17'){sign('AMERICANO  •  TANPA GULA',480,326,420,50,ink);sign('+ 1 sdm susu kental manis',480,383,417,50,gold,ink)}
 if(k=='R18'){go(480+70*sin(t*7),257+30*cos(t*8));for(let j of [-1,1]){o(23*j,0,32,14,'#ba795e',j*sin(t*36));stroke(ink,3,0,-10,24*j,-53)}o(0,0,16,31,ink);pop()}
 if(k=='R19')heart(480,216,2+.17*sin(t*11))
 return}
 go(480,323+9*sin(t*3),1,.05*sin(t*3));let fall=k=='bird'?ease((p-.28)*2.6):0
 if(k=='U01'||k=='U02')actor('U',60,-108,1.3,'sus')
 else actor('R',90*sin(t*1.3)-140*fall,-132+252*fall,1.09,fall?'panic':'happy',-fall*2,'open')
 poly('#66384a',-346,0,373,0,258,127,-226,119);box(-350,-7,727,22,cream,8)
 for(let i=-1;i<=1;i++){o(i*173,61,28,28,cream);o(i*173,61,20,20,'#1b3548')}
 if(k=='bird'){let x=580-p*1540;go(x,-126,1.4);o(0,0,44,19,cream);poly(cream,-24,0,30,-89,40,-29,20,4);poly(gold,-33,-7,-69,1,-32,10);o(-26,-4,4,4,ink);pop()}
 pop()
}
function fifth(){
 sky('#591b46','#ff8729')
 for(let i=0;i<54;i++){let x=1110-((t*937+rand(i)*1160)%1220),y=rand(i+7)*536;stroke(i%2?'#ffb72e66':'#ff763e66',2+7*rand(i),x,y,x+123,y)}
 box(-40,393,1100,180,ink)
 if(k=='tarp'){curtain();actor('R',310+p*160,240,1.33,'panic');return}
 if(['parade','R22'].includes(k))for(let j of [-1,1]){
 go(480+j*290,186+sin(t*8+j)*16,1,.07*sin(t*5+j));poly(j==1?teal:red,-89,60,89,60,127,316,-127,316)
 for(let i=0;i<21;i++){go(0,0,1,i*.3);stroke(gold,4,0,0,0,-146);star(0,-146,10);pop()}
 o(0,0,108,109,ink);o(0,8,85,92,j==1?cream:'#ef4731')
 for(let i of [-1,1]){o(i*32,0,22,15,cream);o(i*32,0,11,11,ink)}
 arc(0,28,37,.27,2.86,ink,10);pop()}
 if(['sprint','leap','apple','count'].includes(k)){
 for(let j=0;j<4;j++){let x=1280-j*376-(k=='leap'?p*850:p*1280)
 for(let i=0;i<12;i++)o(x+i%6*29,402-29*floor(i/6),16,16,gold)
 box(x-20,400,192,70,'#a5582b');stroke(cream,4,x-20,420,x+172,420)}
 let x=k=='leap'?240+p*515:390+130*p,y=235-(k=='leap'?155*sin(PI*p):0)
 actor('R',x,y,1.03,'sus',.27,k=='apple'?'raise':'run')
 if(k=='apple'){o(x+117,y-21-197*(1-ease(p*2)),27,26,red);o(x+128,y-52-197*(1-ease(p*2)),13,6,teal,-.56)}
 if(k=='count')txt(String(3-floor(p*3)),702,222,243)
 }else if(k=='traffic'){
 o(480,268,219,219,cream);o(480,268,199,199,dark);arc(480,268,172,PI,tau,red,17);stroke(gold,9,480,267,321,236+7*sin(t*10));txt('4',480,230,122);txt('KM/JAM',480,353,39)
 }else if(k=='R22'||k=='parade')actor('R',480,300,1.44,'panic',0,'open')
 else{
 go(k=='race'?100+p*452:475,299+3*sin(t*31))
 box(-192,-198,331,265,ink,55);box(-163,-165,270,151,'#7eb2b7',32);actor('R',-25,-94,.8,'panic')
 box(-200,-23,441,133,'#ff6c19',23);box(-180,11,393,17,cream);o(218,33,20,22,gold);glow(222,33,72,'#fffcaabb')
 for(let j of [-1,1]){o(j*131,105,53,53,dark);o(j*131,105,23,23,cream);stroke(ink,6,j*131,105,j*131+20*sin(t*23),105+20*cos(t*23))}
 pop()}
}
function sixth(){
 lights()
 if(k=='drop'||k=='T03'||k=='B07'){
 actor('P',114,200,.84,'happy');actor('T',362,200,1.04);actor('B',605,206,1,'happy');actor('U',855,220,.79,'happy')
 stroke(teal,5,652,339,689,269);heart(689,261,1.43);table()
 if(k=='drop')curtain(ease(p*1.4)*675)
 }else if(k=='watch'){o(480,264,195,195,ink);arc(480,264,186,0,tau,gold,7);txt('19.00.00',480,269,62,teal)}
 else if(['lift','fall','R26'].includes(k)){
 let q=k=='lift'?ease(p*1.5):1,d=k=='fall'?ease(p*2):0
 actor('R',323+78*q,243+d*151,1.1,d?'laugh':'panic',-d*1.38+.04*sin(t*23),'open')
 actor('S',882-310*q,243-76*q+d*199,1.14,'laugh',-.42*q+d*1.24,k=='lift'?'run':'open',-1)
 for(let i=0;i<10;i++)o(i*110,492+sin(i)*28,148,66,i%2?blue:'#134779')
 }else if(['bowls','P02','S18','R27','S19','spin','R28'].includes(k)){
 let z=k=='spin'?1+ease(p):k=='R28'?2-ease(p*1.5):1
 go(480,270,z);go(-480,-270-(z-1)*74)
 actor('R',284,216,1.17,'soft',.1);actor('S',674,218,1.17,'soft',-.1,'',-1)
 if(['bowls','P02'].includes(k))actor('P',480,180,.84,'happy')
 table()
 if(k=='spin'||k=='R28')top(480,388,.93,.22*cos(t*19))
 pop();pop()
 }else if(k=='U03'){actor('U',480,217,1.53,'happy');desk(367);bowl(480,385,1.95)}
 else if(k=='entrance'){actor('S',480,212,.99+.26*p,'soft');for(let i=0;i<20;i++)star(rand(i)*960,rand(i+4)*540,5+5*sin(t*4+i),gold)}
 else{
 let f=who=='S',z=['R25','S16','S17'].includes(k)?1.9:1.47
 actor(f?'S':'R',f?554:406,232,z+.17*p,k=='S17'?'cry':['S13','R23','R24'].includes(k)?'sus':'soft',f?-.1:.1,'',f?-1:1)
 if(k=='S17')heart(265,167,2.7)
 }
}
function epilogue(){
 sky('#844040','#d28b51');paper(54,37,853,458,cream,20);stroke('#deb788',5,480,41,480,491)
 if(k=='wish'||k=='credit'){
  lights();if(k=='wish'){heart(480,137,2.3+.24*sin(t*4));txt('Selamat anniversary,',480,249,59);txt('Sasha.',480,338,90,gold,692,'DejaVu Serif')}
  else{txt('Dibuat oleh Raka,',480,235,44);txt('khusus untuk satu penonton.',480,300,42,gold);box(-40,-30,1100,600,'rgba(9,8,17,'+ease((p-.68)*3.13)+')')}
 }else if(k=='draw'){
  go(480,260,.85);c.beginPath();c.rect(-460,-241,926*ease(p*1.24),520);c.clip()
  stroke(ink,9,-365,187,-365,-120,365,-120,365,187);poly(blue,-431,-87,-335,-200,334,-200,435,-87)
  actor('R',-94,40,.78);actor('S',94,40,.78,'happy',0,'',-1);pop()
  if(p<.85){let x=96+800*ease(p*1.24);stroke(gold,18,x,258,x+148,83);o(x+71,212,58,46,skin)}
 }else{
  let id=k=='album'?'rain':k=='photo'?'pier':'noodle'
  go(480,253+(1-ease(p*4))*525,.69,.065*sin(t*.8));paper(-504,-295,1008,642,'#fffdf1')
  c.beginPath();c.rect(-480,-270,960,540);c.clip();go(-480,-270);memory(id,p);pop();pop()
 }
}
function after(){
 if(k=='year'){sky(ink,dark);txt('SETAHUN KEMUDIAN',480,272,45,gold)}
 else if(k=='room'||k=='M02'||k=='S20'){
 room();if(k=='M02')phoneMsg();else{actor('S',372,243,k=='S20'?1.73:1.2,k=='S20'?'panic':'sleep');desk(395);phone(648+7*sin(t*72),369,.64,1.44)}
 }else{city();paper(92,25,776,482,ink,65);box(123,53,715,415,'#304c69',38);actor('R',353,246,1.14,'happy');actor('B',657,247,1.09,'sus')
 desk(397);if(k=='van')for(let i of [-1,1]){o(359+i*43,259,45,45,ink);o(359+i*43,259,33,33,teal);o(367+i*43,251,10,10,cream)}}
}
function story(){[intro,first,second,third,fourth,fifth,sixth,epilogue,after][ch]()}
export function poster(ctx:any){
 c=ctx;c.lineJoin=c.lineCap='round';ch=6;who='';t=1;beat=1;lights()
 actor('R',288,271,1.45,'happy',-.12);actor('S',676,267,1.44,'happy',.12,'',-1)
 desk(457);bowl(282,475,1.5);bowl(669,475,1.5);top(480,441,1.36,.18);logo(480,102,.78);heart(480,285,2)
}
