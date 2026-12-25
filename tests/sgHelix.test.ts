import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dist,wrap} from '../src/math'
import {neutral,modelsForSale} from '../src/motion'
import {courseStart,DriveLab,readBook,coach} from '../src/driveLab'
import {PerspectiveCamera} from 'three'
import {Follow} from '../src/sg/follow'
import {bend,entrance,floorY,onHelix,helixPose,lift,liftDoor} from '../src/spiral'
import {closest,lessons} from '../src/training'
import {Island} from '../src/sg/island'
import {atQuay,parkedView,deckVisit,deckSolid,localPark,inPark} from '../src/sg/baySpace'
import {loadCity} from '../tools/sg/read'

const i=new Island(loadCity()),p=i.p,dt=1/90
test('Marina Coastal Drive / the seawall, ramps and three independent landings occupy the same map coordinates before streaming',()=>{
 for(let level=0;level<3;level++)for(let j=0;j<72;j++){
  const slot=helixPose(j*Math.PI/36,level)
  const pos=atQuay(slot)
  assert.ok(dist(slot,localPark(pos))<1e-8&&Math.abs(wrap(slot.yaw-localPark(pos).yaw))<1e-8)
  assert.ok(!i.pavement.wet(pos.x,pos.z,pos.y))
  assert.ok(Math.abs(i.pavement.at(pos.x,pos.z,pos.y)-pos.y)<.001)
  assert.ok(!deckSolid(pos.x,pos.y,pos.z)&&deckVisit(pos))
 }
 for(const model of modelsForSale){
  p.mode='car';p.model=model;p.place(atQuay(entrance))
  for(let k=0;k<90*33&&p.y<floorY(3)-.21;k++){
   const q=bend(parkedView(p),{...neutral(),gas:1})
   p.travel(q,.29,dt)
  }
  const q=parkedView(p)
  assert.ok(onHelix(q)&&p.y>=floorY(3)-.21&&!p.drowned,JSON.stringify([model,q.pose(),p.speed]))
 }
})

test('Marina Coastal Drive / all four lift exits keep the follow camera in front of the shaft and door trim',()=>{
 const cam=new PerspectiveCamera(),look=new Follow()
 for(const level of [0,1,2,3])for(const aspect of [390/844,16/9]){
  p.mode='foot'
  p.place(atQuay(liftDoor(level)))
  cam.aspect=aspect
  for(const mode of [0,1,3])for(const turn of [0,.247,-.247,.51,-.51]){
   look.set(p.yaw+turn,mode)
   look.frame(cam,p,1/60)
   const eye=inPark(cam.position.x,cam.position.z)
   assert.ok(eye.x>lift.x+7.67*.5+.32+.07,JSON.stringify({level,aspect,turn,mode,eye}))
   assert.ok(!look.hide,'A passenger should still be visible at the lift landing')
  }
  look.set(p.yaw+Math.PI,0)
  look.frame(cam,p,1/60)
  assert.ok(inPark(cam.position.x,cam.position.z).x>liftDoor(level).x+3,'Free view must extend away from the doors')
 }
})

function simulation(id:number,model:number,assist:boolean,wet:number){
 const a=new DriveLab(id,readBook(),assist)
 i.applyCar(model);p.mode='car';p.place(atQuay(courseStart(id)))
 let gas=a.direction
 const dry=neutral()
 for(let j=0;j<dt**(-1)*52&&a.enabled;j++){
  const b=parkedView(p)
  if(!a.race&&a.path-closest(id-2,b).s<(p.bus?.93:.518))gas=0
  const raw=a.race?{...dry,gas:1}:{...dry,gas,brake:!gas,steer:assist?0:coach(b,id-2)}
  const input=a.controls(b,a.race&&!assist?bend(b,raw):raw)
  if(a.time>=0)p.travel(input,wet,dt)
  a.tick(parkedView(p),dt)
 }
 const info=[id,model,assist,wet,a.time,a.passed,a.bumped,localPark(p),p.speed,a.stamp]
 assert.ok(a.pay>0&&a.bumped===0&&p.durability===100&&!p.drowned,JSON.stringify(info))
 return a
}
test('Marina Coastal Drive / 24 gates uphill and downhill, eight models, both score tables',()=>{
 for(const assist of [true,false])for(const id of [0,1])for(const model of modelsForSale){
  const a=simulation(id,model,assist,.137)
  assert.equal(a.passed,24)
  assert.ok(a.bestMS>0)
 }
})
test('Marina Coastal Drive / all eight parking bays on the third deck, dry and wet',()=>{
 for(const assist of [true,false])for(const wet of [0,1])for(const [j,q] of lessons.entries()){
  const a=simulation(j+2,q.car,assist,wet)
  assert.ok(a.score>84)
 }
})

test('Marina Coastal Drive / return a loan car without losing paint, damage or the deck on which it was parked',()=>{
 for(const level of [0,1,2,3]){
  const p=i.p
  i.applyCar(4);p.mode='car';p.place(atQuay(helixPose(0,level)))
  p.durability=57;p.dents[0]=.16
  const q=p.pose(),restore=i.borrow()
  i.applyCar(8);p.place(atQuay(entrance))
  restore()
  assert.equal(p.model,4);assert.deepEqual(p.pose(),q)
  assert.equal(p.durability,57);assert.equal(p.dents[0],.16)
  assert.equal(i.recall(0).effect,'snap')
  assert.ok(Math.abs(p.y-floorY(level))<.03)
 }
})
