import {abs,at,clamp,cos,dist,dist2,heading,hypot,lerp,max,min,mix,offset,P,Pose,sin,smooth,wrap} from './math'
import {Driver,Input,neutral} from './vehicles'
import {docks,helipads,World} from './world'

// The route runs under the causeway, doubles back through the bay and
// exits via the navigable channel between the gardens and the east coast.
export const straitCourse=[
 at(40,123),at(165,257),at(364,358),at(511,278),at(486,81),at(315,-5),
 at(141,45),at(66,215),at(202,349),at(388,253),at(543,178),at(715,184),
 at(923,185),at(1129,183),at(1289,64),at(1366,-139),at(1314,-342),
 at(1181,-412),at(1108,-280)
]
export const seaStart=offset(docks[0].sea,heading(docks[0].sea,straitCourse[0]),17)
export const seaPar=128,seaWidth=23,seaSweet=7
export const seaGates=straitCourse.map((p,i)=>{
 const prev=straitCourse[i-1]||seaStart,next=straitCourse[i+1]
 const inYaw=heading(prev,p)
 return {...p,yaw:inYaw+(next?wrap(heading(p,next)-inYaw)*.5:0)}
})
export const launchPose=(lane=0):Pose=>{
 const yaw=heading(seaStart,straitCourse[0])
 return {...offset(seaStart,yaw,0,lane),y:-1.65,yaw}
}
// Reject a grazed outside buoy. Allow a slow re-entry from either direction.
export function crossed(p:P,i:number){
 const a=seaGates[i],x=p.x-a.x,z=p.z-a.z
 if(abs(x*sin(a.yaw)-z*cos(a.yaw))>2.6)return -1
 const miss=abs(x*cos(a.yaw)+z*sin(a.yaw))
 return miss>seaWidth?-1:miss
}
export function skipperInput(p:Driver,i:number,lane:number,pace:number){
 const k=neutral(),a=seaGates[i]
 if(!a)return k
 const target=offset(a,a.yaw,0,lane),r=dist(p,target)
 const course=heading(p,target),slip=wrap(course-p.yaw)
 const next=seaGates[i+1]
 const bend=next?abs(wrap(heading(a,next)-a.yaw))*2:0
 // A boat yaws at rest and carries lateral momentum through the turn.
 const drift=p.vx*cos(course)+p.vz*sin(course)
 k.steer=clamp((slip-.3*drift/max(r,9))*3.4-p.steering*.39,-1,1)
 const speed=abs(slip)>1.1?0:min(pace,(pace-9*min(bend,1.86))+r*.183)
 k.brake=speed+6<p.speed
 k.gas=p.speed<speed?1:0
 k.boost=speed>36&&p.speed<speed
 return k
}
export class Skipper{
 p:Driver
 index=0;finish=0
 constructor(public lane:number,public pace:number){
  this.p=new Driver(launchPose(lane));this.p.mode='boat'
 }
 update(w:World,dt:number,time:number){
  if(this.finish)return
  const p=this.p
  p.update(w,skipperInput(p,this.index,this.lane,this.pace),0,dt)
  if(crossed(p,this.index)>=0&&++this.index===seaGates.length)this.finish=time
 }
}
export class Regatta{
 rivals=[new Skipper(-9,35),new Skipper(9,30)]
 perfect=0;best=0;chain=0;surge=0
 position(p:P,index:number){
  const a=seaGates[index]
  return 1+this.rivals.filter(v=>v.finish||v.index>index||(v.index===index&&a&&dist2(v.p,a)<dist2(p,a))).length
 }
 update(p:Driver,index:number,w:World,dt:number,time:number){
  for(const v of this.rivals)v.update(w,dt,time)
  this.surge=max(0,this.surge-dt)
  const n=crossed(p,index)
  if(n<0)return
  if(n<=seaSweet){
   this.perfect++;this.chain++;this.best=max(this.best,this.chain);this.surge=1.43
   return 'perfect'
  }
  this.chain=0;return 'clear'
 }
}

export const rescueLimit=192,rescueRadius=25,approachMin=9,approachMax=38
export const rafts=[at(1246,-534),at(1298,642)]
export const rescueRoute=[...rafts,helipads[2]]
export const sortie:Pose={...helipads[0],y:32,yaw:heading(helipads[0],rafts[0])}
export type WinchPhase='fly'|'align'|'lower'|'secure'|'lift'|'land'
export class Airlift{
 phase:WinchPhase='fly'
 saved=0;precise=0;lockTime=0;fraction=0;elapsed=0
 hook={x:0,y:0,z:0};swing=at(0,0);velocity=at(0,0)
 private lastV=at(0,0);private clean=false
 get target(){return rescueRoute[this.saved]}
 get home(){return this.saved>=rafts.length}
 get active(){return this.phase!=='fly'}
 get attached(){return this.phase==='lift'}
 get progress(){
  return this.phase==='align'?.03:this.phase==='lower'?.08+this.fraction*.39:this.phase==='secure'?.47+.12*this.elapsed/.94:this.phase==='lift'?1-.41*this.fraction:this.phase==='land'?.38:0
 }
 instruction(p:Driver){
  if(this.active)return {align:'稳定悬停',lower:'下放吊篮',secure:'固定安全带',lift:'绞盘回收',land:'降落中',fly:''}[this.phase]
  if(dist2(p,this.target)>rescueRadius**2)return this.home?'飞往东海岸机坪':'靠近红色信号弹'
  if(p.y>approachMax)return '降低至 '+approachMax+' m 以下'
  if(!this.home&&p.y<approachMin)return '升至 '+approachMin+' m 以上'
  if(p.kmh>70)return '松开油门，减至 70 km/h'
  return this.home?'降落交接':'锁定悬停 · 放下吊篮'
 }
 canLock(p:Driver){
  return !this.active&&dist2(p,this.target)<=rescueRadius**2&&(this.home||p.y>=approachMin)&&p.y<=approachMax&&p.kmh<=70
 }
 lock(p:Driver){
  if(!this.canLock(p))return false
  this.clean=dist(p,this.target)<8&&p.kmh<=22
  this.phase='align';this.lockTime=this.elapsed=this.fraction=0
  this.swing=at(0,0);this.velocity=at(0,0);this.lastV=at(p.vx,p.vz)
  return true
 }
 // Station keeping still runs through the same rotor, pitch and inertia model.
 control(p:Driver,k:Input):Input{
  if(!this.active)return k
  const a=this.target,dx=a.x-p.x,dz=a.z-p.z
  const vx=dx*1.68-.46*p.vx,vz=dz*1.68-.46*p.vz
  const altitude=this.phase==='land'?.31:17
  return {...neutral(),gas:clamp((vx*sin(p.yaw)-vz*cos(p.yaw))/43,-.49,.49),
   strafe:clamp((vx*cos(p.yaw)+vz*sin(p.yaw))/24,-.78,.78),
   lift:clamp(((altitude-p.y)*1.8-.32*p.vy)/17,-.47,.49)}
 }
 update(p:Driver,dt:number){
  if(!this.active)return
  this.elapsed+=dt;this.lockTime+=dt
  const q=this.target
  // Damped pendulum in world space. The line shortens as the basket comes up.
  const len=max(.6,(p.y+.74)*this.fraction)
  for(const key of ['x','z'] as const){
   const v=key==='x'?p.vx:p.vz,acc=(v-this.lastV[key])/dt
   const gust=.48*sin(this.lockTime*2+(key==='x'?0:1.3))
   this.velocity[key]+=dt*((gust-acc)*this.fraction-9.81*this.swing[key]/len-1.3*this.velocity[key])
   this.swing[key]=clamp(this.swing[key]+this.velocity[key]*dt,-.56,.56)
   this.lastV[key]=v
   this.hook[key]=lerp(p[key],q[key],this.fraction)+this.swing[key]*(1-this.fraction**5)
  }
  this.hook.y=lerp(p.y-.17,-.87,this.fraction)
  if(this.phase==='align'){
   if(dist2(p,q)<.92**2&&p.kmh<7&&abs(p.y-17)<1.4){
    this.phase=this.home?'land':'lower';this.elapsed=0
    return this.home?'approach':'lower'
   }
   if(this.lockTime>9){this.phase='fly';return 'abort'}
  }else if(this.phase==='land'){
   if(p.y<.64&&dist2(p,q)<2.25)return 'delivered'
  }else if(this.phase==='lower'){
   this.fraction=smooth(0,2.36,this.elapsed)
   if(this.fraction===1){this.phase='secure';this.elapsed=0;return 'ready'}
  }else if(this.phase==='secure'){
   if(this.elapsed>=.94){this.phase='lift';this.elapsed=0;return 'lift'}
  }else if(this.phase==='lift'){
   this.fraction=1-smooth(0,2.87,this.elapsed)
   if(!this.fraction){
    this.saved++;if(this.clean)this.precise++
    this.phase='fly';this.elapsed=0
    return 'saved'
   }
  }
 }
}
