import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {inShape} from '../src/sg/atlas'
import {Roadbed} from '../src/sg/roadbed'
import {overwalks} from '../src/sg/walkways'
import {LinkTraffic} from '../src/sg/linkTraffic'
import {passage} from '../src/sg/elevated'
import {dist} from '../src/math'

const a=loadCity(),r=new Roadbed(a),links=overwalks(a,r).filter(b=>b.kind>=4)
test('2070 / the bearings of each Robinson link meet the named storey at both ends',()=>{
 assert.equal(links.length,6)
 for(const c of links){
  const C=Math.cos(c.yaw),S=Math.sin(c.yaw)
  assert.notEqual(c.anchors[0],c.anchors[1])
  for(const i of [0,1]){
   for(let j=-10;j<=10;j++){
    const [u,_,v]=passage(c,i,j*.465)
    const x=c.x+u*C-v*S,z=c.z+v*C+u*S
    const blocks=a.cell(x,z).towers.filter(t=>c.anchors[i]===t.id&&inShape(x,z,t))
    assert.ok(blocks.some(t=>t.h+a.height.y(x,z)>c.y+6&&t.base+a.height.y(x,z)<c.y-1),
     c.anchors[i]+' bearing '+j+' of '+c.kind)
   }
  }
  const y=a.height.y(c.x,c.z)
  assert.ok(c.y-y>12&&c.len>21)
 }
})
test('2070 / link commuters are phase continuous away from entrances and follow the deck',()=>{
 const active=new LinkTraffic(links)
 for(const t of [0,64.36,3661.36]){
  active.update(links[2],t)
  const old=active.people.map(p=>({...p}))
  assert.ok(old.length>53)
  active.update(links[2],t+1/60)
  assert.equal(active.people.length,old.length)
  for(const [i,p] of active.people.entries()){
   const q=old[i],step=dist(p,q)
   if(step>1)continue
   assert.ok(step>=p.speed/60-.00002&&step<p.speed/60*1.027)
   assert.ok(((p.x-q.x)*Math.sin(q.yaw)-(p.z-q.z)*Math.cos(q.yaw))>.992*step)
   assert.ok(links.some(c=>{
    const C=Math.cos(c.yaw),S=Math.sin(c.yaw),x=p.x-c.x,z=p.z-c.z
    const u=(C*x+S*z)/c.len+.5
    if(u<0||u>1)return false
    const [_,h,v]=passage(c,u,0,.017)
    return Math.abs(c.y+h-p.y)<.001&&Math.abs(-S*x+C*z-v)<2.25
   }))
  }
 }
 active.update({x:-24001,z:-5403},10.3)
 assert.equal(active.people.length,0)
})
