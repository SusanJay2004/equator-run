import {clamp,cos,decay,dist,dist2,heading,lerp,mod,project,sin,smooth,TAU,turn,wrap} from '../math'
import type {Island} from './island'
import type {Walker} from './parade'
import {gait} from './parade'
import type {Response} from './encounter'
import {invalidSpot} from './footing'
import type {Visitor} from './pedestrians'
import type {Body} from './traffic'

function closerToCar(w:Walker,x:number,z:number,b:Body,buffer:number){
 if(Math.abs(w.y-b.y)>1.55||Math.abs(x-b.x)>b.half+1||Math.abs(z-b.z)>b.half+1)return false
 const u=x-b.x,v=z-b.z,c=cos(b.yaw),s=sin(b.yaw)
 if(Math.abs(c*u+s*v)>b.width+buffer||Math.abs(s*u-c*v)>b.half+buffer)return false
 return u*u+v*v<dist2(w,b)
}

function attempt(i:Island,w:Walker,r:Response,x:number,z:number,down:boolean){
 const f=i.pavement,y=f.at(x,z,w.y,.34,.68)
 if(Math.abs(y-w.y)>.458||f.wet(x,z,y)||invalidSpot(f.r.a,x,y,z))return false
 const hit=i.mesh.bump(x,y,z,down?.235:.258,down?.142:.349,down?.715+r.air:1.615,false)
 if(hit.push>.011){
  if(!down)return false
  const v=Math.min(0,hit.x*r.vx+hit.z*r.vz)
  r.vx-=1.26*v*hit.x
  r.vz-=1.26*v*hit.z
  x+=hit.x*hit.push;z+=hit.z*hit.push
 }
 if(!down){
  for(const a of i.playerGroup)if(closerToCar(w,x,z,a,.271))return false
  for(const a of i.traffic.cars)if(closerToCar(w,x,z,a,.32))return false
  // Officers and people already running use this path instead of kerb
  // avoidance. Respect both doors and the place needed to step back.
  if(i.takeover){
   for(const zone of i.takeover.space)if(closerToCar(w,x,z,zone,.248))return false
  }
  for(const a of i.street.near)if(w!==a&&a.response?.kind!=='fall'&&Math.abs(w.y-a.y)<1.55){
   const d=(x-a.x)**2+(z-a.z)**2
   if(d<.483**2&&d<dist2(w,a))return false
  }
 }
 const travelled=Math.hypot(x-w.x,z-w.z)
 r.distance+=travelled
 w.x=x;w.y=y;w.z=z
 if(!down)w.phase=mod(w.phase+gait(w,travelled),TAU)
 return true
}

const alternatives=[0,.391,-.391,.823,-.823,1.311,-1.311,1.796,-1.796,2.58,-2.58,Math.PI]
// A successful bumper test is just the first time of contact. Integrate
// the residual motion until the ribs and pelvis clear the passing panel.
// Use the same small, wall-tested displacements as a normal knock-down.
export function clearMotor(i:Island,w:Walker,r:Response,b:Body,impactSide=0){
 const dx=w.x-b.x,dz=w.z-b.z
 if(Math.abs(w.y-b.y)>1.61||Math.abs(dx)>b.half+2||Math.abs(dz)>b.half+2)return
 const c=cos(b.yaw),s=sin(b.yaw)
 const across=c*dx+s*dz,along=s*dx-c*dz
 const tip=smooth(.073,.542,r.age)
 const lateral=.236+tip*(.043+.514*Math.abs(sin(w.yaw-b.yaw)))
 const end=.234+tip*(.034+.493*Math.abs(cos(w.yaw-b.yaw)))
 const side=b.width+lateral-Math.abs(across),face=b.half+end-Math.abs(along)
 if(face<=0)return
 const flank=impactSide||Math.sign(across)||r.turn
 const before=.236+smooth(.073,.542,r.oldAge??r.age)*(.043+.514*Math.abs(sin((r.oldYaw??w.yaw)-b.yaw)))
 const slide=Math.max(0,before-lateral+flank*(c*(r.stepX??0)+s*(r.stepZ??0)))
 if(side+slide<=0)return
 const front=Math.sign(along)||Math.sign(b.speed)||1
 const move=(x:number,z:number)=>{
  const steps=Math.ceil(Math.hypot(x,z)/.139)
  if(steps>19)return
  for(let j=0;j<steps;j++){
   const px=w.x+x/steps,pz=w.z+z/steps
   if(!attempt(i,w,r,px,pz,true))break
  }
 }
 // Keep the same side when passing across a short motorbike in one
 // tick. On a narrow pavement try the other axis if a wall blocks us.
 const short=(face>1.13&&side<.33)||Math.sign(b.speed)!==front&&face>.264
 if(short){if(side>0)move(c*side*flank,s*side*flank)}
 else{
  // Slide off the curved end. The sideways impulse is proportional to
  // residual travel, not a jump to the nearest face at the next tick.
  const drift=.389
  // Integrate up to the moment the combination of free slide and
  // panel motion clears the corner, even midway through this tick.
  const push=face*Math.min(1,(side+slide)/(slide+face*drift))
  move((s*front+c*flank*drift)*push,(-c*front+s*flank*drift)*push)
 }
 const x=w.x-b.x,z=w.z-b.z
 const alt=short?b.half+end-Math.abs(s*x-c*z):b.width+lateral-Math.abs(c*x+s*z)
 const gap=short?b.width+lateral-Math.abs(c*x+s*z):b.half+end-Math.abs(s*x-c*z)
 if(gap>.036&&alt>0){
  if(short)move(s*alt*front,-c*alt*front)
  else move(c*alt*flank,s*alt*flank)
 }
}

// A narrow wheel reaches a walker before the grips do. Move a standing
// pedestrian out of the sweep progressively, using the same curb, wall
// and crowd checks as a normal sidestep. A blocked flank means the
// rider must yield rather than push a person through a solid barrier.
export function sidestep(i:Island,w:Walker,r:Response,b:Body,slim:boolean){
 const c=cos(b.yaw),s=sin(b.yaw),u=w.x-b.x,v=w.z-b.z
 const x=c*u+s*v,z=s*u-c*v
 const arch=slim?smooth(.829,b.half+.219,Math.abs(z)):0
 const beam=lerp(b.width,b.model===9?.092:.061,arch)
 const side=beam+.236-Math.abs(x),end=b.half+.237-Math.abs(z)
 if(side<=.002||end<=.002)return true
 const flank=side<end||slim&&Math.abs(x)>.215
 const turn=Math.sign(x)||r.turn,ahead=Math.sign(z)||Math.sign(b.speed)||1
 const push=flank?side:end
 if(push>.152)return false
 const steps=Math.ceil(push/.066)
 for(let k=0;k<steps;k++){
  const dx=flank?c*turn:s*ahead,dz=flank?s*turn:-c*ahead
  if(!attempt(i,w,r,w.x+push*dx/steps,w.z+push*dz/steps,false))return false
 }
 return true
}

export function deflect(w:Walker,r:Response,b:Body,side:number){
 const c=cos(b.yaw),s=sin(b.yaw)
 const speed=Math.abs(b.speed)
 const gap=clamp(b.width+.28-Math.abs((w.x-b.x)*c+(w.z-b.z)*s),.1,1.65)
 const toss=(.734+Math.min(8.24,2.47+speed*.165)*Math.sqrt(gap))*side
 const push=clamp(1.291+speed*.691,2.64,20.8)*Math.sign(b.speed)
 r.vx=c*toss+s*push
 r.vz=s*toss-c*push
 r.direction=Math.atan2(r.vx,-r.vz)
}

function walk(i:Island,w:Walker,r:Response,dt:number,aim:number,speed:number){
 w.speed=decay(w.speed,speed,12.427,dt)
 const travel=Math.min(.188,w.speed*dt)
 const goal=turn(w.yaw,aim,13,dt)
 for(const angle of alternatives){
  const yaw=aim+angle*r.turn,x=w.x+sin(yaw)*travel,z=w.z-cos(yaw)*travel
  if(attempt(i,w,r,x,z,false)){
   w.yaw=angle===0?goal:turn(w.yaw,yaw,16,dt)
   r.direction=turn(r.direction,yaw,5.2,dt)
   return
  }
 }
 w.yaw=goal
 w.speed=decay(w.speed,0,36,dt)
}

export function moveBystander(i:Island,w:Walker,r:Response,dt:number){
 if(r.kind==='fall'){
  const n=Math.max(1,Math.ceil(Math.hypot(r.vx,r.vz)*dt/.154))
  for(let j=0;j<n;j++)if(!attempt(i,w,r,w.x+r.vx*dt/n,w.z+r.vz*dt/n,true))break
  return
 }
 const run=r.kind==='flee'
 const escape=heading(r.source,w)
 const dir=run?r.direction+wrap(escape-r.direction)*.224:r.direction
 walk(i,w,r,dt,dir,r.power)
}

// Return to the nearest continuous part of the walker's own path. Without
// this projection, recovering victims pop back to the point of impact.
function reconnect(w:Visitor,r:Response){
 const trail=w.trail,q=trail.knots
 let best=Infinity,along=w.along,side=w.across
 for(let j=0;j+1<q.length;j++){
  const a=q[j],b=q[j+1],t=project(w,a,b)
  const x=w.x-lerp(a.x,b.x,t),z=w.z-lerp(a.z,b.z,t)
  const d=x*x+z*z
  if(d>=best)continue
  best=d
  along=lerp(a.d,b.d,t)
  side=clamp(x*lerp(a.rx,b.rx,t)+z*lerp(a.rz,b.rz,t),-trail.width,trail.width)
 }
 w.along=along;w.across=side
 trail.sample(along,side,r.home)
 w.way=cos(w.yaw-r.home.yaw)>0?1:-1
 w.view=r.home.yaw+(w.way>0?0:Math.PI)
}
export function rejoin(i:Island,w:Walker,r:Response,dt:number){
 const guest='trail' in w?w as Visitor:undefined
 if(guest&&(r.age<=dt||Math.floor(r.age)!==Math.floor(r.age-dt)))reconnect(guest,r)
 const d=dist(w,r.home)
 if(d<.086)return true
 if(d>1&&r.age>r.duration&&dist2(w,i.p)>32**2)return true
 walk(i,w,r,dt,heading(w,r.home),clamp(d*2,.468,1.785))
 return false
}
