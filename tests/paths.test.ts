import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World} from '../src/world'
import {nearChime,gazers,scopeAt,promenade,chime,westEnd,eastEnd} from '../src/paths'
import {starLand,south} from '../src/star'
import {islandLife,strands} from '../src/islandLife'
import {beachHuts} from '../src/isleLots'
import {offset} from '../src/math'
const w=new World()
test('Five working spotting scopes open from the eyepiece, never from a passing vehicle or aircraft',()=>{
 const g=new Game(w)
 for(const [i,q] of gazers.entries()){
  const p=offset(q,q.yaw,-1.26)
  const a={...p,y:starLand(p.x,p.z),yaw:q.yaw}
  assert.ok(!w.inside(a,.421,a.y))
  assert.equal(scopeAt(a),i)
  assert.equal(scopeAt({...a,y:a.y+11}),-1)
  g.p.move(a);g.p.mode='car';assert.equal(g.telescope,-1)
  g.p.mode='foot';g.events.length=0;assert.equal(g.telescope,i)
  assert.match(g.interact,/望远镜/)
  g.use()
  assert.ok(g.events.some(e=>e.scope===i))
  g.online=true;assert.equal(g.telescope,-1);g.online=false
 }
})
test('Rain Bell is a physical landmark and a single strike has one resonant attack',()=>{
 const g=new Game(w)
 assert.ok(nearChime(chime))
 assert.ok(w.inside(chime,.1,chime.y))
 g.p.move({...chime,yaw:3.1,z:chime.z-3.6});g.p.mode='foot'
 assert.ok(g.atBell)
 assert.match(g.interact,/雨铃/)
 g.events.length=0;g.t=4.3;g.use();g.use()
 assert.equal(g.events.filter(e=>e.sound==='rainBell').length,1)
 assert.equal(g.struck,4.3);g.t+=3;g.use()
 assert.equal(g.events.filter(e=>e.sound==='rainBell').length,2)
 g.p.y-=7;assert.equal(g.atBell,false)
})
test('Three continuous walking lanes follow every bend of the 1.2 km boardwalk',()=>{
 assert.equal(eastEnd-westEnd,1200)
 let samples=0
 for(let x=westEnd+.52;x<eastEnd-.52;x+=.15)for(const d of [-1.33,0,1.33]){
  const q=promenade(x,d)
  assert.ok(Math.abs(w.ground(q)-q.y)<.003)
  assert.ok(!w.inside(q,.478,q.y))
  samples++
 }
 assert.ok(samples>23000)
 for(const s of strands)for(let x=s.l;x<=s.r;x+=.3){
  const z=south(x)-s.depth
  assert.ok(!w.inside({x,z},.38,starLand(x,z)))
 }
})
test('Crowds change with rain and twilight without wandering through the market, post boxes or palms',()=>{
 const variations=[[14,.041],[19.41,.184],[18.12,.91],[3.521,.47]]
 const sizes:number[]=[],swimmers:number[]=[]
 for(let tick=0;tick<180;tick++){
  const [h,r]=variations[tick%4]
  let count=0,swim=0
  islandLife({x:175,z:1480},1120,tick*1.197,h,r,p=>{
   count++
   if(p.swim){swim++;return}
   if(p.sit||p.activity==='cook'||p.z<1206)return
   if(p.activity==='wave'&&beachHuts.some(x=>Math.abs(p.x-x)<1.12&&Math.abs(south(x)-p.z-54)<1.61))return
   assert.ok(!w.inside(p,.29,p.y),'Blocked pedestrian at '+p.x+', '+p.y+', '+p.z+' / '+p.activity)
  })
  if(tick<4){sizes.push(count);swimmers.push(swim)}
 }
 assert.ok(sizes[0]>sizes[2]&&sizes[2]>sizes[3])
 assert.ok(swimmers[0]>30&&swimmers[2]===0&&swimmers[3]===0)
})
