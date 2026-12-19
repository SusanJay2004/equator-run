import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {readProfile} from '../src/save'
import {dist,offset,heading} from '../src/math'
import {inFrame,viewNear,views,murals} from '../src/postcards'

const world=new World()
test('All postcard views have a clear line of sight, and turning away cancels the stamp',()=>{
 for(const [i,p] of views.entries()){
  assert.equal(viewNear(p),i)
  if(!p.deck)assert.ok(world.canStand(p,1.3),p.name)
  const facing=heading(p,p.subject)
  const eye={...offset(p,facing,-8.3),y:(p.y??world.ground(p))+2.7}
  const target=p.subject
  const d=Math.hypot(dist(eye,target),eye.y-target.y)
  const dir={x:(target.x-eye.x)/d,y:(target.y-eye.y)/d,z:(target.z-eye.z)/d}
  assert.ok(inFrame(world,i,eye,dir,54,16/9),p.name)
  assert.ok(!inFrame(world,i,eye,{x:-dir.x,y:-dir.y,z:-dir.z},54,16/9))
  if(i<murals.length){
   assert.ok(!world.inside(target,.02,3))
   assert.ok(world.inside(offset(target,murals[i].yaw,-.42),.02,3))
  }
 }
})
test('A reshoot replaces the postcard without farming the first-visit reward',()=>{
 const g=new Game(world)
 const jpg='data:image/jpeg;base64,MTIz'
 const start=g.profile.money
 for(const i of views.keys()){
  const award=g.stampPicture(i,jpg)
  assert.equal(award,i%8===7?1400:200)
  assert.equal(g.stampPicture(i,jpg),0)
 }
 assert.equal(g.profile.money,start+5600)
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).pictures,g.profile.pictures)
 g.profile.pictures[2]='invalid'
 assert.equal(readProfile(JSON.stringify(g.profile)).pictures[2],'')
})
test('An eight-picture save keeps its first album, and the two completion prizes are independent',()=>{
 const jpg='data:image/jpeg;base64,MTIz'
 const old={...new Game(world).profile,pictures:Array(8).fill(jpg)}
 const g=new Game(world,readProfile(JSON.stringify(old)))
 assert.deepEqual(g.profile.pictures,[...old.pictures,...Array(8).fill('')])
 assert.equal(g.stampPicture(3,jpg),0)
 for(let i=15;i>=8;i--){
  const v=views[i]
  assert.ok(g.arrive(v))
  assert.equal(viewNear(g.p),i)
  assert.equal(g.stampPicture(i,jpg),i===8?1400:200)
 }
 assert.equal(g.profile.money,old.money+2800)
 const fresh=new Game(world)
 for(let i=15;i>=8;i--)assert.equal(fresh.stampPicture(i,jpg),i===8?1400:200)
})
