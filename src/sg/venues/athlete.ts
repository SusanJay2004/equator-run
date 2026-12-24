import * as T from 'three'
import {linkJoint} from '../../twoLinks'
import {B} from '../cut'
import type {Performer} from '../performer'
import {clamp} from '../../math'

// Retarget articulated poses from the older sports controllers. Each
// controller still owns hand/foot targets and the instant of impact.
// The new bind skeleton has different limb lengths, so copying angles
// directly would leave the feet skating and the grip out of reach.
const base=new T.Vector3(),from=new T.Vector3(),tip=new T.Vector3(),bend=new T.Vector3(),hint=new T.Vector3(),axis=new T.Vector3(),rest=new T.Vector3()
const pad=new T.Vector3(),size=new T.Vector3(),q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),normal=new T.Vector3()
const up=new T.Vector3(0,1,0)

export class Athlete{
 readonly samples=Array.from({length:12},()=>new T.Matrix4())
 constructor(readonly body:Performer){}
 write(j:number,m:T.Matrix4){this.samples[j].copy(m)}
 solve(t:number,lift=.053,bat?:T.Mesh,yaw=0){
  const f=this.body,b=f.flex,k=this.samples,s=f.scale
  k[0].decompose(base,q0,size)
  base.y+=lift*s
  f.group.position.copy(base)
  f.group.rotation.set(0,0,0)
  b[0].position.set(0,0,0)
  b[0].quaternion.copy(q0)
  b[1].rotation.set(0,0,0)
  b[2].rotation.set(0,0,0)
  k[1].decompose(pad,q1,size)
  q2.copy(q0).invert().multiply(q1)
  b[3].quaternion.identity().slerp(q2,.22)
  b[4].quaternion.identity().slerp(q2,.78)
  const theta=Math.cos(yaw),along=Math.sin(yaw)
  for(let i=0;i<2;i++){
   const side=i?1:-1,leg=B.thighL+3*i,arm=B.armL+4*i
   from.set(side*f.cut.hip,0,.001).applyQuaternion(q0)
   k[10+i].decompose(tip,q3,size)
   tip.sub(base).multiplyScalar(1/s)
   hint.set(.315*side*theta+along,.23,.315*side*along-theta)
   this.link(leg)
   b[leg+2].quaternion.copy(q2).invert().multiply(q3)
   from.set(side*f.cut.ax,f.cut.shoulder-f.cut.pelvis,.001).applyQuaternion(q0)
   if(bat&&i===1){
    tip.copy(bat.position)
    // The grip seats 64 mm beyond the wrist, toward the palm.
    normal.subVectors(tip,axis.copy(from).multiplyScalar(s).add(base)).normalize()
    tip.addScaledVector(normal,-.064*s)
   }else{
    tip.set(0,-.286,0).applyMatrix4(k[i===1?9:5])
   }
   tip.sub(base).multiplyScalar(1/s)
   hint.set(side*.563*theta-.52*along,-1,.52*theta+side*.563*along)
   this.link(arm)
   b[arm+2].rotation.set(.011,-.171*side,0)
   b[arm+3].rotation.set(.122,0,-side*(i===1&&bat?1.21:.351))
   if(bat&&i===1){
    // Orient the fingers across the wrap. Never turn the shoulder to
    // follow the spin of the racquet face after a smash.
    normal.copy(up).applyQuaternion(bat.quaternion)
    normal.applyQuaternion(q2.invert())
    b[arm+2].rotation.y=clamp(Math.atan2(normal.x,normal.z),-.924,.832)
   }
  }
  f.face.glance(t)
 }
 private link(j:number){
  const b=this.body.flex
  const l=b[j+1].position.length(),r=b[j+2].position.length()
  axis.subVectors(tip,from)
  const d=axis.length()
  if(d>l+r-.0001)tip.copy(from).addScaledVector(axis,(l+r-.0001)/d)
  bend.copy(linkJoint(from,tip,hint,l,r))
  q1.copy(q0).invert()
  axis.subVectors(bend,from).applyQuaternion(q1).normalize()
  b[j].quaternion.setFromUnitVectors(rest.copy(b[j+1].position).normalize(),axis)
  q1.multiplyQuaternions(q0,b[j].quaternion)
  axis.subVectors(tip,bend).applyQuaternion(q2.copy(q1).invert()).normalize()
  b[j+1].quaternion.setFromUnitVectors(rest.copy(b[j+2].position).normalize(),axis)
  q2.multiplyQuaternions(q1,b[j+1].quaternion)
 }
}
