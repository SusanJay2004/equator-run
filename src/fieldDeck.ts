import {installTape,mixGain,mixWave,pan,tape,tapeFrames,tapeRate,tapeSeconds,timbres} from './fieldTapes'
import {roofCards} from './roofs'

declare const __TAPE_WORKER__:string
const count=timbres.length
type Strip={source:AudioBufferSourceNode,gain:GainNode}
const get=(id:string)=>document.getElementById(id)
const pads=()=>document.querySelectorAll<HTMLButtonElement>('#mixPads button')
const two=(n:number)=>String(n).padStart(2,'0')
export function mixerPanel(cards:number[]){
 const locked=!cards.length
 return '<article id="fieldMixer"><header><div><small>GELAM FM　/　100 BPM</small><h3 id="mixLabel">巷声混音台　'+cards.length+' / '+count+'</h3></div><span id="mixTime">01　·　1</span></header>'+
 '<div id="mixBeats" aria-hidden="true">'+'<i></i>'.repeat(16)+'</div>'+
 '<div id="mixPads">'+roofCards.map((q,i)=>{
  const active=cards.includes(i)
  return '<button type="button" data-action="stem-'+i+'" aria-pressed="false"'+(active?'':' disabled')+'><i>'+two(i+1)+'</i><b>'+q.title+'</b><small>'+(active?timbres[i]:'尚未拾取')+'</small><em></em></button>'
 }).join('')+'</div>'+
 '<p id="mixMessage">'+(locked?'去屋顶寻找金色的录音卡。每张卡都能解锁一条街声音轨。':'轻点色块加入或移除音轨。八张录音可以合奏，也可以只留下自己喜欢的声音。')+'</p>'+
 '<footer><button data-action="mixPlay"'+(locked?' disabled':'')+'>全部播放</button><button data-action="mixStop" disabled>停止</button>'+
 '<button data-action="mixSave" disabled>保存 WAV</button><button data-action="eaves-0">去屋顶</button></footer></article>'
}

let prepared:Promise<void>|undefined
async function prepare(){
 const acquired=new Set<number>()
 let url='',worker:Worker|undefined,timer=0
 if(typeof Worker!=='undefined'&&typeof __TAPE_WORKER__==='string')try{
  url=URL.createObjectURL(new Blob([__TAPE_WORKER__],{type:'text/javascript'}))
  worker=new Worker(url)
  const w=worker
  await new Promise<void>((resolve,reject)=>{
   timer=window.setTimeout(reject,18000)
   w.onmessage=({data:{i,samples}}:MessageEvent<{i:number,samples:Float32Array}>)=>{
    installTape(i,samples);acquired.add(i)
    if(acquired.size===count)resolve()
   }
   w.onerror=e=>{e.preventDefault();reject()}
   w.onmessageerror=()=>reject()
   w.postMessage('field')
  })
 }catch{
  // Some browsers do not allow blob workers when playing the offline file.
 }finally{
  window.clearTimeout(timer)
  worker?.terminate()
  if(url)URL.revokeObjectURL(url)
 }
 for(let i=0;i<count;i++)if(!acquired.has(i)){
  await new Promise<void>(done=>window.setTimeout(done,8))
  tape(i)
 }
}

export class FieldDeck{
 private strips=new Map<number,Strip>()
 private buffers:AudioBuffer[]=[]
 private begin=0
 private revision=0
 private stopAt=0
 private endedAt=0
 private beat=-1
 selected:number[]=[]
 demo=false
 constructor(private c:AudioContext,private main:AudioNode){}
 prepare(){return prepared??=prepare()}
 get playing(){return !!this.selected.length}
 get pos(){return Math.max(0,(this.c.currentTime-this.begin))%tapeSeconds}
 private voice(id:number){
  let buffer=this.buffers[id]
  if(!buffer){
   buffer=this.c.createBuffer(1,tapeFrames,tapeRate)
   buffer.getChannelData(0).set(tape(id))
   this.buffers[id]=buffer
  }
  const source=this.c.createBufferSource(),gain=this.c.createGain(),p=this.c.createStereoPanner()
  source.buffer=buffer;source.loop=true;gain.gain.value=0;p.pan.value=pan[id]
  source.connect(p);p.connect(gain);gain.connect(this.main)
  const now=Math.max(this.c.currentTime+.009,this.begin)
  source.start(now,Math.max(0,now-this.begin)%tapeSeconds)
  this.strips.set(id,{source,gain})
 }
 private release(id:number){
  const v=this.strips.get(id)
  if(!v)return
  const t=this.c.currentTime
  v.gain.gain.cancelScheduledValues(t)
  v.gain.gain.setTargetAtTime(0,t,.027)
  v.source.stop(t+.19)
  v.source.onended=()=>v.gain.disconnect()
  this.strips.delete(id)
 }
 async play(ids:number[],preview=false){
  if(!ids.length)return this.stop()
  if(preview||this.demo)this.stop()
  const run=++this.revision
  this.selected=ids.slice();this.demo=preview
  this.frame(true)
  await this.prepare()
  if(run!==this.revision)return
  if(!this.strips.size)this.begin=this.c.currentTime+.038
  for(const id of this.strips.keys())if(!ids.includes(id))this.release(id)
  const level=mixGain(ids.length)
  for(const id of ids){
   if(!this.strips.has(id))this.voice(id)
   const gain=this.strips.get(id)!.gain.gain
   gain.setTargetAtTime(level,this.c.currentTime,.041)
  }
  this.stopAt=preview?this.c.currentTime+4.025:0
  this.endedAt=preview?this.c.currentTime+4.653:0
  this.frame(true)
 }
 stop(){
  this.revision++
  this.selected=[];this.demo=false
  this.stopAt=this.endedAt=0
  for(const id of this.strips.keys())this.release(id)
  this.frame(true)
 }
 update(){
  if(!this.playing)return
  if(this.stopAt&&this.c.currentTime>=this.stopAt){
   this.stopAt=0
   for(const v of this.strips.values())v.gain.gain.setTargetAtTime(0,this.c.currentTime,.167)
  }
  if(this.endedAt&&this.c.currentTime>=this.endedAt){this.stop();return}
  if(!this.demo){
   if(!get('fieldMixer')){this.stop();return}
   this.frame()
  }
 }
 private frame(change=false){
  if(this.demo)return
  const board=get('fieldMixer')
  if(!board)return
  const active=this.playing,beat=active&&this.strips.size?Math.floor(this.pos/.6):-1
  if(beat!==this.beat||change){
   this.beat=beat
   const t=Math.max(0,beat)
   get('mixTime')!.textContent=active&&beat<0?'载入中':two(1+Math.floor(t/4))+'　·　'+(t%4+1)
   get('mixBeats')!.querySelectorAll('i').forEach((b,i)=>b.classList.toggle('now',beat===i))
  }
  if(change){
   const last=this.selected.at(-1)
   pads().forEach((b,i)=>b.setAttribute('aria-pressed',String(this.selected.includes(i))))
   board.querySelectorAll<HTMLButtonElement>('[data-action=mixSave],[data-action=mixStop]').forEach(b=>b.disabled=!active)
   get('mixLabel')!.textContent=active?'正在混音　'+this.selected.length+' 轨':'巷声混音台'
   if(last!==undefined)get('mixMessage')!.textContent=roofCards[last].title+'　/　'+roofCards[last].message
  }
 }
 save(){
  if(!this.selected.length)return
  const ids=this.selected.slice(),name='Gelam-FM-'+ids.slice().sort().map(x=>x+1).join('')+'.wav'
  void this.prepare().then(()=>{
   const data=new Blob([mixWave(ids)],{type:'audio/wav'})
   const url=URL.createObjectURL(data)
   const a=document.createElement('a');a.href=url;a.download=name;a.click()
   window.setTimeout(()=>URL.revokeObjectURL(url),2400)
  })
 }
 handle(id:string,n:number,cards:number[]){
  if(this.demo)this.stop()
  if(id==='mixStop')this.stop()
  if(id==='mixPlay'&&cards.length)void this.play(cards)
  if(id==='mixSave')this.save()
  if(id==='stem'&&cards.includes(n)){
   void this.play(this.selected.includes(n)?this.selected.filter(k=>k!==n):[...this.selected,n])
  }
 }
}
