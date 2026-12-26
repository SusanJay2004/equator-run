import {clamp,smooth} from '../math'
import type {Session} from './client/main'
import type {Island} from './island'
import type {ActionCue} from './streetHands'
import type {Body} from './traffic'
import type {Cue} from './soundCues'
import {cuts} from '../wardrobe'
import {wardrobe} from './parade'
import {Footfalls,levelAt,engineMix,passing,roomSound} from './foley'
import {SoundDesk} from './soundDesk'

const jitter=(v=.057)=>1+v*(Math.random()*2-1)
type RoadUser=Body&{model?:number,siren?:boolean}
type Cast={c:RoadUser;dist:number;pan:number;shift:number}

/** Takes are loaded on demand. Audio failures never gate a save, a room
 * transition or the renderer, including on mobile and local file URLs. */
export class StreetAudio{
 private desk?:SoundDesk
 private failed=false
 private active=false
 private moving=new Footfalls()
 private oldMode=''
 private oldModel=0
 private former=''
 private gear=1
 private oldRev=-1
 private lastHit=-10
 private gaspAfter=-1
 private lastFoot=-10
 private lastStep=0
 private next=0
 private inspectAt=0
 private shore=0
 private garden=0
 private users:Cast[]=[]
 constructor(private a:Session){
  for(const ev of ['pointerdown','pointerup','touchend','keydown','click']){
   window.addEventListener(ev,this.unlock,{passive:true,capture:true})
  }
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden)this.quiet()
   else if(this.desk&&this.a.g.screen.volume>0)void this.desk.ctx.resume().catch(()=>{})
  })
  addEventListener('pagehide',this.quiet)
 }
 private unlock=(e:Event)=>{
  if(this.failed||!e.isTrusted||!this.a.g.screen.volume||document.hidden)return
  try{
   if(!this.desk){
    if(!window.AudioContext){this.failed=true;return}
    this.desk=new SoundDesk(new AudioContext({latencyHint:'interactive'}))
    void this.desk.prepare().catch(()=>this.stop())
   }
   if(this.desk.ctx.state!=='running')void this.desk.ctx.resume().catch(()=>{})
  }catch{this.stop()}
 }
 private stop(){
  this.failed=true
  void this.desk?.ctx.close().catch(()=>{})
  this.desk=undefined
 }
 quiet=()=>{
  this.active=false
  this.desk?.master(0,true)
 }
 bind(i:Island){
  i.street.hands.cue=cue=>this.action(cue)
  i.street.startled=(person,delay)=>{
   const d=this.desk
   if(!d||!this.active||this.a.rooms.active||d.ctx.currentTime<this.gaspAfter)return
   const {dist,pan}=passing(i.p,i.follow.yaw,person)
   const filter=i.p.mode==='car'&&!i.p.bike&&i.follow.inside?.52:0
   const cue=person.seed%3===0?'gasp1':cuts[wardrobe(person)][2]?'gasp0':'gasp2'
   d.shot(cue,.365*levelAt(dist,filter),jitter(.097),pan,delay+dist/343)
   this.gaspAfter=d.ctx.currentTime+1.41+.47*Math.random()
  }
  i.street.impact=e=>{
   if(!this.active||e.cause!=='collision'&&e.cause!=='patrol')return
   const {dist,pan}=passing(i.p,i.follow.yaw,{...e.point,speed:0})
   this.blow((.44+.36*smooth(1,9,e.velocity))*levelAt(dist,0),pan,.78)
  }
 }
 private blow(level:number,pan:number,rate=1,delay=0){
  this.desk?.shot(('blow'+Math.floor(Math.random()*6)) as Cue,level,rate*jitter(.094),pan,delay)
 }
 private action(cue:ActionCue){
  const desk=this.desk
  if(!desk||!this.active)return
  const i=this.a.i,h=i.street.hands
  if(cue==='swing')desk.shot('swish',.257,jitter(.14))
  if(cue==='draw'||cue==='putaway')desk.shot(cue==='draw'?'latch1':'latch2',.439,jitter(),.27)
  const end=h.drawn&&h.flashes.at(-1)
  if(cue==='fire'){
   desk.shot(Math.random()<.5?'pulse0':'pulse1',.84,jitter(.041),.071)
   if(end&&end.solid){
    const {dist,pan}=passing(i.p,i.follow.yaw,{...end.end,yaw:0,speed:0})
    desk.shot('latch0',.52*levelAt(dist,0),1.42,pan,.062+dist/279)
   }
  }
  if(cue==='hit'){
   if(end){
    const {dist,pan}=passing(i.p,i.follow.yaw,{...end.end,yaw:0,speed:0})
    this.blow(.53*levelAt(dist,0),pan,.947,.064+dist/279)
   }else this.blow(.768,0)
  }
 }
 // Sample transient events on the physics clock so frames with multiple
 // integration steps don't drop the first contact or replay old impulses.
 physics(){
  const d=this.desk
  if(!d||!this.active)return
  const i=this.a.i,p=i.p,t=i.clock,room=this.a.rooms.active
  const foot=room?room.footfall:undefined
  const pace=room?(foot?.pace??0):p.speed
  const walk=room?!!foot:p.mode==='foot'&&!p.air
  const side=this.moving.next(foot?.phase??p.step,walk&&pace>.247)
  if(side&&t-this.lastFoot>.117){
   this.lastFoot=t
   this.lastStep=(this.lastStep+2+Math.floor(Math.random()*6))%9
   const wet=!room&&p.swim>.121
   const set=room?'floor':'boot',rate=smooth(.1,8.1,pace)
   const gain=(room?.311:.334)+rate*.195
   const level=room?gain:gain*(1-.373*p.duck)
   d.shot(wet?'splash':(set+this.lastStep) as Cue,level,jitter(.045)*(.917+rate*.22),side*.107)
   if(!room&&!wet&&i.sky.wet>.34)d.shot('splash',.125*i.sky.wet,1.856*jitter(.15),side*.14)
  }
  if(room)return
  if(p.impact>2.55&&t-this.lastHit>.313){
   this.lastHit=t
   if(p.mode==='foot')this.blow(.382,0,.84)
   else d.shot('crash',.172+.652*smooth(2.55,19,p.impact),jitter(.112))
  }
  if((p.mode==='foot'?p.touchSpeed>2.93&&p.swim<.08:p.landed>.29)&&t-this.lastHit>.21){
   this.lastHit=t
   if(p.mode==='foot'){this.lastFoot=t;d.shot('boot5',.336+.31*smooth(3,7.47,p.touchSpeed),.82);this.blow(.271,.14,.831)}
   else{this.blow(.684,0,.636);d.shot('peel',.304,1.037)}
  }
  if(p.mode==='car'&&!p.bicycle&&this.gear!==p.gear&&Math.abs(p.speed)>5.8&&this.oldRev===i.revision){
   d.shot('latch3',.164,(p.bike?1.117:.693)*jitter())
  }
  this.gear=p.gear
 }
 private landscape(i:Island){
  const {x,z}=i.p,a=i.atlas
  let lush=0,rim=0
  for(let j=0;j<8;j++){
   const u=Math.cos(j*Math.PI/4),v=Math.sin(j*Math.PI/4)
   lush+=a.vegetation?.vegetation(x+u*27,z+v*27)??0
   rim+=a.water(x+u*15,z+v*15)?1.35:a.water(x+u*49,z+v*49)?.63:0
  }
  this.garden=smooth(8,47,lush)
  this.shore=a.water(x,z)?1:smooth(0,5,rim)
 }
 private cars(i:Island,d:SoundDesk,enclosed:number){
  const p=i.p,m=this.a.r.d.camera.matrixWorld.elements
  const yaw=Math.atan2(-m[8],m[10])
  let siren:Cast|undefined
  const users=this.users
  users.length=0
  const check=(c:RoadUser)=>{
   if(Math.abs(c.x-p.x)>157||Math.abs(c.z-p.z)>157)return
   const rel=passing(p,yaw,c)
   if(c.siren&&(!siren||siren.dist>rel.dist))siren={c,...rel}
   if(rel.dist<45&&Math.abs(c.y-p.y)<12)users.push({c,...rel})
  }
  for(const c of i.traffic.cars)check(c)
  for(const c of i.others)check(c)
  users.sort((a,b)=>a.dist-b.dist)
  const hz=17300-15130*enclosed
  for(let j=0;j<Math.min(5,users.length);j++){
   const {c,dist,pan,shift}=users[j],speed=Math.abs(c.speed)
   const level=levelAt(dist,enclosed)*(.124+.254*smooth(0,21,speed))
   if(c.model===11)continue
   const truck=c.model===8||c.model===13,moto=c.model===9||c.model===10
   const rate=(.738+.038*speed)*shift
   d.bed(c,truck?'diesel':moto?'kite':'pull',level,rate,pan,Math.max(1493,hz-266*dist),.054)
  }
  if(p.siren&&p.mode==='car')d.bed('patrol','alarm',.296,1,0,hz)
  else if(siren){
   const {dist,shift,pan}=siren
   d.bed('patrol','alarm',.648*Math.pow(levelAt(dist,enclosed),.576),shift,pan,Math.max(1978,hz-91*dist))
  }
 }
 private drive(i:Island,d:SoundDesk,cabin:boolean){
  const p=i.p,speed=Math.abs(p.speed),v=smooth(0,35,speed)
  if(p.mode==='boat'){
   d.bed('boat','kite',.22+.214*v,.659+p.rpm*1.296,0,5308)
   d.bed('wake','monsoon',.36*v,.739+v*.378,0,8214)
   return
  }
  if(p.mode==='heli'){
   d.bed('lift','rotor',.497,.887+.344*p.rpm)
   d.bed('copter','sport',.191,1.267+v*.462)
   return
  }
  if(p.mode!=='car')return
  const m=engineMix(p.model,speed,p.rpm,p.skid,p.air)
  const rubber=p.offroad?.83:1
  d.bed('motor',m.idle,m.throttle*(cabin?.84:1),m.pitch,0,cabin?3188:10570,.061)
  if(!p.bicycle){
   const rev=smooth(.164,.928,p.rpm)
   d.bed('load','pull',.041+rev*.218+(p.boosting?.153:0),.621+m.pitch*.88,0,cabin?2016:6180)
  }
  d.bed('tyres','road',m.wheels*(cabin?.53:1)*(.793+.564*i.sky.wet),(.623+v*.687)*rubber,0,cabin?1963:14262)
  d.bed('spin','rubber',m.slip*(cabin?.291:.452)*rubber,.78+.309*v+.117*m.slip,clamp(p.steering*.368,-.45,.45),cabin?3536:13323,.041)
 }
 frame(now:number){
  const d=this.desk,a=this.a
  if(!d?.loaded)return
  const volume=a.g.screen.volume
  const live=a.playing&&!document.hidden&&volume>0
  if(!live){
   if(this.active){
    this.active=false
    d.master(0);d.start();d.finish()
   }
   return
  }
  if(this.active&&now<this.next)return
  this.next=now+26
  this.active=true
  const i=a.i,p=i.p,room=a.rooms.active
  const car=p.mode==='car',bike=p.bike||p.bicycle||p.sidecar,cabin=i.follow.inside&&car&&!bike
  const indoor=room?.id==='street'
  const where=room?.footfall?.floor??room?.id??''
  const occlusion=indoor?.93:room?.68:cabin?.51:0
  d.master(volume)
  d.start()
  if(this.oldRev===i.revision){
   if(where!==this.former&&(indoor||this.former.startsWith('street')))d.shot('unlock',.391,jitter())
   if(this.oldMode!==p.mode&&this.oldMode&&this.former===where){
    const id=car?p.model:this.oldModel
    if([9,10,11].includes(id))d.shot('latch1',.34,jitter())
    else if(car||this.oldMode==='car')d.shot('door',.686,jitter())
   }
  }
  if(now>=this.inspectAt||this.oldRev!==i.revision){
   this.landscape(i)
   this.inspectAt=now+305
  }
  this.former=where;this.oldMode=p.mode;this.oldModel=p.model;this.oldRev=i.revision
  const rain=i.sky.rain,hz=16580-15760*occlusion
  const exterior=(1-occlusion*.756)*(1-.64*smooth(34,168,p.y))
  d.bed('avenue','avenue',(.149-.064*this.garden-.042*this.shore)*exterior,1,0,hz,.434)
  d.bed('rain','monsoon',.286*Math.sqrt(rain)*(1-.532*occlusion),.983,0,Math.max(hz,1849),.417)
  d.bed('forest','forest',.155*this.garden*exterior*(1-.74*rain),1,-.17,hz,.681)
  d.bed('water','naval',.252*this.shore*exterior,1,.13,hz,.409)
  const roomTone=roomSound(room?.ambience)
  if(roomTone)d.bed('guests',roomTone,roomTone==='ceramic'?.198:.124,room?.ambience==='restaurant'?.921:1,.081,12170,.23)
  if(!room){
   this.drive(i,d,cabin)
   this.cars(i,d,occlusion)
  }
  d.finish()
 }
}
