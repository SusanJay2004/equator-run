import * as T from 'three'
import {clamp} from '../math'
import type {Performer} from './performer'
import {B} from './cut'
import {vec} from './optics'

const socket=vec(),dir=vec(),head=vec(),hinge=vec(),pole=vec(),bind=vec(),reach=vec()
const up=new T.Quaternion(),low=new T.Quaternion(),toe=new T.Quaternion()
const pitch=new T.Euler()
/** Aim knee and ankle independently at each pedal or foot peg, preserving
 * the two rest lengths. The toe pitch compensates for crank position. */
export function shoeTo(m:Performer,side:number,x:number,y:number,z:number,tilt:number,spread:number){
 const n=side>0?B.thighR:B.thighL
 const [a,b,c]=[m.flex[n],m.flex[n+1],m.flex[n+2]]
 const base=m.flex[0]
 socket.copy(a.position).applyQuaternion(base.quaternion).add(base.position)
 const t=head.set(x,y,z).sub(m.group.position).multiplyScalar(1/m.group.scale.x)
 toe.setFromEuler(pitch.set(tilt,-.048*side,0,'YXZ'))
 t.add(reach.set(0,.113,.075).applyQuaternion(toe))
 const l1=b.position.length(),l2=c.position.length()
 dir.subVectors(t,socket)
 const d=clamp(dir.length(),.078,l1+l2-.0001)
 dir.normalize()
 const u=(l1*l1+d*d-l2*l2)/(2*d)
 const height=Math.sqrt(Math.max(0,l1*l1-u*u))
 pole.set(spread*side,.21,-1)
 pole.addScaledVector(dir,-pole.dot(dir)).normalize()
 hinge.copy(socket).addScaledVector(dir,u).addScaledVector(pole,height)
 t.copy(socket).addScaledVector(dir,d)
 up.setFromUnitVectors(bind.copy(b.position).normalize(),reach.subVectors(hinge,socket).normalize())
 low.setFromUnitVectors(bind.copy(c.position).normalize(),reach.subVectors(t,hinge).normalize())
 a.quaternion.copy(base.quaternion).invert().multiply(up)
 b.quaternion.copy(up).invert().multiply(low)
 c.quaternion.copy(low).invert().multiply(toe)
}

/** Aim the contact patch from the planted heel. The ball of the right
 * foot swings onto the brake while the left remains on the footrest. */
export function footwell(m:Performer,floor:number,ahead:number,brake=0){
 const p=m.group.position,h=m.group.scale.x
 for(const side of [-1,1]){
  const a=side<0?.172:.224+.14*clamp(brake)
  const y=floor+h*(.144*Math.sin(a)-.0033)
  const x=p.x+.104*side-(side>0?.097*clamp(brake):0)
  shoeTo(m,side,x,y,p.z-ahead+(side>0?.056*clamp(brake):0),a,.148)
 }
}
