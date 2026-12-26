import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clips} from '../src/sg/soundCues'
import {Footfalls,levelAt,engineMix,spliceLoop,passing} from '../src/sg/foley'

test('The offline foley bank contains genuine separate takes, loop guards and readable cue times',()=>{
 const mp3=readFileSync('assets/sg/foley.mp3')
 assert.ok(mp3.byteLength>600000&&mp3.byteLength<4700000)
 assert.ok(mp3.toString('ascii',0,3)==='ID3'||mp3[0]===255)
 let previous=0
 for(const [name,[start,length,fade]] of Object.entries(clips)){
  assert.ok(start-previous>.07&&length>.075&&fade>=0&&length>2*fade,name)
  previous=start+length
 }
 assert.ok(previous>62&&previous<160)
 for(const group of ['boot','floor','blow'])assert.ok(Object.keys(clips).filter(k=>k.startsWith(group)).length>=4)
})
test('One impact at each stance contact, independent of render rate',()=>{
 for(const hz of [23,30,60,75,144]){
  const f=new Footfalls()
  const out:number[]=[]
  for(let step=0;step<=5*hz;step++){
   const k=f.next(4.48*Math.PI*step/hz,true)
   if(k)out.push(k)
  }
  assert.equal(out.length,22)
  assert.ok(out.every((n,i)=>n===(i%2?1:-1)))
  assert.equal(f.next(104.6,false),0)
  assert.equal(f.next(104.68,true),0)
  assert.equal(f.next(0,true),0)
  assert.equal(f.next(1.87*Math.PI,true),0)
 }
})
test('A car at rest does not scrub or skid, and hidden sources are quieter than exposed ones',()=>{
 for(const id of [0,1,2,3,4,5,6,7,8,9,10,11,12,13]){
  const slow=engineMix(id,0,.14,.7,false),fast=engineMix(id,29,.81,.76,false)
  assert.equal(slow.wheels,0)
  assert.equal(slow.slip,0)
  assert.ok(fast.wheels>slow.wheels)
  assert.ok(fast.pitch>slow.pitch&&fast.pitch<3.2)
  assert.equal(engineMix(id,29,.81,.76,true).wheels,0)
  if(id===11)assert.equal(fast.throttle,0)
 }
 assert.ok(levelAt(6,0)>levelAt(6,1))
 assert.ok(levelAt(8,0)>levelAt(31,0))
 assert.equal(levelAt(175,0),0)
})

test('At the loop seam the same phase continues after the overlap at both native sample rates',()=>{
 for(const rate of [44100,48000]){
  const length=Math.round(rate*2.13),fade=Math.round(rate*.279)
  const src=Float32Array.from({length:length+91},(_,i)=>.54*Math.sin(422*i/rate)+.27*Math.sin(923*i/rate))
  const out=new Float32Array(length-fade)
  spliceLoop(out,src,91,fade)
  assert.ok(out.every(n=>Math.abs(n)<=.811))
  assert.equal(out[0],src[91+fade])
  assert.ok(Math.abs(out.at(-1)!-src[91+fade-1])<.00001)
  assert.ok(Math.abs(out.at(-1)!-out[0])<.015)
  assert.ok(out.every((n,j)=>!j||Math.abs(n-out[j-1])<.023))
 }
})
test('A passing car moves from left to right and drops pitch. Clockwise listener yaw follows street units',()=>{
 const ear={x:0,y:0,z:0,vx:0,vz:0}
 const x0=passing(ear,0,{x:-7,y:0,z:-3,speed:22,yaw:Math.PI/2})
 const x1=passing(ear,0,{x:7,y:0,z:-3,speed:22,yaw:Math.PI/2})
 assert.ok(x0.pan<-.65&&x1.pan>.65)
 assert.ok(x0.shift>1&&x1.shift<1)
 assert.ok(passing(ear,Math.PI/2,{x:0,y:0,z:12,speed:0,yaw:0}).pan>.72)
})

test('the cup and lobby loops stay indoors and gasp takes fit in the one-shot buffer',async()=>{
 const {roomSound}=await import('../src/sg/foley')
 for(const room of ['cafe','restaurant'] as const)assert.equal(roomSound(room),'ceramic')
 for(const room of ['lobby','hotel'] as const)assert.equal(roomSound(room),'foyer')
 for(const room of [undefined,'bookshop','apartment','tech','apothecary','gallery','fashion'] as const)assert.equal(roomSound(room),undefined)
 assert.ok(clips.ceramic[2]>1&&clips.foyer[2]>1)
 for(const [start,len,fade] of [clips.gasp0,clips.gasp1,clips.gasp2]){
  assert.equal(fade,0)
  assert.ok(start+len<clips.sport[0]-.07)
 }
})
