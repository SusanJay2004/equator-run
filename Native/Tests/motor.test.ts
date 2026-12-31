import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {PerspectiveCamera,Vector3} from 'three'
import {Motion} from '../Sim/actor'
import {MotorPool} from '../Sim/motor'
import type {Traveller} from '../../src/sg/traveller'
import type {Mode} from '../../src/motion'

test('all 21 driver rigs rest in bind orientation, follow steering and resolve the right-hand cabin camera',()=>{
 const pool=new MotorPool(join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData'))
 const camera=new PerspectiveCamera(),pilot=new Motion(0)
 let count=0
 for(let id=-3;id<=17;id++){
  const mode:Mode=id===-3?'plane':id===-2?'heli':id===-1?'boat':'car'
  const ride=pool.variant(id)
  const bind=ride.bones()
  assert.equal(bind.length,ride.nodes.length*7)
  for(let i=0;i<bind.length;i+=7){
   assert.ok(Math.abs(Math.abs(bind[i+6])-1)<.00001,id+' joint '+i+' bind delta')
  }
  const p={mode,model:id,x:1324,y:13,z:1472,yaw:.76,bank:.076,grade:-.043,heave:.003,
   steering:.36,speed:18,pitch:.121,roll:.16,wheel:3.14159,frontWheel:2.99,sideWheel:2.68,legs:{angle:1.5},
   stopping:.2,gear:3,rpm:2700,trick:.01,wheelie:.03,air:false,siren:false} as unknown as Traveller
  const place=new Float64Array(8)
  ride.move(p,8.76,.2,.54)
  ride.seat(pilot,8.76,p.steering,false,place)
  ride.pilot.cockpit(camera,.23,-.16)
  const posed=ride.bones()
  assert.ok(camera.position.toArray().every(Number.isFinite))
  assert.ok(Math.abs(camera.position.y-p.y)<6)
  assert.ok(place.every(Number.isFinite)&&place[7]>.61&&place[7]<1.18)
  assert.ok(ride.nodes.length>2)
  assert.ok(posed.every(Number.isFinite)&&pilot.pack().every(Number.isFinite))
  assert.ok(posed.some((v,j)=>j%7===6&&Math.abs(v)<.998))
  count++
 }
 assert.equal(count,21)
 pilot.stand()
 assert.equal(pilot.actor.group.parent,null)
 assert.equal(pilot.actor.group.scale.x,pilot.actor.scale)
})

test('Petrel pilots keep both shoes inside the footwell and above its floor at full bank',()=>{
 const pool=new MotorPool(join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData'))
 const ride=pool.variant(-3),chassis=ride.nodes[ride.bp.shape]
 const control=ride.nodes[ride.bp.control]
 for(const id of [0,1,2,3])for(const steering of [0,-1,-.8,-.6,-.4,-.2,.2,.4,.6,.8,1]){
  const m=new Motion(id),p={mode:'plane',model:0,x:45,y:11,z:37,yaw:-.4,bank:0,grade:0,heave:0,
    steering,speed:123,pitch:.23,roll:steering*.64,wheel:0,stopping:0,air:true} as unknown as Traveller
  ride.move(p,6,0,0)
  ride.seat(m,6,steering,false,new Float64Array(8))
  const at=(n:number,x=0,y=0,z=0)=>chassis.worldToLocal(m.actor.flex[n].localToWorld(new Vector3(x,y,z)))
  for(const i of [0,1]){
   const shoe=15+i*3,k=i?1:-1
   const heel=at(shoe,0,-.107,.072),toe=at(shoe,0,-.107,-.161)
   assert.ok(heel.y>1.048&&heel.y<1.116&&toe.y>1.054&&toe.z> -2.271,'shoe '+id+' / '+[...heel.toArray(),...toe.toArray()])
   const knee=at(shoe-1)
   assert.ok(knee.y<1.484&&Math.abs(knee.x)<.303)
   const handle=chassis.worldToLocal(control.localToWorld(new Vector3(.157*k,.033,0)))
   const palm=at(8+i*4)
   assert.ok(palm.distanceTo(handle)<.076,'handle gap '+palm.distanceTo(handle))
   const column=handle.clone().sub(knee)
   const shin=at(shoe).sub(knee)
   const d=column.distanceTo(shin.clone().multiplyScalar(Math.max(0,Math.min(1,shin.dot(column)/shin.lengthSq()))))
   assert.ok(d>.104,'knee clearance '+d)
  }
  const hair=at(4,0,.209,.021)
  assert.ok(hair.y<2.232&&hair.y>1.949,'canopy '+hair.y)
 }
})

test('Petrel gear stays locked on a fast ground roll and opens before a steep touchdown',()=>{
 const pool=new MotorPool(join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData'))
 const rig=pool.variant(-3)
 const read=(radioHeight:number,vy:number,grounded=false)=>{
  const p={x:0,y:radioHeight+12,z:0,grade:0,heave:0,pitch:0,bank:0,yaw:0,roll:0,vy,radioHeight,grounded,
   mode:'plane',speed:105,wheel:0,steering:0,stopping:0} as unknown as Traveller
  rig.move(p,0,0,0)
  return ['gearL','gearR','gearN'].map(k=>rig.nodes[rig.bp.parts[k]].quaternion.angleTo(rig.nodes[0].quaternion))
 }
 assert.ok(read(0,0,true).every(a=>a<1e-3),'wheels folded on runway')
 assert.ok(read(11,-34).every(a=>a<1e-3),'late extension during descent')
 const middle=read(19,25)
 assert.ok(middle.every(a=>a>.1&&a<1.35),'gradual retraction')
 assert.ok(read(105,34).every(a=>a>1.44),'wheels exposed at cruise')
 // Axles in body space. A reversing nose strut once came up through the
 // panel, despite a perfectly plausible angle from the external camera.
 const axle=(name:string,x:number,y:number)=>{
  const j=rig.nodes[rig.bp.parts[name]]
  return new Vector3(x,y,.174).applyQuaternion(j.quaternion).add(j.position)
 }
 const n=axle('gearN',0,.212-1.274)
 assert.ok(n.z< -3.58&&n.z> -4.32&&n.y>1.232&&n.y<1.411,'nose bay '+n.toArray())
 const l=axle('gearL',-.161,.279-1.15),r=axle('gearR',.161,.279-1.15)
 assert.ok(l.x<-.262&&r.x>.262&&r.x<.41,'shared bay '+l.toArray())
 assert.ok(l.y>1.374&&l.y<1.73&&l.z>.78,'exposed tread '+l.toArray())
 assert.ok(read(0,0,true).every(a=>a<1e-3))
 assert.ok(axle('gearN',0,.212-1.274).distanceTo(new Vector3(0,.212,-2.816))<.001)
})
