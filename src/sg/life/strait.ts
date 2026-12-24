import {clamp,dist,dist2,heading,wrap} from '../../math'
import {Hoist,rescueLimit,rescueRadius} from '../../hoist'
import {type Input} from '../../motion'
import {stop,type Stop} from './courses'
import {Entry,RoadLine} from './roadLine'
import {pad} from './story'
import {Run,type WorkHost,type Ticket} from './run'
import {displayTime} from './career'
import {metres} from '../places'

const path=[[-1796,5486],[-1981,5412],[-2186,5362],[-2347,5325],[-2547,5201],[-2652,5083],[-2863,5016],[-3004,4905],[-3012,4786],[-3097,4673],[-3291,4534],[-3509,4482],[-3672,4294],[-3943,4248],[-4230,4090],[-4264,3869],[-4371,3741],[-4556,3643],[-4751,3458],[-4962,3329]].map(([x,z])=>({x,z}))
const y=-1.349
export const strait=path.map((p,j)=>{
 const a=j?heading(path[j-1],p):heading(path[0],path[1])
 const yaw=a+(j+1<path.length?wrap(heading(p,path[j+1])-a)*.5:0)
 const title=j===0?'丹戎海滩':j+1===path.length?'西乐索终点':'浮标门 '+j
 return {...stop([p.x,p.z,yaw*180/Math.PI,y],title,'','boat',23),direct:true,y,yaw}
})
export class Strait extends Run{
 name='逐浪海峡'
 start=strait[0]
 stops=strait.slice(1)
 line:RoadLine
 rivals:Entry[]
 perfect=0
 streak=0
 best=0
 surge=0
 par=128
 wait=3
 get rank(){
  const t=this.goal
  return 1+this.rivals.filter(v=>v.done||t&&(v.split>this.gate||v.split===this.gate&&dist2(t,v.body)<dist2(t,this.p))).length
 }
 constructor(h:WorkHost,ticket:Ticket){
  super(h,ticket)
  this.line=RoadLine.straight(h.i,strait,38)
  for(const p of this.line.points)p.room=12
  this.rivals=[new Entry(this.line,-9,.943,-522,-1,0xfa3913),new Entry(this.line,9,.811,-523,-1,0xffbc1a)]
  for(const q of this.rivals){
   q.body.half=5.054;q.body.width=1.664;q.reset()
  }
  this.markers=this.rivals.map((r,k)=>({...r.body,id:'mako'+k,title:k?'黄金':'珊瑚',color:k?'#ffc22e':'#ff6342'}))
 }
 tick(dt:number){
  const p=this.p,t=this.stops[this.gate]
  for(const [k,v] of this.rivals.entries()){
   v.tick(dt)
   const u=v.body,phase=this.i.clock*2.413+k*2.3
   u.y=y+.082*Math.sin(phase)
   u.pitch=.017+.083*clamp(u.speed/33)+.033*Math.sin(phase*1.636)
   u.roll=u.steering*u.speed*.00364+.032*Math.cos(phase*.846)
   this.markers[k].x=u.x;this.markers[k].z=u.z
  }
  this.surge=Math.max(0,this.surge-dt)
  const x=p.x-t.x,z=p.z-t.z,c=Math.cos(t.yaw),s=Math.sin(t.yaw)
  if(p.mode!=='boat'||Math.abs(s*x-c*z)>2.6)return
  const gap=Math.abs(c*x+s*z)
  if(gap>t.radius)return
  if(gap<=7){
   this.perfect++;this.surge=1.43;this.streak++
   this.best=Math.max(this.streak,this.best)
  }else this.streak=0
  const rank=this.rank
  if(this.next())return
  const db=this.db,record=!db.seaBest||this.elapsed<db.seaBest
  if(record)db.seaBest=this.elapsed
  const win=this.elapsed<=this.par
  if(win&&rank===1)db.seaWins++
  this.finish({win,record,text:'第 '+rank+' 名   ·   '+displayTime(this.elapsed),copy:'正中 '+this.perfect+' 门   ·   最长连中 '+this.best,
   pay:(win?1450+(rank===1?500:rank===2?200:0):240)+this.perfect*46})
 }
 status(){
  return {markers:this.markers,header:this.title,label:this.wait>0?'准备出发':this.surge>0?'正中   × '+this.streak:'浮标门 '+(this.gate+1)+' / 19',
   detail:'第 '+this.rank+' 名   ·   目标 '+displayTime(this.par)+'   ·   正中 '+this.perfect,meter:this.gate/19}
 }
}
const raft=(x:number,z:number,heading:number,label:string)=>{
 const s=stop([x,z,heading,-1.349],label,'','heli',rescueRadius);s.direct=true;return s
}
export const rescueSites:Stop[]=[raft(4517,-311,65,'救生筏 01'),raft(6678,-1280,-91,'救生筏 02'),{...stop(pad,'东海岸机坪','','heli',rescueRadius),direct:true}]
export class AirRescue extends Run{
 name='海上救援'
 start=stop([pad[0],pad[1],110,32],'东海岸机坪','','heli')
 stops=rescueSites
 rig=new Hoist(rescueSites)
 limit=rescueLimit
 act(op:string){
  if(op!=='use')return false
  if(!this.rig.lock(this.p)&&!this.rig.active)this.h.note(this.rig.instruction(this.p))
  return true
 }
 override release(){this.i.follow.winching=false;super.release()}
 override control(k:Input){
  this.i.follow.winching=this.rig.active&&!this.rig.home
  return this.rig.control(this.p,k)
 }
 tick(dt:number){
  const {rig,db,elapsed}=this
  if(elapsed>=this.limit){this.finish({win:false,pay:0,text:'错过交接时间',copy:'已接救 '+rig.saved+' 人'});return}
  const state=rig.update(this.p,dt)
  if(state==='saved'){
   this.next();this.h.note('安全登机   ·   '+rig.saved+' / 2')
  }
  if(state==='abort')this.h.note('悬停中断   ·   请重新对准')
  if(state==='delivered'){
   const record=!db.rescueBest||elapsed<db.rescueBest
   if(record)db.rescueBest=elapsed
   db.rescues+=rig.saved
   this.finish({win:true,pay:2300+Math.round((this.limit-elapsed)*4)+rig.precise*350,
    record,text:'两人平安到达',copy:'精准悬停 '+rig.precise+' 次   ·   '+displayTime(elapsed)})
  }
 }
 status(){
  const a=this.rig,p=this.p
  const d=dist(p,this.goal)
  return {header:this.title,label:a.instruction(p),prompt:a.canLock(p)?a.home?'确认降落':'悬停救援':undefined,
   detail:this.goal.title+'   '+metres(d)+'   ·   '+(a.active?'接救 '+a.saved+' / 2':'高度 '+Math.round(p.y)+' m'),
   meter:a.active?a.progress:1-this.elapsed/this.limit}
 }
}
