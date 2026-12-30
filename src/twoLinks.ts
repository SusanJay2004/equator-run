import * as T from 'three'
import {clamp,max} from './math'

const joint=new T.Vector3(),unit=new T.Vector3()
// Two rigid links solve either the knee (bending forward) or the elbow
// (down and out). Chainring and bars own the two ends of each pose.
export function linkJoint(a:T.Vector3,b:T.Vector3,hint:T.Vector3,l:number,r:number){
 unit.subVectors(b,a)
 // A target beyond the limb can rotate the joint but never lengthen it.
 // Clamp to the annulus of reach, including the inner folded limit.
 const length=unit.length()
 if(length<1e-8)unit.set(0,-1,0)
 else unit.multiplyScalar(1/length)
 const d=clamp(length,max(.00001,Math.abs(l-r)),l+r)
 const h=clamp((l*l-r*r+d*d)/(2*d),-l,l)
 hint.addScaledVector(unit,-hint.dot(unit))
 if(hint.lengthSq()<1e-12){
  if(Math.abs(unit.x)<.8)hint.set(1,0,0)
  else hint.set(0,0,1)
  hint.addScaledVector(unit,-hint.dot(unit))
 }
 hint.normalize()
 const height=Math.sqrt(max(0,l*l-h*h))
 return joint.copy(a).addScaledVector(unit,h).addScaledVector(hint,height)
}
