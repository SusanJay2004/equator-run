import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tape,tapeFrames,tapeRate,tapeSeconds,timbres,mixWave} from '../src/fieldTapes'
import {roofCards} from '../src/roofs'

test('The eight Gelam stems have matching loop lengths, bounded peaks and a clean wrap',()=>{
 assert.equal(roofCards.length,timbres.length)
 for(let i=0;i<timbres.length;i++){
  const a=tape(i)
  assert.equal(a.length,tapeFrames)
  assert.equal(a.length/tapeRate,tapeSeconds)
  assert.equal(tape(i),a)
  let energy=0,peak=0,mean=0
  for(const x of a){
   assert.ok(Number.isFinite(x))
   energy+=x*x;peak=Math.max(peak,Math.abs(x));mean+=x
  }
  assert.ok(Math.abs(a[0]-a.at(-1)!)<.011)
  const rms=Math.sqrt(energy/a.length)
  assert.ok(Math.abs(mean/a.length)<.001)
  assert.ok(rms>.04&&rms<.185)
  assert.ok(peak<=.901)
 }
 assert.throws(()=>tape(-1))
})
test('A mix exports real stereo PCM, two passes of four measures each, with no hard cuts',()=>{
 const a=mixWave([0,1,2,3,4,5,6,7]),b=Buffer.from(a)
 assert.equal(b.toString('ascii',0,4),'RIFF')
 assert.equal(b.toString('ascii',8,12),'WAVE')
 assert.equal(b.readUInt32LE(4),b.length-8)
 assert.equal(b.readUInt16LE(20),1)
 assert.equal(b.readUInt16LE(22),2)
 assert.equal(b.readUInt32LE(24),tapeRate)
 assert.equal(b.readUInt16LE(34),16)
 assert.equal(b.readUInt32LE(40),tapeFrames*8)
 assert.equal(b.readUInt32LE(40),b.length-44)
 let l=0,r=0,d=0,peak=0
 for(let i=44;i<b.length;i+=4){
  const x=b.readInt16LE(i),y=b.readInt16LE(i+2)
  peak=Math.max(peak,Math.abs(x),Math.abs(y))
  l+=x*x;r+=y*y;d+=(x-y)*(x-y)
 }
 assert.ok(peak>30000&&peak<31000)
 assert.ok(d>.009*l&&l/r>.65&&l/r<1.53)
 assert.equal(b.readInt32LE(44),0)
 assert.equal(b.readInt32LE(b.length-4),0)
 assert.deepEqual(mixWave([7,1,1],1),mixWave([7,1],1))
 assert.throws(()=>mixWave([]))
})
