import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sheet,cell,boxOf,detail} from '../Sim/chart'
import {places} from '../../src/sg/places'
import {goldenShoe} from '../../src/sg/island'

test('each landmark, campus and water start fits in every scale of the chart',()=>{
 assert.ok(detail(goldenShoe.x,goldenShoe.z))
 assert.ok(places.length>70)
 for(let level=0;level<sheet.metres.length;level++){
  const {u,v,span}=boxOf(level)
  for(const p of places){
   const at=cell(p,level)
   assert.ok(at.x>=0&&at.y>=0&&at.x<u&&at.y<v,p.id+' '+JSON.stringify(at))
   const x=(p.x-sheet.x-at.x*span)/span,z=(p.z-sheet.z-at.y*span)/span
   assert.ok(x>=0&&x<1&&z>=0&&z<1)
  }
 }
})
