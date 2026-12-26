import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {Performer} from '../src/sg/performer'
import {unpackFaces} from '../src/sg/facialMesh'
import type {Fabric} from '../src/sg/fabric'
import type {Lettering} from '../src/sg/wordmarks'
import {loadCity} from '../tools/sg/read'
import {Footing} from '../src/sg/footing'
import {AccessPoint} from '../src/sg/access'
import {Network} from '../src/sg/network'
import {Traveller} from '../src/sg/traveller'
import {Roadbed} from '../src/sg/roadbed'
import {Pavement} from '../src/sg/pavement'
import {neutral} from '../src/motion'
import {wrap,TAU} from '../src/math'
import {Footfalls} from '../src/sg/foley'
import {footing,stepRate,Planted,JumpTrack} from '../src/sg/stride'

const city=loadCity(),road=new Roadbed(city)
const ground=new Footing(road,new Pavement())
const doors=new AccessPoint(new Network(road),ground)
const start=doors.lane({x:-411,z:888})!
function make(){
 const p=new Traveller(doors,start)
 p.mode='foot';p.place(start)
 return p
}
function advance(ticks:number,gas=1,steer=0,boost=false,view=start.yaw,p=make(),dt=1/90){
 for(let j=0;j<ticks;j++)p.travel({...neutral(),gas,steer,view,boost,cameraFoot:true},0,dt)
 return p
}
test('free walk / looking and moving backwards, sideways or diagonally never turns the back away from the camera',()=>{
 for(const [gas,steer] of [[0,0],[0,-1],[-1,0],[1,1],[-1,-1],[1,0]]){
  const yaw=-2.723,p=advance(36,gas,steer,false,yaw)
  assert.ok(Math.abs(wrap(p.yaw-yaw))<.015,'facing with input '+gas+'/'+steer+' was '+p.yaw)
  const f=Math.sin(yaw)*p.vx-Math.cos(yaw)*p.vz,x=Math.cos(yaw)*p.vx+Math.sin(yaw)*p.vz
  assert.ok(Math.abs(f*steer-x*gas)<.055&&f*gas+x*steer>=0,'camera-relative axes')
  if(gas||steer)assert.ok(p.speed>3.8&&p.speed<5.91)
  else assert.equal(p.speed,0)
 }
})
test('free walk / one-second speeds are independent of display rate and diagonal input is bounded',()=>{
 for(const rate of [30,60,90,144]){
  const p=advance(rate,1,0,true,start.yaw,make(),1/rate)
  assert.ok(p.speed>=9&&p.speed<10.4,'sprint '+p.speed)
  assert.ok(p.odometer>=8.53&&p.odometer<9.53)
  const q=advance(rate,1,0,false,start.yaw,make(),1/rate)
  assert.ok(q.speed>=5.4&&q.speed<5.9,'jog '+q.speed)
  const diag=advance(rate/2,1,1,true,start.yaw,make(),1/rate)
  assert.ok(diag.speed<=p.speed+.001&&diag.speed>7.)
  const slow=advance(rate,0.3,0,false,start.yaw,make(),1/rate)
  assert.ok(slow.speed<1.85&&slow.speed>1.5,'analog walking')
 }
})
test('free walk / footfalls travel opposite to the input during support and sprint cadence stays human',()=>{
 for(const [lateral,forward] of [[1,0],[-1,0],[0,-1],[0,1],[.6,.8]]){
  const speed=9.46
  const rate=speed*stepRate(speed)
  assert.ok(rate/Math.PI>3.9&&rate/Math.PI<4.77,'sprint cadence '+rate/Math.PI)
  const phase=.086*TAU,dt=1/90
  const a=footing(phase,speed,1,0,lateral,forward),b=footing(phase+dt*rate,speed,1,0,lateral,forward)
  assert.ok(Math.abs(b.x-a.x+lateral*speed*dt)<.001,'side support')
  assert.ok(Math.abs(b.ankle-a.ankle-forward*speed*dt)<.001,'longitudinal support')
 }
})

test('A rapid change of keys blends the body independently of the camera',()=>{
 const sequence=[[0,1],[0,-1],[-1,-1],[1,1],[0,-1],[-1,0],[0,1],[0,-1],[0,0],[0,1]]
 const p=make(),log=new Planted()
 let worst=0,last=0
 for(let j=0;j<sequence.length*34;j++){
  const [gas,steer]=sequence[Math.floor(j/34)]
  advance(1,gas,steer,true,start.yaw,p,1/60)
  const feet=log.sample(p,0,j/60,true)
  assert.ok(Math.abs(wrap(p.yaw-start.yaw))<.001)
  const a=(feet[0].open+feet[1].open)*.5
  if(j&&p.stride>1)worst=Math.max(worst,Math.abs(a-last))
  last=a
 }
 assert.ok(worst<.409,'largest ankle turn per frame '+worst)
})

test('Boot clearance and hip travel survive repeated emergency stops with and without camera motion',()=>{
 const fabric={standard:new T.MeshBasicMaterial(),d:{u:{}}} as unknown as Fabric
 const words={map:new Map()} as unknown as Lettering
 const m=new Performer(0,fabric,words,unpackFaces(readFileSync('assets/sg/portraits.mesh')))
 const point=(i:number)=>new T.Vector3().setFromMatrixPosition(m.flex[i].matrixWorld)
 const sequence=[[0,1],[0,-1],[-1,-1],[1,1],[0,-1],[-1,0],[0,1],[0,-1],[0,0],[0,1]]
 for(const hz of [30,60,120]){
  const dt=1/hz
  for(const mode of [0,1,2]){
   const p=make(),log=new Planted()
   let t=0,gap=1,delta=0,previous=0
   for(const [gas,x] of mode===2?[...sequence].reverse():sequence){
    for(let j=0;j<.53*hz;j++){
     const yaw=start.yaw+(mode===2?.8*Math.sin(t*6.3):0)
     advance(1,gas,mode===1?-x:x,true,yaw,p,dt)
     const feet=log.sample(p,m.id,t,true)
     m.pose({clock:t,phase:p.step,speed:p.stride,street:true,axisX:p.axisX,axisF:p.axisF,feet,lean:p.lean})
     m.group.updateMatrixWorld(true)
     gap=Math.min(gap,point(15).distanceTo(point(18)))
     const y=point(0).y
     if(t)delta=Math.max(delta,Math.abs(y-previous))
     previous=y;t+=dt
    }
   }
   assert.ok(gap>.113&&delta<.059,JSON.stringify({hz,mode,gap,delta}))
  }
 }
 m.dispose()
})

test('landing after a jump starts the matching support phase without a second step sound',()=>{
 for(const hz of [30,60,120])for(const speed of [0,1,2])for(const phase of [-4.8,0,.782,2.997,5.14]){
  const p=make(),audio=new Footfalls(),track=new JumpTrack()
  const k={...neutral(),gas:speed?1:0,boost:speed===2,view:p.yaw,cameraFoot:true}
  for(let j=0;j<hz;j++)p.travel(k,0,1/hz)
  p.step=phase
  let lead=0,compression=0,touch=0,loaded=false
  for(let j=0;j<1.31*hz;j++){
   p.travel({...k,jump:j===0},0,1/hz)
   const frame=track.sample(p,j/hz)
   const foot=audio.next(p.step,!p.air&&p.speed>.24)
   if(j===0){
    assert.ok(p.air&&frame)
    lead=frame.lead
   }
   if(p.air){assert.equal(frame?.lead,lead);continue}
   compression=Math.max(compression,frame?.compression??0)
   if(!loaded){
    loaded=true
    const expected=footing(p.step,p.stride,lead,0)
    if(speed)assert.ok(expected.cycle<.04,'wrong support leg '+[lead,hz,speed,phase,expected.cycle])
    assert.equal(foot,0,'duplicate footstep')
    assert.ok(p.touchSpeed>5.6&&p.touchSpeed<8.2,'impact speed '+p.touchSpeed)
   }
   if(p.touchSpeed>0)touch++
  }
  assert.equal(touch,1,'one contact on the simulation clock')
  assert.ok(compression>.73&&compression<=1)
 }
})
