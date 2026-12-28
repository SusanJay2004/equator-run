import * as T from 'three'
import {Batch,type V} from '../geometry'
import {linkJoint} from '../twoLinks'
import {wingColors} from '../wingCloth'
import {F} from './fabric'
import {B} from './cut'
import type {Performer} from './performer'
import {stroke} from './loft'

export function rig(id:number){
 const b=new Batch(),c=wingColors[id],dark=0x17232f,ink=0x0c1521,metal=0xa8b7be
 b.oval(0,1.146,.168,.219,.318,.154,dark,F.woven,18,12)
 b.oval(0,1.254,.208,.192,.239,.117,c,F.woven,18,12)
 b.box(0,1.078,.281,.295,.234,.088,ink,F.perforated)
 b.box(0,1.066,.326,.232,.035,.027,c,F.strip)
 for(const s of [-1,1]){
  const strap:V[]=[[s*.16,1.028,.236],[s*.16,1.31,.194],[s*.154,1.51,.072],[s*.121,1.493,-.093],[s*.121,1.333,-.153],[s*.187,1.061,-.127]]
  stroke(b,strap,.036,ink,F.woven,8,20)
  stroke(b,strap.map(([x,y,z])=>[x+s*.032,y,z] as V),.011,c,F.cloth,6,17)
  b.box(.131*s,1.331,-.175,.089,.115,.029,metal,F.silver)
  b.box(.131*s,1.331,-.196,.047,.081,.019,dark,F.rubber)
  b.beam([.131*s,1.362,.288],[0,1.298,.337],.032,0xd5f5ff,F.strip)
  b.box(s*.157,1.052,.303,.039,.198,.04,c,F.cloth)
  b.box(s*.176,.995,-.042,.106,.095,.193,dark,F.rubber)
  b.tube([.116*s,.971,-.151],[.236*s,.975,.036],.026,metal,F.silver)
 }
 b.beam([-.121,1.247,-.168],[.121,1.247,-.168],.038,dark,F.woven)
 b.box(0,1.247,-.185,.072,.044,.018,c,F.steel)
 return b
}

const from=new T.Vector3(),target=new T.Vector3(),hint=new T.Vector3(),bend=new T.Vector3(),delta=new T.Vector3()
const origin=new T.Vector3(),toward=new T.Vector3(),inv=new T.Quaternion()
// Solve the hands in chest space. The elbows can open to follow the
// risers as they bank, while the pilot's legs swing independently.
export function reins(actor:Performer,grips:T.Object3D[]){
 const bones=actor.flex,chest=bones[B.chest]
 chest.updateWorldMatrix(true,false)
 for(const [i,p] of grips.entries()){
  const j=B.armL+i*4,s=i?1:-1
  const a=bones[j],b=bones[j+1],c=bones[j+2]
  from.copy(a.position)
  p.getWorldPosition(target);chest.worldToLocal(target)
  const l=b.position.length(),r=c.position.length()
  delta.subVectors(target,from)
  target.copy(from).addScaledVector(delta,Math.max(.1,Math.min(.997-.065/delta.length(),(l+r-.002)/delta.length())))
  hint.set(s*.95,-1,.041)
  bend.copy(linkJoint(from,target,hint,l,r))
  a.quaternion.setFromUnitVectors(origin.copy(b.position).normalize(),toward.subVectors(bend,from).normalize())
  b.quaternion.setFromUnitVectors(origin.copy(c.position).normalize(),
   toward.subVectors(target,bend).normalize().applyQuaternion(inv.copy(a.quaternion).invert()))
  c.rotation.set(.098,-.19*s,.081*s)
  bones[j+3].rotation.set(.01,0,-1.117*s)
 }
}
