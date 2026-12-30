import {clamp,dist,dist2,heading,lerp,offset,Pose,turn,wrap} from '../../math'
import {footprint,TrafficPose} from '../traffic'
import {Island} from '../island'
import type {Cause} from '../encounter'
import type {Marker} from '../guidance'
import {currentStreet} from '../access'

export function motor(p:Pose,model:number,id:number,color:number):TrafficPose{
 const [half,width]=footprint(model)
 return {x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:0,half,width,model,id,color,
  wheel:0,steering:0,pitch:0,roll:0,brake:0,indicate:0,lights:1,siren:model===6}
}
// Arc length on a restricted portion of the player's actual route. The
// dispatchers only receive new positions while a patrol can see the player.
// Stops following the trail after line of sight is lost, even on a flyover.
type Sample=Pose&{at:number}
type Unit={car:TrafficPose;at:number;offset:number;parked?:boolean}
export type ChaseEvent='escaped'|'caught'|undefined
export class Patrol{
 heat=0
 hide=0
 lock=0
 sight=0
 recharge=0
 private local=false
 private onFoot=false
 private interval=0
 officer=Infinity
 private lost=0
 private sampleAt=0
 private path:Sample[]=[]
 private units:Unit[]=[]
 private lastRevision=0
 private tick=0
 private extend=true
 private tail=0
 private lockedRoad=false
 private visible=false
 get cars(){return this.units.map(u=>u.car)}
 get trackers():Marker[]{return this.units.map(({car:c})=>({id:'pursuit'+c.id,title:'巡逻车',x:c.x,z:c.z,color:'#ff647d'}))}
 constructor(private i:Island,private strip?:(p:Pose)=>Pose|undefined){}
 clear(){
  if(this.local)this.i.street.standDown()
  this.local=this.onFoot=false;this.officer=Infinity;this.interval=0
  this.heat=this.hide=this.sight=this.lock=this.tick=this.tail=this.sampleAt=0
  this.units.length=this.path.length=0
  this.recharge=this.lost=0
  this.extend=true;this.lockedRoad=this.visible=false
 }
 get roadLimit(){return this.heat}
 get footLimit(){return this.heat?1+this.heat:0}
 get goal(){return 6.7+this.heat*1.25}
 get losing(){return !this.sight||this.i.p.kmh>187}
 private push(p:Pose){
  const prev=this.path.at(-1)
  if(prev){
   const d=dist(prev,p)
   if(d<.919)return
   this.tail+=d
  }
  this.path.push({x:p.x,y:p.y,z:p.z,yaw:p.yaw,at:this.tail})
 }
 private seed(){
  const {p,access}=this.i
  this.units.length=this.path.length=0
  this.tail=0;this.lastRevision=this.i.revision
  // A bend behind the player can put points on a different carriageway.
  // Reject a jump between lanes instead of projecting through a wall.
  const seeds:Pose[]=[]
  this.onFoot=this.local&&p.mode==='foot'
  const anchor=this.onFoot?access.lane(p,{model:6,radius:91})??p:p
  let near:Pose=anchor
  for(let d=5;d<148;d+=5){
   const point=offset(near,near.yaw,-5)
   const q=this.strip?.({...point,y:near.y,yaw:near.yaw})??access.lane(point,{heading:near.yaw,model:6,radius:28,freeway:true,tunnel:near.y<this.i.atlas.height.y(near.x,near.z)-.97})
   if(!q||dist(near,q)>10.7||dist(near,q)<2.91||Math.abs(wrap(q.yaw-near.yaw))>.88||Math.abs(q.y-near.y)>2.99)break
   seeds.push(q);near=q
  }
  for(let j=seeds.length-1;j>=0;j--)this.push(seeds[j])
  this.push(anchor)
  this.extend=true;this.sampleAt=this.tail-49+Math.min(10,this.heat*2.4)
 }
 alert(n:number,cause:Cause){
  this.local=true
  const next=this.heat+(this.interval<=0?1:0)
  this.start(Math.max(n,next))
  if(this.interval<=0)this.interval=cause==='fire'?.963:.56
  this.lost=0
  this.tick=0
  this.hide=0
 }
 start(n:number){
  if(n>this.heat)this.heat=clamp(Math.floor(n),1,5)
  if(!this.heat)return
  this.hide=0;this.sight=3
  if(!this.path.length)this.seed()
  this.reinforce()
  this.roadside()
 }
 private roadside(){
  // No useful trail at the mouth of a junction or on a plaza. Dispatch a
  // stopped unit on a nearby road, never an interpolated shortcut over kerbs.
  if(this.units.length>=this.roadLimit||!this.local||!this.path.length)return
  if(this.units.length&&!this.onFoot&&!this.units[0].parked)return
  const i=this.i,p=i.p,anchor=this.path.at(-1)!
  const occupied=[...i.trafficNow,...this.cars]
  for(const n of [-26,24,-36,35,-48,46,-56,57]){
   const q=i.access.lane(offset(anchor,anchor.yaw,n),{model:6,radius:24,traffic:occupied})
   if(!q||dist(p,q)<17||dist(p,q)>77||Math.abs(q.y-p.y)>4.5)continue
   this.units.push({car:motor(q,6,9110+this.units.length,0xf6ffff),at:0,offset:0,parked:true})
   occupied.push(this.units.at(-1)!.car)
   if(this.units.length>=this.roadLimit)return
  }
 }
 pulse(){
  if(!this.heat||this.recharge>0)return false
  this.recharge=18;this.lost=4.62;this.sight=0;this.visible=this.extend=false
  return true
 }
 signal(){
  if(!this.heat)return
  this.seed();this.sight=3;this.hide=0;this.lost=0;this.reinforce()
 }
 private reinforce(){
  if(this.units[0]?.parked||this.units.length>=this.roadLimit||!this.extend||!this.path.length)return
  // If the road starts at a junction, wait for enough trail on this side.
  const s=this.units.at(-1)
  const at=Math.min(s?s.at-24:this.tail-31,Math.max(this.sampleAt,this.path[0].at))
  if(at<this.path[0].at||this.tail-at<29||s&&s.at-at<20)return
  const q=this.point(at)
  if(!this.i.access.clear(q,6,this.i.trafficNow)){
   this.sampleAt-=5
   if(this.sampleAt<this.path[0].at)this.sampleAt=this.tail-56
   return
  }
  const id=this.units.length,c=motor(q,6,9110+id,0xf6ffff)
  c.speed=clamp(Math.abs(this.i.p.speed)*.92+2,7,37)
  this.units.push({car:c,at,offset:(id===0?.18:id%2?-.63:.91)})
  this.sampleAt=at-26
 }
 private point(at:number):Pose{
  const rows=this.path
  let a=0,b=rows.length-1
  if(b===0||at<=rows[0].at)return rows[0]
  if(at>=this.tail)return rows[b]
  while(a+1<b){
   const c=(a+b)>>1
   if(rows[c].at<=at)a=c
   else b=c
  }
  const l=rows[a],r=rows[b],t=clamp((at-l.at)/(r.at-l.at))
  return {x:lerp(l.x,r.x,t),y:lerp(l.y,r.y,t),z:lerp(l.z,r.z,t),yaw:l.yaw+wrap(r.yaw-l.yaw)*t}
 }
 private track(u:Unit,dt:number,rank:number,bound:number){
  const c=u.car,gap=bound-u.at
  if(c.damage?.wounded){c.speed=Math.max(0,c.speed-dt*8);c.brake=1;u.at+=Math.max(0,Math.min(gap,dt*c.speed));Object.assign(c,this.point(u.at));return}
  const lead=this.point(Math.min(this.tail,u.at+7+c.speed*.55))
  const angle=Math.abs(wrap(lead.yaw-c.yaw))
  const speed=Math.max(0,Math.min(
   32+this.heat*3.15+rank*2,
   51/(1+angle*1.932),
   Math.abs(this.i.p.speed)+Math.max(0,gap)*.248+1.2,
   Math.sqrt(Math.max(0,gap)*37)+Math.abs(this.i.p.speed)*.68))
  c.brake=Number(speed<c.speed-1.91||gap<.84)
  c.speed=clamp(speed,c.speed-17*dt,c.speed+10*dt)
  const delta=clamp(Math.min(c.speed*dt,gap),0,3)
  c.wheel+=delta/.321
  u.at+=delta
  const a=this.point(u.at-1.85),b=this.point(u.at+1.85)
  const dest=this.point(u.at)
  const yaw=dist2(a,b)>.15?heading(a,b):dest.yaw
  c.steering=clamp(wrap(lead.yaw-yaw)*1.13,-.88,.88)
  c.roll=c.steering*c.speed*.0041
  c.pitch=turn(c.pitch,Math.atan2(b.y-a.y,Math.max(2.4,dist(a,b))),14,dt)
  c.yaw=turn(c.yaw,yaw,24,dt)
  const lane=offset(dest,yaw,0,u.offset)
  const block=this.i.mesh.bump(lane.x,dest.y,lane.z,1.04,.31,1.48,false).push
  c.x=block?dest.x:lane.x;c.z=block?dest.z:lane.z;c.y=dest.y+.008
  if(delta<dt*.121)c.speed=Math.min(c.speed,Math.max(0,this.i.p.speed))
 }
 private test(){
  const {p,mesh}=this.i
  const b={x:p.x,y:p.y+1.24,z:p.z}
  this.visible=this.units.some(({car:c})=>{
   if(c.damage?.wounded)return false
   const d=dist(c,p)
   if(d>96+this.heat*7||p.flying&&p.y>c.y+18)return false
   if(Math.abs(p.y-c.y)>4+d*.11)return false
   const a={x:c.x,y:c.y+1.34,z:c.z}
   return (!this.local&&d<8)||mesh.trace(a,b)>Math.hypot(d,b.y-a.y)-.32
  })
 }
 update(dt:number,required=false):ChaseEvent{
  if(!this.heat)return
  const {p}=this.i
  this.interval=Math.max(0,this.interval-dt)
  if(this.lastRevision!==this.i.revision||this.onFoot&&p.mode==='car'){
   this.seed();this.visible=true;this.sight=2.3
  }
  this.recharge=Math.max(0,this.recharge-dt);this.lost=Math.max(0,this.lost-dt)
  this.tick-=dt
  if(this.tick<=0){
   this.tick=.178
   this.reinforce()
   if(this.lost>0)this.visible=false
   else this.test()
   if(this.local){
    this.officer=this.i.street.pursue(this.heat,this.cars,this.lost<=0,this.footLimit)
    if(isFinite(this.officer))this.visible=true
   }
   this.lockedRoad=p.mode==='car'&&!p.air&&(!!this.strip?.(p)||!currentStreet(this.i.r,p).offroad)
   if(this.visible&&this.lockedRoad&&dist(this.path.at(-1)!,p)<8)this.extend=true
  }
  this.sight=this.visible?1.72:Math.max(0,this.sight-dt)
  if(!this.sight)this.extend=false
  if(this.extend&&this.lockedRoad&&!p.air&&p.mode==='car')this.push(p)
  let tail=this.tail-4.9,near=false
  for(let j=0;j<this.units.length;j++){
   const u=this.units[j]
   if(!u.parked)this.track(u,dt,j,tail)
   if(!u.car.damage?.wounded&&(!this.local||this.visible&&p.mode!=='foot')&&dist2(u.car,p)<9.9**2&&Math.abs(p.y-u.car.y)<2.92&&p.kmh<21)near=true
   tail=u.at-6.4
  }
  while(this.path.length>72&&this.path[1].at<tail-18)this.path.shift()
  if(this.local&&p.mode==='foot'&&this.officer<1.96&&p.kmh<21)near=true
  this.lock=clamp(this.lock+(near?1:-1.65)*dt,0,4.5)
  this.hide=required?0:clamp(this.hide+(this.losing?1:-.75)*dt,0,20)
  if(this.lock>=4.3){this.clear();return 'caught'}
  if(this.hide>=this.goal){this.clear();return 'escaped'}
 }
}
