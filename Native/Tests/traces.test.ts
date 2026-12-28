import {test} from 'node:test'
import assert from 'node:assert/strict'
import type {TraceMark} from '../../src/sg/encounter'
import {traces} from '../Sim/traces'

test('only marks near the camera survive and retire with their incident',()=>{
 const m={x:28139.23,z:-17370.615,y:1.81,yaw:2.1,size:.23,seed:1337,age:0} as TraceMark
 const far={...m,x:m.x+182}
 const anchor=[-m.z*100,m.x*100+3.54,168]
 assert.equal(traces([m,far],anchor).length,0)
 m.age=1.4
 const [row]=traces([m,far],anchor)
 assert.equal(traces([m,far],anchor).length,1)
 assert.deepEqual(row.slice(0,3).map(Math.round),[0,-4,13])
 assert.ok(row.every(Number.isFinite))
 assert.ok(row[4]>20&&row[4]<50&&row[5]>.5&&row[5]<=1)
 assert.ok(row[6]>=0&&row[6]<=1)
 m.age=22.96
 assert.ok((traces([m],anchor)[0]?.[5]??0)<.001)
})
