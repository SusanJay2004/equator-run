import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {PerspectiveCamera} from 'three'
import {Motion} from '../Sim/actor'
import {MotorPool} from '../Sim/motor'
import type {Traveller} from '../../src/sg/traveller'
import type {Mode} from '../../src/motion'

test('all 16 driver rigs rest in bind orientation, follow steering and resolve the right-hand cabin camera',()=>{
 const pool=new MotorPool(join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData'))
 const camera=new PerspectiveCamera(),pilot=new Motion(0)
 let count=0
 for(let id=-2;id<=13;id++){
  const mode:Mode=id===-2?'heli':id===-1?'boat':'car'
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
 assert.equal(count,16)
 pilot.stand()
 assert.equal(pilot.actor.group.parent,null)
 assert.equal(pilot.actor.group.scale.x,pilot.actor.scale)
})
