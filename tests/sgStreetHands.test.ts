import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Island} from '../src/sg/island'
import {loadCity} from '../tools/sg/read'
import {type Walker,Parade} from '../src/sg/parade'
import type {GroundContacts} from '../src/sg/contacts'
import {boundsOf} from '../src/sg/access'
import {seatChart} from '../src/sg/trafficSeats'
import type {TrafficPose} from '../src/sg/traffic'
import {neutral} from '../src/motion'
import {offset} from '../src/math'

const i=new Island(loadCity()),p=i.p,home=p.pose(),s=i.street,h=s.hands
const marks:number[]=[]
const setup=()=>{
 p.mode='foot';p.place(home);s.clear();h.weapon='ak';s.hosts=new Set()
 i.others.length=i.parked.length=0;i.crowd.clear();i.traffic.clear()
 i.sync();s.step(1/60)
 s.report=n=>marks.push(n)
 marks.length=0
}
function at(d:number,x=0){
 return {...home,...offset(home,home.yaw,d,x)}
}
function npc(front:number,right=0,height=0){
 const a=at(front,right)
 const b:Walker={...a,seed:Math.round(71+front*14),phase:0,speed:0,look:0,y:a.y+height}
 s.hosts!.add([b])
 return b
}
function look(right=0) {
 const a=at(-2.2,right)
 h.sight({...a,y:a.y+1.264},{x:Math.sin(a.yaw),y:0,z:-Math.cos(a.yaw)})
}
function tick(n:number,attack=false,enabled=true){
 for(let j=0;j<n;j++){
  s.step(1/60,undefined,enabled,{...neutral(),view:p.yaw,aim:h.drawn,attack:j===0&&attack})
 }
}

test('a fist connects on extension only, within reach and in front',()=>{
 setup()
 const behind=npc(-.63),side=npc(.46,.92),other=npc(1.35),close=npc(.87,.01)
 tick(5,true)
 assert.equal(marks.length,0)
 tick(10)
 assert.equal(close.response?.kind,'fall')
 assert.ok([behind,side,other].every(w=>w.response?.kind!=='fall'))
 assert.deepEqual(marks,[1])
 tick(54)
 assert.equal(marks.length,1)
})
test('a swing does not magnetise the player to a distant stranger or pass through a thin obstruction',()=>{
 setup()
 const far=npc(2.51),near=npc(1.12),trace=i.mesh.trace
 i.mesh.trace=()=>.314
 try{tick(20,true)}finally{i.mesh.trace=trace}
 assert.ok(!near.response&&!far.response)
 assert.equal(marks.length,0)
})
test('the sight ray hits the nearest live body in front of the player and not a different floor',()=>{
 setup()
 const wrong=npc(2.76,0,5),target=npc(7.13),other=npc(8.823),behind=npc(-.92)
 h.toggle();look();tick(17)
 tick(7,true)
 assert.equal(target.response?.kind,'fall')
 assert.ok([wrong,other,behind].every(w=>w.response?.kind!=='fall'))
 assert.deepEqual(marks,[2])
 assert.equal(h.flashes.length,1)
 assert.ok(h.hit>0)
})
test('a parked car or wall stops a discharged round, a miss alarms witnesses and the weapon resets on entry',()=>{
 for(const wall of [false,true]){
  setup()
  const target=npc(10.4),side=npc(2.12,-2),trace=i.mesh.trace
  if(!wall){i.others.push(boundsOf(at(5),0,'car'));i.sync(false)}
  h.toggle();look();tick(14)
  if(wall)i.mesh.trace=(a,b)=>Math.min(3,trace.call(i.mesh,a,b))
  try{tick(10,true)}finally{i.mesh.trace=trace}
  assert.notEqual(target.response?.kind,'fall')
  assert.equal(side.response?.kind,'flee')
  assert.deepEqual(marks,[1])
  assert.ok(h.flashes[0].solid)
  p.mode='car';tick(1)
  assert.equal(h.drawn,false)
 }
})
test('looking away misses, a short tap while drawing is buffered and activities never fire a shot',()=>{
 setup()
 const target=npc(9)
 h.toggle();look(1.814);tick(19,true)
 assert.notEqual(target.response?.kind,'fall')
 assert.deepEqual(marks,[1])
 tick(30,true,false)
 assert.equal(h.drawn,false)
 assert.equal(h.flashes.length,0)
 assert.deepEqual(marks,[1])
})

test('short automatic bursts can hit a falling person twice, with no instant reset',()=>{
 setup()
 const victim=npc(6.5)
 h.toggle();look();tick(17)
 for(let j=0;j<13;j++)s.step(1/60,undefined,true,{...neutral(),view:p.yaw,aim:true,attack:true})
 assert.equal(h.weapon,'ak')
 assert.equal(victim.response?.outcome,'dead')
 assert.ok(h.flashes.length>=2)
 assert.equal(s.wallets.length,1)
})
test('rotary fire ramps up, sustains a faster cadence and coasts to a stop',()=>{
 setup()
 h.toggle();tick(20)
 const shots=(n:number,fire:boolean)=>{
  let count=0
  h.cue=sound=>{if(sound==='fire')count++}
  for(let j=0;j<n;j++)s.step(1/60,undefined,true,{...neutral(),view:p.yaw,attack:fire})
  return count
 }
 const ordinary=shots(120,true)
 assert.ok(ordinary>=17&&ordinary<=21)
 tick(30)
 h.switchWeapon()
 assert.equal(h.weapon,'rotary')
 assert.equal(shots(6,true),0)
 const rapid=shots(120,true)
 assert.ok(rapid>ordinary*1.55)
 assert.ok(h.spin>.9)
 assert.equal(shots(50,false),0)
 assert.equal(h.spin,0)
 h.clear()
 assert.ok(!h.armed&&!h.spin)
})
test('passenger glass transmits shots while a metal door and roof remain solid',()=>{
 for(const high of [true,false]){
  setup()
  const car=boundsOf({...at(5),yaw:p.yaw+Math.PI/2},1,'car')
  i.others.push(car)
  i.sync(false)
  const target=npc(8.1)
  h.toggle();tick(15)
  const pt=at(-1.2)
  h.sight({...pt,y:pt.y+(high?1.328:.786)},{x:Math.sin(p.yaw),y:0,z:-Math.cos(p.yaw)})
  tick(1,true)
  assert.equal(h.flashes[0].person,high)
  assert.equal(target.response?.kind==='fall',high)
 }
})

test('a cab driver hit through the side glass stops driving, other seats remain independent',()=>{
 setup()
 const pose={...at(6,-.36),yaw:p.yaw+Math.PI/2}
 const car={...boundsOf(pose,1),id:428,model:1,lights:0,siren:false}
 i.others.push(car);i.sync(false)
 const pt=at(-1)
 h.toggle();tick(15)
 h.sight({...pt,y:pt.y+1.23},{x:Math.sin(p.yaw),y:0,z:-Math.cos(p.yaw)})
 tick(1,true)
 assert.ok(car.damage?.glass)
 assert.equal(car.damage?.wounded,1)
 assert.ok(!car.damage?.killed)
 tick(8);tick(1,true)
 assert.equal(car.damage?.killed,1)
 tick(130)
 assert.equal(s.wallets.length,1)
 assert.ok(s.casualties.some(w=>w.response?.outcome==='dead'))
})

function injuredDriver(){
 setup()
 const v:TrafficPose={...boundsOf(at(7),5),id:402,model:5,color:0x1188cc,
  lights:0,siren:false,steering:0,indicate:0,brake:0,pitch:0,roll:0,wheel:0}
 i.others.push(v);i.sync(false)
 s.hitSeat(v,seatChart[5][0])
 return v
}
test('a second shot while awaiting assistance hits the original seat once, without a standing double',()=>{
 const car=injuredDriver()
 tick(141)
 assert.equal(car.damage?.empty,0)
 const w=s.casualties[0]
 assert.equal(w.response?.outcome,'critical')
 assert.ok(w.response.cabin&&!s.near.includes(w))
 assert.equal(s.medical.calls[0].patient,w)
 for(let n=0;n<5;n++){s.hitSeat(car,seatChart[5][0]);tick(1)}
 assert.equal(w.response?.outcome,'dead')
 assert.equal(s.medical.calls.length,0)
 assert.equal(s.wallets.length,1)
 assert.equal(s.casualties.length,1)
 assert.equal(car.damage?.empty,0)
})
test('the medic reaches the car before the window seat empties, uses one door and completes handover',()=>{
 const car=injuredDriver()
 let opening=false,medic=false,handed=false,boarded=false
 const body=new Parade(),contacts={put(){}} as unknown as GroundContacts
 let last:number[]|undefined
 for(let j=0;j<60*54;j++){
  tick(1)
  const d=car.damage!,a=s.medical.calls[0]
  if(a?.medic)medic=true
  if(!medic)assert.equal(d.empty,0)
  if((d.right??0)>.86)opening=true
  if(a?.phase==='extract'&&d.empty){
   assert.ok(opening&&medic)
   const w=a.patient,c=w.response!.cabin!
   assert.equal(w.passenger?.face,7)
   assert.equal(w.style,7)
   body.pose(w,0,w.style!,2,j/60,contacts,0)
   const h=[body.data[3],body.data[7],body.data[11]]
   assert.ok(h.every(Number.isFinite))
   if(!last){
    const pos=offset(car,car.yaw,-c.seat.z,c.seat.x)
    assert.ok(Math.hypot(h[0]-pos.x,h[2]-pos.z)<.078,'starts inside the car')
   }else assert.ok(Math.hypot(...h.map((v,k)=>v-last![k]))<.096,'patient jumped')
   last=h
   if(c.progress===1)assert.ok(Math.hypot(w.x-h[0],w.z-h[2])<.01)
   handed=true
  }
  assert.equal((d.empty&2),0,'the other seat stays occupied')
  if(a?.phase==='leaving'){
   assert.equal(d.right,0)
   assert.ok(a.patient.removed)
   boarded=true;break
  }
 }
 assert.ok(opening&&medic&&handed&&boarded)
 assert.equal(s.wallets.length,0)
})
