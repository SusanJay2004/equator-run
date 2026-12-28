import test from 'node:test'
import assert from 'node:assert/strict'
import {garb} from '../Forge/tailor'
import {B,C} from '../../src/sg/cut'
test('each shoe has its own last and sits on the contact patches used by the gait solver',()=>{
 const lengths=new Set<number>()
 for(let id=0;id<4;id++){
  const {payload:p}=garb(id)
  let i=4
  const read=()=>{const x=p.readUInt32LE(i);i+=4;return x}
  function skip(){const n=read();i+=n}
  skip()
  const n=read();i+=8
  for(let b=0;b<n;b++){skip();i+=16}
  skip()
  const v=read();i+=4
  for(const shoe of [B.ankleL,B.ankleR]){
   const soles:number[][]=[]
   for(let j=0;j<v;j++){
    const a=i+j*84
    if(p.readUInt16LE(a+60)===shoe&&p.readFloatLE(a+36)===C.sole){
     soles.push([0,4,8].map(k=>p.readFloatLE(a+k)))
    }
   }
   const ends=(k:number)=>soles.reduce(([lo,hi],s)=>[Math.min(lo,s[k]),Math.max(hi,s[k])],[Infinity,-Infinity])
   const [heel,toe]=ends(0),[l,r]=ends(1)
   assert.ok(heel< -7.1&&toe>16.4)
   assert.ok(ends(2)[0]>=.18&&ends(2)[0]<.74)
   assert.ok(r-l<(id%2?13.3:11.81),id+' width '+(r-l))
   assert.ok(toe-heel<(id%2?30:27.7))
   assert.ok(soles.length>1550)
   lengths.add(Math.round((toe-heel)*10))
  }
 }
 assert.equal(lengths.size,4)
})
