import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {neutral} from '../src/vehicles'
import {readProfile,cleanProfile} from '../src/save'
import {design,npcLook,mainLook} from '../src/silhouette'
import {collection,cuts,cut,palette} from '../src/wardrobe'
import {dress,shop,outside,runway,mirrorZ,atBoutique} from '../src/atelier'
const w=new World()

test('Wardrobe migration keeps free outfits and rejects duplicate, missing and invalid IDs',()=>{
 const s=cleanProfile()
 assert.deepEqual(s.closet,[0,1])
 const migrate=(closet:unknown,kit?:number)=>readProfile(JSON.stringify({...s,closet,kit}))
 assert.deepEqual(migrate(undefined).closet,[0,1])
 assert.deepEqual(migrate([7,7,0,2,-5,'5',343,53,null,6]).closet,[0,1,2,6,7])
 assert.equal(migrate([4],2).kit,0)
 assert.equal(migrate([2],2).kit,2)
 assert.equal(migrate([4],4).money,s.money)
})
test('Previewing is free, buying costs exactly once, and unlocks survive a round trip',()=>{
 const a=cleanProfile()
 a.money=collection[7].price-1
 const before=JSON.stringify(a)
 for(const n of [NaN,-1,1.5,7,8,9999999])assert.equal(dress(a,n),false)
 assert.equal(JSON.stringify(a),before)
 const g=new Game(w,a)
 g.setStory(false)
 assert.equal(g.wear(),false)
 assert.equal(g.tailor(),true)
 assert.equal(g.pausedFor,'outfit')
 g.fitting!.kit=6
 g.leaveFitting()
 assert.equal(a.kit,0);assert.equal(a.money,collection[7].price-1)
 assert.equal(g.wear(),false)
 a.money++
 g.tailor();g.fitting!.kit=7
 assert.equal(g.wear(),true)
 assert.equal(g.autoSave,true)
 assert.equal(a.money,0)
 for(const n of [7,1,0,7]){
  g.fitting!.kit=n
  assert.equal(g.wear(),true)
  assert.equal(a.money,0)
  assert.equal(a.kit,n)
 }
 assert.deepEqual(a.closet,[0,1,7])
 const b=readProfile(JSON.stringify(a))
 assert.equal(b.kit,7);assert.deepEqual(b.closet,a.closet)
 g.leaveFitting()
 g.heat=2;assert.equal(g.tailor(),false);g.heat=0
 g.online=true;assert.equal(g.tailor(false),false);g.online=false
 g.startJob('relay')
 assert.equal(g.tailor(),false)
 assert.equal(g.fitting,null)
})
test('A walk from Orchard Road goes through the portal and stops at the mirror, with a clear return to the road',()=>{
 const g=new Game(w)
 g.setStory(false)
 assert.ok(g.arrive(outside))
 assert.equal(g.p.mode,'foot')
 assert.ok(!atBoutique(g.p))
 const input={...neutral(),gas:1,view:Math.PI}
 for(let i=0;i<482;i++){
  g.update(input,1/90)
  assert.ok(!w.inside(g.p,.25,g.p.y))
 }
 assert.ok(Math.abs(g.p.z-mirrorZ)<.6&&g.p.z<mirrorZ)
 assert.ok(w.inside({x:shop.x+4.63,z:shop.z-1},.3))
 assert.ok(w.inside({x:shop.x,z:shop.z},.3,4.5))
 assert.ok(!w.inside({x:shop.x,z:shop.z},.3,1))
 assert.ok(atBoutique(g.p))
 g.use();assert.equal(g.pausedFor,'outfit')
 assert.deepEqual(g.p.pose(),runway)
 g.leaveFitting()
 input.view=0
 for(let i=0;i<336;i++)g.update(input,1/90)
 assert.ok(g.p.z<outside.z&&!atBoutique(g.p))
 g.reset()
 assert.equal(g.p.mode,'car')
 assert.ok(w.road.nearest(g.p,true).d<4)
})
test('All garments and all crowd detail levels have a complete finite indexed rig',()=>{
 const specs=[...collection.map((_,i)=>mainLook(i,0)),...[1,2,3].map(i=>mainLook(0,i)),...cuts.flatMap((_,i)=>[0,1,2].map(l=>npcLook(i,l)))]
 for(const q of specs){
  const geo=design(q),count=geo.attributes.position.count
  assert.ok(count>120)
  const mesh=geo.index!.array
  assert.ok(mesh.length>300&&mesh.length%3===0)
  assert.ok(mesh.every(i=>i>=0&&i<count))
  for(const a of Object.values(geo.attributes)){
   assert.equal(a.count,count)
   assert.ok(a.array.every(Number.isFinite))
  }
  const ids=geo.attributes.joint.array
  assert.equal(new Set(ids).size,12)
  assert.ok(ids.every(i=>i>=0&&i<12))
  geo.dispose()
 }
})
test('The same passerby keeps a stable cut, complexion and ten colour swatches as detail changes',()=>{
 const ids=new Set<number>()
 for(let i=0;i<715;i++){
  const k=i*1344311
  ids.add(cut(k))
  const colors=palette(k,i%12)
  assert.equal(colors.length,10)
  assert.ok(colors.every(c=>Number.isInteger(c)&&c>0&&c<=0xffffff))
  assert.deepEqual(palette(k,i%12),colors)
  const [a,b,c]=[0,1,2].map(n=>npcLook(cut(k),n))
  assert.deepEqual(a,{...b,level:0});assert.deepEqual(a,{...c,level:0})
 }
 assert.equal(ids.size,cuts.length)
})
