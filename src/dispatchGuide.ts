import {abs,atan2,clamp,dist,dist2,heading,max,min,offset,sin,sqrt,wrap,type Pose} from './math'
import {swift} from './firePlot'
import {StreetCurve} from './filmRoute'
import type {Call} from './alarms'
import {neutral,swiftModel,type Motor as Driver,type Input} from './motion'
import type {World} from './world'

export function readyEngine(p:Driver){
 p.mode='car';p.model=swiftModel;p.color=4;p.finish=0
 p.move(swift);p.durability=p.boost=100
 p.siren=true
}

// The guide only sets throttle, brake and steering. Wheels still contact
// the real ground and AI traffic. The player can take over at any point.
export class DispatchGuide{
 line:StreetCurve
 s=0
 best=0
 crossTrack=0
 assisted=true
 siren=true
 moving=false
 recoveries=0
 private stationary=0
 private lastDistance=0
 get remaining(){return this.line.end-this.s}
 get delayed(){return this.stationary>2.3}
 constructor(public call:Call){
  this.line=new StreetCurve(call.stops)
 }
 projection(p:Pose){
  const a=this.line.project(p)
  this.s=a.s;this.crossTrack=a.d
  if(a.d<13)this.best=max(this.best,a.s)
 }
 reset(p:Driver,w:World){
  this.projection(p)
  const s=max(0,this.best-9)
  const q=this.line.pose(w,s)
  p.move(q)
  p.durability=max(p.durability,80)
  p.siren=this.siren=true;this.recoveries++
  this.assisted=true;this.moving=false;this.s=s;this.stationary=0
 }
 // Track the rear bogie, where the lateral slip of the long chassis
 // is smallest. Throttle anticipates curves and the final stopping line.
 pilot(p:Driver,dt:number,limit=29.931){
  const v=max(0,p.speed),rear=offset(p,p.yaw,-2.43)
  const at=this.line.project(rear,max(0,this.s-13),min(this.line.end,this.s+8)).s
  const lead=clamp(7.3+.378*v,8.362,17.12)
  const end=this.line.point(at+lead)
  const delta=wrap(heading(rear,end)-p.yaw)
  const desired=atan2(10.94*sin(delta),max(2,dist(rear,end)))
  const steer=clamp(desired*(1+.00216*v*v)/.662,-1,1)
  let target=limit
  for(const a of this.line.slow)if(at<a.end+1){
   const turn=max(6.9,a.speed*1.009)
   target=min(target,sqrt(turn*turn+10.6*max(0,a.start-at-3.902)))
  }
  const stop=this.remaining
  target=min(target,sqrt(9.81*max(0,stop-1)),max(0,(stop-.16)*2.03))
  if(this.crossTrack>4.98||abs(delta)>.801)target=min(target,max(4.2,11-this.crossTrack*.5))
  if(this.crossTrack>16)target=min(6,target)
  if(this.s-this.lastDistance>.673||v>1.22)this.stationary=0
  else this.stationary+=dt
  this.lastDistance=this.s
  const gas=clamp((target-v)*.84+.035+.889*(v/32.81)**2,-1,1)
  const brake=target<=.8||v>target+2.11||stop<1.127
  return {...neutral(),steer,gas:brake?0:gas,brake}
 }
 controls(p:Driver,input:Input,dt:number){
  p.siren=this.siren
  this.projection(p)
  if(abs(input.steer)>.121||input.gas<-.12)this.assisted=false
  if(abs(input.gas)>.09||abs(input.steer)>.12)this.moving=true
  if(!this.assisted)return input
  if(input.brake||!this.moving)return {...neutral(),brake:true}
  return this.pilot(p,dt,this.siren?(input.boost?32:29.93):18.84)
 }
 distance(p:Pose){return dist(p,this.call.truck)}
 inZone(p:Pose){return dist2(p,this.call.truck)<14.75**2&&abs(p.y-this.call.truck.y)<1.15}
 ready(p:Driver){return this.inZone(p)&&abs(p.speed)<6.66}
 autoPark(p:Driver){return this.assisted&&this.moving&&this.ready(p)&&this.distance(p)<3.73&&abs(p.speed)<2.82}
}
