import type {Soundscape} from './audio'
import type {Matinee} from './matinee'
import {frameInterval} from './filmClock'
import {frameSupport,startFilm,type Writer} from './filmWriter'

const formats=['video/mp4;codecs=avc3.4d002a,mp4a.40.2','video/mp4;codecs=avc1.42E02A,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/mp4','video/webm']
const recorderSupported=()=>typeof HTMLCanvasElement!=='undefined'&&typeof HTMLCanvasElement.prototype.captureStream==='function'&&
 typeof MediaRecorder!=='undefined'&&formats.some(type=>MediaRecorder.isTypeSupported(type))
export function canPrint(){return frameSupport()||recorderSupported()}

type Mix=ReturnType<Soundscape['printMix']>
type Session={
 el:HTMLCanvasElement;ctx:CanvasRenderingContext2D;next:number;f:Matinee
 rec?:MediaRecorder;stream?:MediaStream;mix?:Mix;writer?:Writer
 waiting:boolean;finished:boolean;ended:boolean;good:boolean;done:(s:string)=>void
}
// Some recorders return a valid audio-only MP4 without throwing. Decode the
// first frame before offering a download, even if the stream reported video.
export function hasPicture(url:string){
 return new Promise<boolean>(resolve=>{
  const video=document.createElement('video')
  let closed=false
  const timer=setTimeout(()=>finish(false),11000)
  function finish(ok:boolean){
   if(closed)return
   closed=true;clearTimeout(timer)
   video.onloadeddata=video.onerror=null
   video.removeAttribute('src');video.load()
   resolve(ok)
  }
  video.onloadeddata=()=>finish(video.videoWidth>0&&video.videoHeight>0)
  video.onerror=()=>finish(false)
  video.preload='auto';video.muted=true;video.playsInline=true;video.src=url
 })
}

// Copy only the rendered film and game mix. No microphone or screen capture.
export class PrintRoom{
 private current?:Session
 get busy(){return !!this.current}
 begin(f:Matinee,audio:Soundscape|undefined,done:(s:string)=>void){
  if(!canPrint()||!f.replay||this.current)return false
  const el=document.querySelector<HTMLCanvasElement>('#view, #city')
  if(!el||!el.width||!el.height)return false
  const plate=document.createElement('canvas')
  const k=Math.min(1,1600/Math.max(el.width,el.height))
  plate.width=Math.max(2,Math.round(el.width*k*.5)*2)
  plate.height=Math.max(2,Math.round(el.height*k*.5)*2)
  const ctx=plate.getContext('2d',{alpha:false})
  if(!ctx)return false
  const s:Session={el,ctx,next:0,f,waiting:true,finished:false,ended:false,good:false,done}
  f.recording=true;this.current=s
  void this.open(s,audio)
  return true
 }
 private async open(s:Session,audio:Soundscape|undefined){
  try{
   const writer=await startFilm(s.ctx.canvas,s.f,audio,()=>this.fail(s))
   if(s.ended){writer?.cancel();return}
   if(writer){s.writer=writer;s.waiting=false;return}
  }catch{/* Local recorders are available in some browsers without WebCodecs. */}
  if(s.ended)return
  try{
   if(!recorderSupported())throw Error('No video recorder')
   const stream=s.stream=s.ctx.canvas.captureStream()
   s.mix=audio?.printMix()
   if(s.mix)for(const a of s.mix.stream.getAudioTracks())stream.addTrack(a)
   for(const type of s.mix?formats:formats.filter(t=>!t.includes(','))){
    if(!MediaRecorder.isTypeSupported(type))continue
    try{s.rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8_810_000,audioBitsPerSecond:153600});break}catch{}
   }
   const rec=s.rec
   if(!rec)throw Error('No compatible codec')
   const chunks:Blob[]=[]
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   rec.onerror=()=>this.fail(s)
   rec.onstop=()=>{
    if(s.ended)return
    if(!s.good||!chunks.length){this.fail(s);return}
    void this.download(s,new Blob(chunks,{type:chunks[0].type||rec.mimeType}))
   }
   s.waiting=false
  }catch{this.fail(s)}
 }
 // A recording has one camera exposure per three 90 Hz simulation ticks.
 // Wait for the encoder instead of dropping action when a device is busy.
 step(f:Matinee){
  const s=this.current
  if(!s||f!==s.f||s.finished)return
  if(s.waiting)return 0
  if(!s.writer)return
  const now=performance.now()
  if(now<s.next-3)return 0
  s.next=(!s.next||now-s.next>54?now:s.next)+1000*frameInterval
  return frameInterval
 }
 frame(f:Matinee){
  const s=this.current
  if(!s||s.f!==f||s.finished||s.waiting||f.first)return
  const {el,ctx}=s,t=performance.now()
  if(!s.writer){
   if(t<s.next-3)return
   s.next=(!s.next||t-s.next>54?t:s.next)+1000*frameInterval
  }
  try{
   const w=ctx.canvas.width,h=ctx.canvas.height
   const k=Math.min(w/el.width,h/el.height)
   const x=(w-el.width*k)*.5,y=(h-el.height*k)*.5
   if(x>.5||y>.5){ctx.fillStyle='#090c14';ctx.fillRect(0,0,w,h)}
   ctx.drawImage(el,x,y,w-2*x,h-2*y)
   if(s.writer){
    s.waiting=true
    void s.writer.add().then(()=>{s.waiting=false},()=>this.fail(s))
   }else if(s.rec?.state==='inactive')s.rec.start()
  }catch{this.fail(s)}
 }
 finish(complete:boolean){
  const s=this.current
  if(!s||s.ended)return
  if(s.finished){if(!complete)this.close(s,'已取消保存。');return}
  s.finished=true;s.good=complete
  if(!complete){this.close(s,'已取消保存。');return}
  if(s.writer){
   void s.writer.finish().then(blob=>this.download(s,blob)).catch(()=>this.fail(s))
  }else if(s.rec&&s.rec.state!=='inactive'){
   try{s.rec.stop()}catch{this.fail(s)}
  }else this.fail(s)
 }
 private async download(s:Session,blob:Blob){
  if(s.ended)return
  const f=s.f
  let url=''
  try{
   url=URL.createObjectURL(blob)
   if(!await hasPicture(url)||s.ended){
    URL.revokeObjectURL(url)
    this.fail(s);return
   }
   const a=document.createElement('a')
   a.href=url
   a.download='Rivoli-'+f.film.title.replace(/ +/g,'-')+'-'+(f.version==='trail'?'short':'feature')+'.'+(blob.type.includes('mp4')?'mp4':'webm')
   document.body.append(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(url),64000)
   this.close(s,'已请求下载 '+a.download+'　'+(blob.size/1048576).toFixed(1)+' MB'+(s.mix||s.writer?.mixed?'':'　·　无声版'),true)
  }catch{
   if(url)URL.revokeObjectURL(url)
   this.close(s,'无法下载视频，请检查浏览器下载设置。')
  }
 }
 private fail(s:Session){
  this.close(s,'未能生成可播放的画面。可直接回看，或换浏览器重试。')
 }
 private close(s:Session,text:string,completed=false){
  if(s.ended)return
  s.ended=true;s.f.recording=false
  if(!completed)s.writer?.cancel()
  if(s.rec&&s.rec.state!=='inactive')try{s.rec.stop()}catch{}
  s.mix?.disconnect();s.stream?.getTracks().forEach(q=>q.stop())
  if(this.current===s)this.current=undefined
  s.done(text)
 }
}
