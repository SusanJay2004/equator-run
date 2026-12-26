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
const armQ=new T.Quaternion(),torsoQ=new T.Quaternion(),foreQ=new T.Quaternion(),chestInv=new T.Quaternion()
const gloveQ=new T.Quaternion(),bias=new T.Quaternion(),euler=new T.Euler()
export function handAnchor(o:T.Object3D,s:number,v:T.Vector3){
 return v.set(.166*s,.033,0).applyQuaternion(o.quaternion).add(o.position)
}
export function ribcage(m:Performer){
 const b=m.flex
 frame.identity()
 for(const j of [B.pelvis,B.waist,B.chest]){
  b[j].updateMatrix()
  frame.multiply(b[j].matrix)
 }
 torsoQ.setFromRotationMatrix(frame)
 chestInv.copy(torsoQ).invert()
 return frame
}
export function curlDigits(m:Performer,i:number){
 const b=m.flex,s=i?1:-1
 const a=B.pipL+i*3
 const grip=clamp(-s*b[B.fingerL+4*i].rotation.z/.87)
 b[a].rotation.set(0,0,-s*grip*(.88+.391*grip))
 b[a+1].rotation.set(0,0,-s*grip*(.778+.781*grip))
 b[a+2].rotation.set(-.092*grip,.801*s*grip,.223*s*grip)
}
export function placeHands(m:Performer,i:number,p:T.Vector3,rotation:T.Quaternion,weight=1,curl=1.477,out=.474,depth=.263){
 const b=m.flex
 const s=i?1:-1
 const n=B.armL+4*i,arm=b[n],fore=b[n+1],wrist=b[n+2],digits=b[n+3]
 shoulder.copy(arm.position).applyMatrix4(frame)
 target.copy(p);gloveQ.copy(rotation)
 reach.set(.026*s,.089,.005).applyQuaternion(gloveQ)
 target.add(reach)
 const l=fore.position.length(),r=wrist.position.length()
 dir.subVectors(target,shoulder)
 // At full lock the outer shoulder slides forward on the rib cage.
 // Do not lengthen the forearm or detach the wrist from the bars.
 const gap=dir.length()
 const reachOut=weight*clamp(gap-(l+r-.018),0,.042)
 dir.normalize()
 if(reachOut>0){
  arm.position.addScaledVector(rest.copy(dir).applyQuaternion(chestInv),reachOut)
  shoulder.addScaledVector(dir,reachOut)
 }
 const span=clamp(gap-reachOut,.059,l+r-.0001)
 const along=(l*l+span*span-r*r)/(2*span)
 const height=Math.sqrt(Math.max(0,l*l-along*along))
 pole.set(s*out,-1,depth)
 pole.addScaledVector(dir,-dir.dot(pole)).normalize()
 elbow.copy(shoulder).addScaledVector(dir,along).addScaledVector(pole,height)
 target.copy(shoulder).addScaledVector(dir,span)
 armQ.setFromUnitVectors(rest.copy(fore.position).normalize(),reach.subVectors(elbow,shoulder).normalize())
 foreQ.setFromUnitVectors(rest.copy(wrist.position).normalize(),reach.subVectors(target,elbow).normalize())
 arm.quaternion.slerp(torsoQ.copy(chestInv).multiply(armQ),weight)
 fore.quaternion.slerp(armQ.invert().multiply(foreQ),weight)
 wrist.quaternion.slerp(foreQ.invert().multiply(gloveQ),weight)
 digits.rotation.x+=weight*(.141-digits.rotation.x)
 digits.rotation.z+=weight*(-s*curl*.591-digits.rotation.z)
 curlDigits(m,i)
}
export function grip(m:Performer,o:T.Object3D,width=.166,raise=.033,tilt=1.614,bar:0|9|10|11=0) {
 const fit=m.group.scale.x
 ribcage(m)
 for(let i=0;i<2;i++){
  const s=i?1:-1
  target.set(width*s,raise,0).applyQuaternion(o.quaternion).add(o.position).sub(m.group.position).multiplyScalar(1/fit)
  gloveQ.copy(o.quaternion)
  if(bar===11){
   // Rest on the brake hoods. The drop beneath each hood runs fore/aft.
   rest.set(0,0,1)
   reach.set(-s*.008,-.003,.072).normalize()
   gloveQ.multiply(bias.setFromUnitVectors(rest,reach))
   euler.set(0,0,tilt*s)
  }else if(bar){
   // Match the sweep and drop of the two tubes in kiteFront and rattan.
   rest.set(1,0,0)
   if(bar===9)reach.set(1,-s*.12,s*.333)
   else reach.set(.146,-s*.002,s*.067)
   gloveQ.multiply(bias.setFromUnitVectors(rest,reach.normalize()))
   euler.set(tilt,Math.PI*.5*s,0,'XYZ')
  }else euler.set(tilt,0,Math.atan2(raise,width)*s,'ZXY')
  gloveQ.multiply(bias.setFromEuler(euler))
  // The wrist landmark for a fist is farther down the palm than
  // the centre of a round grip. Fit the four finger links and thumb
  // to the latter, without moving the fist or sidearm poses.
  const male=m.cut.male
  target.add(reach.set((male?.016:.009)*s,male?-.002:-.007,0).applyQuaternion(gloveQ))
  placeHands(m,i,target,gloveQ)
  const b=m.flex,j=B.pipL+3*i
  b[B.fingerL+4*i].rotation.set(male?.044:.037,0,-s*(male?.371:.31))
  b[j].rotation.z=-s*(male?1.089:1.051)
  b[j+1].rotation.z=-s*(male?1.092:1.13)
  b[j+2].rotation.set(male?.087:.124,s*.69,-s*.179)
 }
}
