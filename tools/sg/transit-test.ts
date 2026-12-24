import * as T from 'three'
import {spines as input} from '../../src/sg/sentosaLines'
import assert from 'node:assert/strict'
// Sample the final Catmull-Rom interpolation, not only the source polylines.
const rows=input.map(line=>{
 const c=new T.CatmullRomCurve3(line.map(([x,y,z])=>new T.Vector3(x,y,z)),true,'centripetal')
 c.arcLengthDivisions=line.length*6
 return c.getSpacedPoints(Math.ceil(c.getLength()/.25))
})
let smallest=Infinity
for(let a=0;a<2;a++)for(let b=a;b<2;b++){
 const p=rows[a],q=rows[b]
 for(let i=0;i<p.length;i++){
  const v=p[i]
  for(let j=a===b?i+80:0;j<q.length;j++){
   if(a===b&&j>=p.length+i-80)continue
   const u=q[j]
   if(Math.abs(u.x-v.x)>smallest)continue
   const d=v.distanceToSquared(u)
   if(d<smallest*smallest)smallest=Math.sqrt(d)
  }
 }
}
console.log('Catmull-Rom samples',rows.map(r=>r.length),'clearance',smallest.toFixed(2),'m')
assert(smallest>4.4)
