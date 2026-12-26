import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../src/geometry'
import * as T from 'three'
import {L} from '../src/sg/optics'
import {Chunk} from '../src/sg/stream'
import {Fabric} from '../src/sg/fabric'
import {offset} from '../src/math'
import {neutral} from '../src/motion'
import {loadCity} from '../tools/sg/read'
import {Footing} from '../src/sg/footing'
import {AccessPoint} from '../src/sg/access'
import {Network} from '../src/sg/network'
import {Traveller} from '../src/sg/traveller'
import {Roadbed} from '../src/sg/roadbed'
import {Pavement} from '../src/sg/pavement'

const road=new Roadbed(loadCity()),network=new Network(road)
function scene(){
 const mesh=new Pavement(),access=new AccessPoint(network,new Footing(road,mesh))
 const start=access.lane({x:-411,z:888})!,p=new Traveller(access,start)
 const forward=()=>(p.x-start.x)*Math.sin(start.yaw)-(p.z-start.z)*Math.cos(start.yaw)
 const add=(d:number,side:number,w:number,h:number,depth:number,isRoad=false)=>{
  const b=new Batch(),u=offset(start,start.yaw,d,side)
  b.box(u.x,start.y+h*.5,u.z,w,h,depth,0xaaaaaa,isRoad?5:10,start.yaw)
  mesh.register(b.geometry(true),isRoad)
  mesh.update(start)
 }
 const launch=(model:number,speed:number)=>{
  p.model=model;p.place(start);p.invuln=0;p.durability=100
  p.speed=speed;p.vx=speed*Math.sin(p.yaw);p.vz=-speed*Math.cos(p.yaw)
 }
 return {p,forward,add,launch,start,mesh,access}
}

test('a parked vehicle fits at the doors and at both bumper corners',()=>{
 const {access,start,add}=scene()
 assert.equal(access.clear(start,0),true)
 add(2.233,.81,.102,1.43,.084)
 assert.equal(access.clear(start,0),false)
 assert.equal(access.clear(start,9),true)
})

test('glass panels stop a vehicle but neighbouring gaps and unloaded panes stay clear',()=>{
 const {mesh,start,forward,p,launch}=scene()
 const render={scene:new T.Scene(),pavement:mesh,u:{}} as any
 const chunk=new Chunk(render),material=new Fabric(render),pane=new Batch()
 const u=offset(start,start.yaw,3.35)
 pane.panel(u.x,start.y+1.25,u.z,4.68,2.5,start.yaw,0x8ec1cb,16)
 chunk.static(pane,material.laminate,L.glass)
 mesh.update(start)
 launch(0,14)
 for(let j=0;j<24;j++)p.travel(neutral(),0,1/60)
 assert.ok(forward()<1.12,'went through pane')
 const beside=offset(u,start.yaw,0,3.05)
 assert.equal(mesh.bump(beside.x,start.y,beside.z,.23).push,0)
 chunk.dispose();material.dispose();launch(0,14)
 for(let j=0;j<24;j++)p.travel(neutral(),0,1/60)
 assert.ok(forward()>4)
})

test('bumper corners hit slim posts before the front wheel passes',()=>{
 for(const side of [-1,1])for(const hz of [30,60,120]){
  const {p,forward,add,launch}=scene()
  const d=4.65
  add(d,side*.779,.071,1.15,.071)
  launch(0,19)
  for(let step=0;step<hz/2&&!p.impact;step++)p.travel(neutral(),0,1/hz)
  assert.ok(p.impact>4)
  assert.ok(forward()+p.body().half<d+.072,'penetration '+(forward()+p.body().half-d)+' m')
 }
})

test('a tall solid on a road mesh is a wall, including at high speed',()=>{
 for(const hz of [30,60,120])for(const model of [0,1,9]){
  const {p,forward,add,launch}=scene()
  add(4.15,0,5,1.12,.032,true)
  launch(model,63)
  for(let k=0;k<hz/3&&!p.impact;k++)p.travel(neutral(),0,1/hz)
  assert.ok(p.durability<100,'wall did not block model '+model)
  assert.ok(forward()+p.body().half<4.16)
 }
})

test('a raised bollard still blocks a car, a clear 1 m passage only fits the bike',()=>{
 for(const model of [0,9]){
  const {p,forward,add,launch}=scene()
  for(const side of [-1,1])add(3.93,side*.586,.172,.56,.142)
  launch(model,11)
  for(let k=0;k<54;k++)p.travel(neutral(),0,1/60)
  if(!model)assert.ok(forward()<1.65&&p.durability<100)
  else assert.ok(forward()>7&&p.durability===100)
 }
})
