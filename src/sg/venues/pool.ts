import {baths} from '../../townPlan'
import {katong} from './basin'
import {meets,laneColors,mine,ShortCourse,Swimmer,swimTime,names} from '../../shortCourse'
import {PoolHUD,swimKey} from '../../poolHUD'
import {SwimClub} from '../../swimClub'
import {sin,smooth,clamp,cos,lerp} from '../../math'
import {castStyles} from '../costume'
import {Performer} from '../performer'
import {Stage} from './stage'
import {Programme} from './program'
import type {Input} from '../../motion'
import type {Session} from '../client/main'
const pi=Math.PI

// New skeleton. Solve from the instep to the hip while the athlete
// coils on the block. Once airborne the rotation moves to the pelvis,
// leaving the head, breathing roll and recovery elbow independent.
export function freestyle(body:Performer,a:Swimmer,t:number,wait:boolean){
 const b=body.flex,scale=body.scale
 const start=a.ready?a.dive:0
 const phase=a.angle
 const released=smooth(.036,.279,start)
 const arc=smooth(.019,.486,start)
 const enter=smooth(.522,.876,start)
 const turn=a.turn>0?clamp(a.ageTurn/(a.ageTurn+a.turn)):0
 const flip=smooth(.021,.971,turn)
 const tuck=sin(flip*pi)
 const stop=a.finish?smooth(0,.73,t-a.finish):0
 const race=a.strokes?(1-smooth(.64,1.34,a.age))*(1-smooth(.006,.291,turn))*enter*(1-stop):0
 const breath=race*smooth(.285,.938,sin(phase-1.09))*(a.gas?.576:1.)
 const h=wait?1.642:1.759+.015*sin(t*2.16+a.id)
 const u=clamp(start/.68)
 const wave=.035*sin(phase*2)*race
 const rise=.486*4*u*(1-u)-.249*sin(smooth(.561,1.288,start)*pi)
 const y=lerp(h,.213+wave-.113*tuck-.23*stop,smooth(.081,.763,start))+rise
 const roll=.452*cos(phase)*race+.183*breath
 const ready=wait?-1.263:-.806+.024*sin(t*1.87+a.id)
 const dive=-1.506-.602*sin(pi*smooth(.281,.871,start))
 let bend=lerp(lerp(ready,dive,arc),-1.466+.04*sin(phase*2),enter)
 // Rotate over the short axis then unroll onto the new heading.
 bend=lerp(bend,-.236,stop)-pi*flip
 const gap=a.ready?smooth(2.84,.4,a.gap)*(.657-.269*stop)+(a.lap&&!a.finish?(1-smooth(.02,.489,a.ageTurn))*(-.638):0):0
 body.group.position.set(a.x,y,a.z+gap*a.direction)
 body.group.rotation.set(0,-a.yaw,0)
 b[0].position.set(0,0,0)
 b[0].rotation.set(bend,pi*flip+roll,0,'XYZ')
 b[1].rotation.set(-.046*(1-released)-.271*tuck,roll*.231,0)
 b[2].rotation.set(-.134*tuck,.147*roll,0)
 b[3].rotation.set(.135*(1-stop),-.35*breath,0)
 b[4].rotation.set(lerp(.432,.109,released)+breath*.146,-.825*breath,-.065*cos(phase)*race)
 const {pelvis,knee,ankle}=body.cut
 const first=Math.hypot(pelvis-knee,.022),second=Math.hypot(knee-ankle,.027)
 for(let i=0;i<2;i++){
  const k=i?1:-1,leg=13+3*i,arm=5+4*i
  const kick=sin(a.kick+i*pi)*enter
  const v=Math.max(.203,(h-.97)/scale-.105)
  const aim=-k*.135+.023
  const d=clamp(Math.hypot(v,aim),.08,first+second-.002)
  const thigh=Math.atan2(aim,v)+Math.acos(clamp((first*first+d*d-second*second)/(2*first*d),-1,1))-.051-ready
  const flex=Math.acos(clamp((first*first+second*second-d*d)/(2*first*second),-1,1))-pi+.115
  b[leg].rotation.set(lerp(thigh,.096+.184*kick+tuck*1.704,released),-k*.053,k*.041)
  b[leg+1].rotation.set(lerp(flex,-.135-.116*sin(a.kick+i*pi-.612)*enter-1.919*tuck,released),0,0)
  b[leg+2].rotation.set(lerp(-thigh-flex-ready,-.923+.138*kick+.883*tuck,released),k*.046,0)
  const sweep=phase+i*pi
  const reach=lerp(wait?2.336:1.601,pi,released)
  const catchAt=pi-sweep
  const recovery=Math.max(0,-sin(sweep))
  const pull=Math.max(0,sin(sweep))
  let angle=reach+Math.atan2(sin(catchAt-reach),cos(catchAt-reach))*race
  angle=lerp(angle,.373+.136*sin(t*2.587),Math.max(stop,tuck))
  const elbow=race*(.774*pull+1.175*recovery)+.145*(1-released)+.704*stop
  const abduct=.048+.094*(1-released)+race*(.159+.652*recovery)+.478*stop+.26*tuck
  b[arm].rotation.set(angle,k*(.108*race-.19*recovery*race),k*abduct,'XYZ')
  b[arm+1].rotation.set(elbow,k*.121*race,-k*(.121+.202*race))
  b[arm+2].rotation.set(.136*pull*race,k*1.243,-k*.065)
  b[arm+3].rotation.set(.034,0,-k*.092)
 }
 body.face.glance(t)
}
export class PoolVisit extends Programme{
 private stage!:Stage
 private view!:SwimClub
 private ui=new PoolHUD()
 field:Performer[]=[]
 play!:ShortCourse
 constructor(a:Session,id='pool'){
  super(a,id)
  this.setup(meets.map((r,i)=>({
   name:r.label+' · '+r.name,detail:r.tip,sign:'waves',tag:swimTime(a.db.aquatic.times[i])
  })))
 }
 protected begin(i:number){
  this.play=new ShortCourse(i)
  const a=this.a,cast=a.r.v.cast
  this.stage=new Stage(a,katong.x,katong.y,katong.z,{...baths,y:0})
  this.view=new SwimClub(this.stage)
  this.field=laneColors.map((stripe,j)=>{
   const id=j===mine?a.i.active:[2,3,0,0,1,3][j]
   const who=new Performer(id,cast.f,cast.words,cast.data,j===mine,undefined,{kit:'pool',stripe,number:j+1})
   this.stage.scene.add(who.group)
   return who
  })
 }
 protected press(k:string){if(!this.shortcuts(k))swimKey(this.play,k)}
 protected action(){}
 protected advance(k:Input,dt:number){
  const {play:v,a}=this
  v.advance(dt)
  v.cues.length=0
  if(v.mode!=='over')return
  const r=v.result(a.db.aquatic)
  if(!r)return
  this.ui.active(false)
  a.db.money+=r.prize
  const order=r.times.map((t,i)=>({t,name:i===mine?castStyles[a.i.active].name+'（你）':names[i]})).sort((x,y)=>x.t-y.t)
  this.finish({title:v.event.label+' · 第 '+r.rank+' 名',score:swimTime(r.time)+(r.record?'  PB':''),reward:r.prize,
   detail:'精准 '+r.perfect+' 桨  ·  完美转身 '+r.walls+' 次  ·  连击 '+r.best+
   '\n'+order.map(({t,name},i)=>(i+1)+'   '+name+'    '+swimTime(t)).join('\n')})
 }
 protected paint(dt:number){
  const {play:v,stage:s,field,a}=this
  s.reflow()
  this.view.camera(v,a.g.screen.shake&&!a.g.reduced)
  this.view.race(v)
  for(const actor of v.field){
   const m=field[actor.id]
   m.group.visible=!(actor.id===mine&&v.camera===3)
   if(m.group.visible)freestyle(m,actor,v.time,v.mode==='count')
  }
  s.draw(dt)
  if(this.lobby==='play')this.ui.show(v,a.touch)
 }
 protected teardown(){
  this.ui.active(false)
  for(const b of this.field)b.dispose()
  for(const q of this.stage.uniforms.uLaneTrail.value)q.set(0,0,0,0)
  this.stage.dispose()
 }
}
