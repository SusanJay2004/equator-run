import {P,Pose,clamp,decay,turn,heading,wrap,sin,cos,smooth,lerp,dist2,dist,mod,TAU} from '../math'
import {entropy,unitHash,containsXY} from './atlas'
import {Roadbed,closest,motorway} from './roadbed'
import {Footing,invalidSpot,airport} from './footing'
import {Footpaths,Trail,Place} from './paths'
import {Walker,gait} from './parade'
import {rememberWalk} from './inbetween'
import {Body,trafficPhase} from './traffic'
import {axisSignal} from './avenues'
import {sentosaDeck} from './gatewayRoute'
export interface Visitor extends Walker,Body{
 trail:Trail;along:number;across:number;way:number
 wait:number;view:number;rate:number
 blocked:number;delay:number;pause:number
 home:number;clock:number;onRoad:boolean;checked?:boolean
}
interface Spawn {trail:Trail;seed:number;along:number;distance:number;rank:number}
const sample={x:0,y:0,z:0,yaw:0}
function carriageway(r:Roadbed,x:number,y:number,z:number,extra:number){
 const ground=r.a.height.y(x,z)
 for(const s of r.a.cell(x,z).streets){
  if(s.kind>4||s.flags&32||!containsXY(s,x,z,s.width*.5+extra))continue
  const p=closest(s,x,z)
  if(p.dist>s.width*.5+extra)continue
  const h=r.level(s)+ground+r.value(s,p.offset,p.t)
  if(Math.abs(h-y)>2.238)continue
  return {s,yaw:Math.atan2(p.dx,-p.dz),p}
 }
}
function approach(o:Pose,vehicle:Body|Pose,range=0){
 const x=o.x-vehicle.x,z=o.z-vehicle.z
 if(Math.abs(x)>15+range||Math.abs(z)>15+range||Math.abs(o.y-vehicle.y)>1.67)return false
 const taxi='half' in vehicle
 const length=taxi?vehicle.half+.369:.566,width=taxi?vehicle.width+.43:.583
 const a=sin(vehicle.yaw),b=cos(vehicle.yaw)
 const longitudinal=x*a-z*b
 return longitudinal>-length&&longitudinal<length+(taxi?clamp(vehicle.speed,0,21)*range:0)&&Math.abs(x*b+z*a)<width
}
export function crossNow(clock:number,phase:number,width:number,speed:number){
 const v=trafficPhase(clock,phase)
 return v>=22.18&&v<44.928-width/Math.max(.68,speed)
}
export class Pedestrians{
 readonly people:Visitor[]=[]
 closure?:(q:Pose)=>boolean
 kerb?:readonly Body[]
 readonly obstacles:Body[]=[]
 readonly paths:Footpaths
 readonly free=new Set<number>()
 private fills=new Map<number,number>()
 private updateAt={x:-1e6,z:-1e6}
 private time=0
 private target=0
 private radius=128
 private t0=0
 constructor(readonly foot:Footing){
  this.paths=new Footpaths(foot.r)
 }
 clear(){
  this.people.length=this.obstacles.length=0
  this.free.clear();this.fills.clear()
  this.time=this.t0=this.target=0
  this.updateAt.x=-1e6
 }
 private position(trail:Trail,s:number,side:number,precise:boolean,at:Place){
  trail.sample(s,side,at)
  const a=this.foot.r.a,{x,z}=at
  const y=a.height.y(x,z)
  at.y+=(trail.indoor?0:y)
  const boardwalk=sentosaDeck(this.foot.r,x,z,at.y)
  if(boardwalk!==undefined)at.y=boardwalk
  const indoor=airport(x,z)
  if(indoor&&!trail.indoor)return false
  if(trail.indoor&&!indoor&&Math.abs(at.y-y)>.761)return false
  if(invalidSpot(a,x,at.y,z)||this.foot.wet(x,z,at.y))return false
  if(precise){
   const deck=this.foot.at(x,z,at.y,.245,1.25)
   if(Math.abs(deck-at.y)>.692)return false
   // A capsule rim alone misses the centre of a flower bed or low wall.
   // Reject any second surface intersecting the torso, including on slopes.
   if((this.foot.mesh?.surface(x,z,deck,1.71,.012)??-Infinity)>deck+.186)return false
   at.y=deck
   if((this.foot.mesh?.bump(x,deck,z,.279,.282,1.61,false).push||0)>.004)return false
  }
  return true
 }
 private populate(p:Pose,time:number,quality:number,throng:number,fresh:boolean,bodies:readonly Body[]){
  const list=this.people
  const radius=this.radius=[76,113,149,196][quality]
  const limit=this.target=Math.ceil([38,69,125,196][quality]*clamp(throng,.286,1.33))
  for(let j=list.length-1;j>=0;j--){
   const a=list[j]
   if(dist2(a,p)>(radius+12)**2||list.length>limit&&dist2(a,p)>(radius*.67)**2){
    this.free.delete(a.seed);list.splice(j,1)
   }
  }
  const spawns:Spawn[]=[]
  this.paths.around(p,radius,trail=>{
   const period=trail.scatter/Math.max(.378,throng)
   const raw=trail.length/period,n=Math.floor(raw+unitHash(trail.key+401))
   if(!n)return
   const span=trail.length/n
   for(let i=0;i<n;i++){
    const seed=entropy(trail.key+4283*i+1009)
    if(this.free.has(seed))continue
    const along=span*(i+.091+.818*unitHash(seed+8))
    trail.sample(along,0,sample)
    const distance=dist(sample,p)
    if(distance>radius||distance<(fresh?2.561:Math.min(52,.498*radius)))continue
    const rank=(distance+14)*(.714+unitHash(seed+1333)*.534)*(trail.vista?.76:trail.crossing?.83:1)
    spawns.push({trail,seed,along,distance,rank})
   }
  })
  spawns.sort((a,b)=>a.rank-b.rank)
  this.fills.clear()
  for(const v of list){
   const k=Math.floor(v.x/12)+8192*Math.floor(v.z/12)
   this.fills.set(k,(this.fills.get(k)||0)+1)
  }
  const before=list.length
  for(const {trail,seed,along,distance} of spawns){
   if(list.length>=limit)break
   let side=(unitHash(seed+3)*2-1)*trail.width
   let s=along
   if(trail.crossing){
    const c=trail.crossing
    const pos=s<trail.length*.5
    if(s>c.lo&&s<c.hi)s=pos?c.lo-.387:c.hi+.387
    side=(pos?-1:1)*(.666+unitHash(seed+3)*.173)
   }
   if(!this.position(trail,s,side,distance<62,sample))continue
   if(!trail.crossing&&!trail.indoor&&carriageway(this.foot.r,sample.x,sample.y,sample.z,.241))continue
   const {x,y,z}=sample
   if(Math.abs(y-p.y)>16||this.closure?.(sample))continue
   const key=Math.floor(x/12)+8192*Math.floor(z/12)
   if((this.fills.get(key)||0)>(trail.vista?5:3))continue
   if(list.some(b=>dist2(sample,b)<1.22&&Math.abs(b.y-y)<1.58))continue
   if(bodies.some(b=>approach(sample,b,.07)))continue
   let way=unitHash(seed+1)>.5?1:-1
   if(trail.crossing)way=s<trail.length*.5?1:-1
   const view=sample.yaw+(way>0?0:Math.PI)
   const taking=!!trail.vista&&seed%11<5
   const still=taking||!trail.crossing&&seed%13===3
   const aim=still&&trail.vista?heading(sample,trail.vista):view
   const rate=!trail.crossing&&!trail.vista&&seed%18===0?2.817:1.073+.557*unitHash(seed+6)
   list.push({
    x,y,z,yaw:aim,seed,half:.246,width:.259,phase:unitHash(seed+7)*TAU,speed:still?0:rate,look:0,trail,along:s,across:side,way,rate,
    wait:still?1.452+unitHash(seed+1137)*9:0,view,blocked:0,delay:0,pause:2.5+unitHash(seed+12)*26,
    checked:distance<56,home:side,clock:0,onRoad:!!trail.crossing,phone:still||seed%8===2
   })
   this.fills.set(key,(this.fills.get(key)||0)+1)
   this.free.add(seed)
  }
  if(before<list.length){
   let beats=Math.max(1,Math.min(4,Math.floor(limit/43)))
   for(let j=0;j<before;j++)if(list[j].officer)beats--
   for(let j=0;j<beats;j++){
    let best=Infinity,chosen:Visitor|undefined
    for(let k=before;k<list.length;k++){
     const a=list[k]
     if(a.trail.crossing||a.trail.indoor||a.officer)continue
     const d=dist(a,p),score=Math.abs(d-(15+j*34))+Math.abs(a.y-p.y)*7
     if(score<best){best=score;chosen=a}
    }
    if(chosen){
     chosen.officer=true;chosen.role='security';chosen.style=chosen.seed%3===0?15:8
     chosen.phone=false;chosen.wait=0;chosen.rate=1.547
    }
   }
  }
  this.updateAt={x:p.x,z:p.z}
  this.time=2.453
 }

 private step(p:Pose,a:Visitor,dt:number,clock:number,rain:number,obstacles:readonly Body[]){
  const d2=dist2(a,p),near=d2<64**2
  const {trail,way,rate,seed}=a
  const crossing=trail.crossing
  const insideCrossing=crossing&&a.along>crossing.lo-.13&&a.along<crossing.hi+.13
  a.clock+=dt
  a.wait-=dt;a.pause-=dt
  const gaze=trail.vista
  a.umbrella=!a.officer&&rain>unitHash(seed+88)*.74+.068&&!trail.indoor&&rate<2.1
  a.phone=!a.officer&&!a.umbrella&&!crossing&&(a.wait>0||seed%8===2)
  if(!crossing&&a.pause<=0){
   a.wait=gaze?6.7:1.33+unitHash(seed+992)*4.113
   a.pause=10+14.301*unitHash(seed+Math.floor(clock))
  }
  const waiting=a.wait>0
  let velocity=waiting?0:rate*(rain>.24&&!trail.indoor?1.16:1)
  let next=a.along+velocity*way*dt
  let aim=a.view
  if(waiting){
   if(gaze)aim=heading(a,gaze)
   else if(a.phone)aim+=.218*sin(clock*.63+seed%70)
  }
  let stop=false,recover=false
  const reach=.586+a.speed*.26
  if(crossing){
   let margin=way>0?crossing.lo-a.along:a.along-crossing.hi
   if(margin>-.12&&margin<reach){
    if(!crossNow(clock,crossing.phase,crossing.hi-crossing.lo,velocity))stop=true
    if(!stop){
     // Do not step out if a stationary car is still on the crossing.
     // Keep opposite streams separated throughout the crossing.
     const start=trail.knots[0]
     const end=trail.knots[trail.knots.length-1]
     const u=(end.x-start.x)/trail.length,v=(end.z-start.z)/trail.length
     for(const b of obstacles){
      const x=b.x-start.x,z=b.z-start.z
      if(Math.abs(b.y-a.y)>1.71||Math.abs(x)>46||Math.abs(z)>46)continue
      const across=-x*v+z*u,along=x*u+z*v
      if(along<crossing.lo-b.width-.4||along>crossing.hi+b.width+.4)continue
      if(Math.abs(across-a.home)<b.half+.656){stop=true;break}
     }
    }
   }
  }
  if(!trail.closed&&(next<.15||next>trail.length-.15))recover=true
  let side=a.home+.157*sin(a.along*.22+seed%31)*Math.min(1,trail.width)
  if(!waiting&&near&&!crossing){
   const x=a.x+sin(a.view)*reach*.617,z=a.z-cos(a.view)*reach*.617
   const change=(q:Pose,space:number)=>{
    if(Math.abs(q.y-a.y)>1.57||Math.abs(q.x-x)>1.44||Math.abs(q.z-z)>1.44)return
    const u=q.x-x,v=q.z-z,d=u*u+v*v
    if(d>1.39)return
    const turn=u*cos(a.view)+v*sin(a.view)
    side+=way*(turn<-.07?.61:-.61)*(1-smooth(.1,1.39,d))
    if(d<space*space||dist2(q,a)<.486**2&&u*sin(a.view)-v*cos(a.view)>-.51)stop=true
   }
   for(const q of this.people)if(q!==a)change(q,.355)
   change(p,.562)
   // Look a few paces ahead of the open door, veer within the pavement
   // and keep normal road, pillar and pedestrian checks on that path.
   if(this.kerb)for(const q of this.kerb){
    const u=q.x-a.x,v=q.z-a.z
    if(Math.abs(q.y-a.y)>1.74||Math.abs(u)+Math.abs(v)>8.6)continue
    const f=u*sin(a.view)-v*cos(a.view)
    const along=Math.abs(cos(q.yaw-a.view)),across=Math.abs(sin(q.yaw-a.view))
    const depth=q.half*along+q.width*across+.571
    if(f< -depth||f>depth+2.11)continue
    const lat=(u*cos(a.view)+v*sin(a.view))*way+a.across
    const space=q.half*across+q.width*along+.613
    const edge=lat+(lat>=0?-space:space)
    if(lat>=0?side>edge:side<edge)
     side=lerp(side,edge,1-smooth(depth+.061,depth+2.11,f))
   }
  }
  side=crossing?a.home:clamp(side,-trail.width,trail.width)
  const lat=decay(a.across,side,3.867,dt)
  if(!waiting&&!stop&&!recover){
   let onRoad=false
   const valid=this.position(trail,next,lat,near,sample)
   if(!valid||this.closure?.(sample)||Math.abs(sample.y-a.y)>.292+.32*dt){
    stop=true
   }else{
    if(!trail.indoor&&!crossing){
     const road=carriageway(this.foot.r,sample.x,sample.y,sample.z,.354)
     if(road){
      const width=road.s.width
      onRoad=road.p.dist<=width*.5+.23||!!carriageway(this.foot.r,sample.x,sample.y,sample.z,.23)
      if(motorway(road.s)||road.s.flags&64||road.s.kind<4||Math.abs(cos(a.view-road.yaw))>.712)recover=true
      else if(road.p.dist<width*.5+.174)recover=true
     }
    }
    if(!recover&&obstacles.some(b=>{
     if(!approach(sample,b,insideCrossing?.045:.791))return false
     // A new route may reserve a spot the walker is already crossing.
     // A reservation must let this pedestrian walk out of it.
     return !(this.kerb?.includes(b)&&approach(a,b))
    }))stop=true
    if(!recover&&!stop&&near){
     for(const other of this.people){
      if(other===a||Math.abs(sample.x-other.x)>1.32||Math.abs(sample.z-other.z)>1.32||Math.abs(sample.y-other.y)>1.73)continue
      const room=insideCrossing?.546:a.umbrella&&other.umbrella?1.052:a.umbrella||other.umbrella?.648:.522
      if(dist2(sample,other)<room*room&&dist2(sample,other)<dist2(a,other)){stop=true;break}
     }
    }
   }
   if(!stop&&!recover){
    const distance=dist(sample,a)
    if(distance>dt*4.73+.07)recover=true
    else{
     a.speed=decay(a.speed,distance/dt,14.81,dt)
     a.phase=mod(a.phase+gait(a,distance),TAU)
     a.onRoad=onRoad
     a.x=sample.x;a.y=sample.y;a.z=sample.z
     a.along=trail.closed?mod(next,trail.length):next
     a.across=lat
     aim=a.view=sample.yaw+(way>0?0:Math.PI)
     a.blocked=0
    }
   }
  }
  if(stop||recover||waiting){
   a.speed=decay(a.speed,0,18.126,dt)
   if(stop)a.blocked+=dt
   if(recover||a.blocked>(crossing?32:2.311+unitHash(seed+4)*1.9)){
    a.way=-way
    a.wait=.432+unitHash(seed+161)*.868
    a.view+=Math.PI
    a.home=crossing?-a.home:-a.home*.88
    a.blocked=0
   }
  }
  const nearPlayer=dist2(a,p)<3.47**2&&a.seed%4!==0&&!a.phone
  const glance=nearPlayer?-clamp(wrap(heading(a,p)-a.yaw),-.516,.516):sin(clock*.931+seed%37)*.173
  a.look=decay(a.look,glance,4.081,dt)
  a.yaw=turn(a.yaw,aim,waiting?2.3:7.86,dt)
 }
 update(dt:number,clock:number,p:Pose,obstacles:readonly Body[],quality:number,rain:number,throng=1){
  const jump=dist2(p,this.updateAt)
  const fresh=jump>Math.max(51,this.radius*.57)**2
  if(fresh)this.clear()
  this.time-=dt
  if(this.time<=0||jump>20**2)this.populate(p,clock,quality,throng,fresh,obstacles)
  this.t0+=Math.min(.088,dt)
  // Near walkers use the population tick. Distant paths update at 15 Hz.
  if(this.t0<1/67)return
  const step=this.t0
  this.t0=0
  for(let j=0;j<this.people.length;j++){
   const w=this.people[j]
   if(w.response){w.delay=0;continue}
   const distance=dist2(w,p)
   if(distance>63**2)w.checked=false
   if(!w.checked&&distance<55**2){
    // Check the current spot when its detailed geometry comes into range.
    // Queuing and sightseeing walkers may not take a step for several seconds.
    if(!this.position(w.trail,w.along,w.across,true,sample)){
     this.free.delete(w.seed);this.people.splice(j--,1)
     continue
    }
    w.y=sample.y
    w.checked=true
   }
   w.delay+=step
   if(distance>51**2&&w.delay<.064)continue
   rememberWalk(w,clock,w.delay)
   this.step(p,w,w.delay,clock,rain,obstacles)
   w.delay=0
  }
  this.obstacles.length=0
  for(const w of this.people){
   if((w.trail.crossing||w.onRoad||w.response)&&w.response?.kind!=='fall')this.obstacles.push(w)
  }
 }
}
