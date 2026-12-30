import {clamp,cos,sin,lerp,smooth,heading} from '../../src/math'
import {holdingRoom} from '../../src/sg/life/career'
import {fromBench} from '../../src/sg/walkRig'
import {stepRate} from '../../src/sg/stride'
import type {Frame} from './desk'
import type {Driver} from './driver'

export const gateOpening=(left:number)=>1-smooth(1.94,3.074,left)

// Travel along a quarter-circle into the aisle, then pass the open
// gate in a straight line. Arc length drives the same gait as outdoors.
// The simulation stays at the checked interior anchor until release.
export function custodyShot(g:Driver,a:Frame){
 const {left,total}=g.career.custody!,t=total-left
 const m=g.resolve(),p=m.actor
 const {x,y,z}=holdingRoom
 const near=smooth(3.014,4.12,left)
 const transfer=.419*smooth(2.988,3.871,left)
 const move=Math.max(0,2.728-left),ramp=.418
 const run=1.451,accel=clamp(move/ramp)
 const d=run*(Math.max(0,move-ramp)+ramp*(accel**3-.5*accel**4))
 const curve=.899,angle=Math.min(Math.PI/2,d/curve),yaw=Math.PI/2+angle
 const px=x-1.189-transfer+curve*sin(angle)
 const pz=z-.531+curve*(1-cos(angle))+Math.max(0,d-curve*Math.PI*.5)
 p.group.rotation.set(0,-yaw,0,'YXZ')
 p.group.position.set(px,y,pz)
 a.place.set([-pz*100,px*100,y*100,0,0,sin(.5*yaw),cos(.5*yaw),p.scale])
 const clock=g.i.clock+g.remainder
 const phase=(p.id===1||p.id===2?1.518:.518)*Math.PI+stepRate(run)*d
 m.sample({street:true,clock,phase,speed:run*smooth(0,1,accel),
  pitch:-.153*near+.009,look:(.303+.145*sin(clock*.87))*near+.215*sin(2*angle)})
 if(near>0||transfer>0)fromBench(p,Math.max(near,smooth(0,.419,transfer)),transfer,.511,clock)
 a.rig.set(m.pack())
 const exit=1-smooth(.012,3.294,left)
 const camera={x:x+lerp(1.883+.174*cos(.69*t),1.144,exit),z:z-lerp(2.361+.127*sin(.55*t),2.877,exit)}
 const aim={x:lerp(px,x-.37,.076+.76*exit),z:lerp(pz,z+.39,.133+.614*exit)}
 const h=lerp(1.421,1.637,exit)
 const pitch=Math.atan2(lerp(1.186,1.359,exit)-h,Math.hypot(camera.x-aim.x,camera.z-aim.z))
 a.lens.set([-camera.z*100,camera.x*100,(y+h)*100,heading(camera,aim),pitch,0,lerp(41.7,47.6,exit)])
 a.hide=false;a.cockpit=false
}
