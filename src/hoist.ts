import {abs,at,clamp,cos,dist,dist2,lerp,max,P,sin,smooth} from './math'
import {Input,neutral,Motor,heliCruise,heliLift} from './motion'

type Pilot=Pick<Motor,'x'|'y'|'z'|'vx'|'vy'|'vz'|'kmh'|'yaw'>
export const rescueLimit=192,rescueRadius=25,approachMin=9,approachMax=38
export type WinchPhase='fly'|'align'|'lower'|'secure'|'lift'|'land'
export class Hoist{
 constructor(readonly route:readonly P[]){}
 phase:WinchPhase='fly'
 saved=0;precise=0;lockTime=0;fraction=0;elapsed=0
 hook={x:0,y:0,z:0};swing=at(0,0);velocity=at(0,0)
 private lastV=at(0,0);private clean=false
 get target(){return this.route[this.saved]}
 get home(){return this.saved>=this.route.length-1}
 get active(){return this.phase!=='fly'}
 get attached(){return this.phase==='lift'}
 get progress(){
  return this.phase==='align'?.03:this.phase==='lower'?.08+this.fraction*.39:this.phase==='secure'?.47+.12*this.elapsed/.94:this.phase==='lift'?1-.41*this.fraction:this.phase==='land'?.38:0
 }
 instruction(p:Pilot){
  if(this.active)return {align:'稳定悬停',lower:'下放吊篮',secure:'固定安全带',lift:'绞盘回收',land:'降落中',fly:''}[this.phase]
  if(dist2(p,this.target)>rescueRadius**2)return this.home?'飞往东海岸机坪':'靠近红色信号弹'
  if(p.y>approachMax)return '降低至 '+approachMax+' m 以下'
  if(!this.home&&p.y<approachMin)return '升至 '+approachMin+' m 以上'
  if(p.kmh>70)return '松开油门，减至 70 km/h'
  return this.home?'降落交接':'锁定悬停 · 放下吊篮'
 }
 canLock(p:Pilot){
  return !this.active&&dist2(p,this.target)<=rescueRadius**2&&(this.home||p.y>=approachMin)&&p.y<=approachMax&&p.kmh<=70
 }
 lock(p:Pilot){
  if(!this.canLock(p))return false
  this.clean=dist(p,this.target)<8&&p.kmh<=22
  this.phase='align';this.lockTime=this.elapsed=this.fraction=0
  this.swing=at(0,0);this.velocity=at(0,0);this.lastV=at(p.vx,p.vz)
  return true
 }
 // Station keeping still runs through the same rotor, pitch and inertia model.
 control(p:Pilot,k:Input):Input{
  if(!this.active)return k
  const a=this.target,dx=a.x-p.x,dz=a.z-p.z
  const vx=dx*1.68-.46*p.vx,vz=dz*1.68-.46*p.vz
  const altitude=this.phase==='land'?.31:17
  return {...neutral(),gas:clamp((vx*sin(p.yaw)-vz*cos(p.yaw))/heliCruise(false),-.49,.49),
   strafe:clamp((vx*cos(p.yaw)+vz*sin(p.yaw))/24,-.78,.78),
   lift:clamp(((altitude-p.y)*1.8-.32*p.vy)/heliLift,-.47,.49)}
 }
 update(p:Pilot,dt:number){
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
