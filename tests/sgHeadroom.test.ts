import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {crossings} from '../tools/sg/headroom'
import {Roadbed,positionKey} from '../src/sg/roadbed'
import {profileAt} from '../src/sg/profiles'
const a=loadCity(),r=new Roadbed(a)
test('2070 / mapped overpasses have enough room for the express bus below',()=>{
 let count=0,marine=0
 for(const {upper,lower,i,t,j,u} of crossings(r)){
  const high=r.value(upper,i,t),low=r.value(lower,j,u)
  const net=high-low-(upper.kind<6?1.18:.482)
  assert.ok(net>4,upper.index+' crossing '+lower.index+' gives '+net+' metres')
  if(upper.name==='Marine Parade Flyover'&&lower.name==='East Coast Parkway'){
   marine++
   assert.ok(net>4.73,'East Coast Parkway')
  }
  count++
 }
 assert.ok(count>3360)
 assert.equal(marine,4)
})
test('2070 / clearance envelopes meet continuously across approach roads',()=>{
 const heights=new Map<number,number>()
 let matched=0
 for(const [id,curve] of a.profiles){
  const s=a.streets[id],p=s.points,g=r.grade(s)
  for(let j=0;j<curve.length;j+=2){
   if(j)assert.ok(curve[j]>=curve[j-2])
   assert.ok(curve[j+1]>=0&&curve[j+1]<26,'height on '+id)
  }
  for(let i=0;i<p.length;i+=2){
   const k=positionKey(p,i)*2+Number(s.kind>=6)
   const h=profileAt(curve,g.path[i>>1]),other=heights.get(k)
   if(other!==undefined){
    assert.ok(Math.abs(other-h)<.03,'approach joint '+id)
    matched++
   }
   heights.set(k,h)
  }
 }
 assert.ok(matched>1500)
})

test('over a road viaduct a crossing path must clear buses, under it pedestrians must clear the soffit',()=>{
 let bayfront=0,total=0
 for(const {upper,lower,i,t,j,u} of crossings(r,true)){
  const diff=r.value(upper,i,t)-r.value(lower,j,u)
  assert.ok(diff>=5.08||diff< -3.55,'walk '+upper.index+' and carriageway '+lower.index+' are '+diff+' m apart')
  if(upper.index===180714){
   assert.ok(diff-.482>4.68)
   bayfront++
  }
  total++
 }
 assert.equal(bayfront,2)
 assert.ok(total>20)
})
