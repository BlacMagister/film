import {createCanvas} from '@napi-rs/canvas'
import {frame,poster,sheet} from './art'
import timeline from './timeline.json'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
async function render(){
 const draft=process.argv.includes('draft'), S=draft?1:2,canvas=createCanvas(960*S,540*S),ctx=canvas.getContext('2d')
 ctx.scale(S,S)
 for(const [file,draw] of [['poster',poster],['karakter',sheet]] as const){draw(ctx);fs.writeFileSync('output/'+file+'.png',canvas.toBuffer('image/png'))}
 if(process.argv.includes('proof')){
  fs.mkdirSync('/tmp/proofs',{recursive:true})
  for(let sh of timeline){frame(ctx,Math.floor((sh.a+sh.b)/2));fs.writeFileSync('/tmp/proofs/'+String(sh.a).padStart(5,'0')+'.jpg',canvas.toBuffer('image/jpeg',86))}
  return
 }
 const rate=draft?6:30
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-video_size',canvas.width+'x'+canvas.height,'-framerate',String(rate),'-i','pipe:0','-i','sound/master.m4a','-vf',"hue=s=0:enable='between(t,171.80,184.13)'",'-pix_fmt','yuv420p','-c:v','libx264','-preset',draft?'ultrafast':'superfast','-crf',draft?'23':'20','-threads','3','-c:a','copy','-movflags','+faststart','output/'+(draft?'draft':'film')+'.mp4'],{stdio:['pipe','inherit','inherit']})
 const closed=once(ff,'close')
 for(let n=0;n<timeline[timeline.length-1].b;n+=30/rate){
  frame(ctx,n)
  if(!ff.stdin.write(canvas.data()))await once(ff.stdin,'drain')
  if(n%900===0)console.log(n/30,'s',new Date())
 }
 ff.stdin.end();if((await closed)[0]!==0)throw Error('ffmpeg')
}
render()
