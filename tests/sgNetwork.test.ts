import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Network,oneWay,laneCount,laneOffset} from '../src/sg/network'
import {Roadbed,positionKey} from '../src/sg/roadbed'
import {dist,polyLength} from '../src/math'
const a=loadCity(),r=new Roadbed(a),n=new Network(r)
const sites=[[-411,888],[278.6,-86.6],[911,369],[-3427,3246],[-18844,-6328],[-8782,-2091],[15323,-8207],[-3294,4186],[1336,435],[-1625,-1382],[-2770,-1890]].map(([x,z])=>({x,z}))
test('2070 / directed routes join all 110 ordered pairs of the eleven districts',()=>{
 assert.ok(n.count>100000);assert.ok(n.size>178000)
 for(const p of sites)for(const z of sites)if(p!==z){
  const route=n.route(p,z)
  assert.ok(route)
  assert.ok(route.length>=dist(route.start,route.end)-.01)
  assert.ok(Math.abs(route.length-polyLength(route.path))<.1)
  assert.ok(route.walkIn<312&&route.walkOut<312)
  assert.ok(route.seconds>0)
  let prev=-1
  for(const l of route.legs){
   if(prev>=0)assert.equal(n.to[prev],n.from[l.e])
   assert.ok(n.publicRoad(l.e))
   if(oneWay(n.street(l.e)))assert.ok(l.end>=l.start)
   assert.ok(l.start>=0&&l.end>=0)
   prev=l.e
  }
 }
})
test('2070 / two-way roads drive on the left, one-way carriageways use the full width',()=>{
 for(const s of a.streets)if(s.kind<=5){
  const lanes=laneCount(s)
  for(let i=0;i<lanes;i++){
   const f=laneOffset(s,i,1),b=laneOffset(s,i,-1)
   assert.ok(Math.abs(f)<s.width*.5)
   if(!oneWay(s))assert.ok(f<0&&b>0)
   else assert.ok(Math.abs(f+laneOffset(s,lanes-i-1,1))<1e-6)
  }
 }
})
test('2070 / no vertical steps at shared ramp nodes, both entrances meet grade',()=>{
 const surface=new Set<number>()
 for(const s of a.streets)if(s.kind<6&&!(s.flags&32)){
  for(let i=0;i<s.points.length;i+=2)surface.add(positionKey(s.points,i))
 }
 let entrance=0
 for(const [s,h] of r.depths) {
  const {path}=r.grade(s)
  for(let j=1;j<path.length;j++){
   const length=path[j]-path[j-1]
   assert.ok(Math.abs(h[j-1]-h[j])<=.094*length+.002)
   const q=(j-1)*2
   assert.ok(Math.abs(h[j-1]+r.value(s,q,0))<.001)
   assert.ok(Math.abs(h[j]+r.value(s,q,1))<.001)
   for(const i of [j-1,j]){
    const atEntry=surface.has(positionKey(s.points,i*2))
    assert.equal(h[i]===0,atEntry)
    if(atEntry)entrance++
   }
  }
 }
 assert.ok(entrance>0)
})

import {Traffic,overlapVehicles,aspect} from '../src/sg/traffic'
import {inShape} from '../src/sg/atlas'
test('2070 / two phases never grant an opposing green simultaneously',()=>{
 for(let k=0;k<920;k++)assert.ok(aspect(k*.05,0)>0||aspect(k*.05,23)>0)
 assert.equal(aspect(0,0),0)
 assert.equal(aspect(19,0),1)
 assert.equal(aspect(22,0),2)
})
test('2070 / one minute of traffic per district at 30 Hz, including merges and the airport',()=>{
 for(const [x,z] of [[-411,888],[278,-86],[-18844,-6328],[-3427,3246],[-8782,-2091],[15324,-8208]]){
  const p={x,z,y:a.height.y(x,z),yaw:.48}
  const sim=new Traffic(n)
  sim.update(.016,3,p,[],2)
  let sampled=0
  for(let j=0;j<1800;j++){
   sim.update(1/30,3+j/30,p,[],2)
   for(const c of sim.cars){
    assert.ok(dist(c,c.old)<1,'traffic discontinuity')
    if(j%10)continue
    sampled++
    const floor=r.floor(c.x,c.z,c.y,false)
    assert.ok(Math.abs(floor-c.y)<=.275,'elevated traffic at '+[x,z,c.x,c.z,c.y,floor])
    for(const t of a.cell(c.x,c.z).towers){
     if(!inShape(c.x,c.z,t))continue
     const y=a.height.y(t.x,t.z)
     assert.ok(t.base+y>=c.y+1.65||t.h+y<=c.y,'wall hit '+t.id)
    }
    for(const q of sim.cars)if(q.id<c.id)assert.ok(!overlapVehicles(c,q,-.044))
   }
  }
  if(x===-3427)assert.equal(sampled,0)
  else assert.ok(sampled>9000)
 }
})

test('Reduced traffic pair set agrees with all vehicle pairs including long catch-up steps',()=>{
 class All extends Traffic{
  protected override gatherPairs(){return super.gatherPairs(true)}
 }
 class Fast extends Traffic{
  fallbacks=0
  protected override gatherPairs(all:boolean){
   if(all)this.fallbacks++
   return super.gatherPairs(all)
  }
 }
 const fast=new Fast(n),all=new All(n)
 for(const [x,z] of [[-411,888],[15324,-8208],[-18844,-6328]]){
  const p={x,z,y:a.height.y(x,z),yaw:.48}
  let t=13
  for(let j=0;j<256;j++){
   const dt=j===183?3.1:j%31===0?.054:1/32
   p.x+=.293;p.z-=.412
   p.y=a.height.y(p.x,p.z)
   t+=dt
   const bodies=[{...p,half:2.33,width:1,speed:16}]
   fast.update(dt,t,p,bodies,3)
   all.update(dt,t,p,bodies,3)
   assert.equal(fast.cars.length,all.cars.length)
   fast.cars.forEach((v,i)=>{
    const other=all.cars[i]
    assert.equal(v.id,other.id)
    assert.equal(v.x,other.x);assert.equal(v.y,other.y);assert.equal(v.z,other.z)
    assert.equal(v.speed,other.speed);assert.equal(v.travel,other.travel)
    assert.equal(v.brake,other.brake)
   })
  }
 }
 assert.ok(fast.fallbacks>0&&fast.fallbacks<64)
})
