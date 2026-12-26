import {binary} from './media'
import {clips,type Cue} from './soundCues'
import {spliceLoop} from './foley'

type Bed=Cue|'alarm'|'rotor'
interface Voice{
 name:Bed;node:AudioBufferSourceNode;gain:GainNode;pan:StereoPannerNode;filter:BiquadFilterNode
 frame:number;level:number
}
function set(param:AudioParam,target:number,t:number,slew=.046){
 param.setTargetAtTime(target,t,slew)
}

// Local siren and rotor effects are periodic over the exact buffer length.
// A common buffer lets several moving vehicles share the same source data.
function mechanical(ctx:AudioContext,name:'alarm'|'rotor'){
 const seconds=name==='alarm'?2:1,buf=ctx.createBuffer(1,seconds*ctx.sampleRate,ctx.sampleRate)
 const y=buf.getChannelData(0)
 for(let j=0;j<y.length;j++){
  const t=j/ctx.sampleRate
  if(name==='alarm'){
   const sweep=Math.cos(Math.PI*t)
   const p=Math.PI*2*(825*t-353/Math.PI*Math.sin(Math.PI*t))
   y[j]=(.17-.045*sweep)*(Math.sin(p)+.24*Math.sin(2*p)+.165*Math.sin(p*3))
  }else{
   const blade=.5+.5*Math.cos(Math.PI*46*t),w=Math.PI*2*t
   y[j]=blade**2*(.385*Math.sin(w*92)+.245*Math.sin(w*273)+.217*Math.sin(w*487))+.146*Math.sin(w*49)
  }
 }
 return buf
}

/** All sources go through one headroom limiter. Loop voices follow stable
 * objects rather than their rank in the list of nearest road users. */
export class SoundDesk{
 readonly volume:GainNode
 private limiter:DynamicsCompressorNode
 private bank?:AudioBuffer
 private loops=new Map<Bed,AudioBuffer>()
 private sources=new Map<unknown,Voice>()
 private stamp=0
 private time=0
 private current=0
 private tails=0
 constructor(readonly ctx:AudioContext){
  const g=this.volume=ctx.createGain(),lim=this.limiter=ctx.createDynamicsCompressor()
  g.gain.value=0
  lim.threshold.value=-9;lim.knee.value=8;lim.ratio.value=9;lim.attack.value=.001;lim.release.value=.18
  g.connect(lim);lim.connect(ctx.destination)
 }
 get loaded(){return !!this.bank}
 async prepare(){
  const ctx=this.ctx,file=await binary('sg/foley.mp3')
  const master=await ctx.decodeAudioData(file.buffer)
  const hz=master.sampleRate
  const split=Math.round((clips.sport[0]-.049)*hz)
  const short=ctx.createBuffer(master.numberOfChannels,split,hz)
  for(let side=0;side<short.numberOfChannels;side++)short.getChannelData(side).set(master.getChannelData(side).subarray(0,split))
  for(const [name,[a,len,tail]] of Object.entries(clips)){
   if(!tail)continue
   const overlap=Math.round(tail*hz),pos=Math.round(a*hz)
   const loop=ctx.createBuffer(master.numberOfChannels,Math.round(len*hz)-overlap,hz)
   for(let side=0;side<loop.numberOfChannels;side++)spliceLoop(loop.getChannelData(side),master.getChannelData(side),pos,overlap)
   this.loops.set(name as Bed,loop)
  }
  this.loops.set('alarm',mechanical(ctx,'alarm'))
  this.loops.set('rotor',mechanical(ctx,'rotor'))
  this.bank=short
 }
 master(target:number,fast=false){
  const t=this.ctx.currentTime
  if(target===this.current&&!fast)return
  this.current=target
  if(fast){this.volume.gain.cancelScheduledValues(t);this.volume.gain.setValueAtTime(target,t)}
  else set(this.volume.gain,target,t,target?.092:.026)
 }
 start(){this.time=this.ctx.currentTime;this.stamp++}
 private close(k:unknown,v:Voice){
  this.sources.delete(k)
  set(v.gain.gain,0,this.time,.054)
  v.node.stop(this.time+.301)
 }
 finish(){
  for(const [k,v] of this.sources)if(v.frame!==this.stamp)this.close(k,v)
 }
 bed(key:unknown,name:Bed,level:number,rate=1,pan=0,hz=18000,slew=.08){
  const ctx=this.ctx,t=this.time,buf=this.loops.get(name)
  if(level<.001||!buf)return
  let v=this.sources.get(key)
  if(v&&v.name!==name){this.close(key,v);v=undefined}
  if(!v){
   const node=ctx.createBufferSource(),g=ctx.createGain(),lr=ctx.createStereoPanner(),filter=ctx.createBiquadFilter()
   node.buffer=buf;node.loop=true
   filter.type='lowpass';filter.Q.value=-1;filter.frequency.value=hz
   node.playbackRate.value=rate;g.gain.value=0;lr.pan.value=pan
   node.connect(filter);filter.connect(g);g.connect(lr);lr.connect(this.volume)
   node.start(t,Math.random()*buf.duration)
   v={name,node,gain:g,pan:lr,filter,frame:0,level:0}
   this.sources.set(key,v)
  }
  v.frame=this.stamp
  if(Math.abs(level-v.level)>.0005)set(v.gain.gain,level,t,slew)
  v.level=level
  set(v.node.playbackRate,rate,t,.037)
  set(v.pan.pan,pan,t,.031)
  set(v.filter.frequency,hz,t,.102)
 }
 shot(name:Cue,level:number,rate=1,pan=0,delay=0){
  if(!this.bank||!this.current||level<.001||this.tails>=20)return
  const ctx=this.ctx,[a,len]=clips[name]
  const node=ctx.createBufferSource(),g=ctx.createGain(),lr=ctx.createStereoPanner()
  node.buffer=this.bank;node.playbackRate.value=rate
  g.gain.value=level;lr.pan.value=pan
  node.connect(g);g.connect(lr);lr.connect(this.volume)
  this.tails++;node.onended=()=>{this.tails--}
  node.start(ctx.currentTime+delay,a,len)
 }
}
