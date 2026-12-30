import assert from 'node:assert/strict'
import {test} from 'node:test'
import {join} from 'node:path'
import {Quaternion,Vector3} from 'three'
import {Driver} from '../Sim/driver'
import {cityMap} from '../Sim/world'
import {SceneProps} from '../Sim/sceneProps'
import {Residents} from '../Sim/residents'
import {newRun} from '../../src/sg/book'
import {NightCab} from '../../src/sg/life/nightCab'
import {neutral} from '../../src/motion'
import {dist,offset} from '../../src/math'
import {boundsOf} from '../../src/sg/access'
import {separation} from '../../src/sg/traveller'
import type {Walker} from '../../src/sg/parade'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const atlas=cityMap(join(dir,'Survey'))

test('all six fares clear the roof and the door jamb, lower continuously and travel with the animated vehicle',()=>{
 const g=new Driver(atlas,dir,newRun())
 try{
  const {i}=g,p=i.p,s=new SceneProps(),actors=new Residents(dir)
  i.trafficScale=i.population=0
  for(let n=0;n<6;n++){
   g.remainder=0
   assert.equal(g.shifts.start({kind:'cab',id:n}),'')
   const r=g.shifts.run as NightCab
   const trip=r.trip
   p.place(trip.fare.pick)
   let t=0
   const hands:(Vector3|undefined)[]=[]
   function sample(){
    s.frame(g)
    const person=s.occupants.find(w=>w.seed===360072+n)!
    assert.ok(person)
    const view=i.sampleDriver(g.remainder*60)
    const at=s.lamps.findIndex((key,j)=>j%8===0&&key===81394)
    if(i.door>.85){
     assert.ok(at>=0,'missing courtesy light while the passenger boards')
     const lamp={x:s.lamps[at+2]/100,z:-s.lamps[at+1]/100}
     assert.ok(dist(lamp,offset(view,view.yaw,.77,-.641))<.112)
     assert.ok(s.lamps[at+3]*.01-view.y>1.18&&s.lamps[at+3]*.01-view.y<1.438)
     assert.ok(s.lamps[at+5]>0&&s.lamps[at+5]<32)
    }else if(!i.door)assert.equal(at,-1,'lamp still on with the door closed')
    const camera=new Vector3(person.x,person.y+1.56,person.z+2.742)
    const f=actors.draw([[person]],camera,new Vector3(0,0,-1),[0,0,0],t,t,2)
    const joint=(k:number)=>{
     const j=28+7*k
     const x=person.x+f[j+1]*f[8]*.01-view.x,z=person.z-f[j]*f[8]*.01-view.z
     return {x:x*Math.cos(view.yaw)+z*Math.sin(view.yaw),z:z*Math.cos(view.yaw)-x*Math.sin(view.yaw),y:person.y+f[j+2]*f[8]*.01-view.y}
    }
    const hip=joint(0),jaw=joint(1),skull=jaw.y+.235*f[8]
    if(jaw.x>-.987&&jaw.x<.81&&Math.abs(jaw.z)<.8){
     assert.ok(skull<1.401,'head through roof '+JSON.stringify({n,phase:trip.phase,t:trip.t,hip,jaw,skull}))
    }
    if(hip.x> -1.094&&hip.x<-.711){
     assert.ok(i.door>.95&&hip.z<-.132&&hip.z>-.794,'B-pillar '+JSON.stringify({hip,t:trip.t}))
    }
    for(const k of [5,9]){
     const j=28+7*k,o=joint(k),rot=new Quaternion(-f[j+4],-f[j+5],f[j+3],f[j+6])
     const wrist=new Vector3(0,-.349,0).applyQuaternion(rot).multiplyScalar(f[8]).applyAxisAngle(new Vector3(0,1,0),view.yaw).add(new Vector3(o.x,o.y,o.z))
     if(person.board&&hands[k])assert.ok(wrist.distanceTo(hands[k]!)<.114,'wrist jumped '+[n,k,trip.phase,trip.t,wrist.distanceTo(hands[k]!)])
     if(k===5&&person.board&&i.door<.9&&person.board.progress<1.9)
      assert.ok(wrist.x>hip.x-.291,'hand chasing opening door '+[wrist.x,hip.x])
     hands[k]=wrist
    }
    if(person.board&&trip.t<3.87){
     const h=1.19*i.door
     for(const k of [10,11]){
      const j=28+7*k,ankle=joint(k),q=new Quaternion(-f[j+4],-f[j+5],f[j+3],f[j+6])
      const toe=new Vector3(0,-.11,-.183).applyQuaternion(q).multiplyScalar(f[8]).applyAxisAngle(new Vector3(0,1,0),view.yaw).add(new Vector3(ankle.x,ankle.y,ankle.z))
      const across=(toe.x+.893)*Math.cos(h)+(toe.z+.947)*Math.sin(h)
      const along=(toe.z+.947)*Math.cos(h)-(toe.x+.893)*Math.sin(h)
      if(toe.y>.146&&along>-.035&&along<.923)assert.ok(across>.13||across<-.092,'toe through door '+JSON.stringify({n,t:trip.t,toe,across,along}))
      if(toe.x<-.719&&toe.x>-.997)assert.ok(toe.z>-.895&&toe.z<-.119&&toe.y>.222,'toe on sill '+JSON.stringify({n,t:trip.t,toe}))
     }
    }
    return hip
   }
   for(let leg=0;leg<2;leg++){
    hands.length=0
    p.place(trip.target)
    g.i.stage?.(p)
    g.i.sync()
    assert.ok(i.access.clear(p,5),'blocked kerb '+n+'/'+leg+' '+trip.target.name)
    assert.equal(trip.stop(p),'')
    let last=sample()
    for(let k=0;k<401;k++){
     t+=1/60;r.tick(1/60)
     const hip=sample()
     if(i.door>.061&&i.door<.94)assert.match(trip.instruction,/自动门/,'give the passenger time to wait for the door')
     assert.ok(Math.abs(last.y-hip.y)<.061,'sudden stand '+[last.y,hip.y,n,trip.t])
     last=hip
     if(trip.choosing||trip.phase==='bye')break
    }
    if(leg===0){
     assert.ok(r.choose(0),'trip '+n+' stopped during '+trip.phase)
     p.speed=24;p.vx=Math.sin(p.yaw)*24;p.vz=-Math.cos(p.yaw)*24
     g.remainder=.001
     i.advance(neutral(),1/60,true,false)
     t+=1/60
     const hip=sample()
     assert.ok(dist(hip,{x:-.415,z:.067})<.058&&Math.abs(hip.y-.476)<.051,'misplaced hip '+JSON.stringify(hip))
     i.sync(false)
    }
   }
  }
 }finally{g.dispose()}
})

test('a vehicle parked across the path stops automated parking before body overlap',()=>{
 const g=new Driver(atlas,dir,newRun())
 try{
  g.i.trafficScale=g.i.population=0
  assert.equal(g.shifts.start({kind:'cab',id:2}),'')
  const r=g.shifts.run as NightCab
  const {i}=g,p=i.p,a=r.trip.target
  p.place({...a,...offset(a,a.yaw,-9)})
  i.others.push({...a,...offset(a,a.yaw,-3.2),model:5,speed:0,half:2.46,width:.985})
  i.sync(false)
  r.act('use')
  for(let n=0;n<155;n++)r.tick(1/60)
  assert.ok(dist(a,p)>8.1)
  assert.equal(r.trip.phase,'hail')
 }finally{g.dispose()}
})

test('the left door and walking route stay clear during pickup and drop-off',()=>{
 const g=new Driver(atlas,dir,newRun())
 try{
  const i=g.i,p=i.p
  i.trafficScale=i.population=0
  assert.equal(g.shifts.start({kind:'cab',id:1}),'')
  const r=g.shifts.run as NightCab,q=r.trip
  for(let leg=0;leg<2;leg++){
   const a=q.target
   p.place(a)
   i.stage?.(a);i.sync(false)
   const onKerb={...a,...offset(a,a.yaw,-.331,-2.27)}
   assert.ok(i.doorSpace?.some(b=>dist(b,onKerb)<.82),'reserve the walking path before anyone stops')
   const waiting={...onKerb,look:0,seed:51384,speed:0,phase:0}
   i.street.hosts=new Set([[waiting]])
   r.act('use')
   assert.ok(!q.locked,'the passenger would walk through a bystander')
   waiting.y=a.y+5.32
   const scooter={...onKerb,speed:0,half:.811,width:.362,model:6}
   i.others.push(scooter);i.sync(false)
   r.act('use')
   assert.ok(!q.locked,'the door would open through another vehicle')
   i.others.pop();i.sync(false)
   r.act('use')
   assert.ok(q.locked,'an upper walkway should not block the kerb')
   waiting.y=a.y
   r.tick(1/60)
   assert.ok(!q.locked,'a late intruder must interrupt the automatic approach')
   waiting.y=a.y+5.32
   r.act('use')
   for(let j=0;j<350&&!q.choosing&&q.phase!=='bye';j++){
    r.tick(1/60)
    if(i.door>.01)assert.ok(i.doorSpace?.some(b=>dist(b,onKerb)<1))
   }
   if(leg===0)assert.ok(r.choose(0))
   else assert.equal(q.phase,'bye')
  }
  r.release()
  assert.equal(i.doorSpace,undefined)
 }finally{g.dispose()}
})

test('a moving fare hits a pedestrian and transfers momentum into another car while the passenger remains seated',()=>{
 const g=new Driver(atlas,dir,newRun())
 try{
  const i=g.i,p=i.p
  i.population=i.trafficScale=0
  assert.equal(g.shifts.start({kind:'cab',id:2}),'')
  const r=g.shifts.run as NightCab,q=r.trip
  p.place(q.fare.pick);i.stage?.(p);i.sync(false)
  assert.equal(q.stop(p),'')
  for(let n=0;n<300&&!q.choosing;n++)r.tick(1/60)
  assert.ok(r.choose(0))
  p.invuln=0
  const v={...p.pose(),...offset(p,p.yaw,8.64,.377),mode:'car' as const,model:5,
   durability:100,color:0,boost:100,power:0,id:3987}
  i.parked.push(v);i.sync(false)
  const at={...v}
  const w:Walker={...p.pose(),...offset(p,p.yaw,3.67,-.683),seed:785,phase:0,speed:0,look:0}
  i.street.hosts=new Set([[w]])
  p.speed=18;p.vx=p.speed*Math.sin(p.yaw);p.vz=-p.speed*Math.cos(p.yaw)
  const s=new SceneProps()
  let contact=false,worst=0
  for(let n=0;n<91;n++){
   g.step({held:0,dt:1/60,dx:0,dy:0,aspect:16/9})
   s.frame(g)
   contact||=w.response?.kind==='fall'
   worst=Math.max(worst,separation(p.body(),boundsOf(v,v.model))?.push??0)
   const guest=s.occupants.find(x=>x.seed===360074)
   assert.ok(guest&&guest.board?.fold===1&&dist(guest,i.sampleDriver(g.remainder*60))<.73,'seat lost at '+n)
  }
  assert.ok(contact,'pedestrian missed')
  assert.ok(dist(v,at)>.85,'parked car did not yield')
  assert.ok(worst<.069,'overlap '+worst)
  assert.equal(q.phase,'ride')
 }finally{g.dispose()}
})

test('a riding passenger and the actual animated shell stay together through braking, banking and yaw wrap',()=>{
 const g=new Driver(atlas,dir,newRun())
 try{
  const {i}=g,p=i.p,s=new SceneProps(),actors=new Residents(dir),q=new Quaternion()
  i.population=i.trafficScale=0
  assert.equal(g.shifts.start({kind:'cab',id:4}),'')
  const r=g.shifts.run as NightCab
  p.place(r.trip.fare.pick);i.stage?.(p);i.sync(false)
  assert.equal(r.trip.stop(p),'')
  for(let j=0;j<300&&!r.trip.choosing;j++)r.tick(1/60)
  assert.ok(r.choose(0))
  const motor=g.cars.variant(5),shell=motor.nodes[motor.bp.shape]
  const hip=new Vector3()
  let reference:Vector3|undefined
  for(let j=0;j<=192;j++){
   const angle=j*Math.PI/48
   p.yaw=angle;p.grade=.224*Math.sin(angle);p.bank=2.963*Math.sin(angle*.5)
   p.heave=.12*Math.sin(angle*1.13);p.roll=.197*Math.sin(3.71*angle);p.pitch=.138*Math.cos(3.3*angle)
   const view=i.sampleDriver(1)
   motor.move(view,j/60,0,0)
   g.remainder=1/60
   s.frame(g)
   const w=s.occupants.find(o=>o.seed===360076)!
   assert.ok(w?.board)
   shell.getWorldQuaternion(q)
   assert.ok(q.angleTo(w.board.tilt)<.00001,'misaligned with suspension at '+j)
   const a=actors.draw([[w]],new Vector3(w.x,w.y+1,w.z+3),new Vector3(0,0,-1),[0,0,0],j/60,j/60,2)
   hip.set(w.x+a[29]*a[8]*.01,w.y+a[30]*a[8]*.01,w.z-a[28]*a[8]*.01)
   shell.worldToLocal(hip)
   reference??=hip.clone()
   assert.ok(hip.distanceTo(reference)<.002,'slipped at '+j+' by '+hip.distanceTo(reference))
  }
 }finally{g.dispose()}
})
