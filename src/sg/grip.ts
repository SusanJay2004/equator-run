import * as T from 'three'
import type {Performer} from './performer'
import {B} from './cut'
import {clamp} from '../math'

// Analytic two-link arm solvers in the driver's local bind space. The
// wrist follows the actual wheel transform so road banking, full lock
// and camera animation use exactly the same contact points.
const shoulder=new T.Vector3(),target=shoulder.clone(),elbow=shoulder.clone()
const dir=shoulder.clone(),pole=shoulder.clone(),reach=shoulder.clone(),rest=shoulder.clone()
const frame=new T.Matrix4()
const armQ=new T.Quaternion(),torsoQ=new T.Quaternion(),foreQ=new T.Quaternion()
const gloveQ=new T.Quaternion(),bias=new T.Quaternion(),euler=new T.Euler()
export function handAnchor(o:T.Object3D,s:number,v:T.Vector3){
 return v.set(.166*s,.033,0).applyQuaternion(o.quaternion).add(o.position)
}
export function grip(m:Performer,o:T.Object3D,width=.166,raise=.033,tilt=1.733) {
 const b=m.flex
 const fit=m.group.scale.x
 frame.identity()
 for(const j of [B.pelvis,B.waist,B.chest]){
  b[j].updateMatrix()
  frame.multiply(b[j].matrix)
 }
 torsoQ.setFromRotationMatrix(frame)
 for(let i=0;i<2;i++){
  const s=i?1:-1
  const n=B.armL+4*i,arm=b[n],fore=b[n+1],wrist=b[n+2],digits=b[n+3]
  shoulder.copy(arm.position).applyMatrix4(frame)
  target.set(width*s,raise,0).applyQuaternion(o.quaternion).add(o.position).sub(m.group.position).multiplyScalar(1/fit)
  gloveQ.copy(o.quaternion).multiply(bias.setFromEuler(euler.set(tilt,0,.219*s,'YXZ')))
  reach.set(.026*s,.089,.005).applyQuaternion(gloveQ)
  target.add(reach)
  const l=fore.position.length(),r=wrist.position.length()
  dir.subVectors(target,shoulder)
  const span=clamp(dir.length(),.059,l+r-.0001)
  dir.normalize()
  const along=(l*l+span*span-r*r)/(2*span)
  const height=Math.sqrt(Math.max(0,l*l-along*along))
  pole.set(s*.474,-1,.263)
  pole.addScaledVector(dir,-dir.dot(pole)).normalize()
  elbow.copy(shoulder).addScaledVector(dir,along).addScaledVector(pole,height)
  target.copy(shoulder).addScaledVector(dir,span)
  armQ.setFromUnitVectors(rest.copy(fore.position).normalize(),reach.subVectors(elbow,shoulder).normalize())
  foreQ.setFromUnitVectors(rest.copy(wrist.position).normalize(),reach.subVectors(target,elbow).normalize())
  arm.quaternion.copy(torsoQ).invert().multiply(armQ)
  fore.quaternion.copy(armQ).invert().multiply(foreQ)
  wrist.quaternion.copy(foreQ).invert().multiply(gloveQ)
  digits.rotation.set(.141,0,-s*1.477)
 }
}
