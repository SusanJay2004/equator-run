import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {offset,dist2} from '../src/math'
import {Game} from '../src/game'
import {commonCourt,dragonHead,serviceBox,neighbourTables,linkColumns} from '../src/residents'
import {hdbEntry,loaners} from '../src/chase'
import {firstCover,walkway} from '../src/urbanSight'
import {Junctions,place,updatePose} from '../src/junction'
import {makeUnit} from '../src/intercept'
import {shoppingGroups} from '../src/streetLife'
import type {Walker} from '../src/promenade'

const w=new World()
test('The porch behind the key is passable with cover on both sides, all the way to the car',()=>{
 assert.ok(w.inside(serviceBox,.05))
 assert.ok(w.inside(dragonHead,.1))
 const to={x:hdbEntry.x,y:.14,z:loaners[0].z-3}
 assert.ok(walkway(w,hdbEntry,to,[]))
 for(const v of loaners){
  assert.equal(w.ground(v),0)
  assert.ok(w.canStand(v,1.4))
 }
})
test('The sheltered path blocks overhead lights without trapping a pedestrian',()=>{
 const blocks=w.blocks.filter(b=>commonCourt(b))
 assert.equal(blocks.length,8)
 for(const b of blocks){
  const {link}=commonCourt(b)!
  const a={x:link,z:b.z-30,y:.141},q={...a,z:b.z+30}
  assert.equal(walkway(w,a,q,[]),true)
  const eye={...a,z:b.z,y:1.65}
  const roof=firstCover(w,eye,{...eye,y:9})
  assert.ok(roof>0&&roof<.32)
  for(const dz of linkColumns)assert.ok(!w.canStand({x:link+1.78,z:b.z+dz},.12))
 }
})
test('Neighbours sit across the boards with synchronised turns and a free aisle',()=>{
 const a=w.buildings.find(a=>a.style==='hdb'&&a.unit===4)!
 const table=neighbourTables(a)[0],crowd:Walker[]=[]
 shoppingGroups(w,table,6,0,x=>crowd.push(x))
 const both=crowd.filter(p=>p.activity==='play'||p.activity==='think')
 assert.equal(both.length,2)
 assert.ok(both.every(p=>p.cover&&p.sit))
 assert.ok(dist2(both[0],both[1])>1.88**2)
 assert.equal(both[0].step,both[1].step)
 assert.equal(w.canStand({x:hdbEntry.x,z:table.z},.8),true)
})
test('Moving and parking a loan car before leaving the job removes both loaners and retains personal cars',()=>{
 const g=new Game(w)
 g.startJob('heat',1)
 const others=g.parked.filter(p=>!p.loan)
 g.p.move({...hdbEntry,z:serviceBox.z})
 g.use()
 g.p.move({...hdbEntry,z:loaners[0].z-4})
 g.toggleVehicle()
 assert.equal(g.p.mode,'car')
 g.p.move({...loaners[0],x:loaners[0].x+23})
 g.toggleVehicle()
 assert.equal(g.p.mode,'foot')
 assert.equal(g.parked.filter(p=>p.loan).length,2)
 g.stopJob()
 assert.deepEqual(g.parked,others)
})
test('Civilians yield to a fast response behind them, but never to an overpass or stationary car',()=>{
 for(const [rise,speed,expected] of [[0,20,true],[6,20,false],[0,0,false]] as const){
  const g=new Game(w),j=new Junctions(),p=g.p
  p.mode='foot'
  const a=g.traffic.vehicles.find(a=>a.lane===1&&a.path.laneOffset>5.1&&a.e.length-a.s>130)!
  updatePose(a);a.speed=8
  const c=makeUnit({...a,...offset(a,a.yaw,-18),y:a.y+rise},0)
  c.speed=speed
  for(let i=0;i<18;i++){
   j.prepare([a],i/30,p,false,3,[],undefined,[c])
   j.move(a,1/30,p)
   updatePose(a)
   Object.assign(c,place(a.e,a.from,a.s-18,1),{y:a.y+rise})
  }
  assert.equal(a.dodge>.42,expected)
 }
})
