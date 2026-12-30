import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Vector3} from 'three'
import {contactAt,flinchTime} from '../../src/sg/counter'
import type {Response} from '../../src/sg/encounter'
import {Parade,type Walker} from '../../src/sg/parade'
import {railHeight} from '../../src/sg/stretcherPath'
import {Motion} from '../Sim/actor'
import {B} from '../../src/sg/cut'
import type {GroundContacts} from '../../src/sg/contacts'

const ground={put(){}} as unknown as GroundContacts
const person=(id:number):Walker=>({x:0,y:0,z:0,yaw:0,seed:7111+id*79,style:id,
 look:0,speed:0,phase:.536})
const wrist=(rig:Parade,k:number)=>{
 const a=rig.data,b=(k>0?9:5)*12
 return new Vector3(a[b+3]-.349*a[b+1],a[b+7]-.349*a[b+5],a[b+11]-.349*a[b+9])
}
test('each side winds up, reaches the shoulder line at contact and returns to rest',()=>{
 const rig=new Parade()
 for(let id=0;id<16;id++)for(const k of [-1,1]){
  const w=person(id)
  const r=w.response={kind:'chase',retaliate:true,lastBlow:2,age:2,blows:k>0?1:2} as Response
  const at=(t:number)=>{
   r.age=2+t
   rig.pose(w,0,id,2,t,ground,id%2)
   return wrist(rig,k)
  }
  const start=at(0),wind=at(.153),hit=at(contactAt),guard=wrist(rig,-k),finish=at(.843)
  const label=JSON.stringify([id,k,hit.toArray()])
  assert.ok(hit.z<-.619&&hit.z>-.962&&Math.abs(hit.x)<.233,label)
  assert.ok(hit.y>1.064&&hit.y<1.692,label)
  assert.ok(hit.z<wind.z-.32&&guard.y>.97,label)
  assert.ok(start.distanceTo(finish)<.171,label)
  let prev=start
  for(let n=1;n<=81;n++){
   const here=at(n/96)
   assert.ok(here.distanceTo(prev)<.102,'hand jumps '+here.distanceTo(prev).toFixed(4)+' at '+n+' '+label)
   prev=here
  }
 }
})
test('a player reacts through the upper body, including with a weapon holstered',()=>{
 const motion=new Motion(2),p=motion.actor
 const at=(stagger:number)=>{
  motion.sample({clock:1,speed:0,phase:1,gesture:{draw:0,guard:0,hand:1,focus:0,tilt:0,yaw:0,recoil:0,strike:0,stagger}})
  p.group.updateMatrixWorld(true)
  return p.flex[B.crown].localToWorld(new Vector3(0,.142,0))
 }
 const rest=at(0)
 assert.ok(rest.distanceTo(at(flinchTime))<.001)
 assert.ok(at(flinchTime-.093).z>rest.z+.049)
})

test('a medic grips the two rails at their real height without separating the elbows',()=>{
 const m=person(8),rig=new Parade()
 const cot={x:0,z:-1.396,y:0,yaw:Math.PI}
 m.role='medic';m.care={grip:1,tend:0,cot}
 for(let n=0;n<36;n++){
  m.phase=-n*.196
  m.speed=1.428
  rig.pose(m,0,8,2,n/60,ground,0)
  for(const k of [-1,1]){
   // The posts start at 608 mm. The palm is on the raised grip,
   // 1.144 m from the cot centre and one tube radius above its axis.
   const hand=new Vector3(k*.292,railHeight(0)+.018,cot.z+1.144)
   const d=wrist(rig,k).distanceTo(hand)
   assert.ok(d<.036,'paramedic grip '+d)
   const a=rig.data,b=(k>0?8:4)*12
   const bend=new Vector3(a[b+3]-.268*a[b+1],a[b+7]-.268*a[b+5],a[b+11]-.268*a[b+9])
   const elbow=new Vector3(a[b+15],a[b+19],a[b+23])
   assert.ok(bend.distanceTo(elbow)<.001,'elbow seam at '+n+' side '+k)
  }
 }
})
