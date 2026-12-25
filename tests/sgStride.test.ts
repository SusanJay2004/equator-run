import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {Performer} from '../src/sg/performer'
import {unpackFaces} from '../src/sg/facialMesh'
import {Planted,stepRate} from '../src/sg/stride'
import {TAU} from '../src/math'
import type {Fabric} from '../src/sg/fabric'
import type {Lettering} from '../src/sg/wordmarks'
const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
const fabric={standard:new T.MeshBasicMaterial(),d:{u:{}}} as unknown as Fabric
const words={map:new Map()} as unknown as Lettering

test('2070 / planted boots stay put through a speed change and a continuous turn',()=>{
 for(let id=0;id<4;id++){
  const actor=new Performer(id,fabric,words,data)
  const memory=new Planted()
  const point=new T.Vector3(),prior=[point.clone(),point.clone()]
  const p={x:-401,z:793,yaw:.65,step:0,stride:1.57}
  let distance=0,samples=0
  for(let j=0;j<723;j++){
   const dt=1/90
   p.yaw+=.526*dt;p.stride=1.983+.78*Math.sin(j*dt*1.813)
   p.step+=stepRate(p.stride)*p.stride*dt
   p.x+=Math.sin(p.yaw)*p.stride*dt;p.z-=Math.cos(p.yaw)*p.stride*dt
   const feet=memory.sample(p,id,j*dt,true)
   actor.group.position.set(p.x,0,p.z);actor.group.rotation.y=-p.yaw
   actor.pose({clock:j*dt,phase:p.step,speed:p.stride,feet,street:true})
   actor.group.updateMatrixWorld(true)
   for(const [i,f] of feet.entries()){
    point.set(0,-.107,0).applyMatrix4(actor.flex[15+3*i].matrixWorld)
    if(j&&f.cycle>.132&&f.cycle<.299){
     distance+=prior[i].distanceTo(point)
     samples++
    }
    prior[i].copy(point)
   }
  }
  assert.ok(samples>180)
  assert.ok(distance/samples<.0004,'mean planted drift '+distance/samples+' profile '+id)
  actor.dispose()
 }
})

test('2070 / stance and toe-off use the tread of each shoe even near a kerb',()=>{
 for(const id of [0,1,2,3]){
  const m=new Performer(id,fabric,words,data)
  const g=m.body.geometry,a=g.getAttribute('position'),bones=g.getAttribute('skinIndex')
  const soles:number[][]=[[],[]],probe=new T.Vector3()
  for(let j=0;j<a.count;j++){
   const n=bones.getX(j)
   if((n===15||n===18)&&a.getY(j)<.039)soles[n===15?0:1].push(j)
  }
  for(const speed of [0,1.46,2.92,3.1175,6.0175]){
   let low=1,high=-1,drift=0,body=0
   const prior=[new T.Vector3(),new T.Vector3()]
   const n=128
   const climb=speed===1.46?.087:0
   for(let j=0;j<n;j++){
    const phase=TAU*j/n,clock=speed?phase/(speed*stepRate(speed)):j*.03
    m.group.position.z=-clock*speed
    m.pose({clock,phase,speed,street:true,right:climb})
    m.group.updateMatrixWorld(true);m.skeleton.update()
    let min=1
    for(let k=0;k<2;k++){
     for(const i of soles[k]){
      probe.fromBufferAttribute(a,i)
      m.body.applyBoneTransform(i,probe)
      min=Math.min(min,probe.y*m.scale-climb*k)
     }
     const cycle=(j/n+(1-k)*.5)%1
     probe.set(0,-.107,0).applyMatrix4(m.flex[15+3*k].matrixWorld)
     if(j&&(!speed||speed<4&&cycle>.12&&cycle<.313||speed>4&&cycle>.061&&cycle<.161)){
      drift+=probe.distanceTo(prior[k])
      if(speed)body+=TAU/n/stepRate(speed)
     }
     prior[k].copy(probe)
    }
    low=Math.min(low,min);high=Math.max(high,min)
   }
   const label=[id,speed,drift,body,low,high].join(' ')
   assert.ok(low>-.007&&high<(speed>4?.12:.009),label)
   assert.ok(drift<.0005,label)
  }
  m.dispose()
 }
})
