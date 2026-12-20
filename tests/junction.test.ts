import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World,other,signal} from '../src/world'
import {Traffic,TrafficCar} from '../src/traffic'
import {abs,cos,dist2,sin} from '../src/math'
import {Driver} from '../src/vehicles'
import {crossing,crossMask,walkSlots} from '../src/promenade'
import {coachGap,pathFor,place,updatePose} from '../src/junction'
import {spawn} from '../src/world'
import {Game} from '../src/game'
import {BusFleet} from '../src/bus'
import type {Pose} from '../src/math'

const w=new World()
function overlap(a:TrafficCar,b:TrafficCar){
 const s=sin(a.yaw),c=cos(a.yaw),dx=b.x-a.x,dz=b.z-a.z
 const l=abs(cos(a.yaw-b.yaw)),r=abs(sin(a.yaw-b.yaw))
 return abs(s*dx-c*dz)<2.04*(1+l)+r*.93&&abs(c*dx+s*dz)<.93*(1+l)+r*2.04
}
function overlapBodies(a:Pose,b:Pose,la:number,wa:number,lb:number,wb:number){
 const x=b.x-a.x,z=b.z-a.z,s=sin(a.yaw),c=cos(a.yaw)
 const l=abs(sin(a.yaw-b.yaw)),r=abs(cos(a.yaw-b.yaw))
 return abs(s*x-c*z)<la+lb*r+wb*l&&abs(c*x+s*z)<wa+wb*r+lb*l
}
test('Five minutes of traffic. Both lanes feed the grid without crossing through cars, buses or occupied crosswalks',()=>{
 const p=new Driver({x:7000,z:7000,y:0,yaw:0}),t=new Traffic(w),dt=.05
 const buses=new BusFleet(w)
 const progress=t.vehicles.map(()=>0)
 let crossings=0,stops=0,wait=0
 assert.equal(t.vehicles.filter(a=>a.z<1206&&a.x<1502).length,284)
 assert.equal(t.vehicles.filter(a=>a.x>=1502&&a.z<1206).length,66)
 assert.equal(t.vehicles.filter(a=>a.z>=1206).length,32)
 for(let i=1;i<=300/dt;i++){
  const time=i*dt
  buses.update(dt,time,p,null,t)
  t.update(dt,time,p,0,()=>{},[],false,buses)
  const near=new Map<number,TrafficCar[]>()
  for(const a of t.vehicles){
   const n=other(a.e,a.from),d=a.e.length-a.s
   progress[a.id]+=a.speed*dt
   wait=Math.max(wait,a.wait)
   if(d<=14&&d+dt*a.speed>14&&n.signal){
    crossings++
    assert.ok((signal(n.x,n.z,time)+(a.e.a.x===a.e.b.x?0:11))%22<11,'Crossed on red, car '+a.id+' at '+time)
   }
   if(i%4)continue
   if(a.y<1.4)for(const b of buses.buses)if(dist2(a,b)<100){
    const contact=overlapBodies(a,b,2.08,.92,5.83,1.238)&&overlapBodies(b,a,5.83,1.238,2.08,.92)
    assert.ok(!contact,'Bus '+b.id+' and car '+a.id+' at '+time+' / '+a.x+', '+a.z)
   }
   if(a.wait>.4)stops++
   const cell=Math.floor(a.x/7)*4096+Math.floor(a.z/7)
   for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
    const group=near.get(cell+x*4096+z)
    if(!group)continue
    for(const b of group)if(abs(a.y-b.y)<1.24&&dist2(a,b)<5.2**2){
     assert.ok(!overlap(a,b)||!overlap(b,a),'Cars '+a.id+' and '+b.id+' at '+time+' / '+a.x+', '+a.z)
    }
   }
   let group=near.get(cell)
   if(!group){group=[];near.set(cell,group)}
   group.push(a)
   if(n.signal&&abs(d)<19){
    const mask=crossMask(n)
    for(let k=0;k<walkSlots;k++)if(mask&(1<<k)){
     const q=crossing(n,k,time)
     if(q.y<.1)assert.ok(dist2(a,q)>2.5**2,'Pedestrian '+k+' at '+n.id+' / '+time+' / car '+a.id)
    }
   }
  }
 }
 assert.ok(crossings>2450&&stops>5000)
 assert.ok(wait<48)
 assert.ok(Math.min(...progress)>1440)
})
test('The two diagonal bridgeheads reserve a driveable arc through every turning lane',()=>{
 const bridge=w.road.bridge
 let hairpins=0
 for(const n of [bridge.a,bridge.b])for(const e of n.links)for(const next of n.links)if(next!==e){
  for(const lane of [0,1]){
   const path=pathFor(e,n,next,lane)
   if(lane?path.bank>.48:path.bank<-.48)continue
   if(abs(path.bank)>2)hairpins++
   assert.ok(path.stop>path.run+5)
   let p=path.sample(0)
   for(let i=1;i<=160;i++){
    const q=path.sample(i/160),turn=Math.acos(Math.min(1,cos(q.yaw-p.yaw)))
    // A bend tighter than 4 m previously folded back through the queue.
    assert.ok(Math.sqrt(dist2(p,q))>=4*turn)
    assert.ok(!w.inside(q,1.25))
    p=q
   }
  }
 }
 assert.ok(hairpins>=4)
})

test('A coach that starts after a cross car has already entered the junction gets its full length protected',()=>{
 const car={x:397.6,z:-455.7,yaw:0,speed:8.4}
 const bus={x:383.1,z:-472.4,yaw:Math.PI/2,vx:5.7,vz:0}
 assert.equal(coachGap(car,{...bus,vx:0}),Infinity)
 assert.ok(coachGap(car,bus)<13)
 assert.equal(coachGap({...car,z:-469.2},{...bus,x:393.2,vx:0}),0)
 assert.equal(coachGap({...car,z:-469.2},{...bus,x:401.5,vx:0}),0)
 assert.equal(coachGap(car,{...bus,x:400.3,yaw:0,vx:0}),Infinity)
 assert.equal(coachGap(car,{...bus,x:397.6,z:-440,yaw:0,vx:0}),Infinity)
 assert.equal(coachGap(car,{...bus,x:388.5,vx:-8}),Infinity)
})

test('Dispatch comes in from side streets, outside instant detection range',()=>{
 const p=new Driver(spawn(w)),t=new Traffic(w)
 for(const q of [spawn(w),{x:-520,z:-162,y:0,yaw:0},{x:432,z:465,y:0,yaw:1.571}]){
  p.move(q)
  t.update(.033,24,p,0,()=>{})
  t.update(.033,24.033,p,4,()=>{})
  const a=t.police[0]
  assert.ok(a&&dist2(a,p)>125**2&&dist2(a,p)<260**2)
  assert.ok(!t.vehicles.some(v=>dist2(v,a)<6.4**2))
 }
})
test('Even the shortest express approach leaves a waiting car clear of the outer lane',()=>{
 let ends=0
 for(const n of w.road.nodes.filter(n=>n.links.length>2))for(const e of n.links)if(e.kind===2){
  ends++
  const prev=other(e,n),enter=prev.links.find(f=>f!==e)!
  for(const lane of [0,1]){
   const out=pathFor(e,n,n.links.find(f=>f!==e)!,lane)
   const lead=pathFor(enter,prev,e,lane)
   assert.ok(out.stop>=12.4&&e.length-lead.run>out.stop)
  }
 }
 assert.equal(ends,6)
})
test('A driver can sound the horn, get space and watch the other driver return to the lane',()=>{
 const game=new Game(w)
 const a=game.traffic.vehicles.find(a=>a.lane===1&&a.path.laneOffset>5.1&&a.e.length-a.s>130)!
 assert.ok(a)
 game.traffic.vehicles=[a]
 game.parked=[]
 const pos=place(a.e,a.from,a.s-13,1)
 game.p.move(pos);a.speed=7;a.maxSpeed=9
 game.p.vx=9*sin(a.yaw);game.p.vz=-9*cos(a.yaw);game.p.speed=9
 game.honk()
 assert.ok(game.events.some(e=>e.sound==='horn'))
 for(let i=0;i<48;i++)game.traffic.update(1/30,i/30,game.p,0,()=>{})
 assert.ok(a.dodge>1.1)
 game.p.move(spawn(w))
 for(let i=48;i<200;i++)game.traffic.update(1/30,i/30,game.p,0,()=>{})
 assert.equal(a.dodge,0)
 updatePose(a)
 assert.ok(Number.isFinite(a.x+a.z))
})
