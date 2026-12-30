import test from 'node:test'
import assert from 'node:assert/strict'
import {Harbour} from '../Sim/harbour'
import {loadCity} from '../../tools/sg/read'
import {doorsAround,doorApproach} from '../../src/sg/doorways'
import {partsOf} from '../Forge/decks'
import {placeTraders,pitches} from '../Forge/veranda'
const h=new Harbour(loadCity())
const sites=placeTraders(h.r)

test('shop door approaches and the 4.8 m pedestrian spine stay open',()=>{
 assert.ok(sites.length>=35)
 const rows=new Set<number>()
 let short=0
 for(const p of sites){
  rows.add(p.street.index)
  assert.equal(p.street.kind,6)
  if(p.cut==='coffee')short++
  assert.ok(Math.abs(p.across)-p.depth>=p.street.width*.5)
  for(const d of doorsAround(h.atlas,p,4.8)){
   const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
   for(let j=0;j<18;j++){
    const a=doorApproach(d,j*.1)
    const dx=a.x-p.x,dz=a.z-p.z
    const X=Math.abs(dx*c+dz*s)-p.half
    const Z=Math.abs(dz*c-dx*s)-p.depth
    assert.ok(Math.hypot(Math.max(0,X),Math.max(0,Z))>.659,d.id+' by '+p.street.name+' '+p.at)
   }
  }
 }
 assert.ok(rows.size>=4&&short>=6)
 assert.equal(sites.length,pitches.length)
})

test('stalls cast real shadows and use the same surfaces for collisions',()=>{
 const visited=new Set<number>()
 let dining=0,merchants=0,faces=0
 for(const p of sites){
  const ids=h.city.acts.flatMap((t,id)=>Math.hypot(t.x-p.x,t.z-p.z)<.001?[id]:[])
  assert.equal(ids.length,1,'unique pitch '+p.at)
  const id=ids[0],t=h.city.acts[id]
  assert.ok(!visited.has(id),'duplicate pitch '+p.at)
  visited.add(id)
  const g=h.draw({key:'site_'+id,x:t.x,z:t.z,side:t.r,weight:1,group:'site'})
  assert.ok(partsOf(g,id).length>0)
  assert.equal(g.bulbs.length,1)
  for(const a of g.surfaces){
   const b=a.batch
   faces+=b.indices.length/3
   for(let k=0;k<b.coords.length;k+=5){
    const [x,y,z]=[b.coords[k]-t.x,b.coords[k+1]-p.y,b.coords[k+2]-t.z]
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    const forward=Math.abs(z*c-x*s),across=Math.abs(x*c+z*s)
    if(!p.cafe&&g.guests?.length&&across<.171&&y>1.368&&y<1.79&&z*c-x*s<.089)
     assert.fail('Display obscures the clerk at '+p.at+' '+p.cut+' '+y)
    if(!Number.isFinite(y)||y<-.05||y>3||across>p.half+.015||forward>p.depth+.015)
     assert.fail([p.at,p.cut,across,y,forward].join(' '))
   }
  }
  for(const guest of g.guests||[])guest.seat?dining++:merchants++
 }
 assert.ok(dining>=8&&merchants>=12)
 assert.ok(faces>48000&&faces<340000)
 console.log({pitches:sites.length,dining,merchants,faces})
})
