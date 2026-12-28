import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Motion,converted,JOINTS,FLOATS} from '../Sim/actor'
import {stepRate} from '../../src/sg/stride'
import {B} from '../../src/sg/cut'
import {meshFrame} from '../Sim/space'

test('mirrored world mapping preserves any articulated orientation',()=>{
 const v=new T.Vector3(.7,-.48,.115),q=new T.Quaternion().setFromEuler(new T.Euler(.33,.58,-.24,'ZXY'))
 const input=v.clone().applyQuaternion(q)
 const output=new T.Vector3(...meshFrame(v.toArray())).applyQuaternion(new T.Quaternion(...converted(q)))
 assert.ok(output.distanceTo(new T.Vector3(...meshFrame(input.toArray())))<1e-8)
})
test('all play habits have finite, normalized transforms and a stable crown',()=>{
 for(let id=0;id<4;id++){
  const m=new Motion(id)
  assert.equal(JOINTS,27)
  const seen=new Set<number>()
  for(let frame=0;frame<900;frame++){
   const clock=frame/60
   const speed=frame<170?0:frame<292?2.8:frame<581?9.28:0
   const block={portrait:+(frame<70),swim:+(frame>=600&&frame<680),seated:+(frame>=680&&frame<750),crouch:+(frame>=750&&frame<840)}
   const arr=m.sample({clock,speed,street:true,phase:clock*speed*stepRate(speed),...block})
   assert.equal(arr.length,FLOATS)
   assert.ok(arr.every(Number.isFinite))
   for(let i=0;i<JOINTS;i++){
    const k=i*7+3
    assert.ok(Math.abs(Math.hypot(arr[k],arr[k+1],arr[k+2],arr[k+3])-1)<.00002)
   }
   if(frame>292&&frame<581)seen.add(Math.round(arr[B.kneeL*7+4]*42))
  }
  assert.ok(seen.size>12)
 }
})
