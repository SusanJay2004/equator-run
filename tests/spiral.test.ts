import {test} from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world'
import {Driver,neutral,landingPose,cars} from '../src/vehicles'
import {angle,orbit,onHelix,bend,helixPose,center,floorY,inTower,apron,openSide,inner,outer,localPose,levelOf,liftDoor,entrance,carGate,playerGate} from '../src/spiral'
import {dist,wrap,sin,cos,RNG,TAU} from '../src/math'

const w=new World(),dt=1/90
test('All chassis can complete three turns both ways in dry and wet conditions',()=>{
 for(const up of [true,false])for(let model=0;model<cars.length;model++)for(const wet of [0,1]){
  const v=new Driver(helixPose(0,up?0:3,up));v.model=model
  const k={...neutral(),gas:1}
  let progress=0
  // A human-powered bicycle climbs at about 5.4 m/s. Keep the original
  // motor vehicle limits and check the same three full turns on the bike.
  const deadline=v.bicycle?90*(up?80:45):4320
  for(let i=0;i<deadline&&v.x<297;i++){
   const a=angle(v),y=v.y
   v.update(w,bend(v,k),wet,dt)
   assert.equal(v.impact,0)
   assert.ok(Math.abs(y-v.y)<.041)
   assert.ok(inTower(v))
   progress+=wrap(angle(v)-a)
  }
  assert.ok(v.x>=297&&Math.abs(progress-(up?3:-3)*TAU)<.08,cars[model].name)
  assert.equal(v.y,floorY(up?3:0))
 }
})
test('Steering, boosting, braking and disabling assist instantly return the original input',()=>{
 const v=new Driver(helixPose(.811,1))
 const k={...neutral(),gas:1}
 assert.notEqual(bend(v,k),k)
 assert.equal(bend(v,k,false),k)
 for(const o of [{steer:-.1},{steer:.11},{brake:true},{boost:true},{gas:0},{gas:-.33}]){
  const input={...k,...o}
  assert.equal(bend(v,input),input)
 }
})
test('Main aisle catches both ramps from the street and roof without touching a rail',()=>{
 const k={...neutral(),gas:1}
 for(const up of [true,false])for(const wet of [0,1])for(const power of [0,3])for(let model=0;model<cars.length;model++){
  const p=new Driver(up?{...entrance,z:entrance.z+4.695}:carGate(3))
  p.model=model;p.power=power
  const arrived=()=>p.x>=304&&levelOf(p.y)===(up?3:0)
  const budget=p.bicycle?(up?94:55):47
  for(let j=0;j<90*budget&&!arrived();j++){
   p.update(w,bend(p,k),wet,dt)
   assert.equal(p.impact,0)
  }
  assert.ok(arrived(),cars[model].name+' / '+(up?'up':'down')+' / wet '+wet)
 }
 for(const i of [1,2]){
  const p=new Driver(carGate(i))
  assert.equal(bend(p,k),k)
 }
})

test('A motorcycle cannot pierce the second-floor east railing in one tick',()=>{
 const p=new Driver({x:369.5675003452433,z:580.3333302246425,y:floorY(1),yaw:1.628652042938681})
 p.model=9;p.vx=67;p.vz=1.9;p.speed=67
 for(let i=0;i<90;i++){
  p.update(w,{...neutral(),gas:1,steer:-.56,boost:true},.834,dt)
  assert.equal(p.y,floorY(1));assert.ok(inTower(p))
 }
})

test('Leaving a vehicle on a ramp or at a landing keeps the pedestrian on the same floor',()=>{
 for(let i=0;i<4;i++){
  for(const p of [liftDoor(i),playerGate(i),carGate(i)]){
   assert.equal(w.ground(p),floorY(i))
   assert.ok(!w.inside(p,.463,p.y))
  }
  if(i===3)continue
  for(let j=0;j<21;j++){
   const v=new Driver(helixPose(TAU*(j+.161)/21,i))
   const pos=landingPose(w,v,v.yaw)
   assert.ok(pos&&Math.abs(pos.y-v.y)<.392)
   v.mode='foot';v.move(pos)
   const y=v.y
   for(let k=0;k<120;k++)v.update(w,{...neutral(),jump:k===0},0,dt)
   assert.ok(Math.abs(v.y-y)<.037)
  }
 }
})
