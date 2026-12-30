import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {Walker} from '../src/sg/parade'
import {Trail} from '../src/sg/paths'
import {Visitor} from '../src/sg/pedestrians'
import {offset,dist,Pose} from '../src/math'
import {Batch} from '../src/geometry'
import {neutral} from '../src/motion'
import {boundsOf} from '../src/sg/access'
import {sweepPerson} from '../src/sg/encounter'

const i=new Island(loadCity())
const p=i.p,home=p.pose(),s=i.street
function reset(){
 p.mode='foot';p.model=0;p.place(home)
 s.clear();s.report=undefined
 i.crowd.clear()
 i.traffic.clear()
 i.populate()
 i.crowd.people.length=0;i.traffic.cars.length=0
}
function person(front:number,right=0,seed=9){
 const {x,z}=offset(home,home.yaw,front,right),{y,yaw}=home
 const trail=new Trail(seed,30,1)
 for(const d of [-20,20]){
  const q=offset({x,z},yaw,d)
  trail.node(q.x,q.z,y-i.atlas.height.y(q.x,q.z))
 }
 trail.complete()
 const a:Visitor={x,z,y,yaw,seed,speed:0,look:0,phase:0,half:.25,width:.25,trail,
  along:20,across:0,way:1,wait:90,view:yaw,rate:1.39,blocked:0,delay:0,pause:4,home:0,clock:0,onRoad:false}
 i.crowd.people.push(a)
 return a
}
const tick=(count=1)=>{for(let j=0;j<count;j++)s.step(1/60,p.pose())}

test('a fast motorcycle or bus cannot skip over a pedestrian or hit one on another floor',()=>{
 const a:Pose={x:0,y:0,z:0,yaw:0}
 for(const model of [0,8,9]){
  const car=boundsOf({...a,z:-5},model,'car',65)
  const earlier={...a,z:8}
  assert.ok(sweepPerson(earlier,car,a))
  assert.equal(sweepPerson(earlier,car,{...a,y:6}),undefined)
  assert.equal(sweepPerson(earlier,car,{...a,x:car.width+.34}),undefined)
  assert.ok(sweepPerson(car,{...car,z:8,speed:-18},a))
 }
})

test('standing contacts leave room to walk, wave, and resume walking',()=>{
 reset()
 const a=person(1.35)
 tick()
 assert.equal(s.neighbour(),a)
 assert.ok(s.greet())
 assert.equal(a.response?.kind,'hello')
 assert.ok(s.reply.length>0)
 tick(180)
 assert.equal(a.response,undefined)
 assert.ok(!s.marks.length)
 p.place({...a})
 tick()
 assert.ok(dist(a,p)>.46)
})

test('a moving bumper knocks down the person in its path and starts a single incident',()=>{
 for(const id of [0,9])for(const hz of [30,60,120]){
  reset()
  const events:string[]=[]
  s.report=(_,cause)=>events.push(cause)
  p.mode='car';p.model=id;p.place(home)
  const a=person(4.72),witness=person(6.18,2.67,8),far=person(28,1.2,33)
  const watch={...witness}
  p.speed=26;p.vx=Math.sin(home.yaw)*26;p.vz=-Math.cos(home.yaw)*26
  let hit=0
  for(let k=0;k<hz*.39;k++){
   const old=p.pose()
   p.travel(neutral(),0,1/hz)
   s.step(1/hz,old)
   if(a.response?.kind==='fall')hit++
  }
  assert.ok(hit>0,'no knock down at '+hz+'Hz')
  assert.deepEqual(events,['collision'])
  assert.equal(witness.response?.kind,'flee')
  assert.ok(!far.response)
  assert.ok(s.marks.length>0,'visible impact mark')
  tick(51)
  assert.ok(dist(witness,watch)>1.15)
  assert.equal(a.response?.kind,'fall')
  assert.ok(a.response!.air<.04)
  tick(712)
  assert.notEqual(a.response?.kind,'fall')
  assert.ok(Number.isFinite(a.x+a.y+a.z))
  tick(1560)
  assert.equal(s.marks.length,0,'no permanent decals')
 }
})

test('standing beside a parked car, moving away and walking by do not cause injuries',()=>{
 reset()
 const events:string[]=[]
 s.report=(_,cause)=>events.push(cause)
 p.mode='car';p.place(home)
 const a=person(2.58)
 tick(60)
 const old=p.pose()
 p.speed=-5
 Object.assign(p,offset(home,home.yaw,-.19))
 s.step(1/30,old)
 assert.ok(!a.response||a.response.kind!=='fall')
 assert.deepEqual(events,[])
})
test('both ambient and player traffic use the same hit response, without charging the player for an NPC',()=>{
 reset()
 const a=person(3.0)
 const events:string[]=[]
 s.report=(_,cause)=>events.push(cause)
 const b=boundsOf({...p.pose(),...offset(p,p.yaw,1.04)},0,'car',12)
 s.contact(home,b,false)
 assert.equal(a.response?.kind,'fall')
 assert.deepEqual(events,[])
})
test('leaving an area or entering a vehicle does not keep a stale interaction target',()=>{
 reset()
 const clerk:Walker={...person(1.4),role:'clerk',seed:9}
 i.crowd.people.length=0
 const hosts=new Set([[clerk]])
 s.hosts=hosts
 tick()
 assert.equal(s.neighbour(),clerk)
 assert.ok(s.greet())
 const pose={x:clerk.x,y:clerk.y,z:clerk.z,yaw:clerk.yaw}
 hosts.clear();tick(2)
 assert.ok(!s.neighbour())
 s.clear()
 assert.equal(clerk.response,undefined)
 assert.ok(dist(pose,clerk)<.01)
 assert.equal(s.reply,'')
})

test('A street greeting waves on the outside, looks at the speaker, then releases the camera',()=>{
 for(const k of [-1,1]){
  reset()
  const a=person(1.51,.56*k)
  tick()
  assert.ok(s.greet())
  assert.equal(s.waveSide,-k)
  assert.ok(s.conversation===0)
  tick(29)
  assert.ok(s.conversation*k>.9)
  assert.ok(Math.abs(s.gaze-k*Math.atan2(.56,1.51))<.01)
  assert.equal(a.response?.kind,'hello')
  p.yaw=home.yaw+Math.PI
  assert.ok(!s.conversation&&Math.abs(s.gaze)<=.9)
  tick(150)
  assert.ok(!s.conversation&&!s.gaze)
 }
})

test('Being struck after turning into a side street starts at the current heading',()=>{
 reset()
 const w=person(3.7)
 s.react(w,'flee',p,3.36)
 w.yaw+=1.55
 const before=w.yaw
 s.knock(w,'strike',w.yaw-.57,.45)
 tick()
 assert.ok(Math.abs(w.yaw-before)<.026)
 assert.ok((w.response?.air??0)<.003)
})
test('A fallen visitor samples the surrounding pavement and keeps it after the slide ends',()=>{
 reset()
 const w=person(3.2)
 s.knock(w,'strike',w.yaw,.49)
 tick(93)
 const r=w.response!
 assert.equal(r.kind,'fall')
 assert.ok(Number.isFinite(r.slopeX)&&Number.isFinite(r.slopeZ))
 assert.ok(Math.hypot(r.slopeX!,r.slopeZ!)<.27)
})

test('Rolling past the first hit keeps the pelvis outside the moving vehicle, including in reverse',()=>{
 const missed:string[]=[]
 const rest=new Map<string,Pose>()
 const disagreement:string[]=[]
 for(const id of [0,9,8,13])for(const hz of [30,60,120])for(const speed of [-12,6,17,32,51])for(const across of [0,-.71,.62]){
  if(speed>34&&(id===8||id===13))continue
  reset()
  p.mode='car';p.model=id;p.place(home)
  const b=p.body(),sign=Math.sign(speed),start=b.half+.912
  const w=person(sign*start,b.width*across,610+id*339)
  const events:string[]=[]
  s.report=(_,cause)=>events.push(cause)
  let worst=1,contact=false,side=0
  for(let k=1;k<=Math.round(hz*1.1);k++){
   const old=p.pose()
   p.speed=speed
   Object.assign(p,offset(home,p.yaw,k*speed/hz))
   s.step(1/hz,old)
   if(w.response?.kind!=='fall')continue
   contact=true
   const x=w.x-p.x,z=w.z-p.z,c=Math.cos(p.yaw),f=Math.sin(p.yaw)
   const ax=Math.abs(c*x+f*z)-b.width,az=Math.abs(f*x-c*z)-b.half
   worst=Math.min(worst,Math.max(ax,az))
   side=Math.max(side,ax)
  }
  if(id===9&&Math.abs(speed)<9&&Math.abs(across)>.59){
   assert.ok(!contact,'minor handlebar brush')
   assert.deepEqual(events,[])
   continue
  }
  assert.ok(contact,'contact '+[id,hz,speed,across])
  assert.deepEqual(events,['collision'])
  const key=[id,speed,across].join('/'),prev=rest.get(key)
  if(prev&&dist(w,prev)>.02)disagreement.push([hz,key,dist(w,prev).toFixed(3)].join('/'))
  if(!prev)rest.set(key,{x:w.x,y:w.y,z:w.z,yaw:w.yaw})
  if(worst<.129||side<.12)missed.push([id,hz,speed,across,worst.toFixed(2),side.toFixed(2)].join('/'))
 }
 assert.equal(missed.length,0,'body clipping '+missed.length+' '+missed.slice(0,5).join(' '))
 assert.equal(disagreement.length,0,'time step drift '+disagreement.slice(0,8).join(' '))
})

// A car door can open directly onto a busy pavement. Those walkers aren't
// necessarily in the list used for traffic signals and crossings.
test('dismounts avoid a bystander, a site host and a patrol at the same curb',()=>{
 for(const model of [0,9,8])for(const source of ['walker','host','patrol','upper']){
  reset()
  i.parked.length=0
  p.mode='car';p.model=model;p.place(home);i.sync(false)
  const door=i.access.exit(p.body(),i.trafficNow)!
  assert.ok(door)
  const visitor=person(0)
  Object.assign(visitor,door)
  if(source==='upper')visitor.y+=4.2
  if(source==='host'||source==='patrol'){
   i.crowd.people.length=0
   if(source==='host')s.hosts=new Set([[visitor]])
   else s.responders.push(visitor)
  }
  try{
   assert.equal(i.toggle().effect,'exit')
   if(source==='upper')assert.ok(dist(p,door)<.001)
   else assert.ok(dist(p,visitor)>.54,source+' overlap leaving model '+model)
   assert.ok(!visitor.response)
  }finally{
   i.parked.length=0;s.hosts=undefined;s.clear();i.sync(false)
  }
 }
})
test('a closed shop window between a parked vehicle and walker blocks boarding',()=>{
 reset()
 p.mode='car';p.place(home);i.sync(false)
 assert.equal(i.toggle().effect,'exit')
 const reach=dist(p,home)
 const post=offset(home,p.yaw,0,reach*.798)
 const glass=new Batch()
 glass.box(post.x,home.y+1.12,post.z,.049,2.234,6.996,0xaaccff,7,home.yaw)
 const release=i.mesh.register(glass.geometry(true),false,true)
 i.mesh.update(p)
 try{
  assert.equal(i.toggle().effect,undefined)
  assert.equal(p.mode,'foot')
 }finally{release();i.mesh.update(p)}
 assert.equal(i.toggle().effect,'enter')
 i.parked.length=0;i.sync(false)
})

test('a new alarm picks one nearby witness, excluding patrols, another floor and people already fleeing',()=>{
 reset()
 const actors=[person(2.21,0,27),person(1.06,0,13),person(.98,0,48),person(1.64,0,9)]
 actors[1].officer=true
 actors[2].y+=4
 s.near.push(...actors)
 const voices:number[]=[]
 s.startled=(w,delay)=>{assert.ok(delay>=.06&&delay<.42);voices.push(w.seed)}
 try{
  s.alarm(home,4)
  s.alarm(home,4)
  assert.deepEqual(voices,[9])
  assert.equal(actors[1].response,undefined)
  assert.equal(actors[2].response,undefined)
  assert.equal(actors[0].response?.kind,'flee')
  assert.equal(actors[3].response?.kind,'flee')
 }finally{s.startled=undefined;s.near.length=0}
})
