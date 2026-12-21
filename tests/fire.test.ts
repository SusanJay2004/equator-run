import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Game} from '../src/game'
import {neutral,Driver,swiftModel} from '../src/vehicles'
import {swift,watchDesk,station,fleetBays} from '../src/firePlot'
import {aimAt} from '../src/fireHUD'
import {fireLens} from '../src/fireLens'
import type {ChaseCam} from '../src/actors'
import {PerspectiveCamera,Vector3} from 'three'
import {deskKey,deskPick,emberEntry,fireMenu} from '../src/fireMenu'
import {FireShift,windowGap,readShift,badges,validShift} from '../src/fireShift'
import {calls,closePivot,dockPoint} from '../src/alarms'
import {abs,dist,wrap} from '../src/math'
import {BasketRig,WaterLine,nozzleSpeed,ballistic,sampleJet,onWall,offWall,acrossWall,hinge,basket,
 gap,poseFor,folded,minBoom,maxBoom} from '../src/swiftRig'

const w=new World()
const eq=(x:number,y:number,limit=.00001)=>assert.ok(abs(x-y)<limit,x+' != '+y)

test('The station keeps the garden arcade, four bays and a clear centre exit',()=>{
 for(let z=619;z<655;z++)assert.ok(w.canStand({x:station.x,z},.65))
 for(const {u,z} of fleetBays){
  const x=station.x+u
  assert.ok(!w.canStand({x,z:station.z+z},.46))
  for(let d=641;d<655;d++)assert.ok(w.canStand({x,z:d},1.38))
 }
 assert.ok(!w.canStand(swift,.41))
 const p=new Driver(swift),a=new FireShift(0)
 a.run(p);p.obstacles(w)
 eq(p.x,swift.x);eq(p.z,swift.z)
 assert.ok(w.canStand(watchDesk,.77))
 assert.ok(!w.canStand({x:station.x+30,z:629},.38))
})

test('Every balcony can be reached in its own wall frame without taking a shortcut through the wall',()=>{
 assert.equal(calls.length,5)
 for(const c of calls){
  const h=hinge(c.truck)
  eq(acrossWall(c.wall,h),0)
  for(const q of c.seats){
   const goal=onWall(c.wall,dockPoint(q),closePivot)
   const r=poseFor(h,goal),actual=basket(h,r)
   eq(gap(actual,goal),0);eq(offWall(c.wall,actual),closePivot);eq(acrossWall(c.wall,actual),q.u)
   assert.ok(r.length>minBoom&&r.length<maxBoom)
  }
 }
})

test('A slewing, six-section ladder stays on its jacks until stowed',()=>{
 for(const c of calls){
  const rig=new BasketRig(c.truck),dt=1/90,side=onWall(c.wall,dockPoint(c.seats.at(-1)!),closePivot)
  let raised=false
  for(let i=0;i<900;i++){
   if(!rig.deploy(dt))assert.equal(rig.follow(c.truck,c.wall,side,dt),false)
   else if(rig.follow(c.truck,c.wall,side,dt)){raised=true;break}
   if(rig.lift)eq(rig.lower,1)
   if(rig.lower)eq(rig.spread,1)
   if(rig.length>minBoom)eq(rig.lift,1)
   assert.ok(offWall(c.wall,rig.floor(c.truck))>1.8)
  }
  assert.ok(raised)
  let packed=false
  for(let i=0;i<740;i++){
   packed=rig.pack(c.truck,dt)
   if(rig.feet<1){
    eq(rig.length,minBoom);eq(wrap(rig.yaw-c.truck.yaw),0);eq(rig.pitch,folded)
   }
   if(packed)break
  }
  assert.ok(packed&&rig.parked)
 }
})

test('The nozzle sends independent packets in crosswind with real time of flight',()=>{
 for(const wind of [-5,0,7.959]){
  const source={x:5,y:3,z:4},target={x:12,y:8.7,z:19}
  const a=ballistic(source,target,wind)!
  const b=ballistic(source,{...target,x:-6},-wind)!
  eq(Math.hypot(a.speed.x,a.speed.y,a.speed.z),nozzleSpeed)
  eq(gap(target,sampleJet(a,a.duration)),0)
  assert.ok(a.duration>.4&&a.duration<1.2)
  for(const dt of [1/30,1/60,1/90]){
   const water=new WaterLine()
   let hits=0,left=0,right=0
   for(let i=0;i<Math.round(3/dt);i++){
    const t=i*dt
    water.advance(dt,t<.2?a:t<.4?b:undefined,1,(q,p)=>{
     assert.ok(q.age>=q.duration)
     hits++
     if(q.end.x>0)right+=p
     else left+=p
    })
    if(t<.35)assert.equal(hits,0)
   }
   assert.equal(hits,24);eq(left,.2);eq(right,.2);assert.equal(water.shots.length,0)
  }
 }
 assert.equal(ballistic(swift,{...swift,y:400},0),undefined)
})

test('Pressure cycles through cooldown and cannot be restored by repeatedly tapping the trigger',()=>{
 const rig=new BasketRig(swift)
 for(let i=0;i<64*7;i++)rig.pump(1/64,true)
 assert.ok(rig.overload)
 for(let i=0;i<64;i++)rig.pump(1/64,!(i%2))
 assert.ok(rig.overload);eq(rig.flow,0)
 for(let i=0;i<64;i++)rig.pump(1/64,true)
 assert.ok(!rig.overload&&rig.flow>.25)
})

test('A tap starts cruise, steering takes over immediately and a stopped cab can be recovered',()=>{
 const p=new Driver(swift),a=new FireShift(0)
 a.run(p)
 const k=neutral(),dt=1/90
 assert.equal(a.steer(p,k,dt).gas,0)
 a.use(p)
 assert.ok(a.steer(p,k,dt).gas>0)
 assert.ok(a.steer(p,{...k,brake:true},dt).brake)
 assert.equal(a.steer(p,{...k,steer:1},dt).steer,1)
 assert.equal(a.guide.assisted,false)
 a.togglePilot(p);assert.ok(a.guide.assisted)
 a.toggleSiren(p);assert.ok(!p.siren)
 a.reset(p,w)
 assert.equal(a.guide.recoveries,1);assert.ok(p.siren);assert.ok(!a.guide.moving)
 assert.equal(p.model,swiftModel)
 a.use(p)
 assert.ok(a.driving)
})

test('Ladder dispatch rejects malformed challenges, unearned liveries and hostile save fields',()=>{
 for(const i of [-1,10,NaN,1.5,Infinity])assert.ok(!validShift(i))
 const saved=readShift({scores:[-1,NaN,2.2,700],fast:[Infinity,-1],cleared:[-89],paint:2})
 assert.deepEqual(saved.scores,[0,0,0,100,0,0,0,0,0,0]);assert.equal(saved.paint,0)
 assert.deepEqual(saved.fast,Array(10).fill(0));assert.equal(badges(saved),3)
 const game=new Game(w)
 game.startJob('fire',5,true);assert.ok(!game.inRun)
 game.online=true;game.startJob('fire');assert.ok(!game.inRun)
 game.online=false;game.startJob('fire',10);assert.ok(!game.inRun)
})

// Use the public controls throughout. In particular do not stamp a
// position, bypass the pressure cycle or force the rescue phase.
function play(a:FireShift,p:Driver,step:(k:ReturnType<typeof neutral>,dt:number)=>void,dt=1/90){
 let low=100,high=0
 const phases=new Set<string>()
 for(let n=0;n<271/dt&&!a.ready;n++){
  const k=neutral()
  if(a.driving)k.gas=1
  else if(a.working&&a.age>.34){
   if(a.stage==='wash'&&a.highlight<0||a.stage==='lift'&&!a.aligned)a.seek()
   k.fire=true
  }
  phases.add(a.stage)
  step(k,dt)
  if(!a.driving&&!a.ready&&a.stage!=='park'){
   assert.ok(!p.siren)
   eq(dist(p,a.call.truck),0)
   const q=a.floor
   low=Math.min(low,q.y)
   high=Math.max(high,q.y)
   assert.ok(offWall(a.call.wall,q)>1.8)
   if(a.stage==='board')assert.ok(a.seatGap<.183)
  }
 }
 assert.ok(a.ready,'stuck in '+a.stage+' on call '+a.track)
 assert.equal(a.saved,a.call.seats.length);assert.equal(a.spots.length,a.cooled)
 assert.equal(phases.size,9)
 assert.ok(a.rig.parked&&low>.448&&low<.76&&high>7.203)
}

test('Five calls and five storm variants can be finished at different frame rates. Best scores pay only once',()=>{
 const b=readShift()
 for(let i=0;i<10;i++)for(const dt of [1/30,1/90]){
  const a=new FireShift(i),p=new Driver(swift)
  a.run(p)
  play(a,p,(k,dt)=>{
   if(a.driving)p.update(w,a.steer(p,k,dt),a.call.time[1],dt)
   a.update(p,k,dt)
   assert.ok(!p.drowned)
   assert.ok(a.guide.crossTrack<.764)
  },dt)
  const prev=b.scores[i],r=a.result(b)!
  assert.equal(a.result(b),undefined)
  assert.ok(r.stars===3&&r.score>=93)
  if(prev>=r.score)assert.equal(r.money,0)
  else assert.ok(r.money>0)
  assert.equal(r.bumps,0)
 }
 assert.equal(badges(b),30)
 assert.equal(readShift({...b,paint:2}).paint,2)
})

test('Street traffic, siren, boarding, payout and a clean return to the park run in the main game',()=>{
 const g=new Game(w)
 const vehicle=g.p.model,parked=g.parked,money=g.profile.money
 g.startJob('fire',0)
 const a=g.dispatch!
 assert.ok(a&&g.p.truck&&g.p.siren&&g.current)
 assert.ok(g.gps.length>3&&g.remaining>220)
 play(a,g.p,(k,dt)=>{g.update(k,dt);g.events.length=0})
 assert.ok(g.serviceCard&&g.serviceCard.money>0)
 assert.equal(g.profile.money,money+g.serviceCard.money)
 assert.equal(g.p.model,vehicle)
 assert.ok(!g.p.siren&&!g.dispatch&&g.byWatch)
 assert.equal(g.pausedFor,'ember')
 assert.equal(g.p.mode,'foot')
 assert.equal(g.parked,parked)
 g.startJob('fire',2)
 g.toggleVehicle()
 assert.ok(!g.dispatch&&!g.p.siren&&g.p.mode==='foot')
 assert.equal(g.p.model,vehicle);assert.equal(g.parked,parked)
})

test('All three cameras keep the moving target rings visible and pickable, including in portrait',()=>{
 const sizes=[[1440,810],[844,390],[390,844],[640,360],[768,1024],[320,573],[2560,1080],[740,320],[1152,864]]
 let count=0
 for(let i=0;i<10;i++){
  const a=new FireShift(i),p=new Driver(a.call.truck),k=neutral()
  a.use(p)
  for(let n=0;n<60*145&&!a.ready;n++){
   k.fire=false
   if(a.working&&a.age>.34){
    if(a.stage==='wash'&&a.highlight<0||a.stage==='lift'&&!a.aligned)a.seek()
    k.fire=true
   }
   a.update(p,k,1/60)
   if(!a.working||n%18!==0&&a.age>1/60)continue
   for(const [width,height] of sizes){
    const cam=new PerspectiveCamera(60,width/height,.08,2300)
    for(let view=0;view<3;view++){
     a.camera=view
     fireLens(cam,{} as ChaseCam,p,a)
     const wash=a.stage==='wash'
     for(const q of wash?a.spots.filter(s=>s.heat>0):[dockPoint(a.focus)]){
      const b=onWall(a.call.wall,q,wash?windowGap:closePivot)
      const d=new Vector3(b.x,b.y,b.z).project(cam)
      const x=(1+d.x)/2*width,y=(1-d.y)/2*height
      const hit=aimAt(cam,a,width,height,x,y,true)
      assert.ok(hit&&x>8&&x<width-8&&y>8&&y<height-8&&Math.abs(d.z)<1)
      assert.ok(y>=62||x>=Math.min(245,width*.49)&&x<=width-145)
      eq(hit.u,q.u);eq(hit.y,q.y);count++
     }
    }
   }
  }
  assert.ok(a.ready)
 }
 assert.ok(count>50000)
})

test('A press outside the rings addresses the real operating plane, even in an oblique camera',()=>{
 const a=new FireShift(4),p=new Driver(a.call.truck)
 a.use(p)
 for(let i=0;i<900&&!a.working;i++)a.update(p,neutral(),1/90)
 assert.equal(a.stage,'wash')
 for(let view=0;view<3;view++){
  a.camera=view
  const cam=new PerspectiveCamera(60,16/9,.11,512)
  fireLens(cam,{} as ChaseCam,p,a)
  const target={u:3.27,y:13.68},b=onWall(a.call.wall,target,windowGap)
  const d=new Vector3(b.x,b.y,b.z).project(cam)
  const hit=aimAt(cam,a,1600,900,(1+d.x)*800,(1-d.y)*450)!
  eq(hit.u,target.u);eq(hit.y,target.y)
 }
 assert.equal(aimAt(new PerspectiveCamera(),a,0,0,1,1),undefined)
})

test('The duty desk accepts only valid links, navigates from the keyboard and protects paint awards',()=>{
 for(const entry of ['','#ember=11','#ember=-1','#ember=0','#ember=1/2','#ember=123','#ember=+8'])assert.equal(emberEntry(entry),-1)
 assert.equal(emberEntry('#ember'),0)
 for(let i=0;i<10;i++)assert.equal(emberEntry('#ember='+(i+1)),i)
 const g=new Game(w)
 g.visitStation(0,true);assert.ok(g.byWatch)
 assert.equal(g.pausedFor,'ember')
 for(const key of ['ArrowLeft','ArrowUp','Tab'])deskPick(g,deskKey(g,key))
 assert.equal(g.dispatchId,9)
 deskPick(g,'call20');assert.equal(g.dispatchId,9)
 deskPick(g,deskKey(g,'Digit3'));assert.equal(g.dispatchId,7)
 deskPick(g,'paint1');assert.equal(g.profile.dispatch.paint,0)
 g.profile.dispatch.scores[0]=g.profile.dispatch.scores[1]=98
 deskPick(g,'paint1');assert.equal(g.profile.dispatch.paint,1)
 deskPick(g,'paint2');assert.equal(g.profile.dispatch.paint,1)
 assert.match(fireMenu(g),/立即出勤/)
 g.startJob('fire',g.dispatchId)
 assert.ok(g.dispatch?.storm)
 assert.equal(g.dispatch.paint,1)
 g.visitStation(1,true);assert.equal(g.dispatchId,7)
 g.stopJob()
 assert.ok(!g.dispatch&&g.byWatch)
})
