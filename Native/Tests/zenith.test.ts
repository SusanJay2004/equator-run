import test from 'node:test'
import assert from 'node:assert/strict'
import {almanac} from '../../src/sg/ephemeris'
import {SkySheet} from '../Sim/zenith'
import {solar,singapore} from '../../src/sg/climate'
const port={x:225,z:116}
test('unreal sky uses north east up, correct diameter, five planets and local sidereal time',()=>{
 const e=new SkySheet()
 for(const ms of [Date.UTC(2026,11,27,4,50),Date.UTC(2026,11,27,17,20),Date.UTC(2026,11,28,17,25)]){
  const f=e.frame(ms,port)
  const a=almanac(ms,port)
  assert.equal(f.length,27)
  assert.ok(f.every(Number.isFinite))
  assert.ok(f[3]>.0039&&f[3]<.0053)
  assert.ok(f[7]>=0&&f[7]<=1)
  const check=(axis:number,v:{x:number,y:number,z:number},k=1)=>{
   assert.ok(Math.hypot(f[axis]+v.z*k,f[axis+1]-v.x*k,f[axis+2]-v.y*k)<.000001)
  }
  check(0,a.moon);check(4,a.pole)
  a.wandering.forEach((q,j)=>check(12+3*j,q,q.w))
  const clock=singapore(ms),sun=solar(clock.hour,port,clock)
  const illum=(1-(-f[0]*sun.z+f[1]*sun.x+f[2]*sun.y))*.5
  assert.ok(Math.abs(illum-f[7])<.032)
 }
})
test('adjacent sky samples interpolate continuously at minute and day rollovers',()=>{
 const e=new SkySheet()
 for(const boundary of [Date.UTC(2026,11,27,16),Date.UTC(2026,11,28,0,3)]){
  const a=[...e.frame(boundary-100,port)],b=e.frame(boundary+100,port)
  for(let j=0;j<a.length;j++){
   const diff=j===11?Math.sin(b[j]-a[j]):b[j]-a[j]
   assert.ok(Math.abs(diff)<.00009)
  }
  assert.throws(()=>e.frame(NaN,port))
 }
})
