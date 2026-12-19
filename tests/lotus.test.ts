import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,water} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {Game} from '../src/game'
import {collectionWall,exhibit,lotus,pier} from '../src/lotus'
import {views} from '../src/postcards'
import {dist,offset,heading,TAU} from '../src/math'

const world=new World()
test('North promenade reaches all exhibition bays without invisible walls or water gaps',()=>{
 const g=new Game(world),p=g.p,k={...neutral(),gas:1,view:Math.PI}
 assert.equal(g.arrive(pier),true)
 for(let i=0;i<280;i++)g.update(k,1/90)
 assert.ok(!p.drowned)
 assert.ok(exhibit(p)>=0)
 const seen=new Set()
 for(let i=0;i<160;i++){
  const yaw=i*TAU/160,q=offset(lotus,yaw,19.85)
  assert.ok(world.canStand(q,.56))
  let attempts=0
  while(dist(p,q)>.081&&attempts++<165){
   k.view=heading(p,q)
   p.update(world,k,0,1/90)
   assert.ok(!p.drowned)
  }
  assert.ok(dist(p,q)<.19)
  const id=exhibit(p)
  if(!seen.has(id)){
   assert.ok(views[id])
   g.use();assert.equal(g.pausedFor,'picture')
   assert.equal(g.picture,id);g.pausedFor=null;seen.add(id)
  }
 }
 assert.equal(seen.size,views.length)
 assert.equal(collectionWall.length,views.length)
})
test('The gallery retains pedestrians while its foundation and the container vessel repel boats',()=>{
 const foot=new Driver(pier)
 foot.mode='foot'
 for(let i=0;i<1450;i++)foot.update(world,{...neutral(),gas:1,view:-2.73,boost:true},0,1/90)
 assert.ok(!water(foot.x,foot.z))
 for(const p of [{x:43,z:22,yaw:0},{x:-1044,z:541,yaw:Math.PI/2}]){
  const b=new Driver({...p,y:-1.65})
  b.mode='boat'
  for(let i=0;i<330;i++)b.update(world,{...neutral(),gas:1},0,1/60)
  assert.ok(water(b.x,b.z))
  assert.ok(!world.inside(b,1.96,0))
  assert.ok(dist(b,p)<49)
 }
})
