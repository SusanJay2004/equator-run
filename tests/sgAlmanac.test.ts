import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Almanac,almanac} from '../src/sg/ephemeris'
import {Atmosphere,singapore} from '../src/sg/climate'

const sg=(day:number,h:number,m:number)=>Date.UTC(2026,11,day,h-8,m)
const p={x:283,z:294}
const deg=180/Math.PI

test('2070 / Singapore rise, meridian, illumination and phase check against the December 2026 local table',()=>{
 // timeanddate.com/moon/singapore/singapore?month=12&year=2026
 const a=almanac(sg(25,1,47),p),b=almanac(sg(25,20,34),p),c=almanac(sg(25,8,5),p)
 assert.ok(Math.abs(a.pole.w-.992)<.001&&Math.abs(Math.asin(a.moon.y)*deg-64.8)<.2)
 assert.equal(a.name,'满月')
 assert.ok(Math.abs(Math.atan2(b.moon.x,-b.moon.z)*deg-66)<1&&Math.abs(b.moon.y)<.012)
 assert.ok(Math.abs(Math.atan2(c.moon.x,-c.moon.z)*deg+65)<1&&Math.abs(c.moon.y)<.012)
 assert.equal(almanac(sg(9,9,51),p).name,'新月')
 assert.equal(almanac(sg(16,18,26),p).name,'上弦月')
 assert.ok(a.moon.w>.004&&a.moon.w<.006)
})

test('2070 / sub-minute interpolation matches independent topocentric samples across midnight and jumps',()=>{
 const s=new Almanac()
 for(let i=0;i<24;i++){
  const t=sg(24,23,57)+(i*22703)+(i===20?130000000:0)
  const pos=i===16?{x:16850,z:-7123}:p
  s.update(t,pos)
  const truth=almanac(t,pos)
  assert.ok(s.moon.clone().sub(truth.moon).length()<.000071)
  for(let j=0;j<5;j++)assert.ok(s.wandering[j].clone().sub(truth.wandering[j]).length()<.00009)
 }
})

test('2070 / a held sky follows the local date, the fast clock crosses New Year, realtime rejoins civil time',()=>{
 const s=new Atmosphere()
 s.weather='clear'
 const now=sg(31,7,6)
 s.setTime('hold',21.33)
 s.step(p,0,now)
 assert.equal(s.epoch,sg(31,21,0)+1188000)
 s.setTime('cycle',23.999)
 s.step(p,1,now)
 assert.equal(singapore(s.epoch).date,'2027-01-01')
 assert.ok(Math.abs(s.hour-.02)<.0001)
 s.setTime('sg')
 s.step(p,.016,now)
 assert.equal(s.epoch,now)
})
