import * as T from 'three'
import {clamp} from './math'
const vec=new T.Vector3()
const low=new T.Vector3(0,-1,0)
const axis=new T.Vector3(),elbow=new T.Vector3(),palm=new T.Vector3(),inv=new T.Quaternion()
const upper=.273,lower=.285
// A shoulder with a pole vector and two fixed bone lengths. The elbow
// swings out of the body as the wrist comes back towards the face.
export function reachTo(j:T.Object3D,b:T.Object3D,s:number,x:number,y:number,z:number){
 const hand=palm.set(x,y,z).sub(j.position)
 const d=clamp(hand.length(),.061,upper+lower-.001)
 axis.copy(hand).normalize()
 hand.copy(axis).multiplyScalar(d)
 const along=(d*d+upper*upper-lower*lower)/(2*d)
 elbow.set(s*.495,-1,.278)
 elbow.addScaledVector(axis,-elbow.dot(axis))
 if(elbow.lengthSq()<1e-8)elbow.set(axis.y,-axis.x,0)
 elbow.normalize()
 elbow.multiplyScalar(Math.sqrt(Math.max(0,upper*upper-along*along))).addScaledVector(axis,along)
 j.quaternion.setFromUnitVectors(low,vec.copy(elbow).normalize())
 hand.sub(elbow).normalize().applyQuaternion(inv.copy(j.quaternion).invert())
 b.quaternion.setFromUnitVectors(low,hand)
}
