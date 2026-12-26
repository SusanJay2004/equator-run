import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../src/sg/facialMesh'
import {Performer} from '../src/sg/performer'
import {Swift} from '../src/sg/swift'
import {B} from '../src/sg/cut'
import type {Gesture} from '../src/sg/streetHands'

const f={standard:new T.MeshBasicMaterial(),d:{u:{}}} as any,letters={map:new Map()} as any
const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
const models=[0,1,2,3].map(id=>new Performer(id,f,letters,data))
function aim(m:Performer,gesture:Gesture,phase=0,speed=0){
 m.pose({street:true,gesture,phase,clock:.244,speed,axisX:speed?.707:0,axisF:speed?.707:1})
 m.group.updateMatrixWorld(true)
 const wrist=(k:number)=>new T.Vector3(-k*.026,-.089,-.005).applyMatrix4(m.flex[k===1?B.wristR:B.wristL].matrixWorld)
 return {left:wrist(-1),right:wrist(1)}
}
const prop=new Swift(f.d)

test('gloves connect to both wrists and the grip models release cleanly before boarding',()=>{
 for(const m of models){
  for(const gun of [true,false]){
   aim(m,{...base,draw:+gun,guard:+!gun,strike:gun?0:.462})
   prop.hold(m,+gun,0,+!gun)
   m.group.updateMatrixWorld(true)
   assert.equal(prop.gloves.length,2)
   for(const [j,g] of prop.gloves.entries()){
    const wrist=m.flex[j?B.wristR:B.wristL]
    assert.equal(g.parent,wrist)
    const p=g.geometry.getAttribute('position')
    const point=new T.Vector3()
    let near=Infinity,far=0
    for(let k=0;k<p.count;k++){
     const d=point.fromBufferAttribute(p,k).applyMatrix4(g.matrix).length()
     near=Math.min(d,near);far=Math.max(d,far)
     assert.ok(isFinite(d))
    }
    assert.ok(near<.028&&far<.211,JSON.stringify({near,far,j,gun}))
   }
   prop.hold(m,0,0,0)
   assert.equal(prop.gloves.length,0)
   assert.equal(prop.group.parent,null)
   assert.equal(m.material.uniforms.clench.value,0)
  }
 }
})

const base:Gesture={draw:1,focus:1,recoil:0,strike:0,hand:1,guard:0,tilt:0,yaw:0}

test('four actors maintain two-hand contact while aiming, panning vertically and moving sideways',()=>{
 let worst=0
 for(const m of models)for(const tilt of [-.832,-.387,0,.391,.827])for(const recoil of [0,.81])for(const speed of [0,3.4]){
  for(let j=0;j<7;j++){
   const {left:l,right:r}=aim(m,{...base,tilt,recoil},j*.911,speed)
   worst=Math.max(worst,l.distanceTo(r))
   if(!tilt&&!speed&&!recoil){
    assert.ok(r.z<-.376&&l.z<-.364)
    assert.ok(r.y>1.274&&r.y<1.676)
   }
   assert.ok(l.x<r.x)
   for(const i of [B.armL,B.armR]){
    const bone=m.flex[i],centroid=m.cut.rig[i].point
    const mount=new T.Vector3(...centroid).sub(new T.Vector3(...m.cut.rig[B.chest].point))
    assert.ok(bone.position.distanceTo(mount)<.051)
   }
  }
 }
 console.log('Largest palm separation (m)',worst)
 assert.ok(worst<.109)
})
test('both fists retract, extend in front of the body and recover without changing the feet',()=>{
 for(const m of models)for(const dir of [1,-1]){
  const strike={...base,draw:0,focus:0,hand:dir,guard:1}
  const pose=(v:number)=>aim(m,{...strike,strike:v})[dir>0?'right':'left']
  const before=pose(.04)
  const feet=m.flex[B.ankleL].getWorldPosition(new T.Vector3())
  const reach=pose(.43)
  const after=pose(.932)
  assert.ok(reach.z<-.537&&before.z>reach.z+.25&&after.z>reach.z+.25)
  assert.ok(reach.y>1.256&&reach.y<1.739)
  assert.ok(m.flex[B.ankleL].getWorldPosition(new T.Vector3()).distanceTo(feet)<.003)
 }
})
