import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mastering,sampleRate,seconds,stereoWave} from '../src/pressing'

test('The 40-bar TIDE master renders both channels, makes progress and fades cleanly',()=>{
 const process=mastering()
 let previous=-1,updates=0
 let frame=process.next()
 while(!frame.done){
  assert.ok(frame.value>=previous&&frame.value<=1)
  previous=frame.value;updates++
  frame=process.next()
 }
 assert.ok(updates>=40)
 const {left,right}=frame.value
 assert.equal(left.length,sampleRate*seconds);assert.equal(right.length,left.length)
 let peak=0,side=0
 for(let q=0;q<seconds/5;q++){
  let e=0
  for(let i=q*sampleRate*5;i<(q+1)*sampleRate*5;i++){
   const l=left[i],r=right[i]
   peak=Math.max(peak,Math.abs(l),Math.abs(r))
   side+=Math.abs(l-r)
   e+=l*l+r*r
  }
  assert.ok(e>sampleRate*.022&&e<sampleRate*1.8,'RMS outside expected range at '+q*5+'s')
 }
 assert.ok(peak>.9&&peak<.92)
 assert.ok(side/left.length>.008)
 const pcm=Buffer.from(stereoWave(left,right))
 assert.equal(pcm.length,17640044)
 assert.equal(pcm.readUint32LE(44),0)
 assert.equal(pcm.readUint32LE(pcm.length-4),0)
})
test('Stereo interleaving saturates and encodes a valid little-endian RIFF file',()=>{
 const l=new Float32Array([-1,2]),r=new Float32Array([0,.5])
 assert.throws(()=>stereoWave(l,r.subarray(1)),/Mismatched/)
 const v=Buffer.from(stereoWave(l,r))
 assert.equal(v.toString('ascii',0,4),'RIFF')
 assert.equal(v.readUInt32LE(4),v.length-8)
 assert.equal(v.toString('ascii',8,16),'WAVEfmt ')
 assert.equal(v.readUInt16LE(20),1)
 assert.equal(v.readUInt16LE(22),2)
 assert.equal(v.readUInt32LE(24),44100)
 assert.equal(v.readUInt16LE(34),16)
 assert.equal(v.toString('ascii',36,40),'data')
 assert.equal(v.readUInt32LE(40),8)
 assert.deepEqual([44,46,48,50].map(i=>v.readInt16LE(i)),[-32767,0,32767,16384])
})
