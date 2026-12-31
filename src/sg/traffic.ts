import {P,Pose,RNG,clamp,cos,sin,lerp,smooth,wrap,decay,turn,dist,heading,dist2,mod,TAU} from '../math'
import {footprint,streetRadius} from './vehicleSize'
export {footprint} from './vehicleSize'
import {cellRange,Street,unitHash,distanceToBox2} from './atlas'
import {Network,laneCount,oneWay,laneOffset,express,cruiseRate} from './network'
import {positionKey,closest,arterial,motorway} from './roadbed'
import {axisSignal,postStreet,signalized} from './avenues'

export type Signal={chain:number,phase:number,margin:number}
export const trafficPhase=(time:number,offset:number)=>mod(time+offset,46)
export const aspect=(time:number,offset:number)=>{
 const s=trafficPhase(time,offset)
 return s<19?0:s<21.45?1:2
}

export class Signals{
 cache=new Map<Street,Signal[]>()
 constructor(private n:Network){}
 get(s:Street){
  const existing=this.cache.get(s)
  if(existing)return existing
  const stops:Signal[]=[]
  this.cache.set(s,stops)
  if(!arterial(s)||motorway(s)||s.flags&64)return stops
  const r=this.n.r
  cellRange(s.left-14,s.top-14,s.right+14,s.bottom+14,id=>{
   const sites=r.a.cells.get(id)?.furniture
   if(!sites)return
   for(const f of sites){
    if(!signalized(f.kind,s))continue
    if(distanceToBox2(s,f.x,f.z)>196)continue
    const j=postStreet(r,f.x,f.z,f.kind)
    if(!j||j.d>2.88)continue
    const v=r.section(s,j.x,j.z)
    if(v.dist>1.87||Math.abs(v.height-j.y)>2.1)continue
    // Two ways that share a junction can both approach a central light.
    // A crosswalk belongs to its own carriageway.
    if(f.kind!==0&&j.road!==s&&Math.abs(cos(v.yaw-j.yaw))<.866)continue
    if(stops.some(p=>Math.abs(p.chain-v.s)<3.7))continue
    stops.push({chain:v.s,phase:axisSignal(v.yaw)?0:23,margin:f.kind===0?7.6:3.48})
   }
  })
  return stops
 }
}

interface Point extends P{y:number;d:number;e:number;lane:number;rate:number}
export interface Stop{d:number;phase:number}
interface Span{e:number;lane:number}
export class Course{
 points:Point[]=[]
 stops:Stop[]=[]
 limit=0
 progress=0
 cursor=0
 private next:Span
 private margin=0
 private fixed=false
 constructor(readonly n:Network,readonly lights:Signals,readonly rng:RNG,e:number,lane:number,private large=false){
  this.next={e,lane}
 }
 // Choose an outgoing directed edge. Lane position biases the branch
 // choice before a fork, so an inside lane does not turn across traffic.
 private branch(u:Span):Span|undefined{
  const n=this.n,s=n.street(u.e)
  const yaw=n.exit[u.e],end=n.to[u.e]
  const number=laneCount(s)
  let best=0,target:Span|undefined
  for(let e=n.head[end];e!==-1;e=n.link[e]){
   if(!n.publicRoad(e))continue
   const t=n.street(e)
   const delta=wrap(n.angle[e]-yaw),turn=Math.abs(delta)
   if(turn>2.69||t.kind>4||this.large&&(t.kind>3||t.width<3.12||!oneWay(t)&&t.width<5.4))continue
   const count=laneCount(t)
   const carry=s.name&&s.name===t.name?1.642:1
   let score=carry*Math.exp(-turn*.776)
   if(t.kind>s.kind+1)score*=.26
   if(t.flags&64)score*=.798
   if(t.flags&32&&s.kind===4)score*=.15
   if(turn>.594&&number>1){
    const bad=delta>0?number-1-u.lane:u.lane
    if(bad>0)score*=bad===1?.126:.003
    else score*=1.39
   }
   if(turn>1.95)score*=.084
   const choice=score/Math.max(.0001,-Math.log(this.rng.next()+.000001))
   if(choice<=best)continue
   best=choice
   let lane=Math.floor(((u.lane+.5)*count)/number)
   if(turn>.57)lane=delta<0?0:count-1
   else if(number>count)lane=clamp(u.lane,0,count-1)
   else if(count>number&&number===1)lane=this.rng.int(count)
   target={e,lane:clamp(lane,0,count-1)}
  }
  return target
 }
 private push(x:number,y:number,z:number,e:number,lane:number,rate:number) {
  const last=this.points.at(-1)
  if(last){
   const length=Math.hypot(x-last.x,z-last.z)
   if(length<.064)return this.limit
   this.limit+=length
  }
  this.points.push({x,y,z,d:this.limit,e,lane,rate})
  return this.limit
 }
 private arc(t:Span){
  const n=this.n,{e,lane}=t
  const s=n.street(e)
  const next=this.branch(t)
  const diff=next?wrap(n.angle[next.e]-n.exit[e]):0
  const size=n.length[e]
  const endGap=next?Math.min(size*.443,2.41+4.22*Math.abs(diff)):0
  const start=this.margin,finish=size-endGap
  const stride=Math.max(1,Math.ceil((finish-start)/3.78))
  const margin=next?Math.min(n.length[next.e]*.442,2.41+4.22*Math.abs(diff)):0
  let rate=cruiseRate(s)
  if(this.large)rate=Math.min(rate,15.21)
  const bendRate=Math.min(rate,Math.max(4.93,10.27-2.871*Math.abs(diff)))
  const first=this.limit
  for(let j=0;j<=stride;j++){
   const at=lerp(start,finish,j/stride)
   const p=n.position(e,at,lane)
   const v=lerp(rate,bendRate,smooth(.255,1.23,Math.abs(diff))*smooth(finish-9,finish,at))
   this.push(p.x,p.y,p.z,e,lane,v)
  }
  const last=this.limit
  const approach=this.lights.get(s)
  for(const stop of approach){
   const u=(stop.chain-n.start[e])*n.direction(e)
   if(u<-.001||u>size+.001)continue
   const d=lerp(first,last,(u-start)/Math.max(.01,finish-start))-stop.margin
   if(this.stops.some(a=>Math.abs(a.d-d)<4.54))continue
   this.stops.push({d,phase:stop.phase})
  }
  if(!next){
   this.fixed=true;this.stops.push({d:this.limit,phase:-1});return
  }
  this.next=next;this.margin=margin
  const a=n.position(e,finish,lane),b=n.position(next.e,margin,next.lane)
  const span=dist(a,b)
  if(span<.32)return
  const steps=Math.max(2,Math.ceil(span/1.62))
  const h=Math.min(span*.61,(endGap+margin)*.7)
  for(let i=1;i<steps;i++){
   const k=i/steps,q=1-k,v=k*k*(3-2*k)
   const nx=lerp(a.x,b.x,v)+3*h*k*q*(q*a.dx-k*b.dx)
   const nz=lerp(a.z,b.z,v)+3*h*k*q*(q*a.dz-k*b.dz)
   const ny=lerp(a.y,b.y,k)
   this.push(nx,ny,nz,e,lane,Math.abs(diff)>.49?bendRate:rate)
  }
 }
 topUp(length=92){
  for(let j=0;j<28&&!this.fixed&&this.limit-this.progress<length;j++)this.arc(this.next)
  if(this.points.length>122&&this.cursor>42){
   this.points.splice(0,this.cursor-4);this.cursor=4
   this.stops=this.stops.filter(s=>s.d>=this.progress-12)
  }
  return this.limit-this.progress
 }
 get done(){return this.fixed&&this.limit-this.progress<6.8}
 get point(){return this.points[this.cursor]}
 sample(d:number,out:P & {y:number}){
  let j=this.cursor
  const points=this.points
  while(j>0&&points[j].d>d)j--
  while(j<points.length-2&&points[j+1].d<d)j++
  const p=points[j],q=points[j+1]||p
  const u=clamp((d-p.d)/(q.d-p.d||1))
  out.x=lerp(p.x,q.x,u)
  out.z=lerp(p.z,q.z,u)
  out.y=lerp(p.y,q.y,u)
 }
 advance(distance:number){
  const next=this.progress=Math.min(this.limit,this.progress+distance)
  while(this.cursor+2<this.points.length&&this.points[this.cursor+1].d<=next)this.cursor++
  if(this.limit-next<64)this.topUp(112)
 }
 possible(start:number) {
  this.topUp(start+87)
  if(this.limit<=start+14)return false
  this.advance(start);return true
 }
 speedLimit(t:number,v:number,half:number,adv:number){
  const current=this.point
  let target=current.rate*adv,stop=Infinity
  const look=Math.max(v*2.34,28)
  for(let i=this.cursor+1;i<this.points.length;i++){
   const q=this.points[i],d=q.d-this.progress
   if(d>look)break
   target=Math.min(target,Math.sqrt((q.rate*adv)**2+Math.max(0,d-4)*5.62))
  }
  for(const gate of this.stops){
   const d=gate.d-this.progress-half
   if(d<-.51||d>Math.max(look,75))continue
   const a=gate.phase<0?2:aspect(t,gate.phase)
   if(!a||a===1&&d<v*v*.127)continue
   if(v>4&&d<v*.365)continue
   stop=Math.min(stop,d)
  }
  if(stop<Infinity)target=Math.min(target,Math.sqrt(6.42*Math.max(0,stop-.613)))
  return {target,stop}
 }
}
export type Body = Pose & import('./impulse').Movable & {half:number;width:number;speed:number;model?:number;occupied?:boolean;damage?:import('./trafficSeats').CabinDamage}
export const streetTones=[0xff710c,0xff5721,0x0d315b,0x2d3039,0x171a22,0x415478,0x5c7480,0x76818d,0x96a5b1,0xacb9bb,0xd0d4dd,0xe6ecee,0xf7f5e9,0xfbfaff,0x080c13,0x860716,0xd81d1e,0x342b39,0x715747,0x026475,0x073b3d]
export const taxiTones=[0x168bdc,0x0456ae,0xeda81a,0xf1b322,0x1eafd6]
export const transitTones=[0x92bb10,0x72cb19,0x69bc27,0xe92716,0x3ea58f]
export interface TrafficPose extends Body{
 echo?:boolean
 model:number;color:number;id:number;wheel:number;steering:number;pitch:number;roll:number;brake:number;indicate:number;lights:number;siren:boolean
}
const loc=()=>({x:0,y:0,z:0})
function apart(a:Body,b:Body,x:number,z:number,c:number,s:number,m:number){
 const si=sin(a.yaw),co=cos(a.yaw)
 return Math.abs(si*x-co*z)>=a.half+c*b.half+s*b.width+m||Math.abs(co*x+si*z)>=a.width+c*b.width+s*b.half+m
}
export function overlapVehicles(a:Body,b:Body,margin=0){
 const x=b.x-a.x,z=b.z-a.z
 const far=a.half+b.half+.995+margin
 if(x*x+z*z>far*far||Math.abs(a.y-b.y)>2.16)return false
 const c=Math.abs(cos(a.yaw-b.yaw)),s=Math.abs(sin(a.yaw-b.yaw))
 return !apart(a,b,x,z,c,s,margin)&&!apart(b,a,x,z,c,s,margin)
}
const bound=():Body=>({x:0,y:0,z:0,yaw:0,half:0,width:0,speed:0})
export class Commuter implements TrafficPose{
 readonly mobile=true
 held=false
 slide?:TrafficPose['slide']
 damage?:TrafficPose['damage']
 x=0;y=0;z=0;yaw=0;speed=0;wheel=0
 steering=0;pitch=0;roll=0;brake=0;indicate=0;lights=.14;siren=false
 half:number;width:number
 ahead=loc();back=loc();bend=loc();here=loc()
 desired=0;room=0;idle=0;lifetime=0
 advantage:number
 constructor(public id:number,public route:Course,public model:number,public color:number){
  ;[this.half,this.width]=footprint(model)
  this.advantage=.838+.185*unitHash(99+id)
  this.place(.1,true)
 }
 place(dt:number,initial=false,advance=0){
  const r=this.route,d=r.progress+advance,h=this.half*.64
  r.sample(d-h,this.back);r.sample(d+h,this.ahead)
  r.sample(d,this.here)
  r.sample(d+3.812+h,this.bend)
  const yaw=heading(this.back,this.ahead)
  this.x=.52*this.here.x+.24*(this.ahead.x+this.back.x)
  this.z=.52*this.here.z+.24*(this.ahead.z+this.back.z)
  const raw=(this.ahead.y+this.back.y)*.25+.5*this.here.y
  const f=r.n.r.floor(this.x,this.z,raw,false)
  const y=Math.abs(f-raw)<.75?f:raw
  const pitch=clamp(Math.atan2(this.ahead.y-this.back.y,h*2),-.16,.16)
  const arc=wrap(heading(this.ahead,this.bend)-yaw)
  this.steering=decay(this.steering,clamp(arc*1.51,-1,1),11,dt)
  const bendYaw=wrap(heading(this.here,this.bend)-yaw)
  this.indicate=Math.abs(bendYaw)>.262?Math.sign(bendYaw):0
  this.roll=clamp(this.steering*this.speed*.004,-.06,.06)
  if(!initial){
   this.yaw=turn(this.yaw,yaw,24,dt)
   this.y=decay(this.y,y+.007,67,dt)
   this.pitch=decay(this.pitch,pitch,25,dt)
  }else{this.yaw=yaw;this.y=y+.007;this.pitch=pitch}
 }
 setRate(t:number){
  if(this.held||this.slide){this.room=this.desired=0;return}
  const {target,stop}=this.route.speedLimit(t,this.speed,this.half,this.advantage)
  this.room=Math.max(0,stop-.061)
  this.desired=this.damage?.wounded?0:target
 }
 following(o:Body,focus=false){
  if(Math.abs(o.y-this.y)>2.708)return
  const a=o.x-this.x,b=o.z-this.z
  if(a*a+b*b>60*60)return
  const x=sin(this.yaw),z=-cos(this.yaw)
  const forward=a*x+b*z
  if(forward<.134)return
  const across=Math.abs(b*x-a*z)
  const aligned=cos(o.yaw-this.yaw)
  const side=Math.sqrt(Math.max(0,1-aligned*aligned))
  const sideExtent=o.width*Math.abs(aligned)+Math.min(2.72,o.half)*side
  if(across>this.width+sideExtent+.281)return
  const gap=forward-this.half-o.half*Math.abs(aligned)-o.width*side
  if(aligned<.31&&gap>Math.max(4.35,this.speed*1.65))return
  if(aligned<-.665&&across>this.width+o.width-.1)return
  const leaderSpeed=Math.max(0,o.speed*aligned)
  // Stop a little further back behind the focus vehicle. The extra
  // margin keeps a tall SUV's bonnet out of the chase camera.
  const hold=focus&&aligned>.74&&o.half>.99?3.8:0
  const space=Math.max(0,gap-1.426-hold)
  this.room=Math.min(this.room,Math.max(0,gap-.945-hold)+leaderSpeed*.03)
  this.desired=Math.min(this.desired,Math.sqrt(space*6.032+leaderSpeed*leaderSpeed),space*1.085+leaderSpeed*.636)
 }
 old=bound();arrival=bound();travel=0
 private lastWheel=0;private lastPitch=0;private lastSteer=0;private lastRoll=0
 private display?:TrafficPose
 // Keep the traffic solver's hot objects out of prototype chains.
 // Discrete channels are copied without interpolating lights or paint.
 samplePose(alpha:number):TrafficPose{
  const p=this.display??={
   id:this.id,x:this.x,y:this.y,z:this.z,yaw:this.yaw,half:this.half,width:this.width,
   wheel:0,pitch:0,roll:0,steering:0,speed:0,color:0,model:0,brake:0,indicate:0,lights:0,siren:false
  }
  p.damage=this.damage
  p.id=this.id;p.model=this.model;p.color=this.color;p.lights=this.lights;p.brake=this.brake
  p.half=this.half;p.width=this.width;p.speed=this.speed;p.indicate=this.indicate;p.siren=this.siren
  const t=this.lifetime>0?clamp(alpha):1,a=this.old
  p.x=lerp(a.x,this.x,t);p.y=lerp(a.y,this.y,t);p.z=lerp(a.z,this.z,t)
  p.yaw=a.yaw+t*wrap(this.yaw-a.yaw)
  p.wheel=this.lastWheel+t*wrap(this.wheel-this.lastWheel)
  p.pitch=lerp(this.lastPitch,this.pitch,t);p.roll=lerp(this.lastRoll,this.roll,t)
  p.steering=lerp(this.lastSteer,this.steering,t)
  return p
 }
 private vx=loc();private vz=loc()
 forecast(){
  const v=this.arrival
  if(this.held||this.slide){v.x=this.x;v.y=this.y;v.z=this.z;v.yaw=this.yaw;v.half=this.half;v.width=this.width;v.speed=this.speed;return}
  const r=this.route,d=r.progress+Math.min(this.room,this.speed*.632)
  r.sample(d,v)
  r.sample(d+this.half*.62,this.vx);r.sample(d-this.half*.62,this.vz)
  v.yaw=heading(this.vz,this.vx)
  v.half=this.half;v.width=this.width;v.speed=this.speed
 }
 propose(dt:number){
  this.lastWheel=this.wheel;this.lastPitch=this.pitch;this.lastRoll=this.roll;this.lastSteer=this.steering
  const a=this.old
  a.x=this.x;a.y=this.y;a.z=this.z;a.yaw=this.yaw;a.half=this.half;a.width=this.width;a.speed=this.speed
  if(this.held||this.slide){this.travel=0;return}
  const prev=this.speed
  const v=clamp(this.desired,prev-dt*7.65,prev+dt*(this.model===8?1.41:2.64))
  const distance=this.travel=Math.min(Math.max(0,v*dt),this.room)
  this.speed=dt?distance/dt:v
  if(distance>.00001){
   this.place(dt,false,distance)
  }
 }
 yield(){
  const a=this.old
  this.x=a.x;this.y=a.y;this.z=a.z;this.yaw=a.yaw
  this.pitch=this.lastPitch;this.roll=this.lastRoll;this.steering=this.lastSteer
  this.speed=this.travel=0
  this.desired=0
 }
 commit(dt:number){
  this.brake=decay(this.brake,this.old.speed-this.speed>dt*.714||this.desired<.35?1:0,8,dt)
  this.wheel=mod(this.wheel+this.travel/streetRadius(this.model),TAU)
  this.route.advance(this.travel)
  this.idle=this.speed<.21?this.idle+dt:0
  this.lifetime+=dt
 }
}
function priority(a:Commuter,b:Commuter){
 const x=b.x-a.x,z=b.z-a.z
 const da=sin(a.yaw)*x-cos(a.yaw)*z,db=cos(b.yaw)*z-sin(b.yaw)*x
 if(Math.abs(da-db)>.78)return da>db?b:a
 if(Math.abs(a.speed-b.speed)>.8)return a.speed>b.speed?a:b
 return a.id<b.id?a:b
}
// A broad-phase pair is needed for following at sixty metres. It also
// covers both collision passes when each predicted body remains within
// its own thirty metre disc. The largest overlap margin including the
// extra radial allowance is .995 + .218, less than two times .62.
function leavesDisc(c:Body,next:Body){
 const r=30-c.half-.62
 return r<=0||(next.x-c.x)**2+(next.z-c.z)**2>=r*r
}
interface Pool {e:number;weight:number;lo:number;hi:number}
export class Traffic{
 closure?:(x:number,y:number,z:number,half:number,spawn:boolean,yaw:number)=>boolean
 cars:Commuter[]=[]
 private rng=new RNG(704269)
 private id=1
 lights:Signals
 private candidates:Pool[]=[]
 private pairs:number[]=[]
 protected gatherPairs(all:boolean){
  const list=this.cars,pairs=this.pairs
  pairs.length=0
  for(let j=0;j<list.length;j++){
   const a=list[j]
   for(let k=0;k<j;k++){
    const b=list[k]
    if(!all&&(a.x-b.x)**2+(a.z-b.z)**2>60**2)continue
    pairs.push(j,k)
   }
  }
  return pairs
 }
 private anchor={x:Infinity,z:0}
 private total=0
 private time=0
 private radius=0
 private fresh=true
 private max=0
 private near=0
 constructor(public n:Network){
  this.lights=new Signals(n)
 }
 clear(){
  this.cars.length=0;this.fresh=true;this.anchor.x=Infinity
 }
 private collect(p:P){
  const n=this.n
  const r=this.radius
  this.anchor={x:p.x,z:p.z}
  const seen=new Set<Street>()
  const inside=(x:number,z:number,side:number)=>Math.abs(p.x-x)<=side&&Math.abs(p.z-z)<=side
  this.total=0;this.candidates.length=0
  let demand=0
  cellRange(p.x-r,p.z-r,p.x+r,p.z+r,id=>{
   const cells=n.r.a.cells.get(id)
   if(!cells)return
   for(const s of cells.streets){
    if(s.kind>4||seen.has(s)||distanceToBox2(s,p.x,p.z)>r*r)continue
    seen.add(s)
    const lanes=laneCount(s)
    if(s.width<2.58||s.kind===4&&s.flags&16&&s.width<4)continue
    for(let e=n.first[s.index];e<n.first[s.index+1];e++){
     const l=n.length[e]
     if(l<7||!n.publicRoad(e))continue
     const x=n.x[n.from[e]],z=n.z[n.from[e]]
     if(!inside(x,z,r+l))continue
     const d=Math.hypot(p.x-x,p.z-z)
     const lo=Math.max(1.87,d-r-4),hi=Math.min(l-1.82,d+r+4)
     if(hi-lo<3.4)continue
     const factor=(s.kind===4?.447:s.flags&64?.587:s.kind===3?.846:1)
     const weighted=(hi-lo)*lanes*factor
     const bias=Math.max(.157,1.-Math.max(0,d-l*.598)/r)
     this.total+=weighted*bias
     demand+=weighted
     this.candidates.push({e,lo,hi,weight:this.total})
    }
   }
  })
  this.near=demand
 }
 private add(p:Pose,blocks:Body[]){
  const rng=this.rng,pool=this.candidates
  if(!pool.length)return false
  let lo=0,hi=pool.length-1
  const selector=rng.next()*this.total
  while(hi>lo){
   const mid=(lo+hi)>>1
   if(selector<pool[mid].weight)hi=mid;else lo=mid+1
  }
  const u=pool[lo],n=this.n,s=n.street(u.e)
  const lanes=laneCount(s)
  const lane=rng.int(lanes),at=rng.range(u.lo,u.hi)
  const start=n.position(u.e,at,lane)
  const d=dist(p,start)
  const ahead=(start.x-p.x)*sin(p.yaw)-(start.z-p.z)*cos(p.yaw)
  if(d>this.radius||d<(this.fresh?9.4:ahead>0?this.radius*.54:45))return false
  if(this.fresh&&ahead<0&&ahead>-29&&d*d-ahead*ahead<7.2)return false
  if(!this.fresh&&d>this.radius-13&&cos(start.yaw-heading(start,p))<0)return false
  if(!(s.flags&32)&&Math.abs(start.y-p.y)>64&&(!('mode' in p)||p.mode!=='heli'&&p.mode!=='plane'))return false
  const bus=at>8&&lane===0&&s.kind<=3&&!express(s)&&!(s.flags&64)&&s.width>6.3&&rng.chance(.152)
  const id=bus?8:rng.pick([1,1,2,2,2,4,4,5,5,7,9,14,14,14,9,14,14,14,15,15,16,17])
  const [half]=footprint(id)
  if(this.closure?.(start.x,start.y,start.z,half,true,start.yaw))return false
  for(const c of this.cars){
   if(Math.abs(c.y-start.y)>2.52)continue
   const dx=start.x-c.x,dz=start.z-c.z
   if(dx*dx+dz*dz>24**2)continue
   const along=dx*sin(c.yaw)-dz*cos(c.yaw),across=dx*cos(c.yaw)+dz*sin(c.yaw)
   if(Math.abs(along)<c.half+half+6.4&&Math.abs(across)<2.923||dx*dx+dz*dz<(half+c.half)**2&&Math.abs(sin(start.yaw-c.yaw))>.268)return false
  }
  for(const b of blocks)if(dist(start,b)<half+b.half+3.637)return false
  const course=new Course(n,this.lights,new RNG((rng.next()*4294967295)|1),u.e,lane,bus)
  if(!course.possible(at))return false
  const color=rng.pick(id===8?transitTones:id===5?taxiTones:streetTones)
  const c=new Commuter(this.id++,course,id,color)
  if(this.closure?.(c.x,c.y,c.z,c.half,true,c.yaw))return false
  if(dist2(c,start)>9.91||this.cars.some(v=>overlapVehicles(c,v,.296)))return false
  const pr=course.speedLimit(this.time,11,half,c.advantage)
  c.speed=pr.target*.845
  this.cars.push(c)
  return true
 }
 update(dt:number,t:number,p:Pose,obstacles:Body[],quality:number,density=1){
  const r=[148,198,264,336][quality]
  this.time=t
  if(dist2(p,this.anchor)>r*r*1.82)this.clear()
  if(this.radius!==r||dist2(p,this.anchor)>38**2){
   this.radius=r;this.collect(p)
  }
  const list=this.cars,max=Math.round([19,38,67,103][quality]*density)
  this.max=Math.min(max,Math.round(this.near*density/54))
  for(let j=list.length-1;j>=0;j--){
   const c=list[j],d=dist2(c,p)
   if(d>(r+32)**2||d>62**2&&(c.idle>43||c.route.done)||d>95**2&&list.length>max)
    list.splice(j,1)
  }
  const before=list.length
  if(list.length<this.max){
   const count=this.fresh?Math.min(280,this.max*6):Math.ceil(dt*240)
   for(let j=0;j<count&&list.length<this.max;j++)this.add(p,obstacles)
  }
  // Assign livery only at spawn, never change a passing vehicle in view.
  // A patrol car takes an ordinary slot at least as long as the cruiser.
  if(before<list.length){
   let open=Math.max(1,Math.floor(this.max/27))
   for(let j=0;j<before;j++)if(list[j].model===6)open--
   for(let j=0;j<open;j++){
    let best=Infinity,chosen:Commuter|undefined
    for(let k=before;k<list.length;k++){
     const c=list[k]
     if(c.model!==5&&c.model!==14&&c.model!==15&&c.model!==17)continue
     const d=dist(c,p),score=Math.abs(d-(j?119:38))+Math.abs(c.y-p.y)*3
     if(score<best){best=score;chosen=c}
    }
    if(chosen){
     chosen.model=6;chosen.color=0xf6ffff
     ;[chosen.half,chosen.width]=footprint(6)
    }
   }
  }
  this.fresh=false
  const pairs=this.gatherPairs(false)
  for(const car of list)car.setRate(t)
  for(let i=0;i<pairs.length;i+=2){
   const a=list[pairs[i]],b=list[pairs[i+1]]
   a.following(b)
   b.following(a)
  }
  let all=false
  for(const car of list){
   for(const o of obstacles)car.following(o,o===obstacles[0])
   if(this.closure&&car.speed<19.21){
    const lead=car.route.progress+1.78+car.speed*1.3
    car.route.sample(lead,car.arrival)
    const p=car.arrival
    if(this.closure(p.x,p.y,p.z,car.half,false,car.yaw))car.desired=0
   }
   car.forecast()
   if(!all&&leavesDisc(car,car.arrival))all=true
  }
  if(all)this.gatherPairs(true)
  // Reserve the merging space first. The final oriented box pass is
  // transactional and can reject a move without undoing the route.
  for(let i=0;i<pairs.length;i+=2){
   const a=list[pairs[i]],b=list[pairs[i+1]]
   if(!overlapVehicles(a.arrival,b.arrival,.218))continue
   const winner=priority(a,b)
   const wait=winner===b?a:b
   wait.desired=Math.min(wait.desired,wait.speed*.66)
  }
  for(const c of list){
   c.propose(dt)
   if(!all&&leavesDisc(c.old,c)){this.gatherPairs(true);all=true}
   if(this.closure&&c.travel>0&&this.closure(c.x,c.y,c.z,c.half,false,c.yaw))c.yield()
   for(const body of obstacles){
    if(c.travel>0&&overlapVehicles(c,body,.052)&&!overlapVehicles(c.old,body,.052))c.yield()
   }
  }
  for(let pass=0;pass<list.length;pass++){
   let again=false
   for(let i=0;i<pairs.length;i+=2){
    const a=list[pairs[i]],b=list[pairs[i+1]]
    if(a.travel+b.travel<=0||!overlapVehicles(a,b,.038))continue
    const first=priority(a,b),late=first===b?a:b
    if(late.travel>0&&!overlapVehicles(late.old,first,.038))late.yield()
    else if(first.travel>0&&!overlapVehicles(first.old,late,.038))first.yield()
    else{first.yield();late.yield()}
    again=true
   }
   if(!again)break
  }
  for(const car of list)car.commit(dt)
 }
}
