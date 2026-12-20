import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {World,roadPose,signal} from '../src/world'
import {Driver,neutral,sidecarModel} from '../src/vehicles'
import {stepPandan} from '../src/thirdWheel'
import {dist,dist2,abs,max} from '../src/math'
import {FilmRoute,outings,readOutings,scooterPaint} from '../src/filmRoute'
import {cleanProfile,readProfile} from '../src/save'

const w=new World(),k=neutral(),dt=1/90
test('A scooter holds its course on both east bridges, dry and wet, in both directions',()=>{
 let total=0
 for(const e of w.road.edges.filter(e=>e.kind===6||e.kind===7)){
  for(const d of [true,false])for(const wet of [0,1]){
   const start=roadPose(e,.023,d,3),p=new Driver(start)
   p.model=sidecarModel
   const input={...neutral(),gas:1}
   let speed=0,off=0
   for(let i=0;i<90*33&&!p.drowned;i++){
    p.update(w,input,wet,dt,[])
    speed=max(speed,p.kmh);off=max(off,abs(p.z-start.z))
    if(abs(p.x-start.x)>.94*e.length)break
   }
   assert.ok(off<1.03)
   assert.ok(speed>96)
   assert.ok(abs(p.x-start.x)>.94*e.length)
   assert.equal(p.drowned,false);assert.equal(p.durability,100)
   total++
  }
 }
 assert.equal(total,8)
})

test('Torque steer returns to neutral, the inside wheel lifts and front and tub rotate independently',()=>{
 const p=new Driver({x:0,y:0,z:0,yaw:0})
 for(let i=0;i<5*90;i++)stepPandan(p,{...k,gas:1},dt,0,false)
 for(let i=0;i<55;i++)stepPandan(p,{...k,steer:-1},dt,0,false)
 assert.ok(p.roll<-.14&&abs(p.sideWheel-p.frontWheel)>1)
 for(let i=0;i<280;i++)stepPandan(p,{...k,brake:true},dt,0,false)
 assert.ok(abs(p.roll)<1e-5&&abs(p.caster)<.001)
 assert.ok(abs(p.speed)<1e-9)
 assert.ok(abs(p.frontWheel-p.wheel)>1)
})

test('Every tour stays clear of building footprints, has four unique accessible stops and looks up its own signals',()=>{
 for(const card of outings){
  const r=new FilmRoute(card,w)
  assert.equal(r.stops.length,4)
  for(let s=0;s<r.end;s+=.26){
   const p=r.pose(w,s)
   assert.equal(w.inside(p,1.05,p.y),false)
  }
  assert.ok(r.lights.length>=1)
  for(const m of r.stops){
   assert.ok(m.s>0&&dist(r.pose(w,m.s),m)<.003)
   assert.ok(r.lights.every(q=>abs(q.s-m.s)>2.7))
  }
 }
})

for(let id=0;id<3;id++)test('Film '+(id+1)+': hands-free ride honours red lights, parks for four exposures and pays once',()=>{
 const g=new Game(w),p=g.p
 g.t=[12.97,6.1,12.97][id]
 g.startJob('outing',id)
 const a=g.trip!,r=a.route
 assert.equal(p.sidecar,true)
 const pay=g.profile.money,seen=new Set()
 let error=0,ready=0
 for(let i=0;i<145*90;i++){
  g.update(k,dt)
  if(g.pausedFor)break
  assert.equal(a.auto,true)
  const pos=r.project(p)
  for(const l of r.lights)if(!seen.has(l)&&pos.s>=l.s){
   const phase=signal(l.x,l.z,g.t)
   assert.ok(l.vertical?phase<10:phase>11&&phase<21,JSON.stringify({...l,phase}))
   seen.add(l)
  }
  error=max(error,pos.d)
  if(a.aim&&++ready===36){
   assert.ok(dist2(p,a.next)<.47**2)
   assert.equal(p.kmh,0)
   const old=a.yaw
   g.update({...k,steer:1,strafe:-1},dt)
   assert.notEqual(a.yaw,old)
   assert.ok(a.quality<90)
   a.center();assert.equal(a.quality,100)
   assert.equal(a.request(),true);assert.equal(a.request(),false)
   a.print('photo',1.78);assert.equal(a.preview?.score,100)
   g.printPhoto()
   const b=g.profile.money;g.printPhoto();assert.equal(g.profile.money,b)
   ready=0
  }
 }
 assert.equal(p.durability,100);assert.equal(!!g.job,false)
 assert.equal(seen.size,r.lights.length)
 assert.ok(error<1.04)
 assert.equal(g.east.page,'album')
 assert.equal(g.east.roll?.money,g.profile.money-pay)
 assert.equal(g.profile.money-pay,a.card.start+620+160+280)
 assert.equal(g.profile.outing.best[id],400)
 assert.equal(g.profile.outing.good[id],4)
 assert.equal(g.profile.outing.runs[id],1)
 assert.equal(g.east.roll?.stills.length,4)
 assert.equal(JSON.stringify(g.profile).includes('data:image'),false)
})

test('Manual takeover, recovery after a wrong turn and dismounting preserve the selected vehicle',()=>{
 const g=new Game(w),p=g.p
 g.profile.outing.paint=scooterPaint[3]
 assert.equal(g.visitEast(4,true),true)
 g.use();assert.equal(g.east.page,'ride');assert.ok(g.hireSidecar())
 assert.equal(p.model,sidecarModel);assert.equal(p.color,7)
 g.toggleVehicle();assert.equal(p.mode,'foot')
 g.toggleVehicle();assert.equal(p.model,sidecarModel);assert.equal(p.sidecar,true)
 g.startJob('outing',0)
 assert.equal(p.sidecar,true)
 const a=g.trip!
 for(let i=0;i<68;i++)g.update(k,dt)
 assert.equal(a.auto,true);assert.ok(p.speed>0)
 g.update({...k,steer:1},dt)
 assert.equal(a.auto,false)
 p.x-=20;g.use()
 assert.ok(a.auto&&a.route.project(p).d<.01)
 p.move(a.route.pose(w,a.next.s))
 g.update(k,dt)
 a.center();a.request();a.print('1',1.7);g.printPhoto()
 assert.equal(a.index,1)
 g.reset()
 assert.equal(a.index,1);assert.ok(p.sidecar)
 g.toggleVehicle();assert.equal(g.inRun,false);assert.equal(p.sidecar,true)
 g.toggleVehicle();assert.equal(p.mode,'foot')
 assert.equal(g.parked.filter(a=>a.model===sidecarModel).length,1)
 g.startJob('outing',8)
 assert.equal(g.job,null)
})

test('Album metadata round-trips separately from large photographs, including saves before the club opened',()=>{
 const a=cleanProfile()
 a.outing={paint:8,best:[312,297,130],runs:[1,2,1],good:[3,2,0]}
 assert.deepEqual(readProfile(JSON.stringify(a)).outing,a.outing)
 assert.deepEqual(readProfile(JSON.stringify({...a,outing:undefined})).outing,readOutings())
 assert.deepEqual(readOutings({best:[Infinity,-78,401],good:[-1,10,2.5],paint:6}),{paint:0,best:[0,0,400],good:[0,4,0],runs:[0,0,0]})
})
