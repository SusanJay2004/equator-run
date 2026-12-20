import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,water,district,roadPose,docks} from '../src/world'
import {Driver,neutral,modelsForSale} from '../src/vehicles'
import {at,dist,polyLength} from '../src/math'
import {contours,contourX,north,south,starLand,spanY,islandDocks,capePad,beachDepth} from '../src/star'
import {Traffic} from '../src/traffic'
const w=new World(),road=w.road,span=road.edges.find(e=>e.kind===4)!
test('Star Sand has continuous slopes, separate harbours and an unbroken coastline',()=>{
 for(const [x,n,s] of contours){
  assert.equal(north(x),n)
  assert.equal(south(x),s)
 }
 for(const x of contourX.slice(1,-1)){
  assert.equal(district(x,(north(x)+south(x))/2),'star')
  for(const s of [-1,1]){
   const z=s<0?north(x):south(x)
   assert.ok(water(x,z+.002*s))
   assert.ok(!water(x,z-.002*s))
  }
  for(let z=north(x);z<=south(x);z+=3.42)assert.ok(Number.isFinite(starLand(x,z)))
 }
 for(const d of islandDocks){
  assert.ok(w.canStand(d.land))
  assert.ok(water(d.sea.x,d.sea.z))
  assert.ok(docks.includes(d))
 }
 assert.ok(w.canStand(capePad,3))
})
test('Every lane stays on its own deck within 18 cm across the double crossing',()=>{
 let samples=0,lowest=100
 for(const e of road.edges){
  if(e.b.z<884&&e.a.z<884)continue
  for(let d=0;d<e.length;d+=.75)for(const s of [true,false])for(const lane of [2.5,6.7,8.94]){
   const p=roadPose(e,d/e.length,s,lane)
   assert.ok(Math.abs(w.ground(p)-p.y)<.18,JSON.stringify(p))
   if(e.kind===2&&Math.abs(p.x-610)<10)lowest=Math.min(lowest,p.y-spanY(p.z))
   if(e.kind===4||e.kind===2)assert.ok(Math.abs(w.ground(at(p.x,p.z),p.y)-p.y)<.18)
   samples++
  }
 }
 assert.ok(lowest>7.54&&lowest<9)
 assert.ok(samples>38000)
})
test('A mainland trip uses the causeway. A route from above must leave the express before boarding',()=>{
 const end=at(-215,1730),start=at(610,855)
 const d=polyLength(road.route(start,end))
 assert.equal(d,1700)
 const lower={x:610,y:spanY(1003),z:1003}
 const upper={...lower,y:13.167}
 assert.equal(road.nearest(upper).e.kind,2)
 assert.equal(road.nearest(lower).e.kind,4)
 const fromSky=road.route(upper,end)
 assert.ok(fromSky.some(p=>dist(p,start)<.01))
 assert.ok(polyLength(fromSky)>polyLength(road.route(lower,end))+300)
})
test('All eight player vehicles drive through the height crossing both ways without changing lanes',()=>{
 for(const model of modelsForSale)for(const s of [true,false]){
  const a=roadPose(span,.004,s),p=new Driver(a)
  p.model=model
  let peak=0,exit=false
  for(let i=0;i<90*25;i++){
   p.update(w,{...neutral(),gas:1,boost:true},.11,1/90)
   peak=Math.max(peak,p.y)
   assert.ok(!p.drowned&&!p.impact)
   assert.ok(Math.abs(p.x-a.x)<.1)
   assert.ok(Math.abs(p.y-spanY(p.z))<.037)
   if(s?p.z>1441:p.z<854){exit=true;break}
  }
  assert.ok(exit&&peak>14.33,model+' did not make the crossing')
 }
})
test('The curved coast road and the high deck both carry traffic',()=>{
 const t=new Traffic(w),p=new Driver({x:7000,z:7000,y:20,yaw:0})
 const curves=new Set<number>()
 for(let i=0;i<2040;i++){
  t.update(1/30,i/30,p,0,()=>{})
  if(i%5)continue
  for(const car of t.vehicles){
   if(car.e.kind!==5&&car.e.kind!==4)continue
   curves.add(Math.sign(car.e.a.x))
   assert.ok(road.nearest(car,true).d<8.75)
   assert.ok(Math.abs(w.ground(car)-car.y)<.61)
  }
 }
 assert.ok(curves.has(-1)&&curves.has(1))
})

test('A swimmer can run in, swim to the marker line and return to dry land on all three beaches',()=>{
 for(const x of [-155,125,540]){
  const z=south(x)-32,p=new Driver({x,y:starLand(x,z),z,yaw:Math.PI})
  p.mode='foot'
  const k={...neutral(),gas:1,boost:true,view:Math.PI}
  let error=0
  for(let i=0;i<90*44;i++){
   const y=p.y
   p.update(w,k,0,1/90)
   assert.ok(!p.drowned)
   error=Math.max(error,Math.abs(y-p.y))
  }
  assert.ok(error<.092,'Height step '+error)
  assert.ok(p.swim>.99&&beachDepth(p)>110.9&&beachDepth(p)<111.01)
  k.view=0
  for(let i=0;i<90*48&&p.z>z;i++){
   p.update(w,k,0,1/90)
   assert.ok(!p.drowned)
  }
  assert.ok(p.z<z+.1&&p.swim===0)
 }
})
test('Sea traffic can run under both bridges and along the south coast without hitting the road',()=>{
 for(const [x,z] of [[500,1145],[500,2166]]){
  const p=new Driver({x,y:-1.6,z,yaw:Math.PI/2})
  p.mode='boat'
  for(let i=0;i<90*12;i++){
   p.update(w,{...neutral(),gas:1},0,1/90)
   assert.ok(!p.impact&&!p.drowned)
  }
  assert.ok(p.x>780)
 }
 const p=new Driver({x:79,y:-1.65,z:922,yaw:Math.PI})
 p.mode='boat'
 for(let i=0;i<90*10&&p.z<1180;i++){
  p.update(w,{...neutral(),gas:1},0,1/90)
  assert.ok(!p.impact&&!p.drowned)
 }
 assert.ok(p.z>1160)
})
