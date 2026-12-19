import {clamp,dist,floor,lerp,max,min,mod,RNG,sin,TAU} from './math'
import type {Game,Sound} from './game'
import type {Preferences} from './save'

export const stationsFM=[
 {name:'电台关闭',freq:'OFF',tag:'仅保留环境音',bpm:0,track:''},
 {name:'WAVE',freq:'98.6',tag:'合成器流行',bpm:108,track:'After the Rain'},
 {name:'KOPI',freq:'87.9',tag:'深夜爵士',bpm:82,track:'Kaya at Dawn'},
 {name:'RUSH',freq:'105.4',tag:'鼓打贝斯',bpm:166,track:'Signal Red'}
]
const hz=(note:number)=>440*2**((note-69)/12)
type Timbre=OscillatorType
const maps=[
 [],
 [[45,52,55,60,64],[41,48,52,57,60],[48,52,55,59,62],[43,50,55,59,62],[45,52,55,60,64],[41,48,52,55,60],[38,45,50,53,57],[43,50,55,59,62]],
 [[38,48,53,57,60],[43,47,53,57,62],[36,47,52,55,62],[45,52,55,59,60],[41,48,52,57,60],[40,47,50,56,59],[45,48,55,59,64],[45,49,55,58,64]],
 [[38,45,48,53,57],[34,41,45,50,53],[41,48,53,56,60],[36,43,48,52,55],[38,45,48,53,57],[34,41,45,50,53],[33,40,45,48,52],[36,43,48,52,55]]
]
function param(p:AudioParam,value:number,t:number,speed=.05){p.setTargetAtTime(value,t,speed)}
export class Soundscape{
 ctx?:AudioContext
 private main!:GainNode
 private music!:GainNode
 private fx!:GainNode
 private delay!:DelayNode
 private echo!:GainNode
 private hum!:GainNode
 private rotor!:GainNode
 private motor:OscillatorNode[]=[]
 private motorFilter!:BiquadFilterNode
 private hiss!:GainNode;private air!:GainNode;private tyres!:GainNode;private alarm!:GainNode
 private siren!:OscillatorNode
 private noise!:AudioBuffer
 private next=0;private tick=0;private fm=-1;private lastStep=0;private lastBeat=0
 private rand=new RNG(149)
 muted=false;active=false
 constructor(public prefs:Preferences){}
 private gain(parent:AudioNode,n=0){
  const g=this.ctx!.createGain();g.gain.value=n;g.connect(parent);return g
 }
 private filter(parent:AudioNode,hz:number,type:BiquadFilterType,q=.64){
  const a=this.ctx!.createBiquadFilter();a.type=type;a.frequency.value=hz;a.Q.value=q;a.connect(parent);return a
 }
 private osc(parent:AudioNode,type:Timbre,hz:number){
  const a=this.ctx!.createOscillator();a.type=type;a.frequency.value=hz;a.connect(parent);return a
 }
 private loopNoise(g:GainNode,hz:number,type:BiquadFilterType,q=.6){
  const f=this.filter(g,hz,type,q),s=this.ctx!.createBufferSource();s.buffer=this.noise;s.loop=true
  s.connect(f);s.start(0,this.rand.range(0,1));return s
 }
 unlock(){
  if(this.ctx){this.ctx.resume().catch(()=>{});return}
  try{
   const c=this.ctx=new AudioContext({latencyHint:'interactive'})
   const limiter=c.createDynamicsCompressor()
   limiter.threshold.value=-14;limiter.knee.value=13;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.19
   limiter.connect(c.destination)
   this.main=this.gain(limiter,this.prefs.volume);this.fx=this.gain(this.main,.73)
   this.music=this.gain(this.main,.34)
   this.delay=c.createDelay(1);this.delay.delayTime.value=.39;this.echo=this.gain(this.music,.16);this.delay.connect(this.echo)
   const feedback=this.gain(this.delay,.3)
   this.delay.connect(this.filter(feedback,2800,'lowpass'))
   const samples=c.sampleRate*2
   this.noise=c.createBuffer(1,samples,c.sampleRate)
   const data=this.noise.getChannelData(0)
   for(let i=0;i<samples;i++)data[i]=this.rand.range(-1,1)
   this.hum=this.gain(this.fx);this.motorFilter=this.filter(this.hum,450,'lowpass',1.2)
   for(const [i,wave] of (['sawtooth','triangle','sawtooth','square','sine'] as Timbre[]).entries()){
    const channel=this.gain(this.motorFilter,[.43,.52,.19,.09,.28][i])
    const o=this.osc(channel,wave,50);o.start();this.motor.push(o)
   }
   this.loopNoise(this.gain(this.motorFilter,.28),400,'lowpass')
   this.rotor=this.gain(this.fx)
   this.loopNoise(this.rotor,220,'bandpass',2)
   this.hiss=this.gain(this.fx);this.loopNoise(this.hiss,2900,'lowpass')
   this.air=this.gain(this.fx);this.loopNoise(this.air,480,'lowpass')
   this.tyres=this.gain(this.fx);this.loopNoise(this.tyres,1320,'bandpass',3.5)
   this.alarm=this.gain(this.fx);this.siren=this.osc(this.alarm,'triangle',620);this.siren.start()
   this.active=true;this.next=c.currentTime+.08
   c.resume().catch(()=>{})
  }catch{this.ctx=undefined}
 }
 private note(h:number,when:number,dur:number,amp:number,type:Timbre='sine',output?:AudioNode,end?:number,attack=.008,echo=false,cut=0){
  if(!this.ctx)return
  const c=this.ctx,g=this.gain(output||this.fx),out=cut?this.filter(g,cut,'lowpass',.79):g
  const osc=this.osc(out,type,h)
  g.gain.setValueAtTime(.00001,when)
  g.gain.linearRampToValueAtTime(amp,when+min(dur*.28,attack))
  g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  if(end)osc.frequency.exponentialRampToValueAtTime(end,when+dur*.83)
  if(echo)g.connect(this.delay)
  osc.start(when);osc.stop(when+dur+.04)
 }
 private burst(when:number,dur:number,volume:number,freq:number,type:BiquadFilterType='bandpass',dest?:AudioNode){
  const c=this.ctx!,g=this.gain(dest||this.fx),f=this.filter(g,freq,type,.86)
  const s=c.createBufferSource();s.buffer=this.noise;s.loop=dur>1;s.connect(f)
  g.gain.setValueAtTime(volume,when);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  s.start(when,this.rand.range(0,.7));s.stop(when+dur+.02)
 }
 cue(s:Sound){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime+.006
  const arp=(notes:number[],d:number,v:number,type:Timbre='sine')=>notes.forEach((n,i)=>this.note(hz(n),t+i*d,.31,v,type))
  if(s==='click'){this.note(790,t,.075,.094,'sine',undefined,480)}
  if(s==='shoot')this.burst(t,.216,.15,2146)
  if(s==='bounce'){this.burst(t,.084,.33,356);this.note(148,t,.16,.32,'sine',undefined,79)}
  if(s==='rim'){this.note(545,t,.29,.174,'triangle',undefined,470);this.burst(t,.119,.16,1513)}
  if(s==='net'){this.burst(t,.41,.21,4906);arp([74,79,86],.067,.168)}
  if(s==='pulse'){
   this.note(280,t,.45,.31,'sine',undefined,35);this.note(1730,t+.04,.48,.059,'triangle',undefined,83)
   this.burst(t,.32,.23,4861);this.note(66,t+.15,.66,.31,'sine',undefined,39)
  }
  if(s==='stamp'){this.note(114,t,.2,.38,'sine',undefined,35);arp([67,74],.089,.156)}
  if(s==='gate')arp([74,81],.053,.119)
  if(s==='win')arp([57,64,69,72,76,81],.077,.21,'triangle')
  if(s==='fail')arp([47,43,38],.164,.34,'triangle')
  if(s==='grab')arp([76,79,86],.046,.136)
  if(s==='alert')arp([81,69,81,69],.1,.19,'triangle')
  if(s==='bump'){this.burst(t,.5,.54,489);this.note(141,t,.54,.57,'triangle',undefined,23);this.burst(t+.056,.27,.19,4034)}
  if(s==='pass'){this.burst(t,.35,.18,520);this.note(260,t,.38,.1,'sine',undefined,76)}
  if(s==='horn')for(const h of [383,478])this.note(h,t,.46,.142,'sawtooth',undefined,h*.95,.018,false,1380)
  if(s==='boost'){this.burst(t,.9,.18,2856);this.note(84,t,.79,.3,'triangle',undefined,441,.09)}
  if(s==='jump'||s==='land'){this.burst(t,.17,.3,248);this.note(107,t,.23,.24,'sine',undefined,37)}
  if(s==='enter'||s==='exit'){this.burst(t,.116,.48,465);this.note(129,t+.088,.25,.42,'triangle',undefined,48)}
  if(s==='thunder'){this.burst(t+.4,3.7,1.1,144,'lowpass');this.note(51,t+.38,2.7,.55,'sine',undefined,24,.18)}
  if(s==='snap'){this.burst(t,.107,.19,3650);this.burst(t+.072,.13,.13,1352)}
 }
 private sequence(fm:number,t:number,i:number){
  const bpm=stationsFM[fm].bpm,step=15/bpm,k=i%16,bar=floor(i/16)%32
  const chord=maps[fm][bar%8],root=chord[0]
  const m=this.music,dnb=fm===3,jazz=fm===2
  const swing=jazz&&(k%2)?step*.27:0
  t+=swing
  const kick=dnb?[0,7,10]:jazz?[0,6,10]:[0,4,8,12]
  if(kick.includes(k)){
   this.note(143,t,.22,jazz?.49:.74,'sine',m,31,.003)
   this.burst(t,.045,.112,2600,'bandpass',m)
  }
  if(k===4||k===12||dnb&&(k===15||k===9)){
   const level=k%4===0?1:.38
   this.burst(t,.216,.34*level,jazz?1550:2170,'highpass',m)
   this.note(218,t,.13,.246*level,'triangle',m,147)
   if(!jazz)this.burst(t+.025,.182,.17*level,3200,'bandpass',m)
  }
  if(k%2===0||dnb||jazz&&k%4===3)this.burst(t,k%4===2?.147:.046,(k%4===2?.112:.055)*(jazz?.63:1),7340,'highpass',m)
  if((dnb?[0,3,6,10,13]:jazz?[0,6,10,14]:[0,2,4,6,8,10,12,14]).includes(k)){
   const bass=root-(dnb?0:12)+(k===14||k===13?7:k===6?12:0)
   this.note(hz(bass),t,step*(dnb?5:3.8),.38,'triangle',m,undefined,.015)
   this.note(hz(bass+12),t,step*3.3,.103,'sawtooth',m,undefined,.009,false,290)
  }
  if((jazz?[0,7,12]:dnb?[0,10]:[0,8]).includes(k)){
   for(const n of chord.slice(1)){
    const h=hz(n+(jazz?12:0))
    this.note(h,t,step*(jazz?8:12),jazz?.101:.084,jazz?'sine':'sawtooth',m,undefined,jazz?.008:.061,true,jazz?0:1395)
    this.note(h*1.004,t+.011,step*8,.062,'triangle',m,undefined,.049)
   }
  }
  if(!jazz&&bar%8!==7&&k%2===0){
   const arp=[1,3,4,2,3,4,2,4]
   this.note(hz(chord[arp[k>>1]]+12),t,step*3.18,.108,'triangle',m,undefined,.015,true)
  }
  if(bar%8>=2&&[0,3,6,9,12,14].includes(k)&&!(bar%4===3&&k>9)){
   const l=[[4,3,2,1,2,3],[3,4,3,2,1,3],[2,1,3,4,3,2],[4,2,1,3,4,1]][bar%4]
   const n=chord[l[[0,3,6,9,12,14].indexOf(k)]]+12
   this.note(hz(n),t+.01,step*(k===0?6:4),.132,jazz?'sine':'triangle',m,undefined,.03,true)
  }
 }
 update(game:Game,paused:boolean){
  const c=this.ctx
  if(!c)return
  const p=game.p,t=c.currentTime,fm=this.prefs.radio
  param(this.main.gain,this.muted?0:this.prefs.volume,t)
  param(this.fx.gain,paused?.06:.74,t)
  param(this.music.gain,fm?this.prefs.songs*(paused?.32:.67):0,t,.12)
  const on=p.mode!=='foot'&&!paused,v=clamp(p.kmh/195)
  const hz=p.mode==='heli'?39+p.rpm*18:p.mode==='boat'?54+p.rpm*69:31+p.rpm*94
  this.motor.forEach((o,i)=>param(o.frequency,hz*[.504,1,1.019,2.014,3.005][i],t,.033))
  param(this.motorFilter.frequency,172+p.rpm*630+(p.boosting?418:0),t)
  param(this.hum.gain,on?.111+p.rpm*.128:0,t)
  param(this.rotor.gain,p.mode==='heli'?.54+.48*sin(t*62):0,t,.009)
  param(this.hiss.gain,game.rain*.12+.004,t)
  param(this.air.gain,v*.216+(p.mode==='boat'?.09:.017),t)
  param(this.tyres.gain,p.skid*.15,t)
  const nearest=game.traffic.police.reduce((r,a)=>min(r,dist(p,a)),480)
  param(this.siren.frequency,722+sin(t*4.7)*239,t)
  param(this.alarm.gain,game.heat?.091*clamp(1-nearest/156):0,t)
  if(p.mode==='foot'&&!p.air&&p.speed>.5&&t>this.lastStep&&!paused){this.lastStep=t+.41/clamp(p.speed/4,.48,1.79);this.burst(t,.146,.21,374)}
  if(this.fm!==fm){this.tick=0;this.next=t+.045;this.fm=fm}
  if(fm&&c.state==='running'){
   if(this.next<t-.08)this.next=t+.005
   while(this.next<t+.22){this.sequence(fm,this.next,this.tick++);this.next+=15/stationsFM[fm].bpm}
  }
 }
}
