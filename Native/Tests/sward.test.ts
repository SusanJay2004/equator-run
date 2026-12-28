import test from 'node:test'
import assert from 'node:assert/strict'
import {planningGrid,plot,patch,basin} from '../Forge/sward'
import {prop} from '../Forge/prop'
import type {V} from '../../src/geometry'

test('grates clear broad buttresses without sprawling into the road, with smaller palm wells',()=>{
 for(const kind of [0,1,2,3])for(const h of [.57,.86,.97,1.21,1.53]){
  const steel=basin(kind,h,false),soil=basin(kind,h,true)
  assert.ok(steel<=1.571&&steel>=.589)
  assert.ok(soil>=steel&&soil<=3.12)
  if(kind!==3&&h<=1.2)assert.ok(.845*steel>=.985*h)
  if(kind===3)assert.ok(steel<basin(1,h,false)*.81)
 }
 assert.throws(()=>basin(4,1,false))
 assert.throws(()=>basin(0,0,false))
})

test('grass honours either diagonal of an eight metre terrain cell and round trips the slope',()=>{
 const A:V=[0,0,0],B:V=[0,.8,8],C:V=[8,-.4,0],D:V=[8,.4,8]
 for(const corners of [[A,B,C],[B,C,A],[B,D,C],[C,B,D]]){
  const [u,v,w]=corners
  const p=plot(u,v,w,1)
  assert.ok(p)
  assert.ok(Math.abs(p.height+.05)<.001)
  assert.ok(Math.abs(p.yaw-.1)<.001)
  for(const c of corners)assert.ok(Math.abs(p.y+(c[0]-p.x)*p.height+(c[2]-p.z)*p.yaw-c[1])<.001)
  assert.equal(p.kind>=4,corners.includes(D))
 }
 assert.equal(plot(A,B,[4,2,1],1),undefined)
 assert.equal(plot(A,B,[8,9,0],1),undefined)
})
test('avoid overlapping paths, concrete aprons and vertical walls',()=>{
 const q=planningGrid()
 assert.equal(q.blocked(12,12),false)
 q.line(5,5,20,21,3)
 assert.equal(q.blocked(12,12),true)
 assert.equal(q.blocked(-4,12),false)
 q.exclude(-12,20,7,55)
 assert.equal(q.blocked(-4,38),true)
 assert.equal(q.blocked(97,-54),false)
})
test('tufts stay inside the source triangle and retain ground contact at all levels',()=>{
 for(let i=0;i<4;i++){
  const levels=patch(i)
  const packed=prop('Turf'+i,levels)
  const [near,medium,far]=packed.faces
  assert.ok(near>medium&&medium>far&&near<15600)
  for(const lod of levels){
   const v=lod.parts[0].mesh
   let buried=0
   for(let k=0;k<v.coords.length;k+=5){
    const x=v.coords[k],y=v.coords[k+1],z=v.coords[k+2]
    assert.ok(x>-.235&&z>-.235&&x+z<=8.319)
    assert.ok(y<.485&&y>-.068)
    if(y<=0)buried++
    assert.ok([5,6,7].includes(v.tags[k/5*4+3]))
   }
   assert.ok(buried>6)
  }
 }
})
