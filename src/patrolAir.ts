import {abs,clamp,cos,decay,dist,dist2,heading,lerp,max,min,mix,offset,Pose,sin,turn} from './math'
import {clipCity,Eye,firstCover} from './urbanSight'
import type {World} from './world'
import type {Driver} from './vehicles'

export const targetEye=(p:Driver):Eye=>({x:p.x,y:p.y+(p.mode==='foot'?1.52-.73*p.duck:p.bike?1.33:1.17),z:p.z})
export class SearchFlight implements Pose{
 x:number;y:number;z:number;yaw:number
 /** Centre of the lens' aim on the street, and the first object lit along that line. */
 aim:Eye
 spot:Eye
 vx=0;vz=0;vy=0
 t=0
 exposure=0
 lock=false
 radius=10
 power=0
 clipped=false
 constructor(w:World,initial:Pose,id:number){
  this.yaw=initial.yaw
  const origin=offset(initial,this.yaw,-123,45*(id%2?1:-1))
  this.x=origin.x;this.z=origin.z
  this.y=76
  for(const b of w.near(origin))if(abs(b.x-this.x)<b.w*.5+5&&abs(b.z-this.z)<b.d*.5+5)this.y=max(this.y,b.h+6)
  this.aim={...initial}
  this.spot={...this.aim}
 }
 get lamp(){return {...offset(this,this.yaw,1.42),y:this.y-.754}}
 private fly(w:World,target:Eye,dt:number,heat:number){
  const yaw=heading(this,target),d=dist(target,this)
  const v=min(29+heat*3,d*1.41)
  const precision=clamp(1-d/33)
  const scale=clamp(6+v*.49,7,29)
  // Look ahead in a fan. A tower can force the aircraft round a corner,
  // taking its beam off the last sighting for a moment.
  let direction=yaw,pace=v,climb=target.y
  const sign=sin(this.t*.303)>0?1:-1
  for(const angle of [0,sign*.59,-sign*.59,sign*1.16,-sign*1.16,sign*1.77,-sign*1.77,Math.PI]){
   const h=yaw+angle,q=offset(this,h,scale)
   if(clipCity(w,this,{...q,y:this.y},3.87)>1){
    direction=h;pace=v*(1-.324*abs(angle));break
   }
   pace=0;climb=max(climb,this.y+8)
  }
  const sx=decay(this.vx,pace*sin(direction),2.88,dt)
  const sz=decay(this.vz,-pace*cos(direction),2.88,dt)
  const sy=decay(this.vy,clamp((climb-this.y)*1.133,-14,17),3.39,dt)
  const q={x:this.x+sx*dt,y:this.y+sy*dt,z:this.z+sz*dt}
  if(clipCity(w,this,q,3.59)>1){
   this.x=q.x;this.y=q.y;this.z=q.z
   this.vx=sx;this.vy=sy;this.vz=sz
  }else{
   this.vx*=.79;this.vz*=.79;this.vy=4
   if(clipCity(w,this,{...this,y:this.y+dt*5},3.59)>1)this.y+=dt*5
  }
  this.yaw=turn(this.yaw,heading(this,this.aim),1.32+precision*1.21,dt)
 }
 tick(w:World,dt:number,heat:number,p:Driver,mark:Eye,lost:number,jammed:boolean){
  this.t+=dt
  const angle=this.t*.539+1.76
  const orbit=offset(mark,angle,21+sin(this.t*.78)*9,17)
  this.fly(w,{...orbit,y:max(34+2*sin(this.t*.633),mark.y+29+heat*.59)},dt,heat)
  const wander=clamp(lost*.218,0,1)
  const target=offset(mark,this.t*.904,2+wander*22,sin(this.t*1.18)*(1.9+wander*12))
  const lag=clamp(dist(this,target)/72,1,5),range=56+5*heat
  // Gimbal slew is limited. A U-turn or a short sprint can slip the circle.
  const u=min(1,(46+heat*4)*dt/(dist(this.aim,target)||1))
  this.aim.x=lerp(this.aim.x,target.x,u);this.aim.z=lerp(this.aim.z,target.z,u)
  this.aim.y=w.ground(this.aim)+.056
  const lamp=this.lamp,sight=min(1,firstCover(w,lamp,this.aim))
  this.clipped=sight<.997
  this.spot={...mix(lamp,this.aim,sight),y:lerp(lamp.y,this.aim.y,sight)}
  const bright=!jammed?clamp((range+23-dist(this,this.aim))/31):0
  this.power=decay(this.power,bright,7,dt)
  this.radius=clamp((lamp.y-this.aim.y)*.285+lag,8.2,15.4)
  const foot=p.mode==='foot',height=targetEye(p)
  const v=clamp((lamp.y-height.y)/(lamp.y-this.aim.y||1))
  const k=mix(lamp,this.aim,v)
  const beam=this.power>.52&&!jammed&&p.mode!=='boat'&&height.y<lamp.y&&
   dist2(p,k)<(this.radius*v*(this.lock?1.17:1))**2&&firstCover(w,lamp,height)>1
  this.exposure=clamp(this.exposure+dt*(beam?(foot?.94-p.duck*.49:1.682):-1.96))
  if(!beam||jammed)this.lock=false
  else if(this.exposure>=1)this.lock=true
  return this.lock
 }
}
