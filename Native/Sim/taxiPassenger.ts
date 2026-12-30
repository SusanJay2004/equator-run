import * as T from 'three'
import {clamp,dist,lerp,smooth} from '../../src/math'
import type {NightCab} from '../../src/sg/life/nightCab'
import type {Driver} from './driver'
import type {SceneProps} from './sceneProps'

const base=new T.Quaternion(),shake=new T.Quaternion(),euler=new T.Euler(),local=new T.Vector3()
const delta=new T.Vector3()
// Sample the same fixed-step interpolation and suspension as Motor.move.
// A 60 Hz one-tick mismatch alone is half a metre at 108 km/h.
export function taxiPassenger(scene:SceneProps,g:Driver,r:NightCab){
 const {i}=g,p=i.sampleDriver(clamp(g.remainder*60)),trip=r.trip
 // The taxi stops to open its left front door. Put one warm lamp under
 // the headliner and the puddle light in the moving door. Both ride on
 // the same interpolated suspension as the occupant and bodywork.
 if(i.door>.014){
  const opening=smooth(.014,.728,i.door)
  const power=opening*(.372+.628*(1-smooth(-4,9,i.sky.sun.alt)))
  base.setFromEuler(euler.set(p.grade,-p.yaw,p.bank,'YXZ'))
  base.multiply(shake.setFromEuler(euler.set(p.pitch*.436,0,p.roll*.57,'ZXY')))
  const source=(id:number,x:number,h:number,z:number,lm:number,r:number,size:number)=>{
   local.set(x,h,z).applyQuaternion(base)
   delta.set(p.x,p.y+p.heave,p.z).add(local)
   scene.lamp(id,delta,delta.y,0xffe4c2,lm*power,r,size)
  }
  source(81394,-.676,1.312,-.815,23.1,1.88,.183)
  const a=1.19*i.door
  source(81395,-.893-.796*Math.sin(a),.368,-.947+.796*Math.cos(a),4.29,.938,.103)
 }
 const q=trip.passenger(p)
 if(dist(p,q)>145||q.seat>.94&&i.follow.hide)return
 const curb=trip.arrivals===0||trip.phase==='board'?trip.fare.pick.ped:trip.fare.finish.ped
 const here=i.pavement.at(curb.x,curb.z,curb.y,.48)
 const kerb=Math.abs(curb.y-here)<.49?here:curb.y
 const y=lerp(kerb,p.y,smooth(.419,1.638,q.t))
 const w=scene.actor(360072+trip.n,q,y,q.yaw,undefined,q.gaze)
 w.speed=q.speed;w.phase=q.step;w.style=trip.n+3
 const fit=smooth(1.579,2.629,q.t)
 if(q.t<=1.04){w.board=undefined;return}
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),x=q.x-p.x,z=q.z-p.z
 base.setFromEuler(euler.set(p.grade*fit,-p.yaw,p.bank*fit,'YXZ'))
 shake.setFromEuler(euler.set(p.pitch*.436*fit,0,p.roll*.57*fit,'ZXY'))
 base.multiply(shake)
 local.set(x*c+z*s,0,z*c-x*s).applyQuaternion(base)
 delta.set(p.x,y+p.heave*fit,p.z).add(local)
 const frame=w.board??={fold:0,duck:0,progress:0,tilt:new T.Quaternion()}
 w.x=delta.x;w.y=delta.y;w.z=delta.z
 frame.tilt.copy(base).multiply(shake.setFromEuler(euler.set(0,p.yaw-q.yaw,0)))
 frame.fold=q.fold;frame.duck=q.duck;frame.progress=q.t
}
