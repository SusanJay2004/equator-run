import {test} from 'node:test'
import assert from 'node:assert/strict'
import {abs,at,dist,heading,type P} from '../src/math'
import {World,water} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {bridges,bridgeY,jettyY,basin,pierHalf,riverFloor,tents,tavern,reed,pierZ,riverGates,quayTop,riverBlock,godowns} from '../src/riverPlan'

const w=new World()
function walk(start:P,end:P,sprint=true){
 const yaw=heading(start,end),dt=1/90
 const p=new Driver({...start,y:w.ground(start),yaw})
 p.mode='foot'
 const timeout=Math.ceil((dist(start,end)/(sprint?8.3:4.3)+1.327)/dt)
 for(let j=0;j<timeout&&dist(p,end)>.095;j++){
  const h=p.y
  p.update(w,{...neutral(),view:yaw,gas:1,steer:0,boost:sprint,brake:false},.71,dt)
  assert.ok(!p.drowned,'fell in '+JSON.stringify(p.pose()))
  assert.ok(abs(p.y-h)<.134,'surface step of '+abs(p.y-h))
 }
 assert.ok(dist(p,end)<.12,JSON.stringify([start,end,p.pose(),p.drowned]))
}
test('Quayside entries, stalls, towers and both faces of the 28 commercial units have physical support',()=>{
 assert.equal(w.blocks.filter(riverBlock).length,1)
 for(const p of riverGates){
  assert.equal(w.inside(p,.6,p.y),false)
  assert.equal(water(p.x,p.z),false)
  assert.ok(abs(w.ground(p)-p.y)<1e-5)
 }
 for(const p of [...tents,...godowns])assert.equal(w.inside(p,.3,quayTop),true)
 assert.equal(new Set(godowns.map(q=>q.trade)).size,28)
 for(const q of godowns){
  const u=at(q.front+q.side*1.014,q.z)
  assert.ok(!w.inside(u,.39,quayTop))
  assert.ok(w.inside(u,.39,4.28))
 }
 assert.ok(w.canStand(tavern,.39))
 assert.ok(w.inside(tavern,.39,7))
})
test('On foot cross the whole neighbourhood east-west over each bridge and back, under a covered arcade and down to the boat',()=>{
 for(const z of bridges.map(b=>b.z)){
  for(const offset of [-1.73,0,1.73]){
   walk(at(-154,z+offset),at(-14,z+offset))
   walk(at(-14,z+offset),at(-154,z+offset),false)
  }
 }
 for(const x of [-116.423,-40.336,-154.113,-64.312]){
  walk(at(x,-271.41),at(x,-130.322))
  walk(at(x,-130.322),at(x,-271.41),false)
 }
 for(const s of [1,-1]){
  const lane=[at(-70.45,-257.72),at(-70.45,-228.34),at(-64.312,-228.34),
   at(-64.312,-217.66),at(-70.45,-217.66),at(-70.45,-170.989),at(-64.312,-170.989),
   at(-64.312,-158.358),at(-70.45,-158.358),at(-70.45,-137.66)]
  if(s<0)lane.reverse()
  for(let j=1;j<lane.length;j++)walk(lane[j-1],lane[j],s>0)
 }
 for(const z of [pierZ,pierZ+2.856,pierZ-2.856]){
  walk(at(-119.9,z),at(-103.819,z))
  walk(at(-103.819,z),at(-119.9,z),false)
 }
 walk(at(-115,tavern.z),at(-130,tavern.z))
 walk(at(-130,tavern.z),at(-115,tavern.z),false)
})
test('The channel is continuously wet except for both decks and the landing; neither curb can be crossed at sprint speed',()=>{
 const {x}=reed
 for(let z=basin.north+.01;z<basin.south;z+=.076)
  assert.equal(water(x,z),!bridges.some(b=>abs(b.z-z)<=b.wide))
 for(const [i,b] of bridges.entries())for(let u=-23;u<=23;u+=.07){
  const p=at(x+u,b.z)
  assert.equal(w.ground(p),bridgeY(i,p.x))
  assert.ok(abs(bridgeY(i,p.x)-bridgeY(i,x-u))<1e-9)
  assert.ok(w.canStand(p,.39))
 }
 for(const side of [-1,1])for(let z=basin.north+1;z<basin.south-1;z+=1.237){
  if(bridges.some(b=>abs(b.z-z)<=b.wide+1)||side<0&&abs(z-pierZ)<pierHalf+1)continue
  const yaw=-side*Math.PI*.5
  const p=new Driver({x:x+side*20,z,y:quayTop,yaw});p.mode='foot'
  for(let j=0;j<64;j++){
   p.update(w,{...neutral(),view:yaw,gas:1,steer:0,boost:true,brake:false},0,1/60)
   assert.ok(!p.drowned&&!water(p.x,p.z),'fell off bank '+JSON.stringify(p.pose()))
  }
 }
 for(let u=-110.416;u<=-103.66;u+=.094)assert.equal(riverFloor(at(u,pierZ)),jettyY(u))
})
