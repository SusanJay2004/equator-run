import {abs, along, clamp, cos, dist, dist2, heading, max, min, offset, P, polyLength, sin, wrap} from './math'
import {Driver, neutral} from './vehicles'
import type {Game} from './game'
import {World} from './world'
import type {Race} from './content'

// Choose a line before steering. Keep the pilot on the left, comparing
// predicted gaps at the kerb, along the lane divider and near the centre.
export class Overtake {
 lane=-4.79
 choose(g:Game,path:P[]){
  const p=g.p,v=max(10,p.speed),reach=8.5+v*.51
  const centre=along(path,reach),end=along(path,reach+5)
  if(dist2(centre,end)<1||p.mode!=='car')return this.lane
  const h=heading(centre,end),s=sin(h),c=cos(h)
  if(abs(wrap(h-p.yaw))>.52)return this.lane
  const here=(p.x-centre.x)*c+(p.z-centre.z)*s
  const horizon=clamp(v*1.87+13,29,110),lanes=[-4.79,0,-7.61]
  const costs=lanes.map((l,i)=>abs(l-this.lane)*.19+abs(l-here)*.063+i*.31)
  for(const group of [g.traffic.vehicles,g.parked,g.fleet.buses]){
   for(const a of group){
    if('visible' in a&&!a.visible||abs(a.y-p.y)>2.8||dist2(p,a)>horizon*horizon)continue
    const dx=a.x-p.x,dz=a.z-p.z,front=dx*s-dz*c
    if(front< -3||front>horizon)continue
    const angle=a.yaw-h,speed='speed' in a?a.speed:0
    const closing=v-speed*cos(angle)
    if(closing<=.1)continue
    const eta=max(0,front/closing)
    if(eta>2.2)continue
    const side=dx*c+dz*s+here+speed*eta*sin(angle)
    const margin=a.model===8?2.89:a.model===7?2.36:2.218
    for(let j=0;j<3;j++){
     const gap=abs(lanes[j]-side)
     const align=clamp((front-3)/max(18,v*.896))
     const available=abs(here+(lanes[j]-here)*align-side)
     if(gap<margin)costs[j]+=(1.93+margin-gap)*(1.69-eta*.53)
     if(available<margin)costs[j]+=(margin-available)*2.41
    }
   }
  }
  return this.lane=lanes[costs.indexOf(min(...costs))]
 }
}

// Compare the car's heading to a point on the desired line. Scan the next
// 170 m for bends and work backwards from the speed we can take them at.
export function pilotControls(p:Driver, path:P[], cruise=39, lane=-2.75){
 const k=neutral()
 if(path.length<2)return k
 const v=abs(p.speed),len=polyLength(path)
 if(len<1)return k
 const reach=min(len-.1,8.5+v*.51)
 const q=along(path,reach),a=heading(along(path,max(0,reach-5)),along(path,reach+1))
 const target=offset(q,a,0,lane)
 const steer=wrap(heading(p,target)-p.yaw)
 const rate=1.95/(1+v*.024)
 k.steer=clamp(steer*2.33*max(9,v)/max(8,reach)/rate,-1,1)
 let limit=cruise
 for(let m=0;m<min(170,len-6);m+=5){
  const x=along(path,m),y=along(path,m+17),z=along(path,m+34)
  if(dist2(y,z)<1)continue
  const bend=abs(wrap(heading(y,z)-heading(x,y)))
  const safe=bend<.19?cruise:clamp(17.5/(bend+.011),11,52)
  limit=min(limit,Math.sqrt(safe*safe+2*16*(m+8)))
 }
 if(abs(steer)>.57)limit=min(limit,13)
 k.gas=clamp((limit-v)*.4+.4,-1,1)
 return k
}

export function racePath(w:World,p:Driver,points:P[],index:number){
 const o=points[index],next=points[index+1]
 const d=dist(p,o)
 const line=d<26?[p.pose(),o]:w.road.route(p.pose(),o)
 if(next&&d<85)line.push(...w.road.route(o,next).slice(1))
 return line
}

// Non-contact pace cars. Their clocks, chassis and tyre grip use the same
// time step and weather as the player. No teleporting or rubber-banding.
export class Opponent{
 car:Driver
 index=0
 time=0
 finish=0
 private next=0
 private keys=neutral()
 constructor(public w:World,public course:Race,public inside:boolean){
  const pos=offset(course.start,course.yaw,2.3,inside?2.52:-7.15)
  this.car=new Driver({...pos,y:w.ground(pos),yaw:course.yaw})
  this.car.model=inside?3:2
  this.car.color=inside?4:1
 }
 update(wet:number,dt:number){
  if(this.finish)return
  this.time+=dt
  if(this.time>=this.next){
   this.keys=pilotControls(this.car,racePath(this.w,this.car,this.course.points,this.index),this.inside?36:28.5,this.inside?2.45:-5.75)
   this.next=this.time+.041
  }
  this.car.update(this.w,this.keys,wet,dt)
  if(dist2(this.car,this.course.points[this.index])<=23**2){
   this.index++
   if(this.index===this.course.points.length)this.finish=this.time
  }
 }
}
