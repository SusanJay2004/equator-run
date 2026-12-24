import * as T from 'three'
import type {Pose} from '../../math'
import {sin,cos,offset,clamp} from '../../math'
import {B} from '../cut'
import type {Performer} from '../performer'

const point=new T.Vector3(),shoulder=point.clone(),wrist=point.clone(),d=point.clone(),up=point.clone(),a=point.clone()
const hinge=new T.Vector3(),arm=new T.Quaternion(),fore=new T.Quaternion(),local=new T.Quaternion(),chest=new T.Quaternion()
/** Aim the left palm at the chrome grip in the moving door's own frame,
 * maintaining both limb lengths as the wrist moves through its arc. */
export function touchDoor(actor:Performer,p:Pose,open:number,reach:number,inside:boolean){
 if(reach<.001)return
 const angle=-1.19*open,x=inside?.123:-.059,z=inside?.571:.696
 const q=offset(p,p.yaw,.846-x*(-sin(angle))-z*cos(angle),-.926+x*cos(angle)+z*sin(angle))
 const b=actor.flex,base=b[B.armL],lower=b[B.elbowL],hand=b[B.wristL]
 base.updateWorldMatrix(true,false)
 shoulder.setFromMatrixPosition(base.matrixWorld)
 base.parent!.getWorldQuaternion(chest)
 point.set(q.x,p.y+(inside?.779:.869),q.z)
 const f=actor.group.scale.x,l=f*lower.position.length(),r=f*(hand.position.length()+.078)
 d.subVectors(point,shoulder)
 const span=clamp(d.length(),Math.abs(l-r)+.005,l+r-.0002)
 d.normalize()
 const along=(span*span+l*l-r*r)/(2*span)
 up.set(-.42,-1,.311).applyQuaternion(actor.group.quaternion)
 up.addScaledVector(d,-d.dot(up)).normalize()
 hinge.copy(shoulder).addScaledVector(d,along).addScaledVector(up,Math.sqrt(Math.max(0,l*l-along*along)))
 wrist.copy(shoulder).addScaledVector(d,span)
 arm.setFromUnitVectors(a.copy(lower.position).normalize(),point.subVectors(hinge,shoulder).normalize())
 fore.setFromUnitVectors(a.copy(hand.position).normalize(),point.subVectors(wrist,hinge).normalize())
 base.quaternion.slerp(local.copy(chest).invert().multiply(arm),reach)
 lower.quaternion.slerp(local.copy(arm).invert().multiply(fore),reach)
 hand.rotation.z*=1-reach
 hand.rotation.x*=1-reach
 b[B.fingerL].rotation.z+=.71*reach
}
