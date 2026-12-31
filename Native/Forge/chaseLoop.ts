// Hold the initial lane and occupied car fixed. From F onwards only ordinary
// keys and the 30 Hz input clock drive the car, dispatch and escape timer.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {dist,offset} from '../../src/math'
import {newRun} from '../../src/sg/book'
import {Commuter} from '../../src/sg/traffic'
import {Driver,Keys} from '../Sim/driver'
import {cityMap} from '../Sim/world'

const dir=join(process.env.EQUATOR_CONTENT||join(process.env.EQUATOR_WORK!,'..','Equator','Content'),'IsleData')
const atlas=cityMap(join(dir,'Survey'))
const roads=[
 {name:'Tanah Merah Coast Road',edge:128846,along:117,model:17,heat:2,side:1},
 {name:'West Coast Highway',edge:175233,along:417,model:9,heat:1,side:-1},
 {name:'Tuas F3 Avenue',edge:188743,along:1817,model:6,heat:4,side:-1},
 {name:'East Coast Parkway',edge:128642,along:117,model:14,heat:0,side:1},
 {name:'Tuas F2 Drive 2',edge:187005,along:117,model:5,heat:5,side:1},
]
const recall=['R','B']
for(const [order,{name,edge,along,model,heat,side}] of roads.entries()){
 const g=new Driver(atlas,dir,newRun()),i=g.i,p=i.p,patrol=g.career.patrol
 const tick=(held=0)=>{
  const frame=g.step({dt:1/30,held,dx:0,dy:0,aspect:16/9})
  for(const values of [frame.place,frame.rig,frame.lens])assert.ok(values.every(Number.isFinite))
 }
 try{
  const net=i.access.n
  assert.equal(net.street(edge)?.name,name,'Check the test lane against the current street map')
  assert.ok(net.length[edge]>along)
  const stop=net.position(edge,along,0)
  i.population=0;i.trafficScale=1
  i.sky.setTime('hold',10.42);i.sky.weather='clear'
  assert.ok(g.enter({point:stop,y:stop.y,yaw:stop.yaw,mode:'foot'}))
  const car=new Commuter(891+order,i.traffic.cars[0].route,model,0x1b85c1)
  Object.assign(car,{x:stop.x,y:stop.y,z:stop.z,yaw:stop.yaw,pitch:0,roll:0,speed:0})
  car.slide={x:0,z:0,spin:0,age:0,force:3.11}
  const at=offset(car,car.yaw,.24,side*(model===9?1.18:1.69))
  p.place({...at,y:i.pavement.at(at.x,at.z,stop.y,.38),yaw:car.yaw-side*1.462})
  i.stage?.(p);i.crowd.clear();i.street.clear()
  i.traffic.cars.length=0;i.trafficScale=0;i.traffic.cars.push(car);i.sync()
  tick()
  assert.ok(i.nearest()===car)
  g.key(String(1+order%4))
  if(heat){
   patrol.alert(heat,'shot')
   for(const key of recall){g.key(key);assert.equal(p.mode,'foot');assert.ok(i.nearest()===car)}
  }
  g.key('F')
  assert.ok(i.takeover)
  let voice=0
  for(let k=0;i.takeover&&k<350;k++){
   assert.equal(patrol.heat,heat)
   tick(Keys.Forward)
   voice+=g.sound.frame().filter(([cue,loop])=>!loop&&cue.startsWith('owner')).length
  }
  assert.equal(voice,1)
  assert.equal(p.mode,'car')
  assert.equal(i.currentPlate,car.id)
  const target=Math.min(5,heat+1),prior=g.save.profile.escapes,goal=patrol.goal
  assert.equal(patrol.heat,target)
  let frames=0,hidden=0,blocked=0,seen=0,police=0
  for(;frames<30*34&&patrol.heat;frames++){
   if(frames%60===0){
    for(const key of recall){
     const pt=p.pose()
     g.key(key)
     assert.equal(i.currentPlate,car.id)
     assert.equal(p.model,model)
     assert.ok(dist(pt,p)<.0001)
     blocked++
    }
   }
   // The taxi loses speed as soon as its boost runs out. Lift off Shift
   // between bursts. Use the normal J action later in this pursuit.
   const taxi=model===5
   if(frames===(taxi?316:54))g.key('J')
   const aged=patrol.hide
   tick(Keys.Forward|(taxi&&p.kmh>=194?0:Keys.Run))
   if(patrol.heat){
    assert.equal(patrol.heat,target)
    assert.ok(patrol.hide-aged<=1/30+.001)
    if(patrol.sight)seen++
    if(patrol.cars.length)police++
   }
   hidden=Math.max(hidden,patrol.hide)
  }
  assert.equal(patrol.heat,0,name)
  assert.ok(!g.career.custody&&seen>0&&police>=30)
  assert.equal(g.save.profile.escapes,prior+1)
  assert.ok(hidden>goal-.06)
  g.key('B')
  assert.equal(p.model,9)
  assert.ok(!patrol.heat&&i.currentPlate!==car.id)
  tick();g.key('R')
  assert.equal(p.model,g.save.profile.model)
  assert.equal(patrol.heat,0)
  console.log(JSON.stringify({name,model,heat,target,frames,police,blocked,seconds:+(frames/30).toFixed(2)}))
 }finally{g.dispose()}
}
