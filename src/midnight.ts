import {mastering,sampleRate,seconds,stereoWave} from './pressing'
import type {Game} from './game'
import {pad,round} from './math'

declare const __TAPE_WORKER__:string
type Stereo={left:Float32Array;right:Float32Array}
const id=(s:string)=>document.getElementById(s)
export const frequency=4
export const hasMaster=(g:Game)=>g.profile.tideBest.some(Boolean)
export function albumArt(unlocked:boolean){
 const play='<button data-action="tuneIn">调到 TIDE 电台</button><button data-action="saveMaster">保存 WAV</button>'
 return '<article class="masterPlate"><i></i><div><small>TIDE　100.1 FM　　/　　96 BPM</small>'+
  '<h3>凌晨一分　·　沈雁</h3><p id="masterLabel">'+(unlocked?'原创器乐版　·　01:40　·　立体声':'完成一次潮汐行动，即可解锁这张母盘')+
  '</p><footer>'+(unlocked?play:'<button data-action="undertow">登船行动</button>')+'</footer></div></article>'
}
export class Turntable{
 private ready?:Promise<void>
 private buffer?:AudioBuffer
 private source?:AudioBufferSourceNode
 private amp?:GainNode
 private started=0
 private progress=0
 private saving=false
 private fail=false
 private needle=0
 constructor(private ctx:AudioContext,private output:AudioNode){}
 private async render():Promise<Stereo>{
  let url='',worker:Worker|undefined,timer=0
  if(typeof Worker!=='undefined'&&typeof __TAPE_WORKER__==='string')try{
   url=URL.createObjectURL(new Blob([__TAPE_WORKER__],{type:'text/javascript'}))
   const w=worker=new Worker(url)
   return await new Promise<Stereo>((resolve,reject)=>{
    const alive=()=>{clearTimeout(timer);timer=window.setTimeout(reject,32000)}
    alive()
    w.onmessage=({data}:MessageEvent<Stereo|{progress:number}>)=>{
     if('progress' in data){this.progress=data.progress;alive();return}
     resolve(data)
    }
    w.onerror=e=>{e.preventDefault();reject()}
    w.onmessageerror=()=>reject()
    w.postMessage('press')
   })
  }catch{
   // file: browsers may refuse a blob worker. Render a bar at a time.
  }finally{
   window.clearTimeout(timer)
   worker?.terminate()
   if(url)URL.revokeObjectURL(url)
  }
  const gen=mastering()
  for(;;){
   await new Promise<void>(r=>setTimeout(r,14))
   const next=gen.next()
   if(next.done)return next.value
   this.progress=next.value
  }
 }
 prepare(){
  if(!this.ready)this.ready=this.render().then(({left,right})=>{
   const a=this.ctx.createBuffer(2,left.length,sampleRate)
   a.getChannelData(0).set(left);a.getChannelData(1).set(right)
   this.buffer=a;this.progress=1
  }).catch(()=>{this.fail=true})
  return this.ready
 }
 async save(){
  if(this.saving)return
  this.saving=true
  try{
   await this.prepare()
   const v=this.buffer
   if(!v)return
   const wav=stereoWave(v.getChannelData(0),v.getChannelData(1))
   const url=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}))
   const a=document.createElement('a')
   a.href=url;a.download='Equator-Run-00-01.wav';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),6400)
  }finally{this.saving=false}
 }
 private get elapsed(){return this.source?Math.max(0,this.ctx.currentTime-this.started)%seconds:this.needle}
 restart(){this.stop();this.needle=0}
 private stop(){
  if(!this.source||!this.amp)return
  this.needle=this.elapsed
  const a=this.source,g=this.amp,t=this.ctx.currentTime
  g.gain.setTargetAtTime(0,t,.051)
  a.stop(t+.366);a.onended=()=>g.disconnect()
  this.source=undefined;this.amp=undefined
 }
 update(g:Game,requested:boolean,paused:boolean,nearby=0){
  const phase=g.tide?.phase,done=g.pausedFor==='result'&&!!g.result.take
  if(phase&&!this.ready&&['array','fight','bridge','needle','choice','exit','chase'].includes(phase))void this.prepare()
  const ending=phase==='finale'||done
  if((requested&&!phase&&hasMaster(g))||ending){
   if(!this.ready)void this.prepare()
   if(this.buffer&&!this.source){
    const a=this.source=this.ctx.createBufferSource(),amp=this.amp=this.ctx.createGain()
    amp.gain.value=0;a.buffer=this.buffer;a.loop=true
    a.connect(amp);amp.connect(this.output)
    const offset=phase==='finale'?9.813:this.needle
    a.start(0,offset);this.started=this.ctx.currentTime-offset
   }
   if(this.amp)this.amp.gain.setTargetAtTime(g.prefs.songs*(paused&&!done?.32:ending?.887:.807*(1-nearby)),this.ctx.currentTime,.176)
  }else this.stop()
  const label=id(done?'endNeedle':'masterLabel')
  if(label&&hasMaster(g)){
   const pos=this.elapsed
   const text=this.fail?'此设备无法合成母盘':this.saving?'保存 44.1 kHz 双声道 WAV …':this.ready&&!this.buffer?'正在刻录　'+round(this.progress*100)+'%':
    this.source?'正在播放　'+pad(pos/60)+':'+pad(pos%60)+'　/　01:40':'原创器乐版　·　01:40　·　立体声'
   if(label.textContent!==text)label.textContent=text
  }
 }
}
