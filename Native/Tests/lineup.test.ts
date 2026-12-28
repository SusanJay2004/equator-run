import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {Residents,PERSON} from '../Sim/residents'
import {Lineup} from '../Sim/lineup'
import {goldenShoe} from '../../src/sg/island'
import type {Driver} from '../Sim/driver'

test('the fitting lens stays centred on a matching adult head and tests every wardrobe',()=>{
 const rig=new Lineup()
 const camera=new PerspectiveCamera(),lens=new Float64Array(7)
 const g={camera,lens,i:{p:{...goldenShoe,y:3.2}}} as Driver
 const simulated=new Residents()
 const heads=new Set(),wardrobes=new Set()
 const p=camera.position
 const dir=new Vector3()
 const base=[-goldenShoe.z*100,goldenShoe.x*100,320]
 for(let set=0;set<4;set++){
  const people=rig.arrange(g,20+set)
  assert.equal(people.length,4)
  const f=simulated.draw([people],p,camera.getWorldDirection(dir),base,1,1,2)
  assert.equal(f.length,PERSON*4)
  for(let i=0;i<4;i++){
   const o=PERSON*i
   const front=f[o+5]*dir.z*-1+f[o+6]*dir.x
   assert.ok(front>100)
   heads.add(f[o+3]);wardrobes.add(f[o+1])
  }
  const {x,z}=people[1]
  assert.ok(Math.abs((z-p.z)*dir.x-(x-p.x)*dir.z)<1)
 }
 assert.equal(heads.size,16)
 assert.equal(wardrobes.size,16)
})
