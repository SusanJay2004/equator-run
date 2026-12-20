import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World} from '../src/world'
import {dist,heading,offset,wrap} from '../src/math'
import {Driver,neutral,modelsForSale,cars} from '../src/vehicles'
import {angle,center,orbit,entryX,showroom,deckCars,localPose,floorY,liftDoor,carGate,market,bend,levelOf} from '../src/spiral'
import {DriveLab,courseStart,validEvent,readBook,trajectory,coach} from '../src/driveLab'
import {lessons,measure,closest,lines,halfSize} from '../src/training'
import {readProfile,cleanProfile} from '../src/save'
import {dancingHere,eventsNear,showcaseSpot,visitFloor,eats} from '../src/club'

const w=new World(),dt=1/90
test('Three open approaches admit every chassis in moving lanes and fourteen display spots are accessible',()=>{
 const entries=[localPose(396,572,-Math.PI/2),localPose(entryX(-1)+4.868,470,Math.PI),localPose(entryX(1)-4.77,665,0)]
 for(const [i,pos] of entries.entries())for(let model=0;model<cars.length;model++){
  const p=new Driver(pos);p.model=model
  const len=[99,91,93][i]
  // Pedalling from rest takes about 16 s over the 99 m approach.
  for(let j=0;j<(p.bicycle?90*18:1180)&&dist(p,pos)<len;j++){
   p.update(w,{...neutral(),gas:p.speed>14?0:1},.1,dt)
   assert.equal(p.impact,0)
  }
  assert.ok(dist(p,pos)>=len,cars[model].name+' approach '+i)
 }
 assert.deepEqual(showroom.map(q=>q.model),modelsForSale)
 for(const q of [...showroom,...deckCars]){
  const p=offset(q,q.yaw,4.2)
  assert.ok(!w.inside(p,.656,q.y))
  assert.ok(w.inside(q,.32,q.y))
 }
})
test('Sixteen destinations use the intended deck, including all lift doors and all exhibition plinths',()=>{
 for(let i=0;i<4;i++)for(const p of [visitFloor(i),liftDoor(i)]){
  assert.ok(!w.inside(p,.453,p.y))
  assert.equal(w.ground(p),p.y)
  assert.equal(levelOf(p.y),i)
 }
 for(const [i] of showroom.entries()){
  const p=new Driver(showcaseSpot(i));p.mode='foot'
  assert.ok(!w.inside(p,.446,p.y))
  assert.equal(eventsNear(p).n,i)
  assert.equal(eventsNear(p).page,'show')
 }
})
test('Eating at the four counters pays the complete menu bonus once, distance and price are checked',()=>{
 const g=new Game(w)
 const money=g.profile.money
 assert.equal(g.tasteClub(1),false)
 for(let i=0;i<4;i++){
  g.goToStall(i)
  assert.equal(g.interact,market[i].name+' · '+eats[i].dish)
  assert.ok(!w.inside(g.p,.431,g.p.y))
  assert.ok(g.tasteClub(i))
  assert.equal(g.nourished,195)
 }
 assert.equal(g.profile.money,money-eats.reduce((v,d)=>v+d.price,0)+410)
 assert.equal(g.profile.spiral.snacks,15)
 const prev=g.profile.money
 assert.ok(g.tasteClub(3));assert.equal(g.profile.money,prev-eats[3].price)
 g.profile.money=0;assert.equal(g.tasteClub(3),false)
})
test('Lift leaves the player vehicle on its floor. A showroom delivery honours the purchase and paint',()=>{
 const g=new Game(w)
 g.profile.money=6241
 g.visitClub(1,'driving')
 g.toggleVehicle()
 assert.equal(g.p.mode,'foot')
 g.visitClub(3,'lift')
 assert.ok(g.parked.some(p=>p.y===floorY(1)&&dist(p,carGate(1))<.1))
 assert.equal(g.interact,'搭电梯 · 选择楼层')
 g.visitClub(1,'lift')
 assert.equal(g.service(3,1,0,57),true)
 assert.equal(g.profile.money,1041);assert.equal(g.p.model,3)
 assert.equal(g.p.y,floorY(1));assert.equal(g.p.finish,57);assert.equal(g.p.color,1)
 assert.equal(g.p.mode,'car')
 assert.ok(!g.parked.some(p=>dist(p,g.p)<4))
 g.visitClub(3)
 g.p.z=529.282
 assert.ok(dancingHere(g.p))
 for(const d of [1,2,3,1]){g.use();assert.equal(g.dance,d)}
 g.update({...neutral(),gas:1},dt);assert.equal(g.dance,0)
})
test('Bay acceptance is directional, corner-based and continuous over the yaw seam',()=>{
 for(const l of lessons){
  assert.ok(measure(l.end,l).aligned)
  assert.ok(measure({...l.end,yaw:l.end.yaw+Math.PI*2},l).aligned)
  assert.ok(!measure({...l.end,yaw:l.end.yaw+Math.PI},l).aligned)
  const [w,h]=halfSize(l.car)
  assert.ok(!measure({...l.end,...offset(l.end,l.end.yaw,0,l.width*.5-w+.071)},l).aligned)
  assert.ok(!measure({...l.end,...offset(l.end,l.end.yaw,l.length*.5-h+.091)},l).aligned)
  assert.ok(!measure({...l.end,yaw:l.end.yaw+.46},l).aligned)
 }
})
test('A rolling vehicle or a brief stop inside the bay cannot collect the reward',()=>{
 const r=new DriveLab(2,readBook()),p=new Driver({...r.lesson.end,y:floorY(2)})
 r.time=0;p.speed=2
 for(let i=0;i<120;i++)assert.notEqual(r.tick(p,dt),'finish')
 p.speed=0
 for(let i=0;i<45;i++)r.tick(p,dt)
 assert.ok(r.hold>.5&&r.hold<1)
 p.x+=1.876;r.tick(p,dt);assert.equal(r.hold,0)
 p.x-=1.876
 for(let i=0;i<76;i++)r.tick(p,dt)
 assert.equal(r.enabled,false);assert.equal(r.score,100)
 const visits=r.book.visits
 for(let i=0;i<95;i++)r.tick(p,dt)
 assert.equal(r.book.visits,visits)
})
test('All practice vehicles can earn gold in rain and sun on the same line with no teleports',()=>{
 for(const wet of [0,1])for(const assist of [true,false])for(const [i,lesson] of lessons.entries()){
  const r=new DriveLab(i+2,readBook(),assist),p=new Driver(courseStart(i+2))
  p.model=lesson.car
  let gas=r.direction
  for(let j=0;j<90*33&&r.enabled;j++){
   if(r.path-closest(i,p).s<(p.bus?.93:.518))gas=0
   const q=r.controls(p,{...neutral(),gas,brake:!gas,steer:assist?0:coach(p,i)})
   const prev=p.pose()
   if(r.time>=0)p.update(w,q,wet,dt)
   assert.ok(dist(prev,p)<.071)
   assert.ok(Math.abs(wrap(prev.yaw-p.yaw))<.02)
   r.tick(p,dt)
  }
  assert.equal(r.enabled,false,lesson.title)
  assert.equal(r.bumped,0);assert.equal(r.grade,'金',lesson.title+' · '+r.score)
  assert.equal((assist?r.book.marks:r.book.solo)[i],r.score)
  assert.equal((assist?r.book.solo:r.book.marks)[i],0)
 }
})
test('Coach yields to hand steering, braking, wrong gear and deliberate deviations from its lane',()=>{
 const r=new DriveLab(5,readBook()),p=new Driver(courseStart(5))
 r.time=0
 for(const o of [{steer:.663,gas:-1},{brake:true,gas:-1},{gas:1}]){
  const q=r.controls(p,{...neutral(),...o})
  assert.equal(r.guided,false);assert.equal(q.steer,o.steer??0)
 }
 p.x+=11.14
 assert.equal(r.controls(p,{...neutral(),gas:-1}).steer,0)
 assert.equal(r.guided,false)
 const trial=trajectory(p,-1)
 assert.equal(trial.length,27)
 assert.ok(Math.abs(dist(trial[0],trial[26])-9.4)<.0001)
})
test('Both courses, every owned class, independent timing categories and smooth local ghosts',()=>{
 for(const assist of [true,false])for(const i of [0,1])for(const model of modelsForSale){
  const state=readBook()
  const r=new DriveLab(i,state,assist),p=new Driver(courseStart(i))
  p.model=model;p.power=3
  for(let j=0;j<40*90&&r.enabled;j++){
   const k={...neutral(),gas:1}
   const ctrl=r.controls(p,assist?k:bend(p,k,true))
   if(r.time>=0)p.update(w,ctrl,.389,dt)
   r.tick(p,dt)
  }
  assert.equal(r.passed,24)
  assert.equal(r.bumped,0)
  assert.equal(r.best,true)
  assert.equal(state.time.filter(Boolean).length,1)
  assert.equal(state.car[r.slot],model)
  const data=readBook(JSON.parse(JSON.stringify(state)))
  assert.deepEqual(data,state)
  const again=new DriveLab(i,data,assist)
  p.move(courseStart(i))
  again.time=.122
  again.tick(p,dt)
  assert.ok(again.ghost&&dist(p,again.ghost)<.72)
  const other=new DriveLab(i,data,!assist);other.time=.122;other.tick(p,dt)
  assert.equal(other.ghost,null)
 }
})
// Human-scale key presses. The driver checks the next bend ten times a
// second, never supplies an analogue value and never calls bend().
test('All eight models can finish both directions on digital controls with no steering aid',()=>{
 for(const id of [0,1])for(const model of modelsForSale){
  const r=new DriveLab(id,readBook(),false),d=new Driver(courseStart(id));d.model=model
  const s=id===0?1:-1
  let gas=1,steer=0,j=0
  for(;j<90*55&&r.enabled;j++){
   if(j%9===0){
    const a=angle(d),speed=d.speed
    const lead=.29+.14*speed/15
    const target=r.passed>=23?{x:302,z:center.z}:
     {x:center.x+Math.cos(a+s*lead)*orbit,z:center.z-Math.sin(a+s*lead)*orbit}
    gas=speed<14.52?1:speed>15.98?-1:0
    const error=wrap(heading(d,target)-d.yaw)
    steer=error>.151?1:error<-.151?-1:0
   }
   if(r.time>=0)d.update(w,r.controls(d,{...neutral(),gas,steer}),.8,dt)
   r.tick(d,dt)
  }
  assert.equal(r.passed,24);assert.equal(r.bumped,0);assert.ok(r.time<33)
  assert.equal(r.book.time[id+2],r.ms);assert.equal(r.book.time[id],0)
 }
})
test('Skipped gates, a wrong floor, an early exit and leaving the test area do not complete a run',()=>{
 assert.ok(!validEvent(-1)&&!validEvent(3.07)&&!validEvent(10)&&!validEvent(NaN))
 const r=new DriveLab(0,readBook()),p=new Driver(courseStart(0))
 r.time=0;p.move({...p.pose(),y:floorY(3)})
 r.tick(p,dt);assert.equal(r.passed,0)
 p.x=296
 assert.equal(r.tick(p,dt),'off');assert.equal(r.book.visits,0)
 const a=new DriveLab(1,r.book)
 a.time=a.limit
 assert.equal(a.tick(p,dt),'timeout')
 const l=new DriveLab(3,r.book)
 l.time=0
 assert.equal(l.tick(p,dt),'off')
 assert.deepEqual(r.book,readBook())
})
test('Clock, payout, finish pose, records and a loaned double-decker survive a full Game run',()=>{
 const g=new Game(w)
 g.profile.money=100
 g.profile.colors[0]=8;g.profile.finishes[0]=1519
 for(const id of [0,1,9]){
  g.startJob('spiral',id)
  const lab=g.lab!,p=g.p,initial=g.profile.money
  let gas=1
  for(let i=0;i<90*45&&g.lab;i++){
   if(!lab.race&&lab.path-closest(id-2,p).s<.926)gas=0
   g.update({...neutral(),gas,brake:!gas},dt)
  }
  assert.equal(g.pausedFor,'result');assert.ok(!g.lab);assert.ok(g.result.win)
  assert.equal(g.profile.money,initial+lab.pay)
  assert.equal(p.model,0);assert.equal(p.color,8);assert.equal(p.finish,1519)
  assert.equal(p.y,floorY(id===0?3:id===1?0:2))
  g.pausedFor=null
 }
 assert.deepEqual(readProfile(JSON.stringify(g.profile)).spiral,g.profile.spiral)
 g.startJob('spiral',9)
 assert.ok(g.p.bus)
 g.stopJob();assert.equal(g.p.bus,false)
 assert.equal(g.p.model,g.profile.model)
 g.online=true
 g.startJob('spiral',0)
 assert.ok(!g.lab)
 assert.equal(g.visitClub(-1),false)
})
test('Old saves load empty, broken courses cannot inject numbers, models or invalid frames',()=>{
 const old:Partial<ReturnType<typeof cleanProfile>>=cleanProfile()
 delete old.spiral
 assert.deepEqual(readProfile(JSON.stringify(old)).spiral,readBook())
 const b=readBook({marks:[-1,101,67.22],solo:[Infinity],time:[7500,9633,6e10,-11343],car:[9,6,3.4,8],laps:[Array(90).fill([24211,55000,-10,2]),Array(116).fill([1,2,3])],visits:1e99,snacks:-5})
 assert.deepEqual(b.time,[7500,9633,0,0]);assert.deepEqual(b.car,[9,0,0,0])
 assert.deepEqual(b.laps,[[],[],[],[]])
 assert.equal(b.marks[2],67);assert.equal(b.solo[0],0);assert.equal(b.visits,0);assert.equal(b.snacks,0)
})
