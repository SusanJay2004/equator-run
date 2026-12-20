import {abs,clamp,cos,dist,floor,lerp,max,min,mix,offset,P,Pose,sin,wrap,smooth} from './math'
import {Lap,locate,playback,speedAt} from './timecard'
import type {Game} from './game'
import type {City} from './scene'
import type {World} from './world'

// A monotone cubic prevents sharp corners at the variable-rate keyframes.
// At reversals the tangent vanishes, so wheels cannot slide past the last point.
function curve(z:number,a:number,b:number,c:number,before:number,step:number,after:number,t:number,cap=.64){
 const u=(a-z)/before,v=(b-a)/step,w=(c-b)/after
 const l=u*v>0?2*u*v/(u+v):0,r=v*w>0?2*v*w/(v+w):0
 // Long straightaways may reduce to a single segment. Restrict tangent
 // corrections there to the precision of the positional quantisation.
 const correction=lerp(clamp((l-v)*step,-cap,cap),clamp((v-r)*step,-cap,cap),t)
 return lerp(a,b,t)+t*(1-t)*correction
}
export function motion(lap:Lap,s:number):Pose{
 const {lo,t,a,b}=locate(lap,s)
 const list=lap.path,n=list.length
 const z=list[lo-1]||a,c=list[lo+2]||b
 const when=(i:number)=>i===n-1?lap.seconds*10:list[i].i
 const before=lo?a.i-z.i:1,step=max(.001,when(lo+1)-a.i),after=lo+2<n?when(lo+2)-b.i:1
 const axis=(k:'x'|'y'|'z')=>curve(z[k],a[k],b[k],c[k],before,step,after,t)
 const d=wrap(b.yaw-a.yaw)
 const yaw=a.yaw+curve(wrap(z.yaw-a.yaw),0,d,d+wrap(c.yaw-b.yaw),before,step,after,t,.13)
 return {x:axis('x'),y:axis('y'),z:axis('z'),yaw}
}
export function projectLap(g:Game,lap:Lap,t:number,dt:number){
 const p=g.p,q=motion(lap,t)
 const a=motion(lap,t-.114),b=motion(lap,t+.116)
 const speed=speedAt(lap,t),slope=clamp((b.y-a.y)/max(.5,dist(a,b)),-.37,.37)
 const bend=wrap(b.yaw-a.yaw)/.23
 const gear=1+floor(speed/10.8),braking=speedAt(lap,t-.19)-speedAt(lap,t+.19)>1.57
 const ground=g.w.ground(q)
 if(abs(ground-q.y)<.203)q.y=ground
 const sign=(b.x-a.x)*sin(q.yaw)-(b.z-a.z)*cos(q.yaw)>=0?1:-1
 Object.assign(p,q,{model:lap.model,color:lap.color,power:lap.power,finish:lap.finish,gear:min(6,gear),
  vx:sign*speed*sin(q.yaw),vz:-sign*speed*cos(q.yaw),speed:speed*sign,
  rpm:.14+clamp(speed/52)*.37+(speed%10.8)/10.8*.31+(braking?0:.13),
  steering:clamp(bend*.74,-1,1),pitch:slope})
 p.roll=p.bike?clamp(-Math.atan(bend*speed/18),-.84,.84):clamp(bend*.059,-.086,.086)
 p.wheel+=p.speed*dt/.35;p.frontWheel=p.wheel
 g.hour=lap.hour;g.rain=lap.wet>.78?.36:0;g.wet=lap.wet;g.t=41+t
 g.braking=braking?1:0
 if(dt>0)g.traffic.update(dt,g.t,p,0,()=>{})
}

// Trace the boom from the car outwards. In a narrow street or under a
// viaduct, pull the camera in before it crosses a shop or the structure.
function boom(w:World,p:Pose,q:P,alt:number){
 const top=p.y+1.08
 let pos=q,y=alt
 for(let i=1;i<=23;i++){
  const f=i/23,a=mix(p,q,f),h=lerp(top,alt,f)
  let hit=false
  for(const b of w.near(a)){
   if(h>b.h+.15||b.clearance&&h<b.clearance-.14)continue
   if(abs(a.x-b.x)<b.w*.5+.19&&abs(a.z-b.z)<b.d*.5+.19){hit=true;break}
  }
  if(hit){
   const k=max(.06,(i-1)/23)
   pos=mix(p,q,k);y=lerp(top,alt,k);break
  }
 }
 return {...pos,y}
}
export const lens=['追光','前导','俯瞰','车侧','环绕']
export function reelCamera(city:City,g:Game,lap:Lap,s:number,mode:number,spin=0,lift=0,zoom=1){
 const cam=city.display.camera,p=g.p,narrow=clamp((1.54-cam.aspect)*.88)
 const lag=motion(lap,s-.156),lead=playback(lap,s+.121),bike=p.bike
 const a=p.yaw+wrap(lag.yaw-p.yaw)*.56+wrap(lead.yaw-p.yaw)*.195
 let yaw=a,d=bike?5.78:8.41,h=bike?1.61:1.99,right=1.15,aim=1.87,look=.89,fov=48
 if(!mode){right+=.53*sin(.53*s);h+=.43*sin(.71*s);look+=.15*cos(.37*s)}
 else if(mode===1){yaw+=Math.PI;d=7.79;h=1.01;right=-1.6;aim=-1.04;look=.96;fov=44}
 else if(mode===2){yaw=a-.17;h=26;d=14.62;aim=3.71;right=2.25;fov=51}
 else if(mode===3){yaw-=1.11;h=1.13;d=7.69;right=0;aim=.26;look=.74;fov=43}
 else if(mode===4){yaw+=s*.349-.79;h=2.2+1.08*sin(s*.6);d=bike?4.4:7.15;right=0;aim=0;look=.68;fov=42}
 const r=(1+narrow*.64)*zoom
 d*=r;h=max(.43,h*r+lift);yaw+=spin
 const desired=offset(p,yaw,-d,right)
 const bridge=g.w.road.nearest(p,true)
 if(bridge.e.kind&&bridge.d<10.5&&p.y<bridge.y+1){
  // Orbit over the deck parapet and light posts, never through the railing.
  const road=g.w.road.nearest(desired,true)
  const clearance=smooth(7.42,10.25,road.d)
  h=max(h,.45+clearance*(3.41+max(0,road.d-9.41)*.49))
 }
 const q=boom(g.w,p,desired,p.y+h-p.pitch*d*cos(a-yaw))
 let target=offset(p,a,aim)
 if(dist(p,q)<3.5&&q.y<p.y+3.4){
  // Tight corner: fall back to the previous stretch of asphalt.
  const b=offset(p,a,-5.68,0)
  Object.assign(q,boom(g.w,p,b,p.y+2.6))
  target=offset(p,a,.65)
  fov=65
 }
 cam.position.set(q.x,q.y,q.z);cam.lookAt(target.x,p.y+look+aim*p.pitch,target.z)
 cam.fov=fov+narrow*9
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
