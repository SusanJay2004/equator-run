import {clamp,dist,dist2} from '../../math'
import type {TrafficPose} from '../traffic'
import {displayTime} from './career'
import {calendar,circuit,raceStart} from './courses'
import {Capture,echoAt,ghostAt,parseEcho,sendEcho,type Echo} from './echo'
import {Entry,RoadLine} from './roadLine'
import {Run,type Ticket,type WorkHost} from './run'
import {motor} from './patrol'

export const signed=(v:number)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2)+' s'
export class Race extends Run{
 start
 name
 readonly line:RoadLine
 readonly stations:number[]
 entries:Entry[]=[]
 private trace=new Capture()
 private splits:number[]=[]
 private delta=''
 private highlight=0
 private best?:Echo
 private echo?:TrafficPose
 private unit(){return this.ticket.challenge?this.ticket.challenge.model:this.best?.model??this.p.model}
 constructor(h:WorkHost,ticket:Ticket){
  super(h,ticket)
  const id=ticket.id,c=calendar[id],track=circuit(h.i,id)
  if(!track)throw Error('此路线暂时无法连通')
  this.start=raceStart(id)
  this.name=c.name
  this.limit=ticket.challenge?.seconds??c.par
  this.line=track.line
  this.stations=track.stations
  this.stops=track.points
  this.wait=3
  this.best=parseEcho(this.db.reels[id])
 }
 get rank(){
  const progress=(this.stations[this.gate]??this.line.length)-Math.min(dist(this.goal||this.stops.at(-1)!,this.p),this.h.nav.left||Infinity)
  return 1+this.entries.filter(e=>e.done||e.at>progress).length
 }
 begin(){
  super.begin()
  const p=this.p
  const against=this.ticket.challenge
  if(against){
   // Same class and tune as the shared lap. The garage itself is untouched.
   p.model=against.model;p.color=against.color;p.finish=against.finish;p.power=against.power
   this.loan=true
  }else{
   this.entries=[
    new Entry(this.line,-1.743,.818,8210,2,0x16caea),
    new Entry(this.line,1.736,.749,8211,3,0xff991a)
   ]
   this.entries.forEach((e,j)=>{
    e.at=6+j*7.47;e.tick(.001)
    const b=e.body
    this.cars.push(b)
    this.markers.push({id:'grid-'+j,x:b.x,z:b.z,title:'对手',color:'#f78057'})
   })
   for(let j=this.i.traffic.cars.length-1;j>=0;j--)if(dist2(p,this.i.traffic.cars[j])<34**2)this.i.traffic.cars.splice(j,1)
  }
  this.trace.add(p,0)
 }
 private shadow(){
  const h=this.elapsed,id=this.ticket.id,l=this.ticket.challenge
  const period=l?.seconds??this.db.records[id]
  const q=l?echoAt(l,h):ghostAt(this.db.ghosts[id],period,h)
  if(!q||h>period||dist(q,this.p)<4.9){
   if(this.echo){this.cars.splice(this.cars.indexOf(this.echo),1);this.echo=undefined}
   return
  }
  if(!this.echo){
   const model=this.unit()
   this.echo=motor(q,model===9?0:model,8220,0x9d70ff)
   this.echo.echo=true
   this.cars.push(this.echo)
  }
  Object.assign(this.echo,q)
 }
 tick(dt:number){
  this.highlight=Math.max(0,this.highlight-dt)
  this.entries.forEach((e,j)=>{
   e.tick(dt)
   this.markers[j].x=e.body.x;this.markers[j].z=e.body.z
  })
  this.trace.add(this.p,this.elapsed)
  this.shadow()
  if(!this.close)return
  this.splits.push(this.elapsed)
  const target=this.ticket.challenge
  if(target||this.best){
   const delta=this.elapsed-(target||this.best)!.splits[this.gate]
   this.highlight=5;this.delta='分段 '+signed(delta)
  }
  const pos=this.rank
  if(this.next())return
  const id=this.ticket.id,record=this.db.records[id],par=calendar[id].par
  const win=this.elapsed<=this.limit,pb=!record||record>this.elapsed
  const frames=this.trace.finish(this.p,this.elapsed)
  const code=sendEcho({track:id,seconds:this.elapsed,splits:this.splits,name:this.db.callsign,
   model:this.p.model,color:this.p.color,finish:this.p.finish,power:this.p.power},frames)
  const verified=code&&parseEcho(code,()=>this.stops)?code:''
  if(pb){
   this.db.records[id]=this.elapsed
   this.db.ghosts[id]=frames
   this.db.reels[id]=verified
  }
  const bonus=target?win?350:0:pos===1?350:pos===2?150:0
  const pay=this.elapsed<=par?calendar[id].pay+bonus:target&&win?450:250
  this.finish({win,record:pb,text:displayTime(this.elapsed),pay,code:verified,
   copy:(target?target.name+'  '+signed(this.elapsed-target.seconds):'第 '+pos+' 名')+'   ·   目标 '+displayTime(this.limit)})
 }
 status(){
  const target=this.ticket.challenge
  const title=target?'追影 · '+target.name:this.name
  const label=this.wait>0?'准备起跑   '+this.time:this.goal?.title||'已冲线'
  const detail=this.highlight?this.delta:target?'挑战 '+displayTime(this.limit):'第 '+this.rank+' 名   /   3     ·     目标 '+displayTime(this.limit)
  return {markers:this.markers,header:title+'    '+displayTime(this.elapsed),label,detail,meter:clamp(this.elapsed/this.limit)}
 }
}
