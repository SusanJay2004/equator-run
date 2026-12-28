import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Residents} from '../Sim/residents'
import type {Walker} from '../../src/sg/parade'

const here=()=>({x:18792.1,y:20.12,z:-15433.8,yaw:0,style:1,seed:169,phase:1.1,look:.06,speed:.004} as Walker)
const answer=(p:Walker)=>{p.response={kind:'hello',age:0,duration:3,home:p} as unknown as Walker['response']}
function scene(p:Walker){
 const renderer=new Residents()
 const eye=new Vector3(0,0,-1)
 const lens=new Vector3(p.x,p.y+1.65,p.z-2)
 const base=[-p.z*100,p.x*100,p.y*100]
 return (t:number,x:number,y:number,z:number)=>{
  if(p.response)p.response.age=t
  const v=renderer.draw([[p]],lens,eye,base,t,1,2,54,{x:p.x+x,y:p.y+y,z:p.z+z})
  assert.ok(v.every(Number.isFinite))
  const q=v.subarray(38,42)
  assert.ok(Math.abs(Math.hypot(...q)-1)<.00001)
  return {x:2*(q[0]*q[1]+q[3]*q[2]),y:2*(q[0]*q[2]-q[3]*q[1]),s:v[14],h:v[15],blink:v[10]}
 }
}

test('a greeting tracks a partner on either side while the lens stays still',()=>{
 const p=here(),q=here()
 answer(p);answer(q)
 const a=scene(p),b=scene(q)
 for(let n=0;n<=60;n++){
  const head=a(n/60,1.4,1.56,-2.13),opposite=b(n/60,-1.4,1.56,-2.13)
  if(n===16)assert.ok(head.s>opposite.s+1.1,'eyes lead')
  if(n===60){
   assert.ok(head.x>.19 && opposite.x<-.19,'turn both ways')
   assert.ok(head.x<.63 && opposite.x>-.63,'limit neck')
  }
 }
})
test('an observer behind a passer-by cannot turn the neck backwards',()=>{
 const p=here(),q=here()
 answer(p);answer(q)
 const a=scene(p),b=scene(q)
 for(let n=0;n<=90;n++){
  const head=a(n/60,1,2,3),far=b(n/60,-60,1.6,2)
  assert.ok(Math.abs(head.x-far.x)<.00001)
  assert.ok(Math.abs(head.s-far.s)<.00001)
 }
})
test('gaze catches up without a jump across frame rates, cuts and pauses',()=>{
 const runs=[24,30,60,144].map(hz=>{
  const p=here()
  answer(p)
  const a=scene(p)
  let head=a(0,1.3,1.7,-2)
  for(let n=1;n<=hz;n++){
   const next=a(n/hz,1.3,1.7,-2)
   assert.ok(Math.abs(head.x-next.x)*hz<3.6)
   head=next
  }
  assert.deepEqual(a(1,1.3,1.7,-2),head)
  const cut=a(.02,-1.3,1.7,-2)
  assert.ok(Math.abs(cut.x)<.22)
  return head.x
 })
 assert.ok(Math.min(...runs)>.177)
 assert.ok(Math.max(...runs)-Math.min(...runs)<.015)
})
test('the phone fills the reading gaze and excludes tracking passers-by',()=>{
 const p=here(),q=here()
 p.phone=q.phone=true
 const a=scene(p),b=scene(q)
 let reading=0
 for(let n=0;n<=168;n++){
  const head=a(n/60,1.2,1.7,-2.08),same=b(n/60,-1.6,1.33,-1.3)
  assert.ok(Math.abs(head.x-same.x)<.001)
  if(n>90)reading+=head.h
 }
 assert.ok(reading/78<-.91)
})
