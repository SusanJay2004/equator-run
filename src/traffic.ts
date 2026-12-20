import {abs,at,clamp,cos,decay,dist,dist2,heading,hypot,lerp,max,min,mix,offset,P,Pose,RNG,sin,smooth,turn,wrap} from './math'
import {Block,Edge,green,height,Node,other,roadPose,World} from './world'
import {bikeModel,CarPose,Driver,modelRadius} from './vehicles'
import {bodyOffsets,coachModel} from './line'

export interface TrafficCar extends CarPose{
 wheel:number;braking:boolean;bend:number
 id:number;e:Edge;from:Node;next:Edge;s:number;speed:number;maxSpeed:number;stopped:number;flash:number;indicator:number;visible:boolean
}
export interface Pedestrian extends Pose{
 step:number;speed:number;skin:number;seed:number;block:Block;s:number;dir:number;panic:number
}
export interface Cop extends CarPose{speed:number;vx:number;vz:number;stuck:number;life:number;route:P[];timer:number}
export function direction(e:Edge,n:Node){return e.a===n?e.yaw:e.yaw+Math.PI}
function lane(e:Edge,from:Node,d:number){
 const t=clamp(d/e.length)
 return roadPose(e,t,e.a===from,e.kind?6.92:2.55)
}
export function carPosition(car:TrafficCar){
 const {e,s,from,next}=car,n=other(e,from),turnDist=min(13,e.length*.29,next.length*.29)
 const a=lane(e,from,s)
 if(s>e.length-turnDist&&e.kind!==2){
  const b=lane(e,from,e.length-turnDist),c=lane(next,n,turnDist)
  const t=clamp((s-e.length+turnDist)/(turnDist*2))
  const control=mix(lane(e,from,e.length),lane(next,n,0),.5)
  const p=mix(mix(b,control,t),mix(control,c,t),t)
  return {...p,yaw:b.yaw+wrap(c.yaw-b.yaw)*t,y:lerp(b.y,c.y,t)}
 }
 return a
}
function sidewalk(b:Block,d:number){
 const w=b.w+1.1,h=b.d+1.1
 let s=(d%(2*(w+h))+2*(w+h))%(2*(w+h))
 if(s<w)return {x:b.x-w*.5+s,z:b.z-h*.5,yaw:Math.PI*.5}
 if((s-=w)<h)return {x:b.x+w*.5,z:b.z-h*.5+s,yaw:Math.PI}
 if((s-=h)<w)return {x:b.x+w*.5-s,z:b.z+h*.5,yaw:-Math.PI*.5}
 return {x:b.x-w*.5,z:b.z+h*.5-(s-w),yaw:0}
}
export class Traffic{
 rng=new RNG(58409)
 vehicles:TrafficCar[]=[]
 people:Pedestrian[]=[]
 police:Cop[]=[]
 spawnDelay=0
 constructor(public world:World){
  for(let i=0;i<146;i++)this.add(i)
  for(const b of world.blocks){
   if(b.zone==='airport'||b.zone==='port')continue
   for(let i=0;i<(b.zone==='chinatown'||b.zone==='india'?16:8);i++){
    const s=this.rng.range(0,(b.w+b.d+2.2)*2),a=sidewalk(b,s)
    this.people.push({...a,y:.14,s,dir:this.rng.chance(.5)?1:-1,step:this.rng.range(0,6),speed:this.rng.range(.85,1.78),seed:this.rng.int(1e6),skin:this.rng.int(12),block:b,panic:0})
   }
  }
 }
 choose(e:Edge,n:Node){
  const paths=n.links.filter(v=>v!==e)
  const straight=paths.find(v=>abs(wrap(direction(e,other(e,n))-direction(v,n)))<.45)
  return (straight&&this.rng.chance(.56)?straight:this.rng.pick(paths))||e
 }
 private add(id:number){
  const r=this.rng,roads=this.world.road.edges
  let e=r.pick(roads)
  for(let i=0;i<24;i++){
   if(e.length>70&&e.kind!==1&&!this.vehicles.some(v=>v.e===e))break
   e=r.pick(roads)
  }
  const from=r.chance(.5)?e.a:e.b,s=e.length*r.range(.15,.8)
  const model=r.pick([0,1,1,2,2,2,3,4,5,5,7]),color=model===5?10:r.pick([0,1,2,3,3,3,4,5,6,6,7,8,9,10,11])
  this.vehicles.push({id,...lane(e,from,s),e,from,next:this.choose(e,other(e,from)),model,color,s,
    speed:r.range(8,16),maxSpeed:r.range(12,21),stopped:0,flash:0,indicator:0,visible:true,wheel:0,braking:false,bend:0})
 }
 update(dt:number,t:number,p:Driver,heat:number,impact:(v:number)=>void){
  const lanes=new Map<number,TrafficCar[]>()
  for(const a of this.vehicles){
   if(!a.visible)continue
   const key=a.from.id*512+other(a.e,a.from).id
   const peers=lanes.get(key)
   if(!peers)lanes.set(key,[a]);else peers.push(a)
  }
  for(const peers of lanes.values())for(const a of peers){
   const e=a.e,n=other(e,a.from),d=e.length-a.s
   const far=dist2(a,p)>350**2
   const bend=wrap(direction(a.next,n)-direction(e,a.from))
   let limit=e.kind===2?26:a.maxSpeed
   if(abs(bend)>.55&&d<27)limit=8.6
   if(d>14.4&&d<48&&!green(n,e,t))limit=min(limit,max(0,(d-17.7)*1.1))
   for(const b of peers)if(b!==a&&b.s>a.s&&b.s-a.s<28)limit=min(limit,max(0,(b.s-a.s-6.5)*1.1))
   if(!far&&p.mode!=='boat'&&p.y-a.y<3){
    const dx=p.x-a.x,dz=p.z-a.z,l=dx*sin(a.yaw)-dz*cos(a.yaw)
    if(l>1&&l<32&&abs(dx*cos(a.yaw)+dz*sin(a.yaw))<2.3)limit=min(limit,max(0,l-12))
   }
   a.stopped=max(0,a.stopped-dt);a.flash=max(0,a.flash-dt)
   if(a.stopped>0)limit=0
   a.braking=a.speed>limit+.58||limit<.71
   a.speed+=clamp(limit-a.speed,-dt*11,dt*4.5)
   a.indicator=d<27&&abs(bend)>.55?Math.sign(bend):0
   a.bend=decay(a.bend,abs(d)<12?clamp(bend,-1,1):0,6,dt)
   a.wheel=(a.wheel+a.speed*dt/(a.model===1||a.model===7?.427:a.model===3?.356:.369))%6.28318530718
   a.s+=a.speed*dt
   const tr=min(13,e.length*.29,a.next.length*.29)
   if(a.s>=e.length+(e.kind===2?0:tr)){
    a.from=n;a.e=a.next;a.s-=e.length;a.next=this.choose(a.e,other(a.e,n))
   }
   Object.assign(a,carPosition(a))
   if(!far&&p.mode==='car'&&dist2(a,p)<(p.bus?90:23)&&abs(a.y-p.y)<1.8){
    const v=resolveVehicle(p,a,a.speed)
    // A single collision can last many ticks. Reapplying the stop on every
    // tick used to permanently pin cross traffic against a car's bonnet.
    if(v>3.5&&a.flash<=0){
     const rear=cos(p.yaw-a.yaw)>.72&&(p.x-a.x)*sin(a.yaw)-(p.z-a.z)*cos(a.yaw)<0
     a.stopped=rear?0:.45
     a.speed=rear?min(a.maxSpeed*1.4,a.speed+v*.39):a.speed*.61
     if(v<=5)a.flash=1.6
    }
    if(v>5&&a.flash<=0){a.flash=2.6;impact(v)}
   }
  }
  for(const b of this.people){
   const close=dist2(b,p)<18**2
   if(close&&p.mode==='car'&&abs(p.y-b.y)<2&&p.kmh>22)b.panic=2
   b.panic=max(0,b.panic-dt)
   const v=b.speed*(b.panic?3.1:1)
   b.s+=dt*v*b.dir;b.step+=dt*v*(b.panic?2.4:3.65)
   const pos=sidewalk(b.block,b.s)
   const away=close&&b.panic?clamp(1-dist(p,b)/11)*2.8:0
   b.x=pos.x+cos(pos.yaw)*away;b.z=pos.z+sin(pos.yaw)*away
   b.yaw=pos.yaw+(b.dir===-1?Math.PI:0)
  }
  this.pursuit(dt,p,heat)
 }
 nearest(p:P,r:number){return this.vehicles.filter(a=>a.visible&&dist2(a,p)<r*r).sort((a,b)=>dist2(p,a)-dist2(p,b))[0]}
 private pursuit(dt:number,p:Driver,heat:number){
  if(!heat){this.police.length=0;this.spawnDelay=0;return}
  this.spawnDelay-=dt
  if(this.police.length<min(5,1+heat)&&this.spawnDelay<=0){
   const candidates=this.world.road.edges.filter(e=>dist(e.a,p)<210&&dist(e.a,p)>62&&e.length>32)
   const e=this.rng.pick(candidates)
   if(e){
    const car=roadPose(e,.1,true)
    this.police.push({...car,model:6,color:3,speed:13,vx:0,vz:0,stuck:0,life:0,route:[],timer:0})
   }
   this.spawnDelay=2.6
  }
  for(const c of this.police){
   c.life+=dt;c.timer-=dt
   const d=dist(p,c)
   if(c.timer<=0){c.route=this.world.road.route(c,p);c.timer=.42}
   let target:P=at(p.x+p.vx*.38,p.z+p.vz*.38)
   if(d>32||this.world.inside(mix(p,c,.5))){
    while(c.route.length>1&&dist2(c.route[0],c)<100)c.route.shift()
    if(c.route.length)target=c.route[0]
   }
   const yaw=heading(c,target),bend=abs(wrap(yaw-c.yaw))
   c.yaw=turn(c.yaw,yaw,bend>1.2?3:4.7,dt)
   c.speed=decay(c.speed,min(31+heat*5,max(6,abs(p.speed)+d*.45))*(1-.76*clamp(bend)),2.7,dt)
   c.vx=sin(c.yaw)*c.speed;c.vz=-cos(c.yaw)*c.speed
   const q=at(c.x+c.vx*dt,c.z+c.vz*dt)
   if(this.world.canStand(q,1)){
    c.x=q.x;c.z=q.z;c.y=this.world.ground(q);c.stuck=max(0,c.stuck-dt)
   }else c.stuck+=dt
   if(d<4.8&&p.mode==='car'&&abs(p.y-c.y)<2){
    resolveVehicle(p,c,c.speed*.55);c.speed*=.91
   }
  }
  this.police=this.police.filter(c=>dist2(c,p)<370**2&&c.stuck<3)
 }
}
export function resolveVehicle(p:Driver,a:CarPose,speed:number){
 const radius=p.radius+modelRadius(a.model)
 let deepest=0,nx=0,nz=0,axle=0
 for(const i of (a.model===coachModel?bodyOffsets:a.model===bikeModel?[-.603,.603]:[-1,1]))for(const j of (p.bus?bodyOffsets:p.mode==='foot'?[0]:p.bike?[-.603,.603]:[-1,1])){
  const dx=a.x+sin(a.yaw)*i-p.x-sin(p.yaw)*j,dz=a.z-cos(a.yaw)*i-p.z+cos(p.yaw)*j
  const d=hypot(dx,dz)||.001
  if(radius-d>deepest){deepest=radius-d;nx=dx/d;nz=dz/d;axle=j}
 }
 if(!deepest)return 0
 p.x-=nx*deepest;p.z-=nz*deepest
 const impulse=nx*(p.vx-sin(a.yaw)*speed)+nz*(p.vz+cos(a.yaw)*speed)
 if(impulse<=0)return 0
 p.vx-=nx*impulse*.77;p.vz-=nz*impulse*.77
 p.hit(impulse*.8,nx,nz,axle)
 return impulse
}
