import {Match} from './match'
import {Motion} from './actor'
import {Hydrofoil,HydroCamera,regatta} from './surfPose'
import type {Driver,ControlFrame} from './driver'
import type {Frame} from './desk'
import type {SceneProps} from './sceneProps'
import type {Input} from '../../src/motion'
import type {Ticket} from './excursion'
import {surfDesk,surfLink,launch,raceTitles,readRide,seaTracks} from '../../src/sg/sportsWater'
import type {Waypoint} from '../../src/sg/places'
import {displayTime} from '../../src/sg/life/career'
import type {WakeRace} from '../../src/wakeline'
import {clamp,wrap} from '../../src/math'

export function surfTickets(g:Driver,door:Waypoint):Ticket|undefined{
 if(!surfLink(door.id))return
 const db=g.save.profile
 const rows=raceTitles.map((head,n)=>{
  const best=db.wakes[n]
  return {head,tag:n===4?'不限时':n===3?'最高 '+best.score:best.time?displayTime(best.time):'领航',
   note:seaTracks[n]?.def.hint??(n===3?'90 秒。起跳后 X 加方向做花式，落水前松手。':'手动操舵，沿海滩自由探索。'),
   go:()=>new Surf(g,n,false)}
 })
 for(let n=0;n<3;n++){
  const best=db.wakes[n]
  rows.push({head:raceTitles[n]+' · 手动',tag:best.solo?displayTime(best.solo):'自主',note:'自行控制方向，完成全程另加 S$ 220。',go:()=>new Surf(g,n,true)})
 }
 const n=Number(door.id.split('=')[1])
 if(n>0)rows.unshift(...rows.splice(n,1))
 return {title:'破浪俱乐部',latin:'SILOSO / SENTOSA',detail:'W 油门，A D 转向，空格压弯，Shift 喷射，J 跳。E 切领航，V 视角，R 归位。',rows}
}
export class Surf extends Match{
 readonly retry=true
 readonly eyes=true
 readonly race:WakeRace
 readonly fleet:Hydrofoil[]
 private readonly field:Motion[]
 private view=new HydroCamera()
 constructor(g:Driver,n:number,manual=false){
  super(g,surfDesk,{x:0,y:0,z:0})
  const book=g.save.profile.wakes[n]
  this.race=launch(g.i.pavement,n,manual,readRide(manual?book?.manualTrace:book?.trace))
  this.fleet=this.race.racers.map(()=>new Hydrofoil())
  this.field=this.fleet.map((_,j)=>j?new Motion((g.i.active+j)%4):this.hero)
  this.outfit=14
 }
 get jetSki(){return this.race.bike}
 private move(){
  const p=this.g.i.p,b=this.race.bike
  p.x=b.x;p.z=b.z;p.y=b.y;p.yaw=b.yaw
  p.speed=Math.abs(b.speed);p.pitch=b.pitch;p.roll=b.roll
 }
 start(){
  const i=this.g.i
  this.restore=i.borrow()
  i.p.mode='foot'
  this.move()
  this.cut()
 }
 look(f:ControlFrame){
  const a=this.race
  if(f.dx||f.dy){
   a.orbit=2.577;a.angle=wrap(a.angle+f.dx);a.tilt=clamp(a.tilt-f.dy,-.318,1.126)
  }
  if(f.scroll)a.zoom=clamp(a.zoom*Math.exp(.000946*f.scroll),.627,2.35)
 }
 protected press(k:string){
  const a=this.race
  if(k==='F'){this.g.endTour();return}
  if(k==='E'){
   a.switchMode()
   if(!a.go){
    const best=this.g.save.profile.wakes[a.id]
    if(best)a.chase=readRide(a.manual?best.manualTrace:best.trace)
   }
  }
  if(k==='V'){a.view=(a.view+1)%3;a.orbit=0;this.g.warp++}
  if(k==='C'){a.reverse=!a.reverse;this.g.warp++}
  if(k==='R'&&a.recover()){this.move();this.cut();this.view.reset()}
 }
 protected play(k:Input,dt:number){
  const a=this.race,b=a.bike,x=b.x,z=b.z,{g}=this,db=g.save.profile
  const ev=a.update({...k,lift:this.buttons&256?1:0,fire:!!(this.buttons&128)||!!k.fire},dt,g.i.sky.rain)
  this.move()
  const d=Math.hypot(x-b.x,z-b.z)
  if(d<4)db.distance+=d
  else{this.view.reset();g.warp++}
  if(ev==='count'||ev==='gate'||ev==='go')this.sound('latch1',.247,ev==='go'?1.695:ev==='gate'?1.341:1)
  else if(ev==='lap'||ev==='finish')this.sound('unlock',.298,1.5)
  else if(ev==='hop'||ev==='touch'||ev==='wash'||ev==='wipeout')this.sound('splash',ev==='wipeout'?.735:.372,ev==='hop'?1.519:.921)
  else if(ev==='takeoff'||ev==='boost')this.sound('swish',.431,.596)
  else if(ev==='bump'||ev==='shoal')this.sound('blow4',.379,.733)
  if(a.finished&&a.grace>1.386&&!a.free){
   const pay=a.settle(db.wakes[a.id],db.callsign)
   this.finish(a.name+' · '+(a.stunt?a.medal:'第 '+a.rank+' 名'),
    (a.stunt?'最高连段 × '+a.longest:displayTime(a.now)+'  /  '+a.rider.gate+' 门')+(a.record?'  个人新纪录':''),
    '花式 '+a.score+' 分  ·  腾空 '+a.rider.jumps+' 次  ·  极速 '+Math.round(a.rider.top*3.6)+' km/h',pay)
  }
 }
 protected info(){
  const r=this.race,b=r.bike
  const label=r.ready?r.name:!r.go?'准备  ·  '+Math.ceil(r.countdown):r.c?'第 '+r.rank+' / 4  ·  '+displayTime(r.now):
   (r.stunt?displayTime(r.left)+'  ·  ':'')+r.score+' 分'
  const delta=r.difference
  const detail=r.c?'第 '+r.lap+' 圈  /  '+r.rider.gate+' / '+r.total+' 门'+(delta===undefined?'':(delta>=0?'  +':'  ')+delta.toFixed(2)+' s'):
   '连段 × '+r.combo+'  /  腾空 '+r.rider.jumps+' 次'
  const body=r.ready?'A D 转向  ·  Shift 喷射  ·  J 跳  ·  X 花式':r.noteTime>0?r.note:
   Math.round(Math.abs(b.speed)*3.6)+' km/h  ·  喷射 '+Math.round(b.energy)+'%  ·  V 镜头  ·  R 归位'
  return {header:'西乐索  /  '+(r.manual?'手动':'领航'),label,detail,meter:r.meter,body,prompt:r.ready?'W  发车':r.free?'F  靠岸':'E  切换操舵'}
 }
 protected pose(a:Frame,dt:number){
  const r=this.race
  r.racers.forEach(({bike},j)=>{
   const actor=this.frame(this.field[j],19+j)
   this.fleet[j].draw(bike,r.age,actor,j===0&&r.view===1&&!r.reverse)
  })
  a.hide=this.view.track(r,this.cam,this.fleet[0].body,dt)
 }
 props(s:SceneProps){
  const r=this.race
  r.racers.forEach(({bike},j)=>this.fleet[j].render(s,bike,j,r.age))
  regatta(s,r)
 }
}
