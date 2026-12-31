import {clamp,smooth} from '../../src/math'
import type {Driver} from './driver'
import type {Island} from '../../src/sg/island'
import type {ActionCue} from '../../src/sg/streetHands'
import type {Body} from '../../src/sg/traffic'
import type {Cue} from '../../src/sg/soundCues'
import {cuts} from '../../src/wardrobe'
import {wardrobe} from '../../src/sg/parade'
import {Footfalls,levelAt,engineMix,passing,roomSound} from '../../src/sg/foley'

import type {OwnerCue} from '../../src/sg/ownerCalls'
type Bed=Cue|OwnerCue|'alarm'|'rotor'
export type MixCue=[Bed,number,number,number,number,number,number,number]
const precision=(n:number)=>Math.round(n*10000)*.0001
/** Only control changes and event identities cross the game pipe. All
 * samples, sample-rate conversion and smoothing stay in UE's mixer. */
class Mix{
 private next=1
 private channels=new Map<string,number>()
 private mobile=new WeakMap<object,number>()
 private shots:MixCue[]=[]
 private beds:MixCue[]=[]
 bed(key:string|object,name:Bed,gain:number,rate=1,pan=0,low=18200,slew=.084){
  if(gain<.0008)return
  let id:number
  if(typeof key==='string'){
   id=this.channels.get(key)??this.next++
   this.channels.set(key,id)
  }else{
   id=this.mobile.get(key)??this.next++
   this.mobile.set(key,id)
  }
  this.beds.push([name,id,precision(gain),precision(rate),precision(pan),Math.round(low),0,slew])
 }
 shot(name:Cue|OwnerCue,gain:number,rate=1,pan=0,delay=0){
  if(this.shots.length>=16||gain<.001)return
  this.shots.push([name,0,precision(gain),precision(rate),precision(pan),18900,precision(delay),.006])
 }
 finish(){
  const events=this.shots.concat(this.beds).slice(0,32)
  this.shots=[];this.beds=[]
  return events
 }
}

const jitter=(v=.057)=>1+v*(Math.random()*2-1)
type RoadUser=Body&{model?:number,siren?:boolean}
type Cast={c:RoadUser;dist:number;pan:number;shift:number}

export class Listener{
 private desk=new Mix()
 private active=true
 private moving=new Footfalls()
 private oldMode=''
 private oldModel=0
 private former=''
 private gear=1
 private oldRev=-1
 private lastHit=-10
 private gaspAfter=-1
 private lastFoot=-10
 private accessAt=-1
 private lastStep=0
 private inspectAt=0
 private shore=0
 private garden=0
 private users:Cast[]=[]
 constructor(private a:Driver){this.bind(a.i)}
 bind(i:Island){
  i.street.hands.cue=cue=>this.action(cue)
  i.street.startled=(person,delay)=>{
   const d=this.desk
   if(!this.active||this.a.room||i.clock<this.gaspAfter)return
   const {dist,pan}=passing(i.p,i.follow.yaw,person)
   const filter=i.p.mode==='car'&&!i.p.bike&&i.follow.inside?.52:0
   const cue=person.seed%3===0?'gasp1':cuts[wardrobe(person)][2]?'gasp0':'gasp2'
   d.shot(cue,.365*levelAt(dist,filter),jitter(.097),pan,delay+dist/343)
   this.gaspAfter=i.clock+1.41+.47*Math.random()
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
 effect(name:Cue,gain:number,rate=1,pan=0,delay=0){
  if(this.active)this.desk.shot(name,gain,rate,pan,delay)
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
  if(!this.active)return
  const i=this.a.i,p=i.p,t=i.clock,room=this.a.room
  const scene=i.takeover
  if(scene){
   const u=scene.time
   const cross=(at:number)=>u>=at&&this.accessAt<at
   if(!scene.bike&&cross(.121))d.shot('unlock',.442,.94,.15)
   if(cross(scene.transfer-.083))d.shot('swish',.26,.822,-.12)
   if(cross(scene.voiceAt))d.shot(scene.call.cue,.66,scene.call.rate,.13)
   if(cross(scene.finish-.13))d.shot('boot3',.53,.867,.23)
   if(cross(scene.finish+.087))d.shot('boot8',.366,.953,.29)
   if(cross(scene.bike?1.664:2.054))d.shot('latch2',.237,.889,-.076)
   this.accessAt=u
  }else this.accessAt=-1
  const foot=room?room.walk:undefined
  const pace=room?(foot?.pace??0):p.speed
  const walk=room?!!foot:p.mode==='foot'&&!p.air&&!this.a.tour?.jetSki
  const side=this.moving.next(foot?.phase??p.step,walk&&pace>.247)
  if(side&&t-this.lastFoot>.117){
   this.lastFoot=t
   this.lastStep=(this.lastStep+2+Math.floor(Math.random()*6))%9
   const wet=!room&&p.swim>.121
   const set=room||this.a.tour?.shelter?'floor':'boot',rate=smooth(.1,8.1,pace)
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
 private cars(i:Island,d:Mix,enclosed:number){
  const p=i.p,yaw=this.a.lens[3]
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
 private drive(i:Island,d:Mix,cabin:boolean){
  const p=i.p,speed=Math.abs(p.speed),v=smooth(0,35,speed)
  const relay=this.a.tour?.nightExpress
  if(relay!==undefined){
   const rush=smooth(.1,5.5,relay),cross=smooth(19,35,relay)*(1-smooth(45,54,relay))
   d.bed('railRun','pull',.071+.412*rush,.742+.432*rush,-.083,3294)
   d.bed('railWind','monsoon',.285*rush,.831+.323*rush,0,11474)
   d.bed('railRoll','road',.182*rush,.871,-.166,4416)
   d.bed('railOther','kite',.271*cross,1.209,.74,3183)
   d.bed('lift','rotor',.528*smooth(54,67,relay),1.107,.35,7725)
   return
  }
  const ski=this.a.tour?.jetSki
  if(ski){
   const thrust=smooth(0,1,Math.abs(ski.power)),water=ski.airborne?0:smooth(0,38,Math.abs(ski.speed))
   d.bed('boat','kite',.131+.224*thrust,.857+.897*v+.183*thrust,0,6460)
   d.bed('wake','monsoon',.419*water,.899+v*.546,0,8723)
   return
  }
  if(p.mode==='boat'){
   d.bed('boat','kite',.22+.214*v,.659+p.rpm*1.296,0,5308)
   d.bed('wake','monsoon',.36*v,.739+v*.378,0,8214)
   return
  }
  if(p.mode==='plane'){
   const air=smooth(12,131,speed),rev=p.rpm,inside=i.follow.inside
   d.bed('turbine','pull',(.091+.187*rev)*(inside?.56:1),1.28+.94*rev,-.072,inside?2120:5630)
   d.bed('intake','road',.038+.21*rev,1.024+rev*1.27,.093,inside?3670:11700)
   d.bed('slipstream','monsoon',(.089+.32*air)*air,.634+.71*air,0,inside?2691:9235)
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
 frame(page=''){
  const {i,room}=this.a,{p}=i,d=this.desk,now=i.clock*1000
  this.active=!page
  if(page){
   const start=page==='title'
   if(start||page==='garage'||page==='cast'||page==='settings'){
    d.bed('gallery','foyer',start?.074:.058,.85,.08,4270,.384)
    if(start){
     d.bed('avenue','avenue',.074,1,0,9240,.484)
     d.bed('rain','monsoon',.137*i.sky.rain,.81,.18,6110,.47)
    }
   }
   return d.finish()
  }
  const car=p.mode==='car',bike=p.bike||p.bicycle||p.sidecar,cabin=i.follow.inside&&car&&!bike
  const indoor=!!room||!!this.a.tour?.shelter
  const where=room?'street:'+room.plan.place:''
  const occlusion=indoor?.93:cabin?.51:0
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
  const roomTone=this.a.tour?.roomTone??roomSound(room?.plan.place)
  if(roomTone)d.bed('guests',roomTone,roomTone==='ceramic'?.198:.124,room?.plan.place==='restaurant'?.921:1,.081,12170,.23)
  if(!indoor){
   this.drive(i,d,cabin)
   this.cars(i,d,occlusion)
  }
  return d.finish()
 }
}
