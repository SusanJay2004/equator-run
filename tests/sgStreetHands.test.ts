import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Island} from '../src/sg/island'
import {loadCity} from '../tools/sg/read'
import {Walker} from '../src/sg/parade'
import {boundsOf} from '../src/sg/access'
import {neutral} from '../src/motion'
import {offset} from '../src/math'

const i=new Island(loadCity()),p=i.p,home=p.pose(),s=i.street,h=s.hands
const marks:number[]=[]
const setup=()=>{
 p.mode='foot';p.place(home);s.clear();s.hosts=new Set()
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
