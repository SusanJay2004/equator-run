import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dist} from '../src/math'
import {neutral} from '../src/vehicles'
import {Waterbike} from '../src/waterbike'
import {WakeRace,wakeRecords} from '../src/wakeline'
import {echoBase,readLine,tideInvite,followLine,rideLine,type WakeLine} from '../src/raceTrace'
import {wakeGoal,wakeTelemetry} from '../src/wakeHUD'

const dt=1/90
const a=new WakeRace(0),k={...neutral(),gas:1,boost:true}
let setback=0,old={x:0,z:0},back={x:0,z:0}
for(let i=0;i<198/dt&&!a.finished;i++){
 const b=a.bike
 if(!setback&&a.time>6.2&&!b.ramp&&!b.airborne){
  old={x:b.x,z:b.z}
  assert.ok(a.recover())
  setback=a.now
  back={x:b.x,z:b.z}
 }
 k.fire=b.airborne&&b.air<.44
 k.steer=k.fire?1:0
 a.update(k,dt,.45)
}
const book=wakeRecords()
a.settle(book[0],'小杰 <>★ 海 &')
const code=book[0].trace
const line=readLine(code) as WakeLine
test('A racing invitation retains the rider, split times and movements across a penalty',()=>{
 assert.ok(a.finished&&a.reel&&line)
 assert.equal(line.track,0)
 assert.equal(line.name,'小杰 海')
 assert.equal(line.seconds,book[0].time)
 assert.equal(line.splits.length,a.total)
 assert.equal(line.falls.length,1)
 assert.ok(line.tricks.length>3)
 assert.ok(line.tricks.every(x=>x.type==='右旋'))
 assert.ok(setback>0&&dist(old,back)>8)
 assert.ok(dist(old,followLine(line,setback-.73))<4)
 assert.ok(dist(back,followLine(line,setback+.071))<4)
 assert.ok(line.samples.length<=269)
 assert.ok(echoBase.length+line.code.length<1920)
 assert.deepEqual(line,tideInvite(new URL(echoBase+code).hash))
 assert.deepEqual(wakeRecords(JSON.parse(JSON.stringify(book))),book)
 const b=new Waterbike()
 for(let t=0;t<line.seconds+1;t+=.063){
  rideLine(line,b,t)
  for(const f of [b.x,b.y,b.z,b.yaw,b.pitch,b.roll,b.nozzle,b.extension,b.trickRoll])assert.ok(Number.isFinite(f))
  assert.ok(b.speed>=0&&b.speed<=40)
 }
 rideLine(line,b,line.tricks[0].at+.44)
 assert.ok(Math.abs(b.trickRoll)>2.5)
})
test('Unknown editions, HTML, invalid names, missing marks and impossible jumps are ignored',()=>{
 assert.ok(line)
 const alter=(f:(b:Buffer)=>void)=>{
  const raw=Buffer.from(code,'base64url')
  f(raw);return raw.toString('base64url')
 }
 for(const input of ['',null,undefined,{},'X'.repeat(1900),0,code.slice(0,-11),code+'!',
  alter(v=>v[0]++),alter(v=>v[1]=3),alter(v=>v[1]=9),alter(v=>v[2]=39),alter(v=>v[5]=0),
  alter(v=>v[7]=1),alter(v=>v.fill(60,6,6+v[5])),alter(v=>v.fill(0,6+v[5],12+v[5])),
  alter(v=>v.fill(0,v.length-40,v.length-36)),alter(v=>v.fill(0,v.length-4))]){
  assert.equal(readLine(input),undefined)
 }
 assert.equal(tideInvite('#run='+code),undefined)
 assert.equal(wakeRecords([{...book[0],time:book[0].time+1}])[0].trace,'')
 assert.equal(wakeRecords([{solo:book[0].time,manualTrace:code}])[0].manualTrace,'')
 assert.equal(wakeRecords([{},book[0]])[1].trace,'')
})
test('Ghost timing appears at each actual crossing and never impacts physics, money or podium positions',()=>{
 assert.ok(line)
 const other=new WakeRace(0),control=new WakeRace(0)
 other.chase=line
 const held={...neutral(),gas:1,boost:true}
 assert.ok(wakeGoal(other,false).desc.includes(line.name))
 assert.equal(other.difference,undefined)
 let crossings=0
 for(let i=0;i<166/dt&&!other.finished;i++){
  const e=other.update(held,dt)
  assert.equal(control.update(held,dt),e)
  assert.equal(control.bike.x,other.bike.x)
  assert.equal(control.bike.z,other.bike.z)
  assert.equal(control.rider.gate,other.rider.gate)
  if(other.rider.gate!==crossings){
   crossings++
   assert.match(wakeTelemetry(other),/领先|落后|齐平/)
   assert.equal(other.difference,other.split-(other.finished?line.seconds:line.splits[crossings-1]))
  }
 }
 assert.ok(other.finished&&other.difference!<0)
 assert.equal(crossings,line.splits.length)
 assert.equal(other.rank,control.rank)
 assert.equal(other.now,control.now)
 assert.equal(other.settle(wakeRecords()[0]),control.settle(wakeRecords()[0]))
})
