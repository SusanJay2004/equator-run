import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {dist,heading,mix,offset,wrap,abs,clamp} from '../src/math'
import {Airlift,crossed,launchPose,rafts,seaGates,seaStart,seaWidth,skipperInput,straitCourse} from '../src/strait'
import {helipads,water,World} from '../src/world'
import {Driver,neutral} from '../src/vehicles'
import {cleanProfile,readProfile} from '../src/save'

const world=new World(),dt=1/90

test('19 gate buoys, clean centre lines, no tunnels through quays or low bridges',()=>{
 for(const [i,a] of seaGates.entries()){
  const b=straitCourse[i-1]||seaStart
  for(const side of [-1,1]){
   const p=offset(a,a.yaw,0,side*(seaWidth+2))
   assert.equal(crossed(p,i),-1)
   assert.ok(water(p.x,p.z))
   assert.ok(crossed(offset(a,a.yaw,0,side*10),i)>7)
  }
  assert.ok(crossed(a,i)===0)
  for(let k=0;k<200;k++){
   const p=mix(b,a,k/200),road=world.road.nearest(p,true)
   assert.ok(water(p.x,p.z))
   assert.ok(road.d>=11||road.y>=1.1)
  }
 }
})

test('Boat sprint from launch to finish with rudder, throttle and brake, no teleport',t=>{
 const g=new Game(world);g.startJob('sea')
 const trial=g.job!.sea!,money=g.profile.money
 for(let i=0;i<220;i++)g.update({...neutral(),gas:1,boost:true},dt)
 assert.deepEqual(g.p.pose(),launchPose())
 g.use();g.toggleVehicle()
 assert.equal(g.p.mode,'boat');assert.ok(g.job)
 const times:number[]=[]
 for(let i=0;i<90*165&&g.job;i++){
  const n=g.job.index,k=skipperInput(g.p,n,0,47)
  g.update(k,dt)
  if(g.job?.index!==n)times.push(g.t)
 }
 assert.equal(g.result.win,true)
 assert.equal(g.profile.seaWins,1)
 assert.equal(g.pausedFor,'result')
 assert.equal(times.length,19)
 assert.ok(trial.perfect>12)
 assert.ok(g.p.durability===100)
 assert.equal(g.result.pay,1950+trial.perfect*46)
 assert.deepEqual(g.profile.awards,[0,14]) // First kilometre, then first win at the finish line.
 assert.equal(g.profile.money,money+g.result.pay+400)
 assert.equal(readProfile(JSON.stringify(g.profile)).seaWins,1)
 for(let i=0;i<100;i++)g.update(neutral(),dt)
 assert.equal(g.profile.seaWins,1)
 t.diagnostic(g.result.copy)
 for(let i=0;i<90*62;i++)trial.update(g.p,0,world,dt,g.t+i*dt)
 assert.ok(trial.rivals.every(v=>v.finish&&v.p.durability===100))
 assert.ok(trial.rivals[0].finish<trial.rivals[1].finish)
})

test('Air rescue with keyboard controls only, breaking approach, locking, transferring and landing',t=>{
 const g=new Game(world);g.startJob('rescue')
 const r=g.job!.rescue!,phases=new Set<string>()
 let lowest=1e5
 g.toggleVehicle()
 assert.ok(!r.active)
 for(let i=0;i<90*200&&g.job;i++){
  const p=g.p,o=r.target,k=neutral(),yaw=wrap(heading(p,o)-p.yaw),d=dist(p,o)
  phases.add(r.phase)
  if(!r.active){
   k.steer=abs(yaw)>.016?Math.sign(yaw):0
   const target=d>140?65:18
   k.lift=abs(target-p.y-p.vy*.22)>1?Math.sign(target-p.y-p.vy*.22):0
   const brakePoint=Math.max(0,d-p.speed*.664)
   k.gas=brakePoint>4&&abs(yaw)<.16?1:0
   k.boost=brakePoint>95
   lowest=Math.min(lowest,d)
   if(d<7.5&&p.kmh<20&&p.y<=24){
    g.toggleVehicle();g.toggleVehicle()
    assert.ok(r.active)
   }
  }else{
   k.gas=1;k.boost=true;k.lift=-1
   if(r.phase==='lift'){
    assert.ok(r.hook.y> -1&&r.hook.y<19)
    assert.ok(dist(r.hook,o)<1)
   }
  }
  g.update(k,dt)
 }
 t.diagnostic(g.result.copy+' / '+[...phases].join(' ')+' / '+lowest)
 assert.equal(g.result.win,true)
 assert.equal(g.profile.rescues,2)
 assert.equal(g.pausedFor,'result')
 assert.equal(r.precise,2)
 assert.ok(phases.has('lower')&&phases.has('lift')&&phases.has('land'))
 assert.equal(dist(g.p,helipads[2]),0)
 assert.equal(g.profile.rescueBest,readProfile(JSON.stringify(g.profile)).rescueBest)
})

test('Winch envelope checks altitude, residual speed and range. Repeated reset cannot pay',()=>{
 const r=new Airlift(),p=new Driver({...rafts[0],yaw:0,y:41})
 p.mode='heli'
 assert.equal(r.lock(p),false)
 p.y=8;assert.equal(r.lock(p),false)
 p.y=18;p.vx=21;assert.equal(r.lock(p),false)
 p.vx=0;p.x+=26;assert.equal(r.lock(p),false)
 p.x-=2;p.vx=18;assert.equal(r.lock(p),true)
 assert.equal(r.lock(p),false)
 for(let i=0;i<1100;i++){
  p.update(world,r.control(p,neutral()),0,dt)
  r.update(p,dt)
 }
 assert.equal(r.saved,1)
 assert.equal(r.precise,0)
 const g=new Game(world),money=g.profile.money
 g.startJob('sea');g.reset()
 assert.equal(g.job!.elapsed,-3)
 g.startJob('rescue')
 for(let i=0;i<16;i++)g.reset()
 g.update(neutral(),dt)
 assert.equal(g.result.win,false);assert.equal(g.pausedFor,'result')
 assert.equal(g.profile.money,money)
 assert.equal(g.profile.rescues,0)
 g.startJob('rescue');g.stopJob()
 assert.equal(g.job,null)
 assert.equal(g.inRun,false)
 const old=cleanProfile()
 const a=readProfile(JSON.stringify({...old,proceeds:undefined,seaBest:undefined,rescues:undefined,seaWins:undefined,rescueBest:undefined}))
 assert.deepEqual(a,old)
})
