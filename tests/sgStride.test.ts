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
test('Strafing and reversing keep one knee hinge and separate both trouser legs',()=>{
 const a=new T.Vector3(),b=a.clone()
 for(let id=0;id<4;id++){
  const m=new Performer(id,fabric,words,data)
  const point=(i:number,v:T.Vector3)=>v.setFromMatrixPosition(m.flex[i].matrixWorld)
  const right=(i:number,v:T.Vector3)=>v.set(1,0,0).transformDirection(m.flex[i].matrixWorld)
  for(const top of [1.83,5.72,9.46]){
   let gap=2,boot=2,twist=0,head=0
   for(const angle of [0,45,90,95,98,106,107,112,120,135,180,225,253,262,270,315]){
    const axisX=Math.sin(angle*TAU/360),axisF=Math.cos(angle*TAU/360)
    const speed=top*(1-Math.max(0,-axisF)*(top>6?.327:.218)-Math.abs(axisX)*(top>6?.246:.171))
    for(let j=0;j<64;j++){
     const phase=j*TAU/64,clock=phase/(speed*stepRate(speed))
     m.pose({clock,phase,speed,street:true,axisX,axisF});m.group.updateMatrixWorld(true)
     gap=Math.min(gap,point(14,a).distanceTo(point(17,b)))
     boot=Math.min(boot,point(15,a).distanceTo(point(18,b)))
     for(const i of [13,16])twist=Math.max(twist,right(i,a).angleTo(right(i+1,b)))
     head=Math.max(head,Math.abs(Math.asin(right(4,a).z)))
    }
   }
   const label=JSON.stringify({id,top,gap,boot,twist,head})
   assert.ok(twist<1e-5,label)
   assert.ok(gap>.122&&boot>.121,label)
   assert.ok(head<.27,label)
  }
  m.dispose()
 }
})
test('Arm swing stays continuous crossing from lateral motion into backpedal',()=>{
 const m=new Performer(0,fabric,words,data)
 const wrist=()=>new T.Vector3().setFromMatrixPosition(m.flex[11].matrixWorld)
 let last:T.Vector3|undefined
 for(let i=-10;i<=10;i++){
  const axisF=i*.004,axisX=Math.sqrt(1-axisF*axisF)
  m.pose({clock:.5,phase:1.47,speed:6.32,street:true,axisX,axisF})
  m.group.updateMatrixWorld(true)
  const hand=wrist()
  if(last)assert.ok(last.distanceTo(hand)<.012,'wrist pop at '+axisF+' / '+last.distanceTo(hand))
  last=hand
 }
 m.dispose()
})

test('turning in place plants one boot while the other lifts, including across the north seam',()=>{
 for(const id of [0,1,2,3]){
  const actor=new Performer(id,fabric,words,data)
  const memory=new Planted(),p={x:-71,z:176,yaw:0,step:0,stride:0}
  const prev:[T.Vector3,T.Vector3]=[new T.Vector3(),new T.Vector3()]
  let secure=0,raised=0,gap=1,peak=0,steps=[0,0]
  for(let j=0;j<510;j++){
   const t=j/120
   p.yaw=Math.atan2(Math.sin(t*1.71),Math.cos(t*1.71))
   const feet=memory.sample(p,id,t,true)
   actor.group.position.set(p.x,0,p.z);actor.group.rotation.y=-p.yaw
   actor.pose({clock:t,phase:0,speed:0,feet,street:true})
   actor.group.updateMatrixWorld(true)
   const soles=[0,1].map(i=>new T.Vector3(0,-.107,0).applyMatrix4(actor.flex[15+3*i].matrixWorld))
   gap=Math.min(gap,soles[0].distanceTo(soles[1]))
   assert.ok(Math.min(soles[0].y,soles[1].y)<.012,'both feet off floor')
   let pinned=false
   for(let i=0;i<2;i++){
    const d=soles[i].distanceTo(prev[i])
    if(j>0&&soles[i].y<.006&&d<.00022)pinned=true
    if(j>0)peak=Math.max(peak,d)
    if(soles[i].y>.026){raised++;steps[i]++}
    prev[i].copy(soles[i])
   }
   if(pinned)secure++
  }
  const label=JSON.stringify({id,secure,raised,gap,peak,steps})
  assert.ok(secure>414&&raised>102&&Math.min(...steps)>48,label)
  assert.ok(gap>.197&&peak<.031,label)
  actor.dispose()
 }
})

test('a quick pivot settles and a change of model or a jump clears the anchored turn',()=>{
 const memory=new Planted(),p={x:6,z:-2,yaw:-.131,step:0,stride:0}
 memory.sample(p,0,0,true)
 p.yaw=2.86
 for(let j=1;j<=60;j++){
  const feet=memory.sample(p,0,j/60,true)
  if(j===60)assert.deepEqual(feet,new Planted().sample(p,0,.999,true))
 }
 p.yaw=.17
 memory.sample(p,0,1.111,true)
 assert.deepEqual(memory.sample(p,1,1.133,true),new Planted().sample(p,1,1.133,true))
 p.yaw=.819
 memory.sample(p,1,1.16,true)
 assert.deepEqual(memory.sample(p,1,1.196,false),new Planted().sample(p,1,1.196,false))
})

test('running jumps keep the launch leg, counter-swing the opposite arm and extend for contact',()=>{
 for(const id of [0,1,2,3]){
  const m=new Performer(id,fabric,words,data)
  const pose=(lead:number,phase:number,vy:number,air=1,compression=0,speed=8.7)=>{
   m.pose({street:true,clock:.51,phase,speed,air,flight:{lead,vy,compression}})
   m.group.updateMatrixWorld(true)
   return m.flex.map(b=>new T.Vector3().setFromMatrixPosition(b.matrixWorld))
  }
  for(const lead of [-1,1]){
   const left=lead<0,ankle=left?15:18,knee=ankle-1,other=left?18:15
   const top=pose(lead,.562,0),second=pose(lead,.562+Math.PI,0)
   const label='jump '+id+' / '+lead
   assert.ok(top[knee].z<top[other-1].z-.176,label+' front knee')
   assert.ok(top[left?11:7].z<top[left?7:11].z-.299,label+' free arm')
   for(const k of [7,11,15,18])assert.ok(top[k].distanceTo(second[k])<.013,label+' cycling in midair')
   const land=pose(lead,.562,-6.786)
   assert.ok(land[ankle].y<top[ankle].y-.087&&land[ankle].y<.188,label+' lead ankle before contact '+land[ankle].y)
   assert.ok(land[other].y>land[ankle].y+.027,label+' trailing foot')
   for(const h of [-1,0,1]){
    const vertical=pose(lead,.299,h*5.676,1,0,0)
    assert.ok(vertical[15].distanceTo(vertical[18])>.166,label+' idle boot separation')
   }
   const ground=pose(lead,.5,-6,0,0,0),low=pose(lead,.5,-6,0,1,0)
   assert.ok(ground[0].y>low[0].y+.081,label+' knee flexion')
   for(const j of [15,18])assert.ok(ground[j].distanceTo(low[j])<.002,label+' grounded foot')
  }
  m.dispose()
 }
})
