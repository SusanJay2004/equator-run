import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,water} from '../src/world'
import {swimmingZone} from '../src/star'
import {shipHit} from '../src/liner'
import {offLimits} from '../src/habitats'
import {touchesSailboat} from '../src/roadstead'
import {dist,offset,wrap} from '../src/math'
import {Driver,neutral} from '../src/vehicles'
import {courses,allJumps,circus,launchBay,skiWater,stuntLoop,waters} from '../src/regatta'
import {crossGate,jostle} from '../src/skiSchool'
import {landingY,skiPort,walkSki,terminal,tip,berth,offDock} from '../src/jetty'
import {Waterbike} from '../src/waterbike'
import {Swell,emptyWash,setWash,ridge,surfPower,tideLine,waveProbe,swells,swellVertex} from '../src/swell'
import {WakeRace} from '../src/wakeline'

const w=new World(),dt=1/90
test('The lateral extent of every gate clears the swimmers, shipping lanes, foreshore and cable supports',()=>{
 let points=0
 assert.deepEqual(courses.map(q=>q.gates.length),[13,19,43])
 assert.equal(allJumps.length,27)
 for(const c of [...courses,stuntLoop]){
  const n=c.line.length
  for(let j=0;j<n;j++){
   const p=c.line[j],u=c.line[(j+1)%n]
   assert.ok(dist(p,u)<1.665&&Math.abs(wrap(u.yaw-p.yaw))<.161)
   for(let k=-9;k<=9;k++){
    const q=offset(p,p.yaw,0,k*c.def.radius/9)
    assert.ok(water(q.x,q.z)&&!swimmingZone(q))
    assert.ok(!w.inside(q,1,-1.12)&&skiWater(q,3.52))
    assert.ok(!shipHit(q)&&!touchesSailboat(q,2)&&!offLimits(q))
    points++
   }
  }
  for(const turn of [-1,0,1,2]){
   const prior=c.length*turn
   assert.ok(Math.abs(c.follow(c.at(prior+.88),prior)-prior-.88)<.1)
  }
 }
 assert.ok(points>100000)
 for(const r of allJumps)for(const s of [-.5,0,.5])for(let i=-r.run;i<51;i++){
  const p=offset(r,r.yaw,i,r.span*s)
  assert.ok(skiWater(p,1.41)&&water(p.x,p.z))
 }
 for(const q of circus)assert.ok(q.rise>5&&q.launch>9)
 assert.ok(skiWater(launchBay))
})
test('Start the water club on dry sand and walk or sprint across the pier and back',()=>{
 const driver=new Driver({...skiPort,y:w.ground(skiPort)})
 driver.mode='foot'
 assert.ok(walkSki(driver)&&w.canStand(driver,.66))
 for(const boost of [true,false]){
  for(const view of [Math.PI,0]){
   let arrived=false
   for(let j=0;j<90*14;j++){
    const last=driver.y
    driver.update(w,{...neutral(),gas:1,view,boost},.3,dt)
    assert.ok(!driver.drowned&&!driver.swim&&Math.abs(driver.y-last)<.497)
    if(view===0?driver.z<skiPort.z:driver.z>tip-.834){arrived=true;break}
   }
   assert.ok(arrived)
   if(view>0)assert.ok(berth(driver.x,driver.z)&&walkSki(driver)&&Math.abs(driver.y-landingY)<.018)
  }
 }
 const boat=new Driver({...launchBay,yaw:0})
 boat.mode='boat'
 for(let i=0;i<343;i++){
  boat.update(w,{...neutral(),gas:1,boost:true},0,dt)
  assert.ok(!offDock(boat,1.98)&&boat.z>tip)
 }
 assert.ok(terminal<tip)
})
test('The crossing test rejects backwards travel, a missed buoy and a flyby beyond the gate',()=>{
 const gate=courses[0].gates[0]
 const pos=(f:number,x:number)=>offset(gate,gate.yaw,f,x)
 assert.ok(Math.abs(crossGate(pos(-5,35),pos(10,-15),gate)-1/3)<.001)
 assert.equal(crossGate(pos(5,0),pos(-4,0),gate),-1)
 assert.equal(crossGate(pos(-5,35),pos(2,34),gate),-1)
 assert.equal(crossGate(pos(-6,0),pos(-1,0),gate),-1)
 assert.ok(crossGate(pos(-91,0),pos(91,0),gate)>.49)
})
test('Analytic wave normals, vertical speed and rendered phase agree in a storm',()=>{
 const a=new Swell(),probe=waveProbe(),e=.0001
 a.advance(52.744,.8)
 for(const k of swells)assert.ok(swellVertex.includes(k.join(',')))
 assert.ok(surfPower(.6)>surfPower(0))
 for(const x of [-403,149,421,1398])for(const z of [2164,2229,2318]){
  const h=a.level(x,z)
  const q=a.sample(x,z,probe)
  assert.ok(Math.abs(q.y-h)<1e-9)
  assert.ok(Math.abs((a.level(x+e,z)-a.level(x-e,z))/(2*e)-q.dx)<1e-6)
  assert.ok(Math.abs((a.level(x,z+e)-a.level(x,z-e))/(2*e)-q.dz)<1e-6)
  a.t+=e
  const later=a.level(x,z)
  a.t-=2*e
  const before=a.level(x,z)
  a.t+=e
  assert.ok(Math.abs((later-before)/(2*e)-q.velocity)<1e-6)
 }
 assert.equal(a.level(skiPort.x,skiPort.z),tideLine)
})
test('Diverging wakes have two crests and a trough. Launching from one saves energy and gives extra height',()=>{
 const mo=emptyWash(),p={x:-821,z:2180,yaw:0,y:tideLine}
 setWash(mo,p,0,30)
 const x=.622+.279*16
 assert.ok(ridge(p.x+x,p.z+16,mo)>.55)
 assert.ok(ridge(p.x-x,p.z+16,mo)>.55)
 assert.ok(ridge(p.x+x-1.79,p.z+16,mo)<0)
 assert.equal(ridge(p.x,p.z-12,mo),0)
 assert.equal(ridge(p.x,p.z+71,mo),0)
 const jump=(wash:boolean)=>{
  const b=new Waterbike(),a=new Swell()
  a.advance(17.64,0)
  if(wash)a.washes[1]=mo
  b.spawn({...p,x:p.x+x,z:p.z+16},a)
  b.speed=21;b.energy=30
  const k={...neutral(),gas:1,lift:1}
  const ev=b.step(k,a,[],dt)
  assert.equal(ev?.kind,'hop')
  const energy=b.energy,vy=b.vy
  let landed=false
  for(let j=0;j<220;j++){
   a.advance(a.t+dt,0)
   const q=b.step(k,a,[],dt)
   if(q?.kind==='touch')landed=true
   assert.notEqual(q?.kind,'hop')
  }
  assert.ok(landed)
  return {energy,vy}
 }
 const plain=jump(false),boost=jump(true)
 assert.ok(boost.energy>plain.energy+19&&boost.vy>plain.vy)
})
test('A glancing contact separates hulls, an aerial crossing does not',()=>{
 const a=new Waterbike(),b=new Waterbike(),sea=new Swell()
 a.spawn(launchBay,sea);b.spawn({...launchBay,x:launchBay.x+.42},sea)
 a.vx=a.slip=15
 assert.ok(jostle(a,b))
 const gap=dist(a,b)
 assert.ok(gap>1.32)
 assert.ok(a.hit>0&&b.hit>0)
 b.y+=3
 assert.ok(!jostle(a,b))
 assert.equal(dist(a,b),gap)
})
test('A low-speed brush separates without a bump cue. Overtaking transfers the closing velocity exactly once.',()=>{
 const a=new Waterbike(),b=new Waterbike(),sea=new Swell()
 a.spawn(launchBay,sea);b.spawn({...launchBay,x:launchBay.x+.42},sea)
 a.vx=a.slip=11
 assert.equal(jostle(a,b),false)
 assert.ok(dist(a,b)>1.32&&a.hit>0&&a.hit<.125)
 const q={...launchBay,yaw:0}
 a.spawn(q,sea);b.spawn({...q,z:q.z-2.9},sea)
 a.speed=32;a.vz=-32;b.speed=20;b.vz=-20
 assert.ok(jostle(a,b))
 assert.ok(b.speed>a.speed&&a.speed>24&&b.speed<28)
 assert.ok(Math.abs(a.speed+b.speed-52)<1e-5)
 assert.ok(dist(a,b)>3.26)
 const speed=b.speed
 assert.ok(!jostle(a,b))
 assert.equal(b.speed,speed)
})
test('Only the five local play links match. The practice ground does not grant income.',()=>{
 assert.equal(waters('#wake'),0)
 for(let i=0;i<5;i++)assert.equal(waters('#wake='+i),i)
 for(const q of ['wake','#wake=1.2','#wake=02','#wake=5','#wake=2&go','#wake=-1','#monsoon'])assert.equal(waters(q),-1)
 const a=new WakeRace(4)
 assert.ok(a.free&&a.manual)
 a.switchMode()
 a.update({...neutral(),gas:1},dt)
 assert.ok(a.go&&a.manual&&!a.assisted)
 assert.ok(a.recover())
 assert.equal(a.penalty,0)
 assert.ok(!a.finished)
})
