import * as T from 'three'
import {clamp} from '../math'
import {B} from './cut'
import type {Performer} from './performer'

const upper=new T.Vector3(),lower=new T.Vector3(),pole=new T.Vector3(),aim=new T.Vector3()
const target=new T.Quaternion(),tmp=new T.Quaternion()
/** Two-link solve to the centre of the closed hand. Target and elbow pole
 * are in the avatar's frame, in metres, independent of the actor's scale.
 * The hand is kept in line with the forearm when the blend reaches one. */
export function grasp(body:Performer,side:number,x:number,y:number,z:number,blend:number,ex:number,ey:number,ez:number){
 const b=body.flex,j=side===1?B.armR:B.armL,arm=b[j],joint=b[j+1],wrist=b[j+2]
 const root=b[B.chest]
 root.updateWorldMatrix(true,false)
 aim.set(x,y,z).divideScalar(body.scale).applyMatrix4(body.group.matrixWorld)
 root.worldToLocal(aim).sub(arm.position)
 root.getWorldQuaternion(tmp)
 body.group.getWorldQuaternion(target)
 pole.set(ex,ey,ez).applyQuaternion(tmp.invert().multiply(target))
 const u=joint.position.length(),v=lower.copy(wrist.position).add(b[j+3].position).length()
 const d=clamp(aim.length(),Math.abs(u-v)+.0003,u+v-.0003)
 const proj=(d*d+u*u-v*v)/(2*d)
 aim.normalize()
 pole.addScaledVector(aim,-aim.dot(pole)).normalize()
 upper.copy(aim).multiplyScalar(proj).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-proj*proj)))
 aim.multiplyScalar(d).sub(upper).normalize()
 target.setFromUnitVectors(pole.copy(joint.position).normalize(),upper.normalize())
 arm.quaternion.slerp(target,blend)
 target.setFromUnitVectors(lower.normalize(),aim.applyQuaternion(tmp.copy(target).invert()))
 joint.quaternion.slerp(target,blend)
 wrist.quaternion.slerp(target.identity(),blend)
}
