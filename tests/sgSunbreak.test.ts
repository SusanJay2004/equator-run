import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Atmosphere} from '../src/sg/climate'
import {Sunbreaks,volume} from '../src/sg/sunbreak'
const data=readFileSync('assets/sg/stratus.sgc')
const noon=Date.UTC(2026,11,24,5,12)
const origin={x:-374,z:821}

test('2070 / the CPU cloud filter wraps, interpolates and centres texels like the GPU sampler',()=>{
 const n=96
 assert.equal(data.length,n**3)
 for(let i=0;i<250;i++){
  const x=i*41%n,y=(31+i*67)%n,z=(199+i*3)%n
  const j=x+n*y+n*n*z,w=data[j]/255
  for(const k of [-5,-1,0,1,6]){
   const s=volume(data,k+(x+.5)/n,(y+.5)/n-k,(z+.5)/n+2*k)
   assert.ok(Math.abs(s-w)<.000001)
  }
 }
 const a=volume(data,0,0,0)
 let mean=0
 for(const i of [0,n-1])for(const j of [0,n-1])for(const k of [0,n-1])mean+=data[i+n*j+n*n*k]/2040
 assert.ok(Math.abs(a-mean)<1e-7)
})

test('2070 / daylight moves continuously between the probes at driving speed and stays stable at night',()=>{
 const s=new Atmosphere(),r=new Sunbreaks(data)
 s.weather='cloud';s.setTime('hold',13.18);s.step(origin,0,noon,true)
 let high=-Infinity,low=Infinity,step=0,previous:number|undefined
 for(let j=0;j<=2000;j++){
  const x=origin.x+j*.618
  r.update(s,x,origin.z,1,j/60,3)
  const a=r.rows.elements
  for(const v of a)assert.ok(v>=.451&&v<=1)
  high=Math.max(...a,high);low=Math.min(...a,low)
  if(previous!==undefined)step=Math.max(step,Math.abs(previous-a[4]))
  previous=a[4]
 }
 assert.ok(high-low>.18&&step<.011,JSON.stringify({high,low,step}))
 r.update(s,0,0,1,48,1)
 assert.ok(r.rows.elements.every(k=>k===r.rows.elements[4]))
 r.update(s,0,0,1,48,0)
 assert.ok(r.rows.elements.every(k=>k===1))
 s.setTime('hold',22.1);s.step(origin,0,noon)
 r.update(s,0,0,0,48,3)
 assert.ok(r.rows.elements.every(k=>k===1))
})

test('2070 / switching skies removes the lightning tail and the isolated direction remains fixed during a flash',()=>{
 const s=new Atmosphere()
 s.weather='storm'
 s.step(origin,8.04,noon,true)
 const d=s.bolt,k=s.flash
 assert.ok(k>.59&&d>=0&&d<=Math.PI*2)
 s.step(origin,.177,noon)
 assert.ok(s.flash<k&&s.flash>0)
 assert.equal(s.bolt,d)
 s.weather='after'
 s.step(origin,.01,noon)
 assert.equal(s.flash,0)
})
