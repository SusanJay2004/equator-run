import {abs,clamp,cos,hypot,max,min,offset,sin,smooth,wrap,type Pose} from '../math'
import {Bumper} from './bumper'
import {dimensions,playerSize,streetRadius} from './vehicleSize'
import type {Body,Commuter} from './traffic'
import type {Footing} from './footing'
import {deform,factory,type Dent} from '../finish'

/** Return the shortest exit vector along either box's axes.
 * Include orientation for buses alongside cars in an adjacent lane. */
export function separation(a:Body,b:Body){
 const x=a.x-b.x,z=a.z-b.z
 const c=abs(cos(a.yaw-b.yaw)),s=abs(sin(a.yaw-b.yaw))
 let best=Infinity,nx=0,nz=0
 for(let i=0;i<2;i++){
  const f=i?b:a,g=i?a:b
  const vx=sin(f.yaw),vz=-cos(f.yaw)
  const ax=x*vx+z*vz,az=-x*vz+z*vx
  const u=f.half+c*g.half+s*g.width-abs(ax),v=f.width+s*g.half+c*g.width-abs(az)
  if(u<=0||v<=0)return
  if(u<best){best=u;nx=ax>0?vx:-vx;nz=ax>0?vz:-vz}
  if(v<best){best=v;nx=az>0?-vz:vz;nz=az>0?vx:-vx}
 }
 return {x:nx,z:nz,push:best}
}
// Loaded mass, kg. The player can swap into a traffic model, so the two
// sides of the contact share the same table. Linear velocities are m/s.
const mass=[1490,2180,1140,1550,1340,1630,1750,3210,16200,282,428,93,1470,11400,1490,1650,2040,1410]
export const kg=(id?:number)=>mass[id??0]??1580
export interface Slide{
 x:number;z:number;spin:number;age:number;force:number
}
export interface Movable{
 mobile?:boolean
 pitch?:number;roll?:number
 slide?:Slide
 rolling?:{from:Pose;wheel:number;turn:number}
 parkedOwner?:Pose&{durability:number;dents?:Dent}
}
export function parkedPitch(f:Footing,u:Pose){
 const h=(n:number)=>{
  const v=offset(u,u.yaw,n)
  return clamp(f.at(v.x,v.z,u.y,.369)-u.y,-.311,.311)
 }
 return Math.atan2(h(1.33)-h(-1.33),2.66)
}
export function rollingSpeed(b:Body,x:number,z:number){
 const s=b.slide
 return s?s.x*x+s.z*z:b.speed*(sin(b.yaw)*x-cos(b.yaw)*z)
}

// Return the change in the incident body's normal speed. Point contacts
// impart angular momentum, a centred bumper-to-bumper strike does not.
export function transmit(a:Body,b:Body,nx:number,nz:number,closing:number){
 if(!b.mobile)return closing*1.081
 const ma=kg(a.model),mb=kg(b.model)
 const s=b.slide??={x:b.speed*sin(b.yaw),z:-b.speed*cos(b.yaw),spin:0,age:0,force:0}
 const side=abs(nx*cos(b.yaw)+nz*sin(b.yaw))
 const length=b.half*side+b.width*Math.sqrt(max(0,1-side*side))
 const arm=clamp(((a.z-b.z)*nx-(a.x-b.x)*nz)*.65,-length,length)
 const inertia=mb*(b.half*b.half+b.width*b.width)/3
 const rebound=.045+.12*smooth(.9,12,closing)
 const j=(1+rebound)*closing/(1/ma+1/mb+arm*arm/inertia)
 s.x-=nx*j/mb;s.z-=nz*j/mb
 s.spin=clamp(s.spin+arm*j/inertia,-3.46,3.46)
 s.age=0;s.force=max(s.force,j/mb)
 if(b.parkedOwner&&closing>2.4){
  const v=b.parkedOwner
  v.durability=max(2,v.durability-min(33,max(0,j/mb-1)*1.48))
  deform(v.dents??=factory(),closing,b.yaw,nx,nz,(a.x-b.x)*sin(b.yaw)-(a.z-b.z)*cos(b.yaw))
 }
 return j/ma
}

// Roof, sloping windscreen and bonnet. The angle and local height come
// from the same profile used to cut the panes for each vehicle shell.
const skins=mass.map((_,id)=>dimensions(id))
const tops=mass.map((_,id)=>playerSize(id)[2])
export function roofLevel(b:Body,x:number,z:number,fixtures=true,radius=0){
 const id=b.model
 if(id===undefined||!b.mobile||id>=9&&id<=11)return undefined
 const s=sin(b.yaw),c=cos(b.yaw),long=c*(z-b.z)-s*(x-b.x),side=(x-b.x)*c+(z-b.z)*s
 if(abs(long)>b.half+.089||abs(side)>b.width+.065)return undefined
 const d=skins[id]
 if(!d)return undefined
 const pitch=b.pitch??0,roll=b.roll??0
 const base=b.y-pitch*long+roll*side
 if(id===8||id===13)return base+tops[id]-.044
 // Match the transverse dome and the longitudinal roof cuts in bodies.ts.
 // The envelope includes antennae and beacons. Only the sole immediately
 // over a fixture needs to step up, the camera follows the smoother deck.
 const van=id===7,suv=id===1||id===16,exotic=id===17,retro=id===4
 const w=d.beam*(van?.901:suv?.782:exotic?.633:.694)
 // For the root, use the highest surface under the stance. A shoe
 // samples its own tread at full resolution (zero radius).
 const across=max(0,abs(side)-radius)
 const u=clamp(across/(w*1.024)),edge=(retro?.048:van?.065:.121)*u*u
 const a=d.roof0+edge,z1=d.roof1-edge
 const t=clamp((long-a)/(z1-a))
 const curve=.04*u*u+.039*u**6+(van?.013:.053)*(2*t-1)**2
 const high=d.height-curve+(!van&&!retro?.007:.001)
 const slope=clamp((long-d.glass0)/(a-d.glass0))*clamp((d.glass1-long)/(d.glass1-z1))
 const crest=(suv?.019:exotic?.112:.037)*Math.exp(-(((long-d.front)/.412)**2))
 const tail=(exotic?.094:.035)*Math.exp(-(((long-d.back)/.366)**2))
 const low=d.shoulder+(d.belt-d.shoulder)*smooth(-d.half,d.glass0,long)+
  (d.tail-d.belt)*smooth(.21,d.half,long)+.027*(1-u*u)+crest+tail
 const outer=smooth(w*.992,d.beam*.949,across)
 const roof=low+(high-low)*slope+(van?.018:.036)*sin(Math.PI*slope)
 let y=roof+(low-roof)*outer
 if(fixtures&&(id===5||id===6)){
  const ledge=(id===5?.2955:.526)
  const factor=smooth(ledge+.133,ledge+.056,abs(side))*smooth(.255,.183,abs(long-.043))
  y+=(d.height+(id===5?.170:.137)-y)*factor
 }
 return base+y
}

const hull=new Bumper()
function safe(q:Body,f:Footing){
 if(f.wet(q.x,q.z,q.y))return false
 const y=f.wheel(q.x,q.z,q.y)
 if(abs(y-q.y)>.224)return false
 q.y=y
 const top=tops[q.model??0]??1.68
 return !f.mesh?.bump(q.x,q.y,q.z,q.width,.302,top,false,hull.set(q,q.half,q.width)).push
}

// After a hit the lane follower relinquishes the body. Sweep the outer
// corner in small steps against the world, pedestrians use the same old
// and new poses later in the tick. A secondary impact can set a queue
// in motion, but cannot teleport it across another car or a wall.
export function slideVehicles(dt:number,f:Footing,cars:readonly Commuter[],blocks:readonly Body[],rider?:Body){
 if(!cars.some(c=>c.slide)&&!blocks.some(c=>c.slide))return
 const all:Body[]=[...blocks,...cars]
 // Do not give a full extra tick of motion to a body first struck
 // midway through this sweep. The contact frame ends at its bumper.
 const moving=all.filter(c=>c.slide)
 for(const c of moving){
  const s=c.slide
  if(!s)continue
  s.age+=dt
  const car='route' in c?c as Commuter:undefined
  if(c.parkedOwner){
   const m=c.rolling??={from:{x:0,y:0,z:0,yaw:0},wheel:0,turn:0}
   m.from.x=c.x;m.from.y=c.y;m.from.z=c.z;m.from.yaw=c.yaw;m.turn=0
  }
  const speed=hypot(s.x,s.z)
  if(speed<.018&&abs(s.spin)<.017){
   c.speed=s.x=s.z=s.spin=0
   if(!car)c.slide=undefined
   else if(!car.held&&s.force<2.9&&s.age>1.8&&!car.damage?.wounded){
    // A light tap can be corrected once clear. Leave serious wrecks
    // parked until out of sight rather than snapping them to the spline.
    const r=car.route
    let near=Infinity,forward=0
    for(let n=0;n<=26;n++){
     r.sample(r.progress+n*.14,car.here)
     const d=hypot(c.x-car.here.x,c.z-car.here.z)
     if(d<near){near=d;forward=n*.14}
    }
    r.sample(r.progress+forward,car.here)
    r.sample(r.progress+forward+1.2,car.ahead)
    const dir=Math.atan2(car.ahead.x-car.here.x,car.here.z-car.ahead.z)
    if(near<2.4){
     const u=min(1,dt*.62/max(.01,near))
     const q={...c,x:c.x+(car.here.x-c.x)*u,z:c.z+(car.here.z-c.z)*u,yaw:c.yaw+clamp(wrap(dir-c.yaw),-dt,dt)}
     if(safe(q,f)&&!all.some(o=>o!==c&&abs(o.y-q.y)<2.1&&separation(q,o))){
      c.x=q.x;c.z=q.z;c.y=q.y;c.yaw=q.yaw
      if(near<.027&&abs(wrap(dir-c.yaw))<.031){r.advance(forward);c.slide=undefined}
     }
    }
   }
   continue
  }
  const n=max(1,Math.ceil((speed+abs(s.spin)*(c.half+c.width))*dt/.133))
  const step=dt/n
  const q:Body={x:c.x,y:c.y,z:c.z,yaw:c.yaw,width:c.width,half:c.half,speed:c.speed,model:c.model}
  for(let j=0;j<n;j++){
   q.x=c.x+s.x*step;q.z=c.z+s.z*step;q.yaw=wrap(c.yaw+s.spin*step)
   if(!safe(q,f)){s.x*=-.084;s.z*=-.084;s.spin*=.14;break}
   let stop=false
   for(const b of all){
    if(b===c||c===rider&&b===blocks[0]||abs(b.y-q.y)>2.094)continue
    const d=c.half+b.half+1.2
    if(abs(b.x-q.x)>d||abs(b.z-q.z)>d)continue
    const normal=separation(q,b)
    if(!normal)continue
    const {x,z}=normal
    const v=rollingSpeed(b,x,z)-s.x*x-s.z*z
    if(v>.002){
     const recoil=transmit(c,b,x,z,v)
     s.x+=x*recoil;s.z+=z*recoil
     s.spin*=.58
    }
    // Tangential movement may continue along the side of the obstacle.
    if((separation(c,b)?.push??0)<normal.push){
     q.x+=x*(normal.push+.001);q.z+=z*(normal.push+.001)
     if((q.x-c.x)*s.x+(q.z-c.z)*s.z<0||!safe(q,f)){stop=true;break}
    }
   }
   if(stop)break
   c.x=q.x;c.z=q.z;c.y=q.y;c.yaw=q.yaw
   if(car)car.wheel+=rollingSpeed(c,sin(c.yaw),-cos(c.yaw))*step/streetRadius(car.model)
  }
  const pace=hypot(s.x,s.z)
  const braking=(c.parkedOwner?4.53:3.72)+.024*pace
  const drag=max(0,1-dt*braking/max(.001,pace))
  s.x*=drag;s.z*=drag;s.spin*=Math.exp(-2.924*dt)
  c.speed=rollingSpeed(c,sin(c.yaw),-cos(c.yaw))
  if(c.parkedOwner){
   const v=c.parkedOwner,t=c.rolling!
   t.turn=((c.x-t.from.x)*sin(c.yaw)-(c.z-t.from.z)*cos(c.yaw))/streetRadius(c.model??0)
   t.wheel+=t.turn
   c.pitch=parkedPitch(f,c)
   v.x=c.x;v.y=c.y;v.z=c.z;v.yaw=c.yaw
  }
 }
}
