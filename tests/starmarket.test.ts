import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cars,Driver,neutral} from '../src/vehicles'
import {motorPool} from '../src/terraces'
import {Game} from '../src/game'
import {roadPose,World} from '../src/world'
import {readProfile} from '../src/save'
import {islandTables,kitchens,tasted,underAwning} from '../src/tasting'
import {islets,steps,gardens,lots,parasols,shopfronts} from '../src/isleLots'
import {south,starLand} from '../src/star'
import {visits} from '../src/isle'
import {offset} from '../src/math'
const w=new World()
test('Every villa entrance can be climbed and descended along three approach lines',()=>{
 assert.equal(steps.length,islets.length*2)
 for(const a of steps)for(const side of [-.83,0,.83]){
  const x=a.x+side,z=a.z+(a.length+.53)*a.side,yaw=a.side>0?0:Math.PI
  const p=new Driver({x,z,y:w.ground({x,z}),yaw})
  p.mode='foot'
  const location=()=>a.id+'/'+a.side+' at '+p.x+', '+p.z
  const progress=()=>(p.z-a.z)*a.side
  for(let j=0;j<320&&progress()>.69;j++)p.update(w,{...neutral(),gas:1,view:yaw},0,1/60)
  assert.ok(progress()<=.69&&Math.abs(p.y-a.y)<.06,location())
  for(let j=0;j<320&&progress()<a.length+.29;j++)p.update(w,{...neutral(),gas:-1,view:yaw},0,1/60)
  assert.ok(progress()>=a.length+.29&&Math.abs(p.y-starLand(p.x,p.z))<.06,location())
 }
})
test('Each marked valet slot has a clear exit with its car facing forward',()=>{
 const g=new Game(w)
 for(const p of motorPool){
  if(p.model<0)continue
  assert.ok(g.parked.some(a=>a.x===p.x&&a.z===p.z&&a.model===p.model))
  for(let j=-2;j<=16;j+=.25){
   const q=offset(p,p.yaw,j)
   assert.ok(!w.inside(q,1.29,.16),cars[p.model].name+' blocked at '+j)
  }
 }
})
test('Every street vehicle traverses the Oria motor court and canopy in both directions',()=>{
 for(const x of [441.3,446,450.7])for(const [model,car] of cars.entries())for(const s of [-1,1]){
  const p=new Driver({x,z:s===1?1447:1723,yaw:s===1?Math.PI:0,y:.073})
  p.model=model
  const k={...neutral(),gas:1}
  let n=0
  while(n++<3600&&s*(p.z-1585)<137){
   const y=p.y
   p.update(w,k,.72,1/60)
   assert.ok(!p.air&&!p.drowned&&p.impact===0&&p.y<.38&&Math.abs(y-p.y)<.151,car.name)
   assert.equal(p.durability,100)
  }
  assert.ok(n<3600,'Did not reach the opposite road '+car.name)
 }
 for(let i=0;i<360;i++)for(const r of [-4,0,4]){
  const x=446+(51+r)*Math.cos(i/180*Math.PI),z=1573+(22+r)*Math.sin(i/180*Math.PI)
  assert.equal(w.inside({x,z},1.45,.13),false)
 }
})
test('Each side of all 42 shopfronts has a walkable five-foot way under the upper floor',()=>{
 assert.equal(shopfronts.length,42)
 for(const p of shopfronts)for(const s of [-1,1])for(let u=-6.6;u<=6.6;u+=.18){
  const spot=offset(p,p.yaw,8.993*s,u)
  assert.equal(w.inside(spot,.43,.178),false,'Arcade blocked at '+JSON.stringify(spot))
  assert.ok(w.canStand(spot))
 }
})
test('A double-decker clears the resort, palm trunks and beach stalls with half-metre samples',()=>{
 assert.ok(gardens.length>1380&&lots.length>340&&parasols.length>65)
 for(const e of w.road.edges)if(e.b.z>1200)for(let i=0;i<e.length;i+=.5)for(const s of [false,true])for(const lane of [2,5,9]){
  const p=roadPose(e,i/e.length,s,lane)
  for(const b of w.near(p)){
   if(b.h<=p.y||b.clearance&&p.y+4.2<=b.clearance)continue
   assert.ok(Math.abs(b.x-p.x)>=b.w*.5+1.41||Math.abs(b.z-p.z)>=b.d*.5+1.41,'Traffic blocked at '+JSON.stringify(p))
  }
 }
 for(const a of visits)assert.equal(w.inside(a,.77,a.y),false,a.name)
 for(const p of parasols){
  assert.ok(p.z<south(p.x)-23&&p.z>1771)
  assert.ok(Math.abs(starLand(p.x,p.z)-p.y)<.03)
 }
})
test('Eight food counters, correct change, debouncing, one reward and a persistent tasting record',()=>{
 let g=new Game(w)
 assert.equal(kitchens.length,8)
 assert.equal(new Set(kitchens.map(p=>p.meal.dish)).size,8)
 assert.equal(islandTables.length,48)
 const money=g.profile.money
 let spent=0
 for(const [i,k] of kitchens.entries()){
  assert.equal(g.goSnack(i),true)
  assert.equal(g.p.mode,'foot')
  assert.ok(g.interact.includes(k.meal.dish),g.interact)
  assert.ok(!w.inside(g.p,.6,g.p.y))
  assert.equal(underAwning(g.p),k)
  assert.equal(underAwning({...g.p,y:3}),undefined)
  assert.equal(underAwning({...offset(k,k.yaw,11),y:.14}),undefined)
  g.use();g.use()
  spent+=k.meal.price
  assert.equal(tasted(g.profile.flavors),i+1)
  assert.equal(g.profile.money,money-spent+(i===7?760:0))
  assert.ok(g.nourished>210)
  if(i===4)g=new Game(w,readProfile(JSON.stringify(g.profile)))
 }
 g=new Game(w,readProfile(JSON.stringify(g.profile)))
 assert.equal(g.profile.flavors,255)
 g.goSnack(5);g.use()
 assert.equal(g.profile.money,money-spent+760-kitchens[5].meal.price)
 assert.equal(readProfile('{"version":1,"chapter":0,"unlocked":[0]}').flavors,0)
 assert.equal(readProfile('{"version":1,"chapter":0,"unlocked":[0],"flavors":99999}').flavors,255)
})
test('Stalls reject invalid travel, shopping on credit, and attempts to leave an active cable car',()=>{
 const g=new Game(w)
 assert.equal(g.goSnack(8),false)
 assert.equal(g.goSnack(3.45),false)
 g.goSnack(2);g.profile.money=0;g.use()
 assert.equal(g.profile.flavors,0)
 assert.equal(g.profile.money,0)
 assert.equal(g.nourished,0)
 g.goIsland(1);g.boardSky(0)
 assert.equal(g.goSnack(1),false)
 assert.ok(g.cable)
})
