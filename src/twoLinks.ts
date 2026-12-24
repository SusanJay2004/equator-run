import * as T from 'three'
import {clamp,max} from './math'

const joint=new T.Vector3(),unit=new T.Vector3()
// Two rigid links solve either the knee (bending forward) or the elbow
// (down and out). Chainring and bars own the two ends of each pose.
export function linkJoint(a:T.Vector3,b:T.Vector3,hint:T.Vector3,l:number,r:number){
 unit.subVectors(b,a)
 const d=max(.00001,unit.length()),h=clamp((l*l-r*r+d*d)/(2*d),0,d)
 unit.normalize()
 hint.addScaledVector(unit,-hint.dot(unit)).normalize()
 const height=Math.sqrt(max(.000013,l*l-h*h))
 return joint.copy(a).addScaledVector(unit,h).addScaledVector(hint,height)
}
