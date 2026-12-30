import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import {fin} from '../../src/sg/petrel'

test('Petrel 48 reads left to right from both sides of the fin',()=>{
 const b=new Batch(),rudder=new Batch()
 fin(b,rudder)
 const {coords:p,tags,indices}=b.pack()
 for(const side of [-1,1]){
  let four=0,eight=0
  for(const i of indices){
   const v=(p[i*5+1]-1.739)/1.919
   if(v<.48||v>.779||tags[4*i+1]<209||Math.sign(p[i*5])!==side)continue
   const u=(p[i*5+2]-2.117-v*1.972)/(2.48-1.732*v)
   // The camera's right vector points towards the nose on the starboard side.
   if(side*(.3565-u)<0)four++
   else eight++
  }
  assert.ok(four&&eight)
  // A four has four strokes to an eight's seven of equal resolution.
  assert.equal(four*7,eight*4,'mirrored serial on side '+side)
 }
})
