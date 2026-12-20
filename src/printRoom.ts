import type {Soundscape} from './audio'
import type {Matinee} from './matinee'

const formats=['video/mp4;codecs=avc3.4d002a,mp4a.40.2','video/mp4;codecs=avc1.42E02A,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/mp4','video/webm']
export function canPrint(){
 return typeof HTMLCanvasElement!=='undefined'&&typeof HTMLCanvasElement.prototype.captureStream==='function'&&
  typeof MediaRecorder!=='undefined'&&formats.some(type=>MediaRecorder.isTypeSupported(type))
}
type Mix=ReturnType<Soundscape['printMix']>
type Session={el:HTMLCanvasElement;ctx:CanvasRenderingContext2D;next:number;f:Matinee;rec:MediaRecorder;stream:MediaStream;mix:Mix;finished:boolean;ended:boolean;good:boolean;done:(s:string)=>void}

// Export the actual WebGL canvas and game mix. No screen sharing, desktop
// audio, microphone, uploads or remote codecs are used.
export class PrintRoom{
 private current?:Session
 begin(f:Matinee,audio:Soundscape,done:(s:string)=>void){
  if(!canPrint()||!f.replay||this.current)return false
  let stream:MediaStream|undefined,mix:Mix
  try{
   const el=document.querySelector<HTMLCanvasElement>('#city')!
   // Keep a stable even-sized export surface. Resolution changes in flight
   // (an adaptive frame budget or rotating the phone) must not reset the codec.
   const plate=document.createElement('canvas')
   const k=Math.min(1,1600/Math.max(el.width,el.height))
   plate.width=Math.max(2,Math.round(el.width*k*.5)*2)
   plate.height=Math.max(2,Math.round(el.height*k*.5)*2)
   const ctx=plate.getContext('2d',{alpha:false})
   if(!ctx)throw Error('surface')
   stream=plate.captureStream();mix=audio.printMix()
   if(mix)for(const a of mix.stream.getAudioTracks())stream.addTrack(a)
   let rec:MediaRecorder|undefined
   for(const type of formats){
    if(!MediaRecorder.isTypeSupported(type))continue
    try{rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8_810_000,audioBitsPerSecond:153600});break}catch{}
   }
   if(!rec)throw Error('codec')
   const session:Session={el,ctx,next:0,f,rec,stream,mix,finished:false,ended:false,good:false,done}
   const chunks:Blob[]=[]
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   rec.onerror=()=>this.close(session,'浏览器中止了视频编码。可以重试或直接回看。')
   rec.onstop=()=>{
    if(session.ended)return
    if(!session.good||!chunks.length){
     this.close(session,session.good?'未收到画面。可尝试另一个浏览器。':'已取消保存。')
     return
    }
    const mime=chunks[0].type||session.rec.mimeType
    const blob=new Blob(chunks,{type:mime})
    try{
     const url=URL.createObjectURL(blob)
     const a=document.createElement('a')
     a.href=url
     a.download='Rivoli-'+f.film.title.replace(/ +/g,'-')+'-'+(f.version==='trail'?'short':'feature')+'.'+(mime.includes('mp4')?'mp4':'webm')
     document.body.append(a);a.click();a.remove()
     setTimeout(()=>URL.revokeObjectURL(url),64000)
     this.close(session,'已请求下载 '+a.download+'　'+(blob.size/1048576).toFixed(1)+' MB'+(session.mix?'':'　·　无声版'))
    }catch{this.close(session,'无法下载视频，请检查浏览器下载设置。')}
   }
   f.recording=true
   this.current=session
   return true
  }catch{
   mix?.disconnect();stream?.getTracks().forEach(q=>q.stop())
   return false
  }
 }
 frame(f:Matinee){
  const s=this.current
  if(!s||s.f!==f||s.finished||f.first)return
  const {el,ctx}=s,t=performance.now()
  if(t<s.next-3)return
  // captureStream() sends each changed frame. Use just one rate limiter,
  // preserving any fractional remainder between browser refreshes.
  s.next=(!s.next||t-s.next>54?t:s.next)+1000/30
  try{
   const w=ctx.canvas.width,h=ctx.canvas.height
   const k=Math.min(w/el.width,h/el.height)
   const x=(w-el.width*k)*.5,y=(h-el.height*k)*.5
   if(x>.5||y>.5){ctx.fillStyle='#090c14';ctx.fillRect(0,0,w,h)}
   ctx.drawImage(el,x,y,w-2*x,h-2*y)
   if(s.rec.state==='inactive')s.rec.start()
  }catch{this.close(s,'此浏览器无法开始录制。可继续回看。')}
 }
 finish(complete:boolean){
  const s=this.current
  if(!s||s.finished)return
  s.finished=true;s.good=complete
  if(s.rec.state!=='inactive'){
   try{s.rec.stop();return}catch{}
  }
  this.close(s,'已取消保存。')
 }
 private close(s:Session,text:string){
  if(s.ended)return
  s.ended=true;s.f.recording=false
  s.mix?.disconnect();s.stream.getTracks().forEach(q=>q.stop())
  if(this.current===s)this.current=undefined
  s.done(text)
 }
}
