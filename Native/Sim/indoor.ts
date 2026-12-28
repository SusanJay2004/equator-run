import {clamp,decay,dist2,wrap,heading,type P} from '../../src/math'
import type {Input} from '../../src/motion'
import {roomLabel,type Entrance} from '../../src/sg/doorways'
import type {Walker} from '../../src/sg/parade'
import {arrangeTables} from './conversation'
import {floorPlan,moveWithin,roomCamera} from '../../src/sg/street/plan'
import {RoomWalk} from '../../src/sg/street/roomWalk'
import {shopModel} from '../../src/sg/street/shopModel'
import {seating} from '../../src/sg/street/seating'
import {reply} from './sightline'
import {replies} from '../../src/sg/street/greetings'
import {clearLanding} from '../../src/sg/street/landing'
import {overlapVehicles} from '../../src/sg/traffic'
import {encodeParcel} from '../Forge/parcel'
import type {Driver,ControlFrame} from './driver'
import {printKey} from './printKey'
import {roomDetails} from './roomDetails'

export class Shop{
 readonly position={x:0,z:-3.087}
 readonly angle:number
 readonly plan:ReturnType<typeof floorPlan>
 readonly patrons:Walker[]=[]
 readonly walk=new RoomWalk()
 readonly desc
 private payload?:Buffer
 private readonly loaded:Buffer
 private x=0;private z=0
 private arm=2.836;private reach=2.836
 private auto=false;private elapsed=0
 private wave=0;private conversations=0
 yaw=0
 pitch=-.161
 constructor(readonly door:Entrance,public first:boolean,prints:Record<string,number>,readonly upper=false,arrive=false){
  this.angle=wrap(door.yaw+Math.PI)
  const plan=this.plan=floorPlan(door,upper?'apartment':undefined)
  if(arrive&&plan.lift){
   Object.assign(this.position,plan.lift)
   this.yaw=-Math.PI
  }
  const kit=shopModel(plan)
  roomDetails(kit)
  const {place,width,height,depth}=plan
  const menu=prints[printKey(door,place)]||0
  const key=door.id+'/'+place
  const local=([x,y,z]:number[])=>[-z*100,x*100,y*100]
  this.desc={
   key,menu,title:door.title,kind:place,label:roomLabel[place],floor:place==='apartment'?door.floor:1,
   pos:[-door.z*100,door.x*100,(door.y+plan.upper)*100,this.angle],size:[depth*100,width*100,height*100],
   tint:kit.light,pips:kit.pips.map(local),glow:kit.glow.slice(0,12).map(q=>[...local(q),q[3]]),
   suite:upper,arcade:door.kind==='terrace'||!!door.classic
  }
  this.loaded=this.payload=encodeParcel({key,bulbs:[],walls:[],surfaces:[kit,kit.glass].map((m,j)=>({
   batch:m.pack(),material:j?73:75,layer:0,order:0,range:0,custom:false
  }))})
  if(plan.host){
   this.patrons.push({...this.place(plan.host),yaw:door.yaw,seed:door.seed,role:'clerk',phase:0,speed:0,look:0})
  }
  for(const seat of seating(plan)){
   this.patrons.push({...this.place(seat),yaw:wrap(this.angle-seat.yaw),seed:door.seed+849+113*seat.slot,seat:seat.height,
    phase:seat.phase,phone:seat.job==='reader',look:0,speed:0})
  }
  arrangeTables(this.patrons)
 }
 get action(){
  const {host,lift}=this.plan,p=this.position
  if(lift&&dist2(lift,p)<1.88**2)return 'lift'
  if(host&&dist2(host,p)<2.89**2)return 'greet'
  if(p.z> -1.823&&Math.abs(p.x)<1.357)return this.upper?'down':'exit'
  return ''
 }
 describe(){return {...this.desc,action:this.action,length:this.payload?.length||0,inside:this.first||this.auto}}
 restore(){this.payload=this.loaded}
 take(){const data=this.payload;this.payload=undefined;return data}
 place(p:P,y=0){
  const s=Math.sin(this.angle),c=Math.cos(this.angle),d=this.door
  return {x:d.x+c*p.x-s*p.z,z:d.z+c*p.z+s*p.x,y:d.y+this.plan.upper+y}
 }
 contains(p:{x:number,y:number,z:number}){
  const s=Math.sin(this.angle),c=Math.cos(this.angle),d=this.door
  const x=p.x-d.x,z=p.z-d.z,t=z*c-x*s,h=p.y-d.y-this.plan.upper
  return t<.145&&t> -this.plan.depth&&Math.abs(x*c+z*s)<this.plan.width*.5&&h>-.65&&h<this.plan.height
 }
 key(g:Driver,k:string){
  if(k==='Escape'||k==='Backspace'){this.close(g);return}
  if(k==='V'){this.first=!(this.first||this.auto);this.auto=false;g.warp++;return}
  if(k!=='E'&&k!=='Enter')return
  const a=this.action
  if(a==='exit'){this.close(g);return}
  if(a==='lift'||a==='down'){
   g.room=new Shop(this.door,this.first,g.prints,a==='lift',true)
   g.warp++
   g.notify(a==='lift'?this.door.title+'    '+this.door.floor+' 层':'大堂')
   return
  }
  if(a==='greet'){
   const lines=replies[this.plan.place]
   g.notify(lines[(this.door.seed+this.conversations++)%lines.length],3.186)
   this.wave=1.195
   g.i.street.react(this.patrons[0],'hello',this.place(this.position),2.43)
  }else g.notify(this.plan.host?'靠近柜台可以问好，回街上请走正门。':'回到门口，或按 Esc 返回街上。')
 }
 look(f:ControlFrame){
  this.yaw=wrap(this.yaw+f.dx)
  this.pitch=clamp(this.pitch-f.dy,-1.121,1.15)
  if(f.scroll)this.arm=clamp(this.arm*Math.exp(f.scroll*.00096),1.04,3.829)
 }
 tick(g:Driver,k:Input,dt:number){
  this.elapsed+=dt
  this.wave=Math.max(0,this.wave-dt)
  const y=this.yaw,s=Math.sin(y),c=Math.cos(y)
  const speed=(k.stroll?1.57:k.boost?5.72:3.22)/Math.max(1,Math.hypot(k.gas,k.steer))
  const moving=k.gas||k.steer
  this.x=decay(this.x,speed*(s*k.gas+c*k.steer),moving?18.24:24.6,dt)
  this.z=decay(this.z,speed*(s*k.steer-c*k.gas),moving?18.24:24.6,dt)
  const p=this.position,px=p.x,pz=p.z
  moveWithin(this.plan,p,this.x*dt,this.z*dt)
  this.walk.tick(p,p.x-px,p.z-pz,y,dt)
  if(this.plan.host){
   const q=this.patrons[0],a=wrap(heading(q,this.place(p))-q.yaw)
   q.look=decay(q.look,Math.abs(a)<1.283?-.627*a:0,6,dt)
  }
  if(p.z>-.413&&Math.abs(p.x)<.82&&this.z>.57&&this.elapsed>.456)this.key(g,'E')
 }
 sample(g:Driver,dt:number,fraction:number){
  const {i,camera}=g
  const {plan,yaw,pitch}=this
  const p=this.walk.sample(this.position,yaw,i.active,i.clock,fraction)
  const cam=roomCamera(plan,p,yaw,pitch,this.arm,1.493)
  const eyes=cam.reach<(this.auto?.881:.669)
  if(this.auto!==eyes){this.auto=eyes;g.warp++}
  this.reach=Math.min(cam.reach,decay(this.reach,cam.reach,8.27,dt))
  const first=this.first||this.auto
  const q=first?{x:p.x,y:1.612+.009*Math.cos(p.step),z:p.z}:roomCamera(plan,p,yaw,pitch,this.reach,1.493)
  const eye=this.place(q,q.y),a=wrap(this.angle+yaw)
  camera.fov=first?74:camera.aspect<1?81:67
  camera.position.set(eye.x,eye.y,eye.z)
  camera.rotation.set(pitch,-a,0,'YXZ')
  g.lens.set([-eye.z*100,eye.x*100,eye.y*100,a,pitch,0,camera.fov])
  const b=this.place(p),performer=g.resolve()
  performer.stand()
  performer.actor.group.position.set(b.x,b.y,b.z)
  performer.actor.group.rotation.set(0,-a,0,'YXZ')
  g.place.set([-b.z*100,b.x*100,b.y*100,0,0,Math.sin(.5*a),Math.cos(.5*a),performer.actor.scale])
  g.rig.set(performer.sample({
   street:true,clock:p.clock,phase:p.step,speed:p.stride,feet:p.feet,
   talk:this.wave?reply(1.195-this.wave,i.active):0,
   axisX:p.axisX,axisF:p.axisF,greeting:this.wave?(1.2-this.wave)*2:0,pitch
  }))
  return first
 }
 close(g:Driver){
  const i=g.i,{p,follow}=i
  if(i.street.landingSpace().some(b=>overlapVehicles(p.body(),b,.061))){
   const landing=clearLanding(i,this.door)
   if(landing)p.place(landing)
  }
  let facing=this.door.yaw,score=0
  for(const side of [0,.41,-.41,.78,-.78,1.093,-1.093,1.337,-1.337]){
   const yaw=wrap(this.door.yaw+side),arm=follow.shoulder(p,p,yaw)
   const value=Math.min(2.662,arm)-Math.abs(side)*.486
   if(value>score){facing=yaw;score=value}
   if(arm>2.56)break
  }
  p.yaw=facing;p.vx=p.vz=p.speed=0
  follow.set(p.yaw)
  i.sync(false)
  g.planted.reset();g.jump.reset();g.warp++
  g.room=undefined
  g.notify('')
 }
}
