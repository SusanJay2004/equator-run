import type {Game} from './game'
import {dist,smooth} from './math'
import {sampleRate} from './pressing'
import {stepSec,mixFrequency,parseGroove,houseStep,type Control} from './nightSet'
import {tavern,inHouse} from './riverPlan'
import {NightPrint} from './nightPrint'
import {warmUp} from './nightVoice'

export function roomLevel(g:Game){
 if(g.mix)return 1
 if(g.cruise||g.home||g.matinee||g.dispatch||g.tide||g.concert||g.pearl||g.bay||g.wild||g.p.y>8||g.p.deck)return 0
 const d=dist(g.p,tavern)
 if(d>47)return 0
 if(inHouse(g.p))return 1
 const front=g.p.x-tavern.x>10
 return (front?.637:.218)*(1-smooth(10,front?47:31,d))
}

// A small rolling pair of Web Audio buffers. The sample clock ticks on
// the audio thread even when a frame has more city blocks to draw.
export class BoothSound{
 private ready=false
 private loading=false
 private filter:BiquadFilterNode
 private amp:GainNode
 private out?:GainNode
 private mix?:NightPrint
 private source:unknown
 private radio=''
 private groove?:Control[]
 private airTime=0
 private start=0
 private next=0
 private stagger=0
 constructor(private ctx:AudioContext,dest:AudioNode){
  this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.Q.value=.682
  this.amp=ctx.createGain();this.amp.gain.value=0
  this.filter.connect(this.amp);this.amp.connect(dest)
 }
 warm(){
  if(this.loading)return
  this.loading=true
  void warmUp().then(()=>this.ready=true)
 }
 // Reconcile RAF's presentation timestamp with the audio clock. WebGL
 // shader compilation or a resize can otherwise leave the DJ visibly
 // ahead of the record for the rest of a song.
 interval(g:Game,dt:number){
  if(!g.mix||!this.out||this.source!==g.mix||this.ctx.state!=='running')return dt
  const expected=this.ctx.currentTime-this.start+.016
  return Math.max(0,Math.min(.361,expected-g.mix.seconds))
 }
 restart(){this.stop();this.radio=''}
 private stop(){
  const f=this.out
  if(f){
   f.gain.setTargetAtTime(0,this.ctx.currentTime,.009)
   setTimeout(()=>f.disconnect(),412)
  }
  this.out=undefined;this.mix=undefined;this.source=undefined
 }
 update(g:Game,paused:boolean,level:number,duck:number){
  const c=this.ctx,t=c.currentTime,mix=g.mix
  const fm=g.profile.booth.take&&g.prefs.radio===mixFrequency&&duck<1&&!g.cruise&&!g.matinee&&!g.dispatch&&!g.tide&&!g.concert&&!g.bay&&!g.wild&&!g.pearl
  if(!this.loading&&(level>0||fm||g.pausedFor==='quay'||dist(g.p,tavern)<148))this.warm()
  if(paused||!this.ready||c.state!=='running'||!g.prefs.songs||!level&&!fm){this.stop();return}
  if(!level&&fm&&this.radio!==g.profile.booth.take){
   this.radio=g.profile.booth.take;this.groove=parseGroove(this.radio)
   this.airTime=t
  }
  const time=mix?.seconds??(level?g.t:t-this.airTime)
  const source=mix||(level?'street':this.radio)
  if(!this.out||this.source!==source||Math.abs(this.start+time-t-.057)>.104){
   this.stop()
   this.source=source
   this.start=t-time+.057
   this.next=Math.floor(time/stepSec)
   this.stagger=Math.max(0,time-this.next*stepSec)
   this.out=c.createGain()
   this.out.gain.value=0;this.out.connect(this.filter)
   this.out.gain.setTargetAtTime(1,t,.082)
   this.mix=new NightPrint()
  }
  // More than two frames of forward buffering at 24 Hz.
  while(this.next*stepSec<time+.229){
   const i=this.next
   const v=mix?mix.tape[i]:level?houseStep(i):this.groove?.[i%this.groove.length]
   if(!v)break
   const s=this.mix!.draw(i,v,!!mix&&i===Math.round(mix.end/stepSec)-1)
   if(mix){
    let power=0
    for(let k=0;k<s.left.length;k+=8)power+=s.left[k]**2+s.right[k]**2
    mix.dynamics[i]=Math.min(1,Math.sqrt(4*power/s.left.length)*1.86)
   }
   const audio=c.createBuffer(2,s.left.length,sampleRate)
   audio.getChannelData(0).set(s.left);audio.getChannelData(1).set(s.right)
   const a=c.createBufferSource()
   a.buffer=audio;a.connect(this.out)
   const playAt=this.start+Math.round(i*stepSec*sampleRate)/sampleRate
   const offset=Math.max(0,c.currentTime+.004-playAt,this.stagger)
   if(offset<audio.duration)a.start(playAt+offset,offset)
   this.stagger=0;this.next++
  }
  this.amp.gain.setTargetAtTime(g.prefs.songs*(mix?.862:level?level*.636:(1-duck)*.529),t,.061)
  this.filter.frequency.setTargetAtTime(!mix&&level&&!inHouse(g.p)?427+level*5934:20231,t,.084)
 }
}
