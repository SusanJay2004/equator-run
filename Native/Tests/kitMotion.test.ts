import test from 'node:test'
import assert from 'node:assert/strict'
import {garb,joints} from '../Forge/tailor'
import {B,C} from '../../src/sg/cut'

test('articulated outer layers preserve bind pose, fingers and independent coat hems',()=>{
 for(let id=0;id<4;id++)for(const kit of [0,4]){
  const {payload:p,bones,affected}=garb(id,kit)
  const bind=joints(id)
  assert.equal(bones.length,id===2?42:40)
  assert.deepEqual(bones.slice(0,bind.length),bind)
  for(const [j,b] of bones.entries()){
   if(j<27)continue
   assert.ok(b.parent>=0&&b.parent<27)
   if(j>=40){
    assert.equal(id,2)
    assert.equal(b.parent,B.crown)
    assert.ok(affected.has(j))
    const [x,y,z]=bind[B.crown].pos
    assert.deepEqual(b.pos,[x+.6,y+(j===40?-8.6:8.6),z+5.9])
    continue
   }
   assert.deepEqual(b.pos,bones[b.parent].pos)
   assert.equal(b.name,'air_'+bind[b.parent].name)
   if(j<38||id===3)assert.ok(affected.has(j),j+' '+b.name)
  }
  let i=4
  const next=()=>{const x=p.readUInt32LE(i);i+=4;return x}
  const name=()=>{const len=next();i+=len}
  name()
  const n=next();next()
  const sections=next()
  for(let j=0;j<n;j++){name();i+=16}
  let loose=0,moving=0
  for(let j=0;j<sections;j++){
   name()
   const v=next(),t=next()
   for(let m=0;m<v;m++,i+=84){
    const k=p.readFloatLE(i+36)
    let sum=0
    for(let b=0;b<4;b++){
     const index=p.readUInt16LE(i+60+b*2)
     const weight=p.readFloatLE(i+68+b*4)
     sum+=weight
     assert.ok(weight>=0&&weight<=1)
     if(index<27||weight===0)continue
     if(index>=40){
      assert.equal(j,1)
      assert.equal(id,2)
      assert.equal(weight,1)
      assert.equal(index,p.readFloatLE(i+4)<0?40:41)
      moving++
      continue
     }
     assert.equal(j,0)
     assert.ok(![C.skin,C.glove,C.palm,C.sole].includes(k))
     assert.ok(![B.neck,B.crown,B.thumbL,B.thumbR,B.ankleL,B.ankleR].includes(bones[index].parent))
     loose++
    }
    assert.ok(Math.abs(1-sum)<.00001)
   }
   i+=12*t
  }
  assert.equal(i,p.length)
  assert.ok(loose>12000)
  assert.equal(moving>0,id===2)
 }
})
