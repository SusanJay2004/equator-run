import * as T from 'three'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Wipers,strokeAngle,reach,sweep} from '../src/sg/blades'
import {Coach} from '../src/sg/coach'
import type {Lettering} from '../src/sg/wordmarks'
import {K} from '../src/sg/lacquer'

test('2070 / independent wiper envelopes stay on both curved windscreens and cover the road ahead',()=>{
 for(const id of [0,3]){
  const shape=new Coach(id,{} as Lettering)
  const enamel=new T.MeshBasicMaterial()
  const motor=new Wipers(shape,enamel,K.black,K.alloy)
  const pos=motor.mesh.geometry.getAttribute('position')
  const foot=new T.Vector3(),tip=new T.Vector3(),skin=new T.Vector3()
  let nearest=100,max=0,clear=1
  for(let frame=0;frame<300;frame++){
   const phase=motor.move(frame/90,.595),angle=strokeAngle(phase)
   const end:number[][]=[]
   for(let side=0;side<2;side++){
    for(let j=0;j<=16;j++){
     const r=sweep.heel+(sweep.tip-sweep.heel)*(j/16)
     const [u,v]=reach(side,angle,r)
     assert.ok(u>0&&u<1&&v>0&&v<1)
     if(side===1)nearest=Math.min(nearest,Math.hypot(u-.712,v-.306))
     const k=(side*34+j)*6
     foot.fromBufferAttribute(pos,k);tip.fromBufferAttribute(pos,k+1)
     foot.lerp(tip,.5)
     skin.set(...shape.pane(true,2*u-1,v))
     const gap=foot.distanceTo(skin)
     max=Math.max(max,gap)
     assert.ok(gap>.0018&&foot.y>skin.y&&foot.z<skin.z)
     if(j===0||j===16)end.push(foot.toArray())
    }
   }
   for(const a of end.slice(0,2))for(const b of end.slice(2))clear=Math.min(clear,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]))
  }
  assert.ok(nearest<.024&&max<.00237&&clear>.057,JSON.stringify({id,nearest,max,clear}))
  motor.dispose();enamel.dispose()
 }
})
test('2070 / rainfall changes are continuous, a pause freezes the crank and the last stroke parks at the cowl',()=>{
 const shape=new Coach(0,{} as Lettering)
 const enamel=new T.MeshBasicMaterial()
 const motor=new Wipers(shape,enamel,K.black,K.alloy)
 let last=motor.move(80,.814)
 const finish=[]
 for(let j=1;j<=316;j++){
  const rain=j<24?.314:j<102?1:j<171?.089:0
  const next=motor.move(80+j/60,rain)
  assert.ok(Math.abs(strokeAngle(last)-strokeAngle(next))<.126)
  assert.equal(motor.move(80+j/60,rain),next)
  if(!rain)finish.push(next)
  last=next
 }
 assert.equal(last,0)
 assert.ok(finish.filter(a=>a===0).length>16)
 assert.equal(motor.move(0,0),0)
 motor.dispose();enamel.dispose()
})
