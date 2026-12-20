import {abs,at,clamp,cos,decay,dist,dist2,heading,hypot,max,min,mix,P,Pose,RNG,sin,turn,wrap} from './math'
import {Block,Edge,Node,other,roadPose,World} from './world'
import {bikeModel,CarPose,Driver,modelRadius} from './vehicles'
import {bodyOffsets,coachModel} from './line'
import {Junctions,Path,updatePose,direction,driveKey,pathFor,place,turnAngle} from './junction'
export {carPosition,direction} from './junction'

export interface TrafficCar extends CarPose{
 lane:number;path:Path;key:number;exit:number;granted:boolean;wait:number;crossed:boolean;skew:number;dodge:number;yieldUntil:number
 wheel:number;braking:boolean;bend:number
 id:number;e:Edge;from:Node;next:Edge;s:number;speed:number;maxSpeed:number;stopped:number;flash:number;indicator:number;visible:boolean
}
export interface Pedestrian extends Pose{
 step:number;speed:number;skin:number;seed:number;block:Block;s:number;dir:number;panic:number
}
export interface Cop extends CarPose{speed:number;vx:number;vz:number;stuck:number;life:number;route:P[];timer:number}
function sidewalk(b:Block,d:number,p={x:0,z:0,yaw:0}){
 const w=b.w+1.1,h=b.d+1.1
 let s=(d%(2*(w+h))+2*(w+h))%(2*(w+h))
 if(s<w){p.x=b.x-w*.5+s;p.z=b.z-h*.5;p.yaw=Math.PI*.5}
 else if((s-=w)<h){p.x=b.x+w*.5;p.z=b.z-h*.5+s;p.yaw=Math.PI}
 else if((s-=h)<w){p.x=b.x+w*.5-s;p.z=b.z+h*.5;p.yaw=-Math.PI*.5}
 else{p.x=b.x-w*.5;p.z=b.z+h*.5-(s-w);p.yaw=0}
 return p
}
export class Traffic{
 private flow=new Junctions()
 whistle=-10
 rng=new RNG(58409)
 private response=new RNG(38851)
 vehicles:TrafficCar[]=[]
 people:Pedestrian[]=[]
 police:Cop[]=[]
 spawnDelay=0
 constructor(public world:World){
  for(let i=0;i<284;i++)this.add(i)
  for(const b of world.blocks){
   if(b.zone==='airport'||b.zone==='port')continue
   for(let i=0;i<(b.zone==='chinatown'||b.zone==='india'||b.zone==='gelam'?16:8);i++){
    const s=this.rng.range(0,(b.w+b.d+2.2)*2),a=sidewalk(b,s)
    this.people.push({x:a.x,z:a.z,yaw:a.yaw,y:.14,s,dir:this.rng.chance(.5)?1:-1,step:this.rng.range(0,6),speed:this.rng.range(.85,1.78),seed:this.rng.int(1e6),skin:this.rng.int(12),block:b,panic:0})
   }
  }
 }
 choose(e:Edge,n:Node,lane:number){
  let paths=n.links.filter(v=>v!==e)
  if(paths.length>1){
   const suitable=paths.filter(v=>lane?turnAngle(e,n,v)<.48:turnAngle(e,n,v)>-.48)
   if(suitable.length)paths=suitable
  }
  const straight=paths.find(v=>abs(wrap(direction(e,other(e,n))-direction(v,n)))<.45)
  return (straight&&this.rng.chance(.56)?straight:this.rng.pick(paths))||e
 }
 private add(id:number){
  const r=this.rng,roads=this.world.road.edges
  let e=r.pick(roads)
  for(let i=0;i<30;i++){
   if(e.length>120&&!e.kind&&!this.vehicles.some(v=>v.e===e))break
   e=r.pick(roads)
  }
  let from=r.chance(.5)?e.a:e.b,s=e.length*r.range(.21,.74)
  for(let i=0;i<70;i++){
   if(e.length>120&&!e.kind&&!this.vehicles.some(v=>v.e===e&&v.from===from&&v.lane===id%2&&abs(v.s-s)<36))break
   e=r.pick(roads);from=r.chance(.5)?e.a:e.b;s=e.length*r.range(.21,.74)
  }
  const model=r.pick([0,1,1,2,2,2,3,4,5,5,7]),color=model===5?10:r.pick([0,1,2,3,3,3,4,5,6,6,7,8,9,10,11])
  const lane=id%2,n=other(e,from),next=this.choose(e,n,lane)
  const q=place(e,from,s,lane)
  this.vehicles.push({id,x:q.x,y:q.y,z:q.z,yaw:q.yaw,e,from,next,model,color,s,
    lane,key:driveKey(from,e,lane),exit:driveKey(n,next,lane),path:pathFor(e,n,next,lane),wait:0,granted:false,crossed:false,dodge:0,skew:0,yieldUntil:-1,
    speed:r.range(8,16),maxSpeed:r.range(12,21),stopped:0,flash:0,indicator:0,visible:true,wheel:0,braking:false,bend:0})
 }
 update(dt:number,t:number,p:Driver,heat:number,impact:(v:number)=>void,parked:CarPose[]=[],parkBrake=false,fleet?:import('./bus').BusFleet){
  this.flow.prepare(this.vehicles,t,p,this.whistle>t,heat,parked,fleet?.buses)
  for(const a of this.vehicles)if(a.visible)a.crossed=this.flow.move(a,dt,p)
  for(const a of this.vehicles){
   if(!a.visible)continue
   if(a.crossed){
    a.from=a.path.n;a.e=a.next
    const n=other(a.e,a.from)
    a.next=this.choose(a.e,n,a.lane)
    a.key=a.exit;a.exit=driveKey(n,a.next,a.lane);a.path=pathFor(a.e,n,a.next,a.lane)
    a.granted=false
   }
   updatePose(a)
   if(!parkBrake&&p.mode==='car'&&dist2(a,p)<(p.bus?90:23)&&abs(a.y-p.y)<1.8){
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
   if(close&&p.mode==='car'&&abs(p.y-b.y)<2&&(p.kmh>29||this.whistle>t)){
    const dx=b.x-p.x,dz=b.z-p.z,forward=dx*sin(p.yaw)-dz*cos(p.yaw)
    if(forward>0&&abs(dx*cos(p.yaw)+dz*sin(p.yaw))<(this.whistle>t?8:3.5))b.panic=1.7
   }
   b.panic=max(0,b.panic-dt)
   const v=b.speed*(b.panic?3.1:1)
   b.s+=dt*v*b.dir;b.step+=dt*v*(b.panic?2.4:3.65)
   const away=close&&b.panic?clamp(1-dist(p,b)/11)*2.8:0
   sidewalk(b.block,b.s,b)
   if(away){b.x+=cos(b.yaw)*away;b.z+=sin(b.yaw)*away}
   if(b.dir===-1)b.yaw+=Math.PI
  }
  this.pursuit(dt,p,heat)
 }
 nearest(p:P,r:number){return this.vehicles.filter(a=>a.visible&&dist2(a,p)<r*r).sort((a,b)=>dist2(p,a)-dist2(p,b))[0]}
 private pursuit(dt:number,p:Driver,heat:number){
  if(!heat){this.police.length=0;this.spawnDelay=0;return}
  this.spawnDelay-=dt
  if(this.police.length<min(5,1+heat)&&this.spawnDelay<=0){
   const candidates:Pose[]=[]
   for(const e of this.world.road.edges){
    if(e.length<47||dist2(e.a,p)>347**2)continue
    const car=roadPose(e,clamp(24/e.length,.122,.415),true)
    const d=dist(p,car)
    if(d<128||d>258)continue
    const front=((car.x-p.x)*sin(p.yaw)-(car.z-p.z)*cos(p.yaw))/d
    // Bring a unit in from a side road. Avoid popping it into the
    // windscreen, or letting a freshly placed car instantly spot the player.
    if(front>.584&&!this.world.inside(mix(p,car,.48),1))continue
    if(!this.world.canStand(car,1.23)||this.police.some(v=>dist2(v,car)<28**2)||
     this.vehicles.some(v=>v.visible&&dist2(v,car)<8**2))continue
    candidates.push(car)
   }
   const car=this.response.pick(candidates)
   if(car){
    this.police.push({...car,model:6,color:3,speed:13,vx:0,vz:0,stuck:0,life:0,route:[],timer:0})
   }
   this.spawnDelay=car?2.6:.62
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
