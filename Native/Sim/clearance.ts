import {B} from '../../src/sg/cut'
import type {Performer,Action} from '../../src/sg/performer'
import type {Body} from '../../src/sg/traffic'
import type {Pavement} from '../../src/sg/pavement'
import {footing,type Footing} from '../../src/sg/stride'
import {clamp,smooth,lerp} from '../../src/math'

// Unit vector pointing out from the hip towards the obstruction, in
// actor space (+X to the right, -Z forwards). All distances are metres.
export type Barrier={x:number;z:number;range:number}
type Origin={x:number;y:number;z:number;yaw:number}
export function beside(p:Origin,mesh:Pavement,blocks:readonly Body[],cars:readonly Body[],roof?:Body):Barrier|undefined{
 const radius=.912
 const h=mesh.bump(p.x,p.y,p.z,radius,.347,1.72,true)
 let range=radius-h.push,ux=-h.x,uz=-h.z
 for(const group of [blocks,cars])for(const b of group){
  if(b===roof||b.y-p.y>1.69||p.y-b.y>(b.half>4?4.25:1.42))continue
  const dx=b.x-p.x,dz=b.z-p.z
  if(Math.abs(dx)>b.half+b.width+range||Math.abs(dz)>b.half+b.width+range)continue
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  const x=dx*c+dz*s,z=dz*c-dx*s
  const a=x-clamp(x,-b.width,b.width),t=z-clamp(z,-b.half,b.half)
  const d=Math.hypot(a,t)
  if(d<.081||d>=range)continue
  ux=(a*c-t*s)/d;uz=(a*s+t*c)/d
  range=d
 }
 if(range>=radius||range<.081)return
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 return {x:c*ux+s*uz,z:c*uz-s*ux,range}
}

// Fold the final swing as the sole reaches a wall. The leg on the
// ground keeps its anchor. A wall parallel to the path should not
// interrupt the cadence or prevent the player going through a doorway.
export function shorten(p:Action,w:Barrier,id:number):Action{
 const {x,z,range}=w
 const pressure=1-smooth(.249,.864,range)
 if(!pressure)return p
 const side=p.axisX??0,front=p.axisF??1
 const along=Math.abs(x*side-z*front)
 const close=pressure*(.28+.72*smooth(.125,.821,along))
 const speed=lerp(p.speed,Math.min(1.082,p.speed),close)
 // Release the change of bearing while the avoiding foot is still
 // raised. When a vehicle clears the boot in one frame, the sole should
 // already be settling over its original contact, not twisting on it.
 const tuck=close*smooth(0,.38,close)
 const feet=[-1,1].map((sign,i)=>{
  const f:Footing=p.feet?.[i]??footing(p.phase,p.speed,sign,id,side,front)
  const idle=footing(p.phase,0,sign,id,side,front)
  const a=lerp(f.x,idle.x,tuck),b=lerp(f.ankle,idle.ankle,tuck)
  const open=lerp(f.open,idle.open,tuck)
  const toe=x*Math.sin(open)-z*Math.cos(open)
  const extra=Math.max(.149*toe,-.047*toe)+.061
  const over=Math.max(0,a*x+b*z+extra-range+.01)
  const ankle=b-over*z
  // Shift weight to the opposite foot before turning the toe in. The
  // shortened final step still clears the surface on a curb or a ramp.
  const heading=f.toe*(1-close*.82)
  const shift=smooth(.065,.527,close)*smooth(.45,1.591,p.speed)
  const lift=Math.max(f.lift||0,.041*shift*(1-smooth(.20,.435,f.cycle))*smooth(0,.056,f.cycle))
  return {...f,x:a-over*x,z:ankle-.043,ankle,open,toe:heading,lift,
   running:lerp(f.running,idle.running,close),plant:lerp(f.plant,idle.plant,close)}
 })
 return {...p,feet,speed,driveLean:(p.driveLean??0)*(1-close),crossLean:(p.crossLean??0)*(1-pressure)}
}

// The hip capsule stops before a wall but the upper body is still in
// follow-through. Account for a bent knee and the fingers past the wrist.
// Offset the pelvis, leaving the camera and the physical root untouched.
export function recoil(m:Performer,w:Barrier,speed:number){
 const {group,flex:b,scale}=m
 group.updateMatrixWorld(true)
 const e=group.matrixWorld.elements
 const dx=(e[0]*w.x+e[8]*w.z)/scale,dz=(e[2]*w.x+e[10]*w.z)/scale
 let reach=0
 const extent=(k:number,r:number,y=0,z=0)=>{
  const t=b[k].matrixWorld.elements
  const u=t[12]-e[12]+t[4]*y+t[8]*z,v=t[14]-e[14]+t[6]*y+t[10]*z
  reach=Math.max(reach,u*dx+v*dz+r)
 }
 for(let i=0;i<2;i++){
  extent(B.elbowL+4*i,.069)
  extent(B.wristL+4*i,.055)
  extent(B.pipL+3*i,.042)
  extent(B.dipL+3*i,.038)
  extent(B.kneeL+3*i,.079)
  extent(B.ankleL+3*i,.055,-.074,-.149)
  extent(B.ankleL+3*i,.061,-.066,.047)
 }
 extent(B.crown,.139)
 // Reserve space for the near shoulder throughout a stride. Reacting
 // only to the closest fingertip shakes both feet on every arm swing.
 const sleeve=(.37+.069*smooth(1.71,4.368,speed))*scale*smooth(.51,.98,Math.abs(w.x))
 const limit=.5*(reach+sleeve+Math.hypot(reach-sleeve,.026))
 const push=clamp(limit-w.range+.004,0,.222)/scale
 b[B.pelvis].position.x-=w.x*push
 b[B.pelvis].position.z-=w.z*push
}
