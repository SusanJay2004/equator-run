import {clamp,dist,floor,heading,hypot,lerp,max,min,P,RNG,sin,smooth} from './math'
import type {DispatchFX} from './fireShift'
import {beachDepth} from './star'
import {waterline} from './marinePark'
import {onSand} from './tracks'
import {stage} from './spiral'
import {airlinerAt,hall} from './airfield'
import {beat,Concert,leadIn} from './concert'
import {BayShow} from './bay'
import {riverSalute} from './riverFilm'
import {launches,launchTime} from './pyro'
import {dedication} from './dedication'
import {activeTrains,Train,trackHeight} from './rail'
import type {ShellSound} from './shellMatch'
import {stageEast} from './townPlan'
import type {BanSound,PearlShow} from './pearlShow'
import type {Matinee,ProductionSound} from './matinee'
import {frameInterval,movieFps,type Negative} from './filmClock'
import {noteHz,scoreBeat,scoreStep,type Stroke} from './reelScore'
import type {WaterCue} from './shortCourse'
import type {RallySound} from './rally'
import type {Game,Sound} from './game'
import type {Preferences} from './save'
import {FieldDeck} from './fieldDeck'
import {berth,decks,onLiner} from './liner'
import {sleeves} from './vinyl'
import {BoothSound,roomLevel} from './boothSound'
import {mixFrequency} from './nightSet'
import {Turntable,frequency} from './midnight'
import type {RaidCue} from './tide'
import {nearestSite,period} from './habitats'

export const stationsFM=[
 {name:'电台关闭',freq:'OFF',tag:'仅保留环境音',bpm:0,track:''},
 {name:'WAVE',freq:'98.6',tag:'合成器流行',bpm:108,track:'After the Rain'},
 {name:'KOPI',freq:'87.9',tag:'深夜爵士',bpm:82,track:'Kaya at Dawn'},
 {name:'RUSH',freq:'105.4',tag:'鼓打贝斯',bpm:166,track:'Signal Red'},
 {name:'TIDE',freq:'100.1',tag:'深夜黑胶',bpm:96,track:'凌晨一分'},
 {name:'QUAY',freq:'96.2',tag:'我的混音',bpm:120,track:'不眠仓库 · 现场录音'}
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
 deck?:FieldDeck
 turntable?:Turntable
 booth?:BoothSound
 private undertow!:GainNode
 private raidAt=-1
 ctx?:AudioContext
 private main!:GainNode
 private music!:GainNode
 private fx!:GainNode
 private delay!:DelayNode
 private echo!:GainNode
 private hum!:GainNode
 private rotor!:GainNode
 private motor:OscillatorNode[]=[]
 private skiSplash=-1
 private racing:{gain:GainNode;pan:StereoPannerNode;note:OscillatorNode;valve:OscillatorNode}[]=[]
 private motorFilter!:BiquadFilterNode
 private hiss!:GainNode;private air!:GainNode;private tyres!:GainNode;private alarm!:GainNode
 private siren!:OscillatorNode
 private policePan!:StereoPannerNode
 private rotorPan!:StereoPannerNode
 private rotors!:GainNode
 private blades!:OscillatorNode
 private dispatch=-1
 private transmitAt=-9
 private arrestAt=0
 private breakers!:GainNode;private surfPan!:StereoPannerNode;private rush!:GainNode
 private waterfall!:GainNode;private waterfallPan!:StereoPannerNode
 private turbine!:GainNode;private turbinePan!:StereoPannerNode
 private whine!:OscillatorNode
 private electric!:GainNode;private traction!:OscillatorNode;private electricPan!:StereoPannerNode
 private railGain!:GainNode;private inverter!:OscillatorNode;private trackNoise!:GainNode;private railPan!:StereoPannerNode
 private lastJoint=-1
 private lastChime=-90
 private performing?:Concert
 private lights?:BayShow
 private letterBeat=0
 private revision=-1
 private lastLaunch=-1
 private orchestra!:GainNode
 private roofMusic!:GainNode
 private ballroom!:GainNode
 private doorway!:BiquadFilterNode
 private dancerStep=-1
 private pickup!:GainNode
 private spindle=-1
 private needlePos=-1
 private nextShow=-16
 private live!:GainNode
 private noise!:AudioBuffer
 private next=0;private tick=0;private fm=-1;private lastStep=0;private lastCog=0;private lastGear=1
 private rand=new RNG(149)
 muted=false;active=false
 constructor(public prefs:Preferences){}
 private gain(parent:AudioNode,n=0){
  const g=this.synth!.createGain();g.gain.value=n;g.connect(parent);return g
 }
 private filter(parent:AudioNode,hz:number,type:BiquadFilterType,q=.64){
  const a=this.synth!.createBiquadFilter();a.type=type;a.frequency.value=hz;a.Q.value=q;a.connect(parent);return a
 }
 private osc(parent:AudioNode,type:Timbre,hz:number){
  const a=this.synth!.createOscillator();a.type=type;a.frequency.value=hz;a.connect(parent);return a
 }
 private loopNoise(g:GainNode,hz:number,type:BiquadFilterType,q=.6){
  const f=this.filter(g,hz,type,q),s=this.synth!.createBufferSource();s.buffer=this.noise;s.loop=true
  s.connect(f);s.start(0,this.rand.range(0,1));return s
 }
 unlock(){
  if(this.ctx){this.ctx.resume().catch(()=>{});return}
  try{
   const c=this.ctx=new AudioContext({latencyHint:'interactive'})
   const limiter=c.createDynamicsCompressor()
   limiter.threshold.value=-14;limiter.knee.value=13;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.19
   limiter.connect(c.destination);this.master=limiter
   this.main=this.gain(limiter,this.prefs.volume);this.fx=this.gain(this.main,.73)
   this.deck=new FieldDeck(c,this.main)
   this.turntable=new Turntable(c,this.main)
   this.booth=new BoothSound(c,this.main)
   this.undertow=this.gain(this.main)
   this.music=this.gain(this.main,.34)
   this.live=this.gain(this.main)
   this.orchestra=this.gain(this.main)
   this.doorway=this.filter(this.main,9900,'lowpass',.72)
   this.ballroom=this.gain(this.doorway)
   this.roofMusic=this.gain(this.main)
   this.pickup=this.gain(this.main)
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
   const panner=()=>{const pan=c.createStereoPanner();pan.connect(this.fx);return pan}
   this.policePan=panner()
   this.alarm=this.gain(this.policePan);this.siren=this.osc(this.alarm,'triangle',620);this.siren.start()
   this.rotorPan=panner();this.rotors=this.gain(this.rotorPan)
   this.loopNoise(this.gain(this.rotors,.741),622,'bandpass',.98)
   this.loopNoise(this.gain(this.rotors,.843),187,'lowpass',1.79)
   this.blades=this.osc(this.gain(this.rotors,.141),'triangle',114)
   this.blades.start()
   this.surfPan=panner()
   this.breakers=this.gain(this.surfPan)
   this.rush=this.gain(this.surfPan)
   this.loopNoise(this.breakers,296,'lowpass',1.61)
   this.loopNoise(this.gain(this.breakers,.482),1260,'bandpass',.82)
   this.loopNoise(this.gain(this.breakers,.873),87,'lowpass',1.59)
   this.loopNoise(this.rush,3256,'bandpass',.489)
   this.waterfallPan=panner();this.turbinePan=panner()
   this.electricPan=panner();this.electric=this.gain(this.electricPan)
   this.railPan=panner();this.railGain=this.gain(this.railPan)
   this.inverter=this.osc(this.gain(this.railGain,.276),'triangle',91);this.inverter.start()
   this.trackNoise=this.gain(this.railPan)
   this.loopNoise(this.gain(this.trackNoise,2.58),213,'bandpass',1.67)
   this.loopNoise(this.gain(this.trackNoise,1.54),1069,'bandpass',.33)
   this.traction=this.osc(this.gain(this.electric,.119),'triangle',167);this.traction.start()
   this.loopNoise(this.gain(this.electric,1.54),172,'lowpass',1.12)
   this.loopNoise(this.gain(this.electric,.32),753,'bandpass',1.89)
   this.waterfall=this.gain(this.waterfallPan);this.turbine=this.gain(this.turbinePan)
   this.loopNoise(this.waterfall,1690,'lowpass',.92)
   this.loopNoise(this.gain(this.waterfall,.53),4820,'bandpass',.62)
   this.loopNoise(this.gain(this.waterfall,1.27),216,'lowpass',1.45)
   this.loopNoise(this.turbine,826,'bandpass',.78)
   this.loopNoise(this.gain(this.turbine,1.46),152,'lowpass',1.76)
   this.whine=this.osc(this.gain(this.turbine,.039),'triangle',275);this.whine.start()
   this.active=true;this.next=c.currentTime+.08
   c.resume().catch(()=>{})
  }catch{this.ctx=undefined}
 }
 private note(h:number,when:number,dur:number,amp:number,type:Timbre='sine',output?:AudioNode,end?:number,attack=.008,echo=false,cut=0){
  if(!this.synth)return
  const g=this.gain(output||this.fx),out=cut?this.filter(g,cut,'lowpass',.79):g
  const osc=this.osc(out,type,h)
  g.gain.setValueAtTime(.00001,when)
  g.gain.linearRampToValueAtTime(amp,when+min(dur*.28,attack))
  g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  if(end)osc.frequency.exponentialRampToValueAtTime(end,when+dur*.83)
  if(echo)g.connect(this.delay)
  osc.start(when);osc.stop(when+dur+.04)
 }
 private burst(when:number,dur:number,volume:number,freq:number,type:BiquadFilterType='bandpass',dest?:AudioNode){
  const c=this.synth!,g=this.gain(dest||this.fx),f=this.filter(g,freq,type,.86)
  const s=c.createBufferSource();s.buffer=this.noise;s.loop=dur>1;s.connect(f)
  g.gain.setValueAtTime(volume,when);g.gain.exponentialRampToValueAtTime(.0001,when+dur)
  s.start(when,this.rand.range(0,.7));s.stop(when+dur+.02)
 }
 kitten(kind:number){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime+.008
  if(kind===2){
   for(let k=0;k<15;k++){
    const beat=t+k*.084
    this.note(87,beat,.173,.073,'triangle',this.fx,61,.025)
    this.burst(beat+.005,.167,.036,341)
   }
   return
  }
  for(let i=1;i<5;i++){
   const o=this.gain(this.fx),osc=this.osc(o,'sine',426*i)
   osc.frequency.setValueAtTime(421*i,t)
   osc.frequency.exponentialRampToValueAtTime(744*i,t+.098)
   osc.frequency.exponentialRampToValueAtTime(678*i,t+.247)
   osc.frequency.exponentialRampToValueAtTime(439*i,t+.527)
   o.gain.setValueAtTime(.0001,t)
   o.gain.linearRampToValueAtTime(.073/(i*i),t+.08)
   o.gain.exponentialRampToValueAtTime(.031/(i*i),t+.317)
   o.gain.exponentialRampToValueAtTime(.0001,t+.562)
   osc.start(t);osc.stop(t+.586)
  }
 }
 rainbow(index:number){
  if(!this.ctx||this.muted||index<1||index>6)return
  const t=this.ctx.currentTime+.002
  const f=hz([55,67,69,72,74,79][index-1])
  this.note(f,t,.448,.142,'sine')
  this.note(f*2,t+.004,.327,.046,'sine')
  this.note(f*2.975,t,.096,.024,'triangle')
  this.burst(t,.042,.15,2463)
 }
 cue(s:Sound){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime+.006
  const arp=(notes:number[],d:number,v:number,type:Timbre='sine')=>notes.forEach((n,i)=>this.note(hz(n),t+i*d,.31,v,type))
  if(s==='pinshoot'){
   this.burst(t,.071,.118,1849)
   this.note(132,t,.229,.172,'triangle',this.fx,679,.004)
  }else if(s==='pinflip'||s==='pinroll'||s==='pinkick'){
   const hard=s==='pinkick',soft=s==='pinroll'
   this.note(soft?281:hard?219:183,t,soft?.07:.136,soft?.041:.139,'triangle',this.fx,82,.001)
   this.burst(t,hard?.049:.028,soft?.032:.097,soft?1214:2184)
  }else if(s==='pinpop'||s==='pinbell'||s==='pinslip'){
   const h=s==='pinpop'?988:s==='pinslip'?749:1318
   this.note(h,t,.191,.091,'sine',this.fx,h*.992,.002)
   this.note(h*2.143,t,.096,.029,'sine',this.fx,h*1.994,.003)
   this.note(291,t,.076,.11,'triangle',this.fx,159,.001)
  }else if(s==='pinextra'||s==='pinfinish'||s==='pinlock'){
   arp(s==='pinextra'?[69,76,81,83,88,93]:s==='pinfinish'?[72,76,74,67,72]:[64,69,76],.073,.138,'triangle')
  }else if(s==='pinsave'||s==='pinout'||s==='pintilt'){
   this.note(s==='pinsave'?392:324,t,.291,.123,'triangle',this.fx,s==='pinsave'?784:65,.003)
  }
  if(s==='click'){this.note(790,t,.075,.094,'sine',undefined,480)}
  if(s==='wok'||s==='chop'||s==='burn'){
   const wok=s==='wok',fail=s==='burn'
   this.burst(t,fail?.238:.055,fail?.161:.272,fail?657:2448)
   this.note(fail?162:wok?745:431,t,fail?.161:.086,.185,'sine',this.fx,fail?82:347)
   if(wok)for(const [i,p] of [1265,2134,3620].entries()){
    this.note(p,t+.016,.177,.055-i*.013,'sine',this.fx)
   }
  }
  if(s==='plate'){
   this.burst(t,.155,.151,4143)
   this.note(2101,t,.434,.094,'sine',this.fx)
   this.note(2730,t,.351,.071,'sine',this.fx)
   arp([74,78,81],.036,.108,'sine')
  }
  if(s==='stone'||s==='captureStone'||s==='checkStone'){
   const pitch=this.rand.range(.951,1.053)
   for(const j of s==='captureStone'?[0,.066]:[0]){
    this.burst(t+j,.049,.314,3130)
    this.burst(t+j,.093,.22,778)
    this.note(392*pitch,t+j,.105,.212,'sine',this.fx,239)
    this.note(1212*pitch,t+j,.063,.149,'sine',this.fx,931)
    this.note(2514*pitch,t+j,.062,.046,'triangle',this.fx,1770)
   }
   if(s==='checkStone')arp([76,83],.133,.121,'triangle')
  }
  if(s==='railApproach'){
   for(const [i,n] of [76,81,80,73].entries()){
    const start=t+[0,.179,.371,.742][i]
    this.note(hz(n),start,1.25,.154,'sine',this.fx,undefined,.018,true)
    this.note(hz(n)*2,start,.427,.034,'triangle')
   }
  }
  if(s==='railClose'){
   for(let i=0;i<6;i++)this.note(924,t+.15*i,.119,.114)
   this.burst(t+.76,.725,.164,1831)
   this.note(117,t+1.446,.255,.18,'triangle',this.fx,62)
  }
  if(s==='railOpen'){
   this.burst(t,.55,.24,1115)
   this.note(166,t,.44,.22,'triangle',this.fx,72)
   arp([81,73],.149,.118)
  }
  if(s==='gong'){
   for(const f of [136,207,269,421,618,833])this.note(f,t,1.62,24/f,'sine',this.fx,f*.958,.023,true)
   this.burst(t,.184,.38,3961)
  }
  if(s==='fist'||s==='foot'||s==='guard'){
   const kick=s==='foot'
   this.burst(t,.145,kick?.54:.36,s==='guard'?1712:938)
   this.note(kick?132:189,t,kick?.26:.14,s==='guard'?.22:.45,'triangle',this.fx,48)
  }
  if(s==='parry'){this.burst(t,.186,.52,5207);arp([84,91,96],.035,.11)}
  if(s==='cloth')this.burst(t,.173,.233,1123)
  if(s==='chi'){this.burst(t,.342,.36,737);this.note(81,t,.516,.281,'sine',this.fx,483,.04,true)}
  if(s==='cheer'){this.burst(t,1.09,.19,471);arp([67,72,76,79],.049,.13)}
  if(s.startsWith('tap')){
   const f=hz([74,76,78,81][Number(s[3])])
   this.note(f,t,.294,.185,'sine',this.live)
   this.note(f*2,t,.116,.043,'triangle',this.live)
   this.burst(t,.041,.061,3846,'bandpass',this.live)
  }
  if(s==='shoot')this.burst(t,.216,.15,2146)
  if(s==='bounce'){this.burst(t,.084,.33,356);this.note(148,t,.16,.32,'sine',undefined,79)}
  if(s==='rim'){this.note(545,t,.29,.174,'triangle',undefined,470);this.burst(t,.119,.16,1513)}
  if(s==='net'){this.burst(t,.41,.21,4906);arp([74,79,86],.067,.168)}
  if(s==='pulse'){
   this.note(280,t,.45,.31,'sine',undefined,35);this.note(1730,t+.04,.48,.059,'triangle',undefined,83)
   this.burst(t,.32,.23,4861);this.note(66,t+.15,.66,.31,'sine',undefined,39)
  }
  if(s==='stamp'){this.note(114,t,.2,.38,'sine',undefined,35);arp([67,74],.089,.156)}
  if(s==='rainBell'){
   // Bronze bells have several off-harmonic partials with different decays.
   this.burst(t,.211,.198,336)
   for(const [f,d,v] of [[146.82,6.7,.29],[294.21,5.41,.185],[349.56,4.97,.104],[446.96,3.85,.093],[581.1,2.36,.076],[845.96,1.904,.054],[1217,1.19,.038],[1716,.635,.032]]){
    this.note(f,t,d,v,'sine',this.fx,undefined,.021)
    this.note(f*1.003,t+.014,d*.872,v*.426,'sine',this.fx,undefined,.04)
    this.note(f,t+.638,d*.591,v*.217,'sine',this.fx,undefined,.143)
   }
   return
  }
  if(s==='bell'){
   this.note(1118,t,.97,.215,'sine');this.note(2207,t,.54,.061,'sine')
   this.note(874,t+.171,.62,.104,'sine')
  }
  if(s==='busNext'||s==='busDoor'){
   arp(s==='busDoor'?[79,79]:[76,71,79],.212,.141,'sine')
   this.burst(t+.111,.72,.281,2140);this.burst(t+.34,.31,.26,370)
   this.note(183,t+.263,.27,.178,'triangle',this.fx,66)
  }
  if(s==='gate')arp([74,81],.053,.119)
  if(s==='win')arp([57,64,69,72,76,81],.077,.21,'triangle')
  if(s==='fail')arp([47,43,38],.164,.34,'triangle')
  if(s==='grab')arp([76,79,86],.046,.136)
  if(s==='alert')arp([81,69,81,69],.1,.19,'triangle')
  if(s==='bump'){this.burst(t,.5,.54,489);this.note(141,t,.54,.57,'triangle',undefined,23);this.burst(t+.056,.27,.19,4034)}
  if(s==='pass'){this.burst(t,.35,.18,520);this.note(260,t,.38,.1,'sine',undefined,76)}
  if(s==='horn')for(const h of [383,478])this.note(h,t,.46,.142,'sawtooth',undefined,h*.95,.018,false,1380)
  if(s==='myna'){
   for(let i=0;i<8;i++)this.burst(t+i*.076,.108,.039,860+i*183)
   for(const [a,h,l] of [[.054,1534,2111],[.177,2281,1361],[.341,1713,2514],[.517,2051,1542]]){
    this.note(h,t+a,.112,.019,'sine',undefined,l,.016)
    this.note(h*1.973,t+a+.016,.078,.0047,'sine',undefined,l*2,.013)
   }
  }
  if(s==='boost'){this.burst(t,.9,.18,2856);this.note(84,t,.79,.3,'triangle',undefined,441,.09)}
  if(s==='jump'||s==='land'){this.burst(t,.17,.3,248);this.note(107,t,.23,.24,'sine',undefined,37)}
  if(s==='enter'||s==='exit'){this.burst(t,.116,.48,465);this.note(129,t+.088,.25,.42,'triangle',undefined,48)}
  if(s==='thunder'){this.burst(t+.4,3.7,1.1,144,'lowpass');this.note(51,t+.38,2.7,.55,'sine',undefined,24,.18)}
  if(s==='snap'){this.burst(t,.107,.19,3650);this.burst(t+.072,.13,.13,1352)}
 }
 private shellAt=-1
 cowrie(s:ShellSound){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime
  if(t-this.shellAt<.043&&s==='clink')return
  this.shellAt=t
  if(s==='close'||s==='extra'){
   for(const [i,f] of [659,879,1109].entries())this.note(f,t+i*.076,.176,.086)
   return
  }
  const k=s==='palm'?3:s==='catch'?5:1
  const tone=731+123*Math.sin(t*61.31)
  for(let i=0;i<k;i++){
   const u=t+i*.023
   this.note(tone+i*21,u,.041,.071,'sine',undefined,tone*.64,.001)
   this.note(tone*3.134,u,.027,.037,'sine',undefined,tone*2.895,.001)
   this.burst(u,.032,.081,2896)
  }
 }
 pool(s:WaterCue){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime
  if(s==='set'||s==='go'){
   const go=s==='go'
   this.note(go?1004:502,t,go?.404:.107,.094,'sine',undefined,undefined,.003)
   if(go)this.note(2008,t,.315,.025)
   return
  }
  if(s==='end'){
   for(const [i,f] of [880,1108,1319,1760].entries())this.note(f,t+.104*i,.327,.065)
   return
  }
  if(s==='miss'){this.note(219,t,.096,.051,'triangle',undefined,113);return}
  if(s==='turn'){this.note(740,t,.11,.079);this.note(988,t+.078,.12,.071);return}
  const dive=s==='dive',wall=s==='length'
  const at=dive?t+.282:t
  if(dive||wall)this.note(134,t,.163,.132,'sine',undefined,49)
  const f=1+.095*Math.sin(t*9.47)
  for(let i=0;i<(dive?5:2);i++){
   const u=at+i*.057
   this.burst(u,dive?.291:.189,dive?.156:.096,762*f+i*257)
   this.burst(u+.023,.251,.082,(2877-i*254)*f)
   this.note((191+i*41)*f,u+.029,.099,.063,'sine',undefined,(347+i*24)*f,.004)
  }
  if(s==='catch')this.note(1568*f,t+.012,.129,.029,'sine',undefined,1213*f)
 }
 volley(s:RallySound){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime
  if(s==='review'){this.note(717,t,.245,.054,'sine',undefined,268);return}
  if(s==='score'||s==='ace'){
   const win=s==='ace'
   for(let i=0;i<(win?9:4);i++){
    const u=t+i*.04+(i%3)*.039
    this.burst(u,.081,.056,1357+i*93)
    this.burst(u+.011,.066,.078,804)
   }
   this.note(659.25,t,.27,.057)
   this.note(win?987.76:880,t+.097,.256,.062)
   return
  }
  if(s==='out'||s==='bounce'||s==='hitNet'){
   this.burst(t,.068,.103,s==='hitNet'?1788:954)
   this.note(246.2,t,.086,.064,'sine',undefined,113,.002)
   if(s==='out')this.note(874,t+.07,.133,.035,'sine',undefined,612)
   return
  }
  const smash=s==='smash',n=smash?1:s==='drop'?.47:.697
  const pitch=smash?1196:s==='clear'?1029:874
  this.burst(t,.126,.134*n,2538)
  this.burst(t+.001,.049,.262*n,4723)
  this.note(pitch,t,.137,.157*n,'triangle',undefined,pitch*.62,.0004,false,4687)
  this.note(306,t,.084,.139*n,'sine',undefined,147,.001)
  this.note(pitch*1.104,t+.036,.114,.047*n,'sine',undefined,pitch*.921,.002)
  if(smash)this.burst(t+.026,.23,.16,779)
 }
 raid(s:RaidCue){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime+.004
  const glass=(notes:number[],gap:number,dur:number,v:number)=>notes.forEach((n,i)=>{
   this.note(hz(n),t+i*gap,dur,v,'sine')
   this.note(hz(n+12)*1.007,t+i*gap,dur*.33,v*.21,'triangle')
  })
  if(s==='step'||s==='orient'||s==='note')glass(s==='step'?[79,86]:s==='orient'?[64,69]:[74,81,86],.035,.33,.098)
  if(s==='mark')glass([72,76,81],.05,.46,.134)
  if(s==='take'||s==='chord')glass(s==='take'?[50,57,64,69,74,76,81]:[55,62,66,69,74],.083,1.79,.187)
  if(s==='radar'||s==='lock'){
   for(let i=0;i<(s==='lock'?4:2);i++)this.note(912+i*28,t+i*.133,.106,.133,'square',this.fx,772,.008,false,1770)
  }
  if(s==='alarm'||s==='mistake'){
   this.note(254,t,.37,.167,'sawtooth',this.fx,105,.018,false,730)
   if(s==='alarm')for(let i=0;i<3;i++)this.note(443,t+i*.34,.29,.188,'triangle',this.fx,847,.058)
  }
  if(s==='laser'){
   this.note(1417,t,.183,.132,'triangle',this.fx,94,.002)
   this.note(429,t,.192,.141,'sawtooth',this.fx,58,.003,false,1450)
   this.burst(t,.093,.144,2285)
  }
  if(s==='cell'||s==='parry'){
   this.burst(t,.528,.241,4470,'highpass')
   this.note(s==='parry'?311:146,t,.37,.212,'sine',this.fx,1407,.069)
   if(s==='parry')glass([74,77,81,89],.036,.732,.189)
  }
  if(s==='hit'||s==='flare'){
   this.burst(t,.172,.246,s==='flare'?1274:2937)
   this.note(306,t,.213,.24,'triangle',this.fx,92)
   if(s==='flare')for(let i=0;i<5;i++)this.burst(t+i*.046,.417,.142,2300+i*590)
  }
  if(s==='down'||s==='hurt'||s==='rocket'||s==='breach'||s==='lift'||s==='cut'){
   const big=s==='breach'||s==='lift',crash=s==='hurt'||s==='down'
   this.note(big?92:167,t,big?1.886:.656,big?.583:.342,'sine',this.fx,29,.011)
   this.burst(t,big?1.784:.716,.624,crash?542:234,'lowpass')
   if(crash)this.burst(t+.075,.452,.233,2517)
   if(!crash)this.note(97,t,.679,.211,'sawtooth',this.fx,big?467:277,.132,false,972)
  }
 }
 // Keep the bass pulse locked to the ship's floor. A held-down radio
 // key or a rough frame must not enqueue an entire bar of late notes.
 private operation(game:Game,t:number,paused:boolean){
  const r=game.tide,f=r?.phase,m=this.undertow
  const active=!!r&&!paused&&this.ctx!.state==='running'&&this.prefs.songs>0&&
   !['floor','groove','service','wire','tune','down','clear','finale'].includes(f!)
  const drive=f==='chase'||f==='fight',rise=f==='exit'||f==='array'||f==='prologue'
  param(m.gain,active?this.prefs.songs*(drive?.759:rise?.621:.508):0,t,.172)
  if(!active){this.raidAt=-1;return}
  const v=game.t*8
  if(this.raidAt<v-.69||this.raidAt>v+3)this.raidAt=Math.ceil(v)
  while(this.raidAt<=v+1.4){
   const i=this.raidAt++,j=i%16,bar=floor(i/16)%8
   const at=t+.014+max(0,(i-v)*.125)
   const root=[38,38,34,34,31,31,33,33][bar],h=hz(root)
   if(!j||drive&&[3,6,10,12,15].includes(j)||rise&&[6,12].includes(j)){
    this.note(h,at,drive?.488:1.54,.298,'triangle',m)
    this.note(h*.501,at,drive?.312:1.6,.254,'sine',m)
   }
   if(j===0){
    const chord=[[53,60,64],[53,57,62],[50,57,60],[52,57,62],[53,58,62],[53,57,62],[52,58,62],[52,58,61]][bar]
    for(const n of chord){
     this.note(hz(n),at,2.93,.114,'triangle',m,undefined,.372)
     this.note(hz(n)*1.003,at+.016,2.73,.068,'sawtooth',m,undefined,.48,false,drive?1160:675)
    }
   }
   if(drive&&[0,3,8,10].includes(j)||rise&&!(j%8))this.note(161,at,.296,.608,'sine',m,39,.003)
   if(drive&&j%8===4){
    this.burst(at,.223,.349,1900,'bandpass',m)
    this.note(218,at,.187,.234,'triangle',m,112)
   }
   if(drive&&j%2===0||rise&&j%4===2)this.burst(at,j===10?.256:.084,.104,7539,'highpass',m)
   if(j===2||j===10||drive&&[5,7,13,15].includes(j)){
    const n=[69,74,77,76,69,74,81,77][(floor(i/2)+bar)%8]-(bar===7?1:0)
    this.note(hz(n),at,.417,.091,'triangle',m)
    this.note(hz(n),at+.375,.422,.029,'sine',m)
   }
  }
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
 private puppet?:PearlShow
 private phrase=-1
 private plaque=-1
 private foyer=-1
 private operaAccent(voice:'metal'|'drum',t:number,dest:AudioNode,k:number){
  if(voice==='drum'){
   this.note(158,t,.411,.423*k,'sine',dest,69,.004)
   this.note(232,t,.215,.182*k,'sine',dest,151,.003)
   this.burst(t,.087,.31*k,761,'bandpass',dest)
   this.burst(t,.032,.151*k,2712,'bandpass',dest)
  }else{
   this.burst(t,.327,.251*k,6218,'highpass',dest)
   this.burst(t,.618,.162*k,3236,'bandpass',dest)
   for(const [i,f] of [713,1160,1553,2258,2953].entries()){
    this.note(f,t,.667/(1+i*.457),.057*k/(1+i*.366),'sine',dest,f*1.023,.003)
   }
  }
 }
 drum(s:BanSound){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime
  if(s==='bad'){this.note(193,t,.116,.071,'sine',undefined,82);return}
  if(s==='good'){this.note(1537,t,.181,.034,'sine',undefined,1596);return}
  if(s==='blaze'||s==='end'){
   this.operaAccent('metal',t,this.fx,.719)
   for(const [j,f] of [392,493.88,587.33,783.99].entries())this.note(f,t+j*.059,.456,.078,'sine',undefined,f*.992,.008,true)
   if(s==='end')for(let j=0;j<10;j++)this.burst(t+.145+j*.069,.137,.082,j%2?1231:2544)
   return
  }
  this.operaAccent(s,t,this.fx,1)
 }
 // Eight steps to a bar. Pluck positions, rests and short passing tones are
 // composed separately from the player's drum pattern.
 private arias=[
  [[0,-1,2,4,5,-1,4,2],[1,0,-1,1,2,-1,-1,4],[5,6,5,-1,4,2,1,-1],[2,4,-1,1,0,-1,-1,-1]],
  [[2,4,5,-1,6,5,4,2],[1,2,4,1,0,-1,1,2],[4,2,1,0,1,2,4,5],[4,-1,2,1,0,-1,0,-1]],
  [[5,6,7,6,5,-1,4,2],[4,5,4,2,1,0,1,2],[4,2,1,0,2,4,2,1],[0,1,2,-1,0,-1,4,5]]
 ]
 private silkNote(id:number,i:number,u:number,d:number,speaker:boolean){
  const m=this.live,k=i%8,bar=floor(i/8),span=(floor(bar/4)+id)%4
  const g=this.arias[id][bar%4][k]
  const hz=[293.665,261.626,329.628][id]
  const pitch=(q:number)=>hz*2**((floor(q/5)*12+[0,2,4,7,9][q%5])/12)
  if(k===0||k===4){
   const root=[0,3,4,0][bar%4]
   const f=pitch(root)*(k?.5:.25)
   this.note(f,u,d*4.207,.156,'triangle',m,f*.989,.014,false,456)
   this.note(f*2,u+.007,d*2.371,.114,'sine',m,undefined,.013)
   if(k===0)this.operaAccent('drum',u,m,.429)
   if(k===0&&bar%4===3)this.operaAccent('metal',u,m,.393)
  }
  if(k%2===0||k===7&&id){
   const h=k===0?1046:785
   this.note(h,u,.082,k?.089:.123,'sine',m,h*.78,.002)
   this.burst(u,.057,.092,2431,'bandpass',m)
  }
  if(g<0)return
  const f=pitch(g+(span===2?1:0)),glide=.044+.009*sin(i)
  if(k===0&&bar%2){
   this.note(f*.892,u,.104,.071,'triangle',m,f*.996,.004)
  }
  const shift=k===0&&bar%2?glide:0
  this.note(f*1.011,u+shift,d*2.933,.152,'triangle',m,f*.998,.006,true,3380)
  this.note(f*2,u+.003+shift,d*.847,.054,'sine',m,undefined,.004)
  this.note(f*3.015,u+.005+shift,d*.476,.036,'sine',m,undefined,.001)
  this.burst(u+shift,.028,.104,3167,'bandpass',m)
  if((span||id)&&k%2===0){
   const h=f*(span===3?1:2)
   this.note(h*.981,u+.008,d*2.491,.081,'sine',m,h*1.012,.063)
   this.note(h*1.99,u+.021,d*1.763,.026,'sine',m,h*2.011,.034)
  }
  if(speaker&&k===6&&bar%2)this.operaAccent('metal',u,m,.251)
 }
 private offline?:OfflineAudioContext
 private get synth():BaseAudioContext|undefined{return this.offline||this.ctx}

 // Master an independent stereo mix. Encoding can then pause for a slow
 // frame without stretching the performance or losing synchronisation.
 async dubFilm(negative:Negative){
  const {frames,sounds,id,duration}=negative
  const c=new OfflineAudioContext(2,frames.length*(48000/movieFps),48000)
  const mix=new Soundscape(this.prefs)
  mix.offline=c
  const limiter=c.createDynamicsCompressor()
  limiter.threshold.value=-14;limiter.knee.value=13;limiter.ratio.value=5
  limiter.attack.value=.004;limiter.release.value=.19
  limiter.connect(c.destination)
  const main=mix.main=mix.gain(limiter,this.muted?0:this.prefs.volume)
  main.gain.setValueAtTime(main.gain.value,max(0,duration-.247))
  main.gain.linearRampToValueAtTime(0,duration-.004)
  mix.fx=mix.gain(main,.74)
  mix.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
  const noise=mix.noise.getChannelData(0)
  for(let i=0;i<noise.length;i++)noise[i]=mix.rand.range(-1,1)
  const bands=[-.42,-.214,0,.296,.514].map(x=>{
   const pan=c.createStereoPanner();pan.pan.value=x;pan.connect(main)
   return mix.gain(pan,this.prefs.songs*(id===2?1.146:1.088))
  })
  const step=scoreStep(id)
  let last=-1,next=0
  for(let j=0;j<frames.length;j++){
   const {clock,rate}=frames[j]
   const t=j*frameInterval
   if(j===0||clock-last>.062||clock<last)next=Math.ceil((clock-.013)/step)
   while(next*step<=clock+.0001){
    const start=max(0,t-(clock-next*step)/rate)
    for(const a of scoreBeat(id,next++)){
     mix.live=bands[a.part==='keys'?0:a.part==='reed'||a.part==='ride'?1:a.part==='brass'||a.part==='pluck'?4:a.part==='clap'||a.part==='rim'?3:2]
     mix.reelNote(a,start,step/rate)
    }
   }
   last=clock
  }
  for(const q of sounds)mix.foley(q.effect,q.at+.006)
  if(id!==2){
   const sea=id===0
   const pan=c.createStereoPanner();pan.connect(mix.fx)
   const engine=mix.gain(pan),filter=mix.filter(engine,510,'lowpass',1.2)
   const tyres=mix.gain(pan),wash=mix.gain(pan)
   mix.loopNoise(tyres,sea?3216:1981,'bandpass',1.14)
   mix.loopNoise(wash,sea?994:431,'lowpass')
   const voices=([ 'sawtooth','triangle','sawtooth','square','sine'] as Timbre[]).map((type,i)=>{
    const o=mix.osc(mix.gain(filter,[.43,.52,.19,.09,.28][i]),type,50)
    o.start();return o
   })
   for(let j=0;j<frames.length;j+=2){
    const {speed,steer,skid}=frames[j],t=j*frameInterval,rpm=clamp(.275+speed/54)
    const hz=sea?54+rpm*69:31+rpm*94
    voices.forEach((o,i)=>param(o.frequency,hz*[.504,1,1.019,2.014,3.005][i],t,.039))
    param(filter.frequency,172+630*rpm,t)
    param(engine.gain,.094+.101*rpm,t)
    param(tyres.gain,sea?.117+.135*rpm:.01+.211*skid,t)
    param(wash.gain,(sea?.157:.059)*rpm,t)
    param(pan.pan,clamp(steer*-.691,-.62,.62),t)
   }
  }
  return c.startRendering()
 }
 // Feed only the game's post-limiter mix to a local film export.
 private master?:DynamicsCompressorNode
 printMix(){
  if(!this.master||!this.ctx||this.ctx.state==='closed')return
  const out=this.ctx.createMediaStreamDestination(),from=this.master
  from.connect(out)
  return {stream:out.stream,disconnect:()=>from.disconnect(out)}
 }
 private production?:Matinee
 private barSample=0
 private frameTime=0
 private gliss(hz:number,t:number,length:number,volume:number,horn:boolean){
  const c=this.synth!
  const g=this.gain(this.live)
  g.gain.setValueAtTime(.0001,t)
  g.gain.linearRampToValueAtTime(volume,t+length*.191)
  g.gain.linearRampToValueAtTime(volume*.69,t+length*.742)
  g.gain.exponentialRampToValueAtTime(.0001,t+length)
  // A sung open vowel uses harmonics around three resonances. Give the
  // brass a smaller scoop up to the note and a brighter upper partial.
  const depth=this.gainForPitch(c,t,length,horn?4.711:7.184)
  for(let i=1;i<=(horn?5:9);i++){
   const f=hz*i
   const formant=(peak:number,width:number)=>Math.exp(-(((f-peak)/width)**2))
   const level=horn?[0,.741,.497,.319,.177,.071][i]:(.318+.853*formant(746,268)+.673*formant(1220,205)+.617*formant(2546,366))/Math.sqrt(i)
   const source=this.osc(this.gain(g,level),'sine',f*(horn?.967:.938))
   source.frequency.exponentialRampToValueAtTime(f,t+.046)
   depth.connect(source.detune)
   source.start(t);source.stop(t+length+.024)
  }
  this.burst(t,.092,volume*(horn?.217:.143),horn?2397:1498,'bandpass',this.live)
 }
 private gainForPitch(c:BaseAudioContext,t:number,length:number,cents:number){
  const g=c.createGain()
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(cents,t+length*.61)
  const wobble=this.osc(g,'sine',5.31)
  wobble.start(t);wobble.stop(t+length+.05)
  return g
 }
 private reelNote(a:Stroke,when:number,step:number){
  const h=noteHz(a.note),t=when+a.late*step,length=a.span*step,k=a.level,m=this.live
  switch(a.part){
   case 'voice':case 'brass':this.gliss(h,t,length,k,a.part==='brass');break
   case 'low':
    this.note(h,t,length*1.286,k,'triangle',m,h*.996,.01,false,484)
    this.note(h*2,t,length*.694,k*.331,'sine',m,h*1.978,.007)
    break
   case 'keys':
    this.note(h,t,length*1.83,k,'sine',m,h*.998,.006)
    this.note(h*1.998,t,length*.879,k*.42,'sine',m,h*2.003,.003)
    this.note(h*3.012,t,length*.624,k*.215,'sine',m,undefined,.005)
    this.burst(t,.041,k*.36,2541,'bandpass',m)
    break
   case 'pluck':
    this.note(h*.987,t,length*1.373,k,'triangle',m,h*1.001,.003,false,1914)
    this.note(h*1.993,t+.001,length*1.134,k*.211,'sawtooth',m,h*2.007,.007,false,1849)
    this.burst(t,.027,k*.471,3389,'bandpass',m)
    break
   case 'reed':case 'lead':
    this.note(h,t,length*1.628,k,'sine',m,h*.994,.004)
    this.note(h*2.014,t+.001,length*1.047,.34*k,'sine',m,h*2,.003)
    this.note(h*3.905,t,length*.456,.281*k,'sine',m,h*4.173,.004)
    if(a.part==='reed')this.note(h*1.014,t+.021,length*1.337,k*.625,'triangle',m,h*.984,.077,false,2104)
    break
   case 'bass':
    this.note(152,t,length,k,'sine',m,36,.002)
    this.burst(t,.028,k*.317,1539,'bandpass',m);break
   case 'ride':this.burst(t,length,k,6375,'highpass',m);break
   case 'rim':case 'clap':
    this.note(317,t,length*.56,k*.678,'sine',m,216,.002)
    this.burst(t,length,k*.693,2973,'bandpass',m)
    if(a.part==='clap')this.burst(t+.022,length,k,1761,'bandpass',m)
  }
 }
 private reelMusic(f:Matinee|undefined,t:number,paused:boolean){
  if(!f){this.production=undefined;return 0}
  if(paused||f.paused||f.first||this.ctx?.state!=='running')return 0
  const step=scoreStep(f.id),speed=f.replay?f.playbackRate:f.rate
  const now=f.musicTime
  if(f!==this.production||now<this.frameTime||now-this.frameTime>.231){
   this.production=f;this.barSample=Math.floor(now/step)
  }
  this.frameTime=now
  while(this.barSample*step<min(now+speed*.124,f.limit)){
   const i=this.barSample++
   const delta=(i*step-now)/speed
   if(delta<-.089)continue
   const u=t+max(.003,delta)
   for(const a of scoreBeat(f.id,i))this.reelNote(a,u,step/speed)
  }
  return this.prefs.songs*(f.onStage?1.146:1.088)
 }
 foley(effect:ProductionSound,when?:number){
  if(!this.synth||this.muted)return
  const t=when??this.synth.currentTime+.006
  if(effect==='splash'){
   this.burst(t,.967,.347,1137);this.burst(t+.312,.931,.334,3481)
   this.note(191,t,.703,.116,'sine',this.fx,631,.133)
  }else if(effect==='shred'){
   for(let i=0;i<16;i++)this.burst(t+.235+i*.031,.119+(i%3)*.052,.123+max(0,6-i)*.034,911+(i*1783)%3417)
   this.note(153,t+.294,.311,.292,'sine',this.fx,29)
  }else if(effect==='slide'||effect==='fold'){
   this.burst(t,.611,.276,1167)
   this.note(effect==='slide'?737:493,t,.216,.064,'triangle',this.fx,203)
  }else if(effect==='miss'){
   this.note(207,t,.193,.072,'sine',this.fx,97)
  }else if(effect==='lights'){
   this.burst(t,.046,.142,2965)
   this.note(178,t+.276,.251,.138,'sine',this.fx,64)
   this.burst(t+.294,.529,.104,1727)
  }else{
   const k=effect==='whistle'?1.383:effect==='catch'?1:.756
   this.note(783*k,t,.181,.081,'sine')
   this.note(1046*k,t+.061,.227,.071,'sine')
   this.burst(t+.01,.059,.146,2577)
  }
 }
 private sing(game:Game,t:number,paused:boolean){
  const a=game.pearl
  if(!a)this.puppet=undefined
  if(paused||!this.ctx||this.ctx.state!=='running')return 0
  if(a){
   if(!a.playing)return 0
   if(a!==this.puppet||a.sequence!==this.phrase){
    this.puppet=a;this.phrase=a.sequence;this.plaque=a.free?0:-8
   }
   const step=a.beat*.5
   while(this.plaque<a.act.bars*8&&this.plaque*step<a.clock+.133){
    const i=this.plaque++,delta=i*step-a.clock
    if(delta<-.064)continue
    const u=t+max(.003,delta)
    if(i<0){
     if(i%2===0)this.note(i===-2?1046:784,u,.171,.163,'sine',this.live,undefined,.003)
    }else this.silkNote(a.id,i,u,step,false)
   }
   return .391+.491*this.prefs.songs
  }
  if(game.inRun||game.hour<8.214||game.hour>=23.72)return 0
  const level=1-smooth(13,67,dist(game.p,stageEast))
  if(!level)return 0
  const step=30/94
  const n=floor((game.t+.08)/step)
  if(n!==this.foyer){
   this.foyer=n
   this.silkNote(0,n%96,t+max(.002,n*step-game.t),step,true)
  }
  return level*.44*this.prefs.songs
 }
 private soundtrack(show:Concert,t:number){
  // Anchor every scheduled sixteenth to the same playhead used for judgement.
  // After a dropped frame, skip stale events without moving the scoring window.
  const step=beat/4,m=this.live
  if(this.performing!==show){this.performing=show;this.nextShow=-16}
  while(this.nextShow<16*16&&this.nextShow*step<show.clock+.127){
   const i=this.nextShow++,delta=i*step-show.clock
   if(delta<-.075)continue
   const when=t+max(.003,delta)
   if(i<0){
    if(i%4===0)this.note(i===-4?1047:784,when,.124,.21,'sine',m)
    continue
   }
   const k=i%16,bar=floor(i/16)
   const chords=[[38,57,62,64,66],[35,54,57,61,62],[31,55,59,62,66],[33,57,59,64,69],
    [31,55,59,62,66],[38,54,57,62,64],[40,55,59,64,66],[33,52,57,61,64]]
   const chord=chords[bar%8]
   if(k%4===0||bar>7&&k===14){
    this.note(146,when,.253,.72,'sine',m,28,.004)
    this.burst(when,.072,.11,2133,'bandpass',m)
   }
   if(k%8===4){
    this.burst(when,.216,.32,2912,'highpass',m)
    this.burst(when+.022,.15,.21,1631,'bandpass',m)
    this.note(223,when,.108,.24,'triangle',m,162)
   }
   if(k%4===2||bar>10&&k%2===0)this.burst(when,.162,.116,6820,'highpass',m)
   if(k===0||k===6||k===10||k===14){
    const bass=hz(chord[0]+(k===14?7:0))
    this.note(bass,when,.401,.48,'triangle',m)
    this.note(bass*2,when,.31,.158,'sawtooth',m,undefined,.021,false,475)
   }
   if(k%8===0)for(const midi of chord.slice(1)){
    this.note(hz(midi),when,1.47,.094,'triangle',m,undefined,.138)
    this.note(hz(midi)*.997,when+.026,1.32,.052,'sawtooth',m,undefined,.119,false,1260)
   }
   const note=show.notes.find(q=>Math.abs(q.time-(leadIn+i*step))<.0001)
   if(note){
    const f=hz(chord[note.lane+1]+12)
    this.note(f,when,.582,.132,'triangle',m)
    this.note(f*2,when,.215,.034,'sine',m)
    this.note(f,when+.372,.291,.042,'sine',m)
   }
  }
 }
 private accompaniment(show:BayShow,t:number){
  const m=this.orchestra
  if(this.lights!==show||this.revision!==show.revision){
   this.lights=show;this.revision=show.revision
   this.letterBeat=floor(show.t*8)
   this.lastLaunch=show.t-.055
  }
  while(this.letterBeat<640&&this.letterBeat*.125<show.t+.112){
   const i=this.letterBeat++,delta=i*.125-show.t
   if(delta<-.074)continue
   const when=t+max(.004,delta),q=dedication(i)
   if(q.k===0){
    for(const midi of q.chord.slice(1)){
     const f=hz(midi)
     this.note(f,when,3.81,.109,'triangle',m,undefined,.383)
     this.note(f*.996,when+.028,3.67,.065,'sawtooth',m,f*1.006,.419,false,1262)
    }
   }
   if(q.bass){
    const f=hz(q.bass)
    this.note(f,when,1.45,.37,'sine',m)
    this.note(f*2,when,.93,.17,'triangle',m)
   }
   if(q.melody){
    const f=hz(q.melody),v=q.movement===3?.164:.218
    this.note(f,when,1.73,v,'triangle',m,undefined,.043)
    this.note(f*1.004,when+.015,1.33,v*.55,'sine',m,f,.051)
    this.note(f*2,when+.007,.51,.069,'sine',m)
    this.note(f,when+.377,.74,.061,'sine',m)
   }
   if(q.bell){
    const f=hz(q.bell)
    this.note(f,when,.615,.118,'sine',m)
    this.note(f*2.006,when,.239,.049,'sine',m)
    this.note(f,when+.368,.237,.031,'triangle',m)
   }
   if(q.kick)this.note(118,when,.36,.623,'sine',m,33,.005)
   if(q.drum){
    this.burst(when,.247,.24,2108,'bandpass',m)
    this.note(345,when,.111,.186,'triangle',m,184)
    this.burst(when+.023,.129,.18,5355,'highpass',m)
   }
   if(q.cymbal)this.burst(when,.158,.162,6985,'highpass',m)
   if(q.hit){this.burst(when,1.34,.111,4868,'highpass',m);this.note(71,when,1.36,.55,'sine',m,29)}
  }
  for(const rocket of launches(show)){
   const fire=rocket.start,burst=fire+launchTime+.129
   if(fire>this.lastLaunch&&fire<=show.t){
    this.burst(t,.34,.262,442,'lowpass',this.live)
    this.note(412,t,.854,.036,'sine',this.live,1490,.011)
   }
   if(burst>this.lastLaunch&&burst<=show.t){
    const m=this.live
    this.note(104,t,.414,.532,'triangle',m,31,.004)
    this.burst(t,.546,1.664,211,'lowpass',m)
    this.burst(t,.962,.413,927,'bandpass',m)
    this.burst(t+.081,.733,.168,571,'bandpass',m)
    for(let j=0;j<7;j++)this.burst(t+this.rand.range(.11,.685),.093,.072,4201,'highpass',m)
   }
  }
  this.lastLaunch=show.t
 }
 // A 120 BPM arrangement heard through the deck above. Drive the score
 // from simulation time so a paused session comes back on the same beat.
 private reception(game:Game,t:number,paused:boolean){
  const p=game.p,d=dist(p,berth),dz=Math.abs(p.y-decks[2])
  const q=onLiner(p)&&p.mode==='foot'
  const nearby=d<127&&!game.bay&&!game.concert&&(q||d<95)&&
   (!game.tide||['floor','groove','wire','service','tune'].includes(game.tide.phase))
  const close=(1-smooth(8,41,d))*(1-smooth(1.2,6,dz))
  const volume=nearby?(q?.381+.267*close:.291*(1-smooth(32,95,d))):0
  const lead=game.sleeve,press=game.t-game.playAt
  const vinyl=lead>=0&&press>=0&&press<8
  param(this.pickup.gain,vinyl&&!paused?this.prefs.songs*.823:0,t,.092)
  if(vinyl&&!paused&&this.ctx!.state==='running'){
   const v=sleeves[lead],step=press*8
   if(this.spindle!==game.playAt||this.needlePos<step-1.21||this.needlePos>step+3){
    this.needlePos=Math.round(step);this.spindle=game.playAt
    this.burst(t,.822,.091,3800,'bandpass',this.pickup)
   }
   while(this.needlePos<=step+1.19&&this.needlePos<64){
    const i=this.needlePos++,j=i%16,bar=floor(i/16)
    const m=this.pickup,time=t+.016+max(0,(i-step)*.125)
    const root=[45,41,38,40][bar]
    if(j===0||j===6||j===12)this.note(hz(root),time,.881,.28,'triangle',m)
    if(j===2||j===8||j===14){
     this.burst(time,.127,.066,7130,'highpass',m)
     for(const rel of [0,7,14])this.note(hz(root+12+rel),time,.387,.069,'sine',m)
    }
    if([0,3,4,7,9,10,12,15].includes(j)){
     const p=[0,3,4,7,9,10,12,15].indexOf(j),last=bar===3&&p>5
     const n=v.notes[(p+(bar===1?2:0))%8]+(bar===2?7:last?-12:0)
     const muted=v.patch===2
     this.note(hz(n),time,muted?.363:.872,.237,muted?'sawtooth':v.patch===3?'triangle':'sine',m,hz(n)*.994,v.patch===1?.079:.012,false,muted?1362:0)
     this.note(hz(n+12),time,.246,.069,'sine',m,undefined,.007)
     this.note(hz(n),time+.338,.391,.057,'triangle',m)
    }
   }
  }
  param(this.ballroom.gain,volume*this.prefs.songs*(paused?.087:vinyl?.117:1),t,.163)
  param(this.doorway.frequency,lerp(737,14040,close)+(q?827:0),t,.157)
  if(!nearby||paused||this.ctx!.state!=='running'||this.prefs.songs===0){
   this.dancerStep=-1
   return volume
  }
  const seq=game.t*8
  if(this.dancerStep<seq-.77||this.dancerStep>seq+3)this.dancerStep=Math.ceil(seq)
  while(this.dancerStep<seq+1.43){
   const i=this.dancerStep++,idx=i%16,bar=floor(i/16)%32,part=bar%8
   const at=t+.016+max(0,(i-seq)*.125)+(idx%2?.012:0),m=this.ballroom
   const chords=[[41,57,60,64,67],[40,55,59,62,67],[36,52,55,59,62],[38,53,57,60,64],[34,53,57,60,62],[33,52,55,60,64],[38,53,57,60,65],[36,52,58,62,67]]
   const chord=chords[part],root=chord[0]
   if(idx%4===0){
    this.note(154,at,.243,.672,'sine',m,38,.003)
    this.burst(at,.038,.097,2640,'bandpass',m)
   }
   if(idx===4||idx===12){
    this.burst(at,.151,.212,2860,'highpass',m);this.burst(at+.027,.143,.183,1100,'bandpass',m)
    this.note(243,at,.109,.129,'triangle',m,156)
   }
   if(idx%2===0||bar%4===3)this.burst(at,idx%4===2?.126:.04,idx%4===2?.098:.044,7250,'highpass',m)
   if([0,3,6,9,10,14,15].includes(idx)){
    const f=hz(root+(idx===9||idx===3?12:idx===14?7:idx===15?10:0))
    this.note(f,at,.348,.33,'triangle',m,undefined,.01)
    this.note(f*2,at,.142,.136,'sawtooth',m,undefined,.014,false,409)
   }
   if([2,7,10,13].includes(idx)){
    for(let k=1;k<5;k++)this.note(hz(chord[k]),at+(k-1)*.008,idx===7?.48:.223,.083,'triangle',m,undefined,.014)
   }
   if(bar%16<12&&[0,3,6,7,10,14].includes(idx)){
    const h=hz(chord[1+((idx>>1)+part*3)%4]+(idx===6||idx===10?12:0))
    this.note(h,at,.474,.126,'sine',m,h*.993,.012)
    this.note(h*2.003,at,.126,.052,'sine',m)
    this.note(h,at+.381,.33,.037,'triangle',m)
   }
  }
  return volume
 }
 private railway(game:Game,cameraYaw:number,t:number){
  const p=game.p,seat=game.rail?.aboard||!!game.relay
  let nearest:Train|undefined=game.relay?.train??(seat?game.rail?.train:undefined)
  let distance=seat?0:94
  if(!seat&&min(Math.abs(p.z+290),Math.abs(p.z-670))<101)activeTrains(game.railTime,q=>{
   const d=hypot(max(0,Math.abs(q.x-p.x)-26),p.z-q.z,p.y-trackHeight)
   if(d<distance){nearest=q;distance=d}
  })
  const gain=1-smooth(4,94,distance),v=(nearest?.speed??0)/25.55
  param(this.railGain.gain,gain*(.032+.218*v),t,.095)
  param(this.inverter.frequency,79+473*v+36*(v>.46?1:0),t,.12)
  param(this.trackNoise.gain,gain*(.062+.201*v),t,.092)
  if(!nearest)return
  param(this.railPan.pan,seat?0:.79*sin(heading(p,nearest)-cameraYaw),t,.117)
  if(!seat||v<.2)return
  const joint=floor(nearest.x/18.71)
  if(joint!==this.lastJoint){
   this.lastJoint=joint
   for(const k of [0,.112]){
    this.burst(t+k,.136,.294,375,'lowpass',this.railPan)
    this.note(93,t+k,.136,.114,'sine',this.railPan,55)
   }
  }
 }
 private heard=-1
 private heardAt=-4
 private naturalist(game:Game,clock:number,paused:boolean){
  const w=game.wild,p=game.p
  const site=w?.site||(!game.inRun&&p.mode==='foot'&&nearestSite(p,17))
  if(!site||paused||w?.frozen||w?.logbook){this.heard=-1;return}
  const t=(w?.time??game.t)%period
  const prev=this.heardAt,switched=this.heard!==site.id
  this.heardAt=t;this.heard=site.id
  if(switched||t-prev>.213)return
  const hit=(at:number)=>prev<=at&&t>at
  const vol=w?.89:clamp(1-dist(p,site.at)/18)*.685
  const trill=(base:number,end:number,duration:number,volume:number,delay=0,rough=false)=>{
   for(let i=1;i<=(rough?4:2);i++){
    this.note(base*i,clock+delay,duration,vol*volume/i**(rough?1.224:2.34),rough?'triangle':'sine',
     this.fx,end*i,.017,!!w&&i===1,rough?2600:5700)
   }
   this.burst(clock+delay,duration*.51,volume*.46*vol,base*1.264)
  }
  const rustle=(n:number,pitch:number,strength:number)=>{
   for(let i=0;i<n;i++){
    const q=clock+i*.065
    this.burst(q,.164,vol*strength*(.8+.16*sin(i)),pitch*(.831+.237*sin(i*1.953)))
   }
  }
  if(site.id===0){
   if(hit(2.26)||hit(4.12)){trill(1911,2924,.145,.024);trill(2374,1312,.208,.018,.122)}
   if(hit(6.65)||hit(12.27)){rustle(8,1348,.077);rustle(11,3002,.031)}
   if(hit(9.62))for(let i=0;i<6;i++)trill(336+i*131,931+i*63,.091,.021,i*.087)
  }else if(site.id===1){
   if(hit(1.76)||hit(13.79)){trill(613,884,.177,.047,0,true);trill(859,412,.459,.047,.13,true)}
   if(hit(8.94)||hit(9.983))rustle(3,411,.079)
  }else if(site.id===2){
   if(hit(5.91))for(let i=0;i<3;i++)trill(711+i*34,488,.199,.049,i*.227,true)
   if(t>7.412&&t<13.87&&Math.floor(t*1.82)!==Math.floor(prev*1.82))rustle(4,649,.054)
  }else if(site.id===3){
   if(hit(1.685)||hit(4.174)){
    trill(507,641,.197,.047,0,true);trill(652,811,.184,.061,.148,true)
    trill(666,619,.258,.049,.346,true);trill(785,536,.717,.061,.514,true)
   }
   if(hit(6.67)||hit(8.12)||hit(10.74)||hit(11.85)||hit(13.23))for(let i=0;i<3;i++)trill(2927-i*177,2283,.099,.012,i*.117)
  }else if(site.id===4){
   if(hit(.629)||hit(11.131))for(let i=0;i<4;i++)trill(2933-i*114,1765,.113,.023,i*.136)
   if(hit(5.391)||hit(7.012)){rustle(7,931,.097);rustle(8,3247,.05)}
  }else if(hit(7.317)||hit(8.751)||hit(14.612))rustle(7,3212,.034)
 }
 private pursuit(game:Game,t:number,camera:number,paused:boolean){
  const p=game.p,a=game.patrol,u=a.air
  if(!game.heat||paused){
   if(this.dispatch!==-1){
    param(this.alarm.gain,0,t,.176)
    param(this.rotors.gain,0,t,.25)
    this.dispatch=-1
   }
   return
  }
  const doppler=(q:P&{vx:number,vz:number})=>{
   const rate=((p.vx-q.vx)*(p.x-q.x)+(p.vz-q.vz)*(p.z-q.z))/max(1,dist(q,p))
   return 342/(342+clamp(rate,-52,61))
  }
  let nearest=480,unit
  for(const c of game.traffic.police){
   const d=dist(p,c)
   if(d<nearest){nearest=d;unit=c}
  }
  if(unit){
   param(this.policePan.pan,.847*sin(heading(p,unit)-camera),t,.09)
   const yelp=game.heat>2&&sin(t*.78)>.61
   param(this.siren.frequency,(711+sin(t*(yelp?13.2:4.7))*239)*doppler(unit),t,.043)
  }
  param(this.alarm.gain,.087*clamp(1-nearest/171)*(a.echo?.34:a.ground?1:.773),t)
  if(u){
   const d=hypot(dist(p,u),p.y-u.y)
   param(this.rotorPan.pan,.765*sin(heading(p,u)-camera)*clamp(dist(p,u)/max(3,d)),t,.071)
   param(this.blades.frequency,(113+hypot(u.vx,u.vz)*1.39+sin(t*4.32)*3)*doppler(u),t,.056)
   param(this.rotors.gain,clamp(1-d/139)*(.467+.093*sin(t*47)+.114*sin(t*58)),t,.018)
  }else param(this.rotors.gain,0,t,.256)
  const mode=a.echo?4:u?.lock?3:a.ground?2:a.hidden>1.69?1:0
  if(!this.muted&&mode!==this.dispatch&&mode>0&&t>this.transmitAt&&this.dispatch!==-1){
   this.burst(t,.187,.186,2600);this.burst(t+.27,.164,.12,1920)
   this.note(mode>=3?1075:792,t+.023,.076,.058,'sine')
   this.note(mode===4?414:mode===3?1450:mode===1?576:971,t+.118,.166,.06,'sine')
   this.transmitAt=t+1.76
  }
  this.dispatch=mode
  if(game.arrest>.68&&a.near&&t>this.arrestAt){
   this.note(975,t,.084,.059,'sine',this.fx,1300);this.arrestAt=t+max(.116,.586-game.arrest*.108)
  }
 }
 // "Last Ramp" runs at 109 BPM. The visible dancers and the stage LED
 // clock share the game timeline, so pausing does not advance the beat.
 private roofSequence=-1
 private aerial?:ReturnType<Soundscape['aerialMix']>
 private aerialMix(){
  const c=this.ctx!,pan=c.createStereoPanner()
  pan.connect(this.fx)
  const wail=this.gain(this.fx),water=this.gain(pan),flame=this.gain(this.fx),jack=this.gain(pan),motor=this.gain(this.fx)
  const horn=this.osc(wail,'triangle',550),double=this.osc(this.gain(wail,.253),'sawtooth',1150)
  const servo=this.osc(jack,'triangle',128),drive=this.osc(this.gain(jack,.21),'sine',396)
  const pump=this.osc(motor,'sine',79)
  for(const o of [horn,double,servo,drive,pump])o.start()
  this.loopNoise(this.gain(water,.71),698,'lowpass',1.179)
  this.loopNoise(this.gain(water,.89),2408,'bandpass',.673)
  this.loopNoise(this.gain(jack,.571),834,'bandpass',1.381)
  this.loopNoise(this.gain(flame,1.94),218,'lowpass',1.211)
  this.loopNoise(this.gain(flame,.29),960,'bandpass',1.061)
  return {pan,wail,water,flame,jack,motor,horn,double,servo,drive,pump,crackle:0,active:false}
 }
 private responder(g:Game,t:number,paused:boolean){
  const a=g.dispatch
  if(!a||paused){
   const m=this.aerial
   if(m?.active){
    for(const node of [m.wail,m.water,m.flame,m.jack,m.motor])param(node.gain,0,t,.068)
    m.active=false
   }
   return
  }
  const m=this.aerial??=this.aerialMix(),w=a.rig
  m.active=true
  const siren=a.driving&&a.guide.siren&&a.guide.moving
  const cabin=a.camera===1
  const cycle=a.clock%6.73,quick=cycle>4.517
  const whine=quick?864+236*sin(cycle*14.75):797+287*sin(cycle*2.414-.941)
  param(m.horn.frequency,whine,t,quick?.027:.06);param(m.double.frequency,whine*2.012,t,.053)
  param(m.wail.gain,siren?(cabin?.032:.056):0,t,.122)
  const flow=w.flow,raising=a.stage==='set'||a.stage==='fold'
  const work=!a.driving&&a.stage!=='park'
  const move=work&&(raising||w.moving)
  const tilt=177+58*w.reach+31*sin(w.pitch*2.15)
  param(m.servo.frequency,tilt,t,.12);param(m.drive.frequency,tilt*4.037,t,.098)
  param(m.jack.gain,move?.057:0,t,.084)
  param(m.pan.pan,work?clamp(.63*a.cursor.u/(.5*a.call.width),-.79,.79):0,t,.268)
  param(m.pump.frequency,83+flow*42+(1-w.pressure)*41,t,.068)
  param(m.motor.gain,work?.026+flow*.045:0,t,.197)
  param(m.water.gain,.235*flow,t,.061)
  const burning=(1-smooth(33,99,a.guide.distance(g.p)))*a.currentHeat/a.spots.length
  param(m.flame.gain,burning*(.195+sin(t*4.63)*.062),t,.079)
  if(burning>.017&&m.crackle<t){
   m.crackle=t+this.rand.range(.026,.186)
   this.burst(t+.002,this.rand.range(.021,.128),.105*burning,this.rand.range(590,2810))
  }
 }
 turnout(s:DispatchFX){
  if(!this.ctx||this.muted)return
  const t=this.ctx.currentTime+.005
  const ping=(h:number,after=0)=>this.note(h,t+after,.181,.074,'sine',this.fx,h*.996)
  const latch=(after=0)=>{
   this.note(187,t+after,.118,.121,'triangle',this.fx,42)
   this.burst(t+after,.058,.213,2481)
  }
  if(s==='cat'){this.kitten(1);return}
  if(s==='alarm'){
   this.burst(t,.126,.091,1203)
   for(const k of [0,.421]){
    this.note(693,t+k,.228,.096,'triangle')
    this.note(924,t+.19+k,.314,.078,'triangle')
   }
  }else if(s==='line'||s==='valve'){
   latch();latch(.11)
   this.burst(t+.06,.731,.226,s==='line'?648:1649)
  }else if(s==='turn'||s==='lock')ping(s==='turn'?523:932)
  else if(s==='low'){ping(277);ping(196,.166)}
  else if(s==='cold'){
   this.burst(t,.492,.197,3717)
   this.note(1579,t+.05,.194,.037,'sine',this.fx,1328)
  }else if(s==='ready'){ping(523);ping(785,.085)}
  else if(s==='rescue')for(const [i,key] of [392,493.88,587.33,783.99].entries())ping(key,.124*i)
  else if(s==='board'||s==='home'){latch();ping(s==='board'?660:880,.215)}
  else if(s==='lift'){latch();ping(392,.04);ping(587,.16)}
 }
 private nightShift(g:Game,t:number,paused:boolean){
  const p=g.p,d=dist(p,stage)
  const close=1-smooth(8,75,d),above=smooth(12.4,20.41,p.y)*(1-smooth(25,40,p.y))
  if(!close||!above||g.lab||g.home||g.tide||g.concert||g.bay||g.online&&g.inRun){
   if(this.roofSequence!==-1){param(this.roofMusic.gain,0,t,.115);this.roofSequence=-1}
   return 0
  }
  const amount=close*above
  param(this.roofMusic.gain,this.prefs.songs*amount*(paused?.093:.657),t,.13)
  if(paused||this.ctx!.state!=='running'||!this.prefs.songs){this.roofSequence=-2;return amount}
  const m=this.roofMusic,step=15/109,now=g.t/step
  if(this.roofSequence<now-.69||this.roofSequence>now+3.1)this.roofSequence=Math.ceil(now)
  while(this.roofSequence<now+1.582){
   const n=this.roofSequence++,k=n%16,bar=floor(n/16)%32
   const at=t+.012+Math.max(0,(n-now)*step)+(k%2?.013:0)
   const chords=[[39,58,62,65,67],[36,55,58,62,63],[34,53,58,60,62],[38,57,60,65,69],
     [39,55,58,63,65],[41,56,60,63,67],[36,55,58,62,67],[34,53,60,62,65]]
   const chord=chords[bar%8],root=chord[0],drop=bar>=8&&bar<12
   if((!drop&&k%4===0)||(drop&&k===0)||k===11&&bar%2){
    this.note(167,at,.357,.732,'sine',m,39,.003)
    this.note(814,at,.041,.121,'triangle',m,124,.002)
    this.burst(at,.053,.117,2876,'bandpass',m)
   }
   if(k===4||k===12){
    this.burst(at,.122,.174,2302,'highpass',m)
    this.burst(at+.018,.183,.172,1158,'bandpass',m)
    this.note(187,at+.004,.174,.11,'sine',m,126,.002)
   }
   if(k%2===0||(!drop&&k%4===3))this.burst(at,k%4===2?.144:.047,k%4===2?.123:.048,7216,'highpass',m)
   if(!drop&&[0,3,5,7,10,12,15].includes(k)){
    const bass=hz(root+(k===7?7:k===5||k===15?12:0))
    this.note(bass,at,.362,.357,'triangle',m,undefined,.009)
    this.note(2*bass,at,.176,.181,'sawtooth',m,undefined,.012,false,382)
   }
   if(drop?k%8===0:[1,6,9,14].includes(k)){
    for(let i=1;i<5;i++){
     const f=hz(chord[i]),end=drop?2.352:.381
     this.note(f,at+i*.006,end,.115,'sine',m,f*.995,drop?.087:.011)
     this.note(f*2.011,at+i*.006,end*.382,.033,'triangle',m)
    }
   }
   const hit=[0,3,6,8,11,13,14].indexOf(k)
   if(hit!==-1&&(bar%16<12||bar%2===0)){
    const pick=[[3,4,2,1,3,2,1],[1,2,3,4,3,4,3],[4,3,1,1,2,4,2],[4,3,3,2,1,2,1]][bar%4][hit]
    const f=hz(chord[pick]+(bar%16>3&&k>=8?12:0))
    this.note(f,at,k===6?.707:.563,.152,'triangle',m,f*1.002,.021)
    this.note(f*1.997,at,.159,.057,'sine',m)
    this.note(f,at+.414,.36,.052,'sine',m)
   }
  }
  return amount
 }
 private sprayAudio(game:Game,t:number,yaw:number,paused:boolean){
  const a=game.wake
  if(!a||paused){
   for(const q of this.racing)param(q.gain.gain,0,t,.063)
   return
  }
  const c=this.ctx!
  // Lazy stereo motors, so a cruise through the city doesn't allocate
  // six additional oscillators until the first water race.
  while(this.racing.length<a.racers.length-1){
   const pan=c.createStereoPanner();pan.connect(this.fx)
   const gain=this.gain(pan),low=this.filter(gain,546,'lowpass',1.119)
   const note=this.osc(low,'triangle',116)
   const valve=this.osc(this.gain(low,.187),'sawtooth',57)
   note.start();valve.start()
   this.loopNoise(this.gain(gain,1.124),798,'bandpass',.925)
   this.racing.push({gain,pan,note,valve})
  }
  const p=a.bike
  for(let j=0;j<this.racing.length;j++){
   const q=this.racing[j],b=a.racers[j+1]?.bike
   if(!b){param(q.gain.gain,0,t);continue}
   const range=max(.775,dist(p,b))
   const away=((b.x-p.x)*(b.vx-p.vx)+(b.z-p.z)*(b.vz-p.vz))/range
   const hz=(67+71*b.power+.934*b.speed)*clamp(343/(343+away),.82,1.26)
   param(q.note.frequency,hz,t,.053);param(q.valve.frequency,hz*.496,t,.043)
   param(q.pan.pan,.89*sin(heading(p,b)-yaw),t,.067)
   param(q.gain.gain,(.034+.073*b.power)/(1+(range/12)**2),t,.044)
  }
  const wet=!p.airborne&&!p.ramp
  const force=clamp(p.speed/32)
  const phase=.131*Math.sin(a.age*17)+.25*p.wash
  param(this.surfPan.pan,clamp(p.turn*.36,-.719,.719),t)
  param(this.breakers.gain,wet?.173+force*(.29+phase)+.28*p.landing:.088,t,.11)
  param(this.rush.gain,wet?.015+force*(.186+phase*.22)+.095*p.carve:.025,t,.068)
  if(p.landing>.432&&t-this.skiSplash>.451){
   this.skiSplash=t
   this.burst(t,.617,.519,436,'lowpass')
   this.burst(t+.061,.716,.238,2013)
   this.burst(t+.143,.453,.173,4779)
   if(!p.stall)this.note(311,t+.033,.242,.077,'sine',this.fx,622,.024)
  }
 }
 private quayBoats?:ReturnType<Soundscape['launchMix']>
 private launchMix(){
  const c=this.synth!
  const wash=[-.55,.55].map(x=>{
   const pan=c.createStereoPanner();pan.pan.value=x;pan.connect(this.fx)
   const a=this.gain(pan)
   this.loopNoise(a,876,'lowpass',1.216)
   this.loopNoise(this.gain(a,.24),3143,'bandpass',.847)
   return a
  })
  const other=c.createStereoPanner();other.connect(this.fx)
  const engine=this.gain(other)
  const shaft=this.osc(engine,'sine',78),cam=this.osc(this.gain(engine,.261),'triangle',158)
  shaft.start();cam.start()
  return {other,wash,engine,cam,shaft,was:-1,active:false}
 }
 private riverSounds(game:Game,t:number,paused:boolean){
  const a=game.cruise
  if(!a||paused){
   const m=this.quayBoats
   if(m?.active){
    m.active=false;m.was=-1
    for(const x of [...m.wash,m.engine])param(x.gain,0,t,.082)
   }
   return
  }
  const m=this.quayBoats??=this.launchMix(),other=a.launches[1]
  const now=a.clock,ear=a.lens
  const local=1-smooth(5,34,dist(ear.eye,a.boat))
  const d=dist(ear.eye,other),near=1-smooth(4,32,d)
  const swing=sin(heading(ear.eye,other)-ear.yaw)
  const speed=1+(a.slow?-.243:0)
  param(m.other.pan,swing*.754,t,.136)
  param(m.engine.gain,.124*near,t,.093)
  const shaft=(69+6.6*swing+1.8*sin(3.57*now))*speed
  param(m.shaft.frequency,shaft,t);param(m.cam.frequency,shaft*2.016,t)
  m.wash.forEach((x,j)=>param(x.gain,(.138+.052*sin(t*3.388+j*2.37)+.024*sin(t*13.1+j*.972))*(.19+.81*local+near*.348),t,.084))
  const was=m.was
  m.active=true;m.was=now
  if(was<0||now<=was||now-was>.18)return
  const at=(s:number)=>was<s&&s<=now
  const tap=(f:number,delay:number,v=.053)=>{
   this.note(f,t+delay,.527,v,'sine',this.fx,f*.992,.008)
   this.note(f*2.116,t+delay+.006,.289,v*.319,'sine',this.fx,f*2.103,.01)
  }
  if(!a.free&&at(a.scene.at-1.706)&&!a.clean&&a.view===0){tap(1037,0);tap(1385,.11)}
  if(at(17.324)||at(30.138)){
   this.note(367,t,2.6,.092,'sine',this.fx,364,.016,true)
   this.note(735,t+.007,1.474,.04,'sine',this.fx,729,.016)
   this.note(1154,t+.008,.618,.028,'sine',this.fx,1149,.015)
  }
  if(at(39.22)||at(40.13)){
   for(const f of [142,173,290])this.note(f*.971,t,.818,.09,'triangle',m.other,f,.111)
  }
  if(at(26.93)||at(27.87)){
   for(let k=0;k<4;k++){
    const beat=t+k*.078
    this.burst(beat,.407,.083,2233,'bandpass',m.other)
    this.note(472+k*69,beat,.147,.053,'sine',m.other,1269,.005)
   }
  }
  if(!a.reel){
   if(at(1.96)||at(12.475)||at(57.934)||at(65.033)){
    for(let k=0;k<3;k++){
     this.note(1016,t+.367*k,.237,.038,'sine',this.fx,1566,.031)
     this.note(1545,t+.367*k+.092,.314,.028,'sine',this.fx,1098,.068)
    }
   }
  }else for(const r of riverSalute){
   if(at(r.start))this.note(380,t,.717,.021,'sine',this.fx,r.kind===2?1572:1124,.067)
   if(at(r.start+launchTime+.181)){
    this.burst(t,.846,.562,252,'lowpass')
    this.note(r.kind*8+102,t,.653,.189,'sine',this.fx,36,.009,true)
    for(let k=0;k<7;k++)this.burst(t+.133+k*.051,.282,.077,2470+k*311,'bandpass')
   }
  }
 }
 update(game:Game,paused:boolean,cameraYaw=game.p.yaw){
  const c=this.ctx
  if(!c)return
  const p=game.p,t=c.currentTime,vinyl=this.prefs.radio===frequency
  const fm=this.prefs.radio===mixFrequency||game.cruise||game.mix||game.dispatch||game.matinee||vinyl||game.wild||game.tide||game.pausedFor==='result'&&game.result.take?0:this.prefs.radio
  this.naturalist(game,t,paused)
  if(game.roofs?.free)void this.deck?.prepare()
  this.deck?.update()
  param(this.main.gain,this.muted?0:this.prefs.volume,t)
  param(this.fx.gain,paused?.06:game.mix?.094:game.bay?.171:.74,t)
  const score=this.reelMusic(game.matinee,t,paused)
  const show=game.concert,bay=game.bay,silk=game.matinee?score:this.sing(game,t,paused)
  this.operation(game,t,paused)
  this.riverSounds(game,t,paused)
  const venue=roomLevel(game)
  const blend=Math.max(smooth(0,1,venue),smooth(.01,.33,this.reception(game,t,paused)),smooth(.032,.413,this.nightShift(game,t,paused)),game.home&&game.sleeve>=0?1-smooth(7.927,8.297,game.t-game.playAt):0)
  this.booth?.update(game,paused||!!this.deck?.playing,venue,blend)
  this.turntable?.update(game,vinyl&&!game.cruise&&!game.dispatch&&!game.matinee&&!game.wild&&!this.deck?.playing&&!bay&&!show&&!game.pearl,paused,blend)
  param(this.music.gain,fm&&!game.pearl&&!show&&!bay&&!this.deck?.playing?this.prefs.songs*(paused?.32:.67)*(1-blend):0,t,.12)
  param(this.live.gain,show&&!paused?.35+this.prefs.songs*.38:bay?.playing&&!paused?.51:silk,t,.046)
  param(this.orchestra.gain,bay?.playing&&!paused?this.prefs.songs*1.03:0,t,.072)
  if(bay?.playing&&!paused&&c.state==='running')this.accompaniment(bay,t)
  if(!bay)this.lights=undefined
  if(show&&!paused&&c.state==='running')this.soundtrack(show,t)
  if(!show)this.performing=undefined
  const on=p.mode!=='foot'&&!p.bicycle&&!paused&&!game.matinee?.paused,v=clamp(p.kmh/195)
  const cruise=!paused?game.cruise:undefined
  const hz=cruise?(66+3.9*sin(t*1.39)+.9*sin(t*56))*(cruise.slow?.78:1):p.mode==='heli'?39+p.rpm*18:p.ski?49+p.rpm*117+(p.air?17:0):p.mode==='boat'?54+p.rpm*69:p.sidecar?34+p.rpm*131:p.bike?47+p.rpm*196:p.truck?35+(game.dispatch?.driving?p.rpm*47:7):31+p.rpm*94
  this.motor.forEach((o,i)=>param(o.frequency,hz*(p.ski?[.667,1,1.339,2.006,3.003]:[.504,1,1.019,2.014,3.005])[i],t,.033))
  param(this.motorFilter.frequency,cruise?417:172+p.rpm*(p.sidecar?980:p.bike?1250:p.ski?978:630)+(p.boosting?418:0),t)
  param(this.hum.gain,cruise?(.099+.014*sin(t*38.328))*(1-smooth(5,42,dist(cruise.lens.eye,cruise.boat))):on&&!p.bus?(.111+p.rpm*.128)*(p.bike?.78:p.ski?.871:1):0,t)
  param(this.rotor.gain,(p.mode==='heli'?1:game.relay?smooth(56,69,game.relay.t):0)*(.54+.48*sin(t*62)),t,.009)
  const radius=hypot(dist(p,hall),p.y),atten=smooth(48,69,radius)
  param(this.hiss.gain,game.wild?.016:game.relay?.focusing?.023:game.relay?.126:game.rain*.12*(.23+.77*atten)+.004,t)
  const pan=(n:StereoPannerNode,q:P)=>param(n.pan,.8*sin(heading(p,q)-cameraYaw),t,.09)
  const bus=game.ride?.bus||(game.fleet.buses.length?game.fleet.buses.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b):null)
  const aboard=!!game.ride||p.bus
  const near=aboard?1:game.online||!bus?0:1-smooth(4,52,hypot(dist(p,bus),p.y))
  const speed=p.bus?Math.abs(p.speed):bus?.speed||0
  if(aboard)param(this.electricPan.pan,0,t,.1)
  else if(bus&&near>0)pan(this.electricPan,bus)
  param(this.traction.frequency,105+speed*24,t,.112)
  param(this.electric.gain,near*(.057+speed*.009),t,.14)
  this.railway(game,cameraYaw,t)
  const shore=p.z>1570&&p.x> -551&&p.x<869?beachDepth(p):p.x>1497&&p.x<2396&&p.z>558&&p.z<916?waterline(p):200
  const surf=1-smooth(7,147,hypot(shore,p.y))
  if(surf>0)pan(this.surfPan,{x:p.x+28*sin(t*.36),z:p.z-shore})
  const crest=.5+.5*sin(t*.746+.084*p.x+1.59*sin(t*.253))
  const foam=.5+.5*sin(.082*p.x+t*1.529-.656)
  this.sprayAudio(game,t,cameraYaw,paused)
  if(!game.wake)param(this.breakers.gain,surf*(.136+.231*crest+.08*foam),t,.204)
  if(!game.wake)param(this.rush.gain,surf*(.018+.086*crest*foam),t,.171)
  if(radius<87)pan(this.waterfallPan,hall)
  param(this.waterfall.gain,(1-smooth(6,78,radius))*(.365+.024*sin(t*1.93))*(show?.25:1),t,.23)
  if(!paused&&!show&&radius<92&&t-this.lastChime>31){
   this.lastChime=t
   ;[784,988,1175,1568].forEach((n,i)=>this.note(n,t+.258*i,.86,.041,'sine',this.fx,undefined,.047,true))
  }
  const jet=airlinerAt(game.t),jd=hypot(dist(jet,p),p.y-jet.y)
  if(jd<615&&jet.visibility){
   pan(this.turbinePan,jet)
   const ahead=airlinerAt(game.t+.24)
   const toward=(jd-hypot(dist(ahead,p),p.y-ahead.y))/.24
   const doppler=clamp(340/(340-clamp(toward,-125,125)),.77,1.29)
   param(this.whine.frequency,(360+836*jet.power)*doppler,t,.081)
   param(this.turbine.gain,(.23+.72*jet.power)/(1+(jd/105)**2),t,.16)
  }else param(this.turbine.gain,0,t,.22)
  if(p.bicycle&&!paused&&p.kmh>3){
   const free=p.legs.effort<.059
   if(this.lastGear!==p.gear){
    this.burst(t,.056,.104,2330)
    this.burst(t+.061,.029,.068,1061)
    this.lastGear=p.gear
   }
   if(this.lastCog<t||this.lastCog>t+.386){
    this.lastCog=t+(free?.036+.157/max(1,p.speed):.33/(p.legs.cadence/60+.121))
    this.note(free?2248:713,t,.022,free?.022:.014,'triangle',undefined,free?1796:631,.0004)
    this.burst(t,.021,free?.043:.025,free?3198:1491)
   }
  }
  param(this.air.gain,v*(p.bicycle?(.876-.46*(game.cycle?.draft||0)):game.soar?(game.soar.gust?.897:.617):game.flight?.554:.216)+(p.mode==='boat'?.09:.017)+(game.roofs?.line&&!paused?.117:0),t)
  const sand=!p.deck&&p.y<1&&onSand(p)
  param(this.tyres.gain,p.skid*(sand?.043:.15),t)
  this.pursuit(game,t,cameraYaw,paused)
  this.responder(game,t,paused)
  if(p.mode==='foot'&&!p.air&&p.speed>.5&&t>this.lastStep&&!paused){
   this.lastStep=t+.41/clamp(p.speed/4,.48,1.79)
   if(p.swim>.32)this.burst(t,.439,.171,1030)
   else if(sand){this.burst(t,.194,.172,512);this.burst(t+.053,.136,.071,1841)}
   else this.burst(t,.146,.21,374)
  }
  if(this.fm!==fm){this.tick=0;this.next=t+.045;this.fm=fm}
  if(fm&&!show&&!bay&&blend<1&&c.state==='running'){
   if(this.next<t-.08)this.next=t+.005
   while(this.next<t+.22){this.sequence(fm,this.next,this.tick++);this.next+=15/stationsFM[fm].bpm}
  }
 }
}
