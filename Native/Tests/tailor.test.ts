import test from 'node:test'
import assert from 'node:assert/strict'
import {joints,garb} from '../Forge/tailor'
import {B} from '../../src/sg/cut'

test('native bind pose is parent-first and the crown is common to all four silhouettes',()=>{
 for(let i=0;i<4;i++){
  const bones=joints(i)
  assert.equal(bones.length,27)
  assert.equal(bones[B.crown].name,'crown')
  assert.equal(bones[B.crown].parent,B.neck)
  assert.deepEqual(bones[B.crown].pos,[1.6,0,157.4])
  for(const [j,b] of bones.entries()) assert.ok(b.parent<j&&b.parent>=(j?0:-1))
 }
})
test('garments keep their stitching, identity patches and articulated hands',()=>{
 for(let i=0;i<4;i++){
  const m=garb(i)
  assert.equal(m.payload.toString('ascii',0,4),'EAR6')
  assert.ok(m.tris>45000)
  assert.ok(m.labels>70)
  assert.ok(m.bounds[0]<5&&m.bounds[1]>162)
  assert.ok(m.affected.has(B.crown))
  assert.ok(m.affected.has(B.thumbL))
  assert.ok(m.affected.has(B.thumbR))
  assert.ok(m.affected.has(B.ankleL))
 }
})

test('front winding follows the authored garment normals in UE left-handed space',()=>{
 const {payload:b}=garb(0)
 let ptr=4
 function u(){ptr+=4;return b.readInt32LE(ptr-4)}
 function name(){const n=u();ptr+=n}
 name()
 const joints=u(),shapes=u(),sections=u()
 assert.equal(shapes,0)
 for(let j=0;j<joints;j++){name();ptr+=16}
 for(let s=0;s<sections;s++){
  name()
  const n=u(),nt=u(),base=ptr
  ptr+=n*84
  let backwards=0
  for(let f=0;f<nt;f++){
   const A=base+84*u(),B=base+84*u(),C=base+84*u()
   let dot=0
   for(let k=0;k<3;k++){
    const i=(k+1)%3*4,j=(k+2)%3*4,t=12+k*4
    const q=(b.readFloatLE(B+i)-b.readFloatLE(A+i))*(b.readFloatLE(C+j)-b.readFloatLE(A+j))-
     (b.readFloatLE(C+i)-b.readFloatLE(A+i))*(b.readFloatLE(B+j)-b.readFloatLE(A+j))
    dot+=q*(b.readFloatLE(A+t)+b.readFloatLE(B+t)+b.readFloatLE(C+t))
   }
   if(dot>1e-6)backwards++
  }
  assert.equal(backwards,0)
 }
})
