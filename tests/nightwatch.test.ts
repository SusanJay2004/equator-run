import {test} from 'node:test'
import assert from 'node:assert/strict'
import {at,dist,dist2,heading,mix,offset,Pose} from '../src/math'
import {World,liftCenter,pillars,spawn,roadPose} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {clipCars,clipCity,firstCover,walkway} from '../src/urbanSight'
import {footRoute,surface} from '../src/searchPaths'
import {makeUnit,onFoot,setDown} from '../src/intercept'
import {Nightwatch,visibleOnStreet} from '../src/nightwatch'
import {SearchFlight} from '../src/patrolAir'
import {Game} from '../src/game'

const w=new World()
const mid={x:-520,z:-211,yaw:0,y:0}
const car={...mid,model:0,color:2}
const spot=(x:number,z:number,y=0,yaw=0)=>({x,z,y,yaw})
const dt=1/30

test('Sight passes between HDB columns at street level and stops at a pillar, the core and the slab overhead',()=>{
 const block=w.buildings.find(b=>b.style==='hdb')!,col=pillars(block)[0],centre=liftCenter(block)
 const sample={x:block.x-block.w*.217,z:block.z,y:1.46}
 const a={...sample,x:sample.x-1},b={...sample,x:sample.x+1}
 assert.equal(clipCity(w,a,b),Infinity)
 const t=clipCity(w,{...sample,y:41},sample)
 assert.ok(t<1)
 assert.equal(clipCity(w,sample,{...sample,y:4}),Infinity)
 for(const q of [centre,col]){
  const first=clipCity(w,{...q,x:q.x-12,y:1.48},{...q,x:q.x+12,y:1.48})
  assert.ok(first<.499&&first>=0)
 }
 const corner=clipCity(w,{x:col.x-.45,z:col.z-13,y:1.49},{x:col.x-.45,z:col.z+2,y:1.49})
 assert.equal(corner,Infinity)
})
test('A real bridge blocks the beam below the deck and keeps an unobstructed sightline above it',()=>{
 const centre=roadPose(w.road.bridge,.51),p={...centre,y:centre.y+1.1}
 const above={...centre,y:63}
 assert.equal(firstCover(w,above,p),Infinity)
 const t=firstCover(w,above,{...centre,y:-1})
 assert.ok(t>.68&&t<.91)
 const front={...offset(p,p.yaw,20),y:p.y}
 assert.equal(firstCover(w,front,p),Infinity)
})
test('Crouching breaks line of sight behind a car, even when it has rotated across the road',()=>{
 for(const yaw of [0,.56,1.35]){
  const pose={...car,yaw},u=offset(pose,yaw,0,-4.5),q=offset(pose,yaw,0,2.33)
  const a={...u,yaw:heading(u,q),y:0},p=new Driver({...q,yaw,y:0})
  p.mode='foot'
  const spotted=()=>visibleOnStreet(w,a,p,4,[pose],true,0,false,0,false)
  assert.equal(spotted(),true)
  p.duck=1;assert.equal(spotted(),false)
  assert.ok(clipCars({...a,y:1.51},{...q,y:.82},[pose])<1)
  assert.equal(clipCars({...a,y:1.71},{...q,y:1.56},[pose]),Infinity)
 }
})
test('Foot patrols walk around parked cars, use the pavement, then reunite with the parked unit',()=>{
 const unit=makeUnit(spot(mid.x,mid.z+15,0,0),0)
 const dest=surface(w,at(mid.x,mid.z-12)),block=[car]
 const path=footRoute(w,unit,dest,block)
 assert.ok(path.length>1)
 let p=surface(w,unit)
 for(const step of path){assert.ok(walkway(w,p,step,block));p=step}
 assert.ok(dist(p,dest)<.28)
 assert.ok(setDown(w,unit,dest,block))
 let moved=0
 for(let i=0;i<360&&dist(unit.agent!,dest)>1.47;i++){
  const prev={...unit.agent!}
  onFoot(w,dt,unit,dest,block,3,false,[unit])
  assert.ok(walkway(w,prev,unit.agent!,block))
  moved+=dist(prev,unit.agent!)
 }
 assert.ok(moved>24&&dist(unit.agent!,dest)<1.47)
 for(let i=0;i<360&&unit.agent;i++)onFoot(w,dt,unit,dest,block,3,true,[unit])
 assert.equal(unit.agent,undefined)
})
test('An unseen player choosing a different street cannot bias anyone’s search destination',()=>{
 const q=w.buildings.find(b=>b.style==='glass'&&b.w>14&&b.d>14)!
 const report=spot(q.x-q.w/2-7,q.z,0,Math.PI*.5)
 const routes=[]
 for(const side of [-1,1]){
  const watch=new Nightwatch(w)
  const p=new Driver(report)
  p.vx=4;watch.observe(p)
  watch.units.push(makeUnit({...report,x:report.x-8},0),makeUnit({...report,x:report.x-15},1))
  p.move(spot(q.x+q.w/2+5,q.z+side*q.d*.29))
  const poses=[]
  for(let n=0;n<108;n++){
   watch.update(dt,p,1,[],[])
   assert.equal(watch.spotted,false)
   assert.equal(watch.report!.x,report.x)
   poses.push(watch.units.map(c=>[c.x,c.z,c.focus.x,c.focus.z,c.yaw,c.agent?.x]))
  }
  assert.ok(watch.hidden>3.5&&watch.radius>26)
  routes.push(poses)
 }
 assert.deepEqual(routes[0],routes[1])
})
test('Patrol aircraft approaches the bridge, locks with a delay, can lose the beam and will not illuminate through a void deck',()=>{
 const p=new Driver(spawn(w)),f=new SearchFlight(w,p,0)
 assert.equal(f.lock,false)
 let first=0
 for(let n=0;n<420;n++){
  const goal=surface(w,p)
  if(f.tick(w,dt,4,p,goal,0,false)&&!first)first=n
  assert.ok(!w.inside(f,3.48,f.y))
 }
 assert.ok(first>16&&first<300)
 f.tick(w,dt,4,p,p,0,true)
 assert.equal(f.lock,false)
 const q=spot(-660.1,-770.34,.14,Math.PI)
 p.mode='foot';p.move(q)
 const watch=new SearchFlight(w,q,1)
 let blocked=0,light=0
 for(let i=0;i<480;i++){
  assert.equal(watch.tick(w,dt,5,p,q,0,false),false)
  if(watch.clipped&&watch.power>.49){blocked++;light+=watch.spot.y}
 }
 assert.ok(blocked>180&&light/blocked>3.6)
})
test('Echo changes dispatch routing, burns a finite charge and cannot prevent identification at arm’s length',()=>{
 const a=new Nightwatch(w),p=new Driver(mid)
 a.observe(p);a.units.push(makeUnit({...mid,z:mid.z+4},0))
 a.update(dt,p,3,[],[])
 assert.equal(a.transmit(p),true)
 const decoy=a.echo!
 assert.ok(dist(decoy,mid)>46)
 assert.equal(a.transmit(p),false)
 a.update(dt,p,3,[],[])
 assert.ok(a.near&&a.spotted)
 for(let i=0;i<115;i++)a.update(dt,p,3,[],[])
 assert.equal(a.echo,undefined)
 assert.ok(a.cooldown>7)
 for(let i=0;i<315;i++)a.update(dt,p,3,[],[])
 assert.equal(a.transmit(p),true)
 a.update(dt,p,0,[],[])
 assert.ok(!a.units.length&&!a.air&&!a.report&&!a.echo&&!a.cooldown)
})
test('Staying in a parked car triggers a response, the officer stops at a door and a capture costs a single recovery fee',()=>{
 const g=new Game(w)
 g.startJob('heat')
 const money=g.profile.money
 let active=false,drone=false
 for(let n=0;n<2600&&!g.pausedFor;n++){
  g.update(neutral(),1/90)
  if(g.patrol.air?.lock)drone=true
  for(const c of g.patrol.units)if(c.agent&&dist2(c.agent,g.p)<4.1**2){
   active=true
   assert.ok(dist(c.agent,g.p)>1.28)
  }
 }
 assert.ok(active&&drone)
 assert.equal(g.pausedFor,'result');assert.equal(g.result.win,false)
 assert.equal(g.result.copy,'被巡逻队截停')
 assert.equal(g.profile.money,money-180);assert.equal(g.heat,0)
 assert.equal(g.patrol.air,undefined)
 assert.equal(g.patrol.units.length,0)
})
test('A player can leave a car while being pursued and take another. Patrol has no arrest authority through a wall',()=>{
 const g=new Game(w)
 g.startJob('heat')
 const c=makeUnit(spawn(w),0)
 c.x+=17;g.patrol.units.push(c)
 assert.ok(setDown(w,c,g.p,[]))
 Object.assign(c.agent!,offset(g.p,g.p.yaw,0,1.94))
 g.toggleVehicle()
 assert.equal(g.p.mode,'foot')
 assert.ok(dist(c.agent!,g.p)>3)
 const car=g.parked[0]
 g.toggleVehicle()
 assert.equal(g.p.mode,'car');assert.equal(g.p.model,car.model)
 assert.equal(g.heat,3)
 const a=w.buildings.find(b=>b.style==='hdb')!,pillar=pillars(a)[1]
 const d=new Driver(spot(pillar.x,pillar.z-1,.14))
 d.mode='foot'
 assert.equal(visibleOnStreet(w,spot(pillar.x,pillar.z+1,.14),d,5,[],true,0,false,0,false),false)
})
