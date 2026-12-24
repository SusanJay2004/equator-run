import {StuntJudge,layout,meetTime,targetScore,trickText} from '../../stuntJudge'
import type {Ramp} from '../traveller'
import {stop} from './courses'
import {RoadLine} from './roadLine'
import {Run,type Ticket,type WorkHost} from './run'

const junctions=[
 stop([4144.58,-1080.65,92,.33],'飞跃东岸'),
 stop([5731.85,-1486.47,70,.14],'东海岸公园大道'),
 stop([7113.17,-1891.97,74,.14],'马林百列'),
 stop([8505.73,-2345.12,63,.18],'勿洛')
]
// Preserve the original 33 skill gates, including three paired ramp checks.
const chain=[39,121,238,322,398,556,681,826,948,1087,1196,1320,1455,1580,1701,1823,1977,2118,2194,2415,2531,2657,2784,2903,3045,3156,3264,3416,3565,3871,3947,4111,4328]
class Parkway extends StuntJudge{
 length=chain[chain.length-1]
 gates
 ramps:Ramp[]
 constructor(readonly road:RoadLine){
  super(road.points[0])
  this.gates=layout.map(([,type,side],j)=>{
   const s=chain[j]
   return {...this.pose(s,(side||0)*.764),s,type,r:type==='finish'?9.82:type==='apex'?5.6:type==='launch'?3.184:7.24}
  })
  this.ramps=this.gates.filter(g=>g.type==='launch').map(a=>({...this.pose(a.s+14),rise:3.021,width:2.762,half:7.04}))
 }
 pose(s:number,side=0){return this.road.sample(s,undefined,side)}
}
export class Flyover extends Run{
 name='飞跃东岸'
 start={...junctions[0],model:9}
 limit=meetTime
 wait=2
 round:Parkway
 constructor(h:WorkHost,t:Ticket){
  super(h,t)
  const line=RoadLine.join(this.i,junctions)
  if(!line||Math.abs(line.length-4569)>84)throw Error('东海岸赛段尚未就绪')
  this.round=new Parkway(line)
  this.stops=this.round.gates.map(g=>stop([g.x,g.z,g.yaw*180/Math.PI,g.y],trickText[g.type],'','car',g.r))
 }
 override begin(){
  super.begin()
  this.i.ramps.push(...this.round.ramps)
 }
 override release(){
  super.release()
  this.i.ramps.length=0
 }
 act(op:string){
  if(op!=='recall')return false
  const b=this.round,t=b.reset()
  const ok=this.i.visit({point:t,y:t.y,yaw:t.yaw,mode:'car',model:9})
  this.h.note(ok?'已返回下一道门前':'请从活动菜单重试')
  return true
 }
 tick(dt:number){
  const b=this.round,action=b.update(this.p,this.elapsed,dt)
  this.score=b.score
  if(action==='end'){
   const ok=b.win,a=this.db,unlocked=ok&&!a.unlocked.includes(9)
   const record=ok&&b.score>a.bikeBest
   if(ok){
    a.bikeBest=Math.max(b.score,a.bikeBest)
    a.airTricks=Math.max(b.stunts,a.airTricks)
    if(unlocked){a.unlocked.push(9);a.model=9}
   }
   this.finish({record,win:ok,text:'等级 '+b.grade+'   ·   '+b.score+' 分',copy:b.result+(unlocked?'   ·   纸鸢 900R 已入库':''),pay:b.cash})
  }else if(action)this.next()
 }
 status(){
  const b=this.round
  return {header:this.title,label:b.effect>0?b.note+'   +'+b.bonus+'   × '+b.chain:b.line,
   detail:this.score+' / '+targetScore+'   ·   '+(b.effect>0?b.line:'连中 '+b.chain+' 门'),meter:this.score/targetScore}
 }
}
