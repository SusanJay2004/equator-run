import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {Euler,Quaternion} from 'three'
import {newRun} from '../../src/sg/book'
import {byId,landing} from '../../src/sg/places'
import {Driver} from '../Sim/driver'
import {cityMap} from '../Sim/world'

test('a first frame inside the cockpit transmits the same orientation for every heading and vehicle',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 try{
  assert.ok(g.enter(landing(byId('petrel')!)))
  const {camera,i}=g
  i.follow.set(i.p.yaw,2)
  const f=g.step({dt:1/60,held:0,dx:0,dy:0,aspect:16/9})
  const native=(yaw:number,pitch:number,roll:number)=>
   new Quaternion().setFromEuler(new Euler(pitch,-yaw,roll,'YXZ')).angleTo(camera.quaternion)
  const err=native(f.lens[3],f.lens[4],f.lens[5])
  assert.ok(err<.0001,'runway horizon differs by '+err)
  for(let id=-3;id<=13;id++){
   const m=g.cars.variant(id)
   for(const yaw of [-3.14,-2.42,-1.59,-.77,.35,1.57,2.93]){
    const p=i.p
    p.yaw=yaw
    m.move(p,1,.3,0)
    for(const pan of [-1.08,0,1.34]){
     m.pilot.cockpit(camera,pan,-.11)
     const r=camera.rotation
     assert.ok(native(-r.y,r.x,r.z)<.0001,[id,yaw,pan].join(' '))
    }
   }
  }
 }finally{g.index.close()}
})
