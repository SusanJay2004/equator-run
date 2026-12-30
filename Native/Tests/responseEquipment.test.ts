import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handheld} from '../Forge/handheld'
import {Vector3} from 'three'
import {Motion} from '../Sim/actor'
import {B} from '../../src/sg/cut'
import {seatChart} from '../../src/sg/trafficSeats'

test('long gun, rotary drive and rotating group use distinct native geometry',()=>{
 const props=handheld()
 for(const name of ['Kestrel','Hurricane','Spindle']){
  const part=props.find(p=>p.name===name)
  assert.ok(part,name)
  const {coords,indices}=part.mesh
  assert.ok(coords.every(Number.isFinite)&&indices.length>1200)
  const far=coords.filter((v,j)=>j%5===1||j%5===2)
  assert.ok(Math.max(...far)-Math.min(...far)>.32)
 }
})
test('the second hand is out on the foregrip in all four protagonist rigs',()=>{
 for(let id=0;id<4;id++)for(const weapon of ['ak','rotary'] as const){
  const m=new Motion(id)
  m.stand()
  m.sample({street:true,phase:0,speed:0,clock:1,gesture:{weapon,draw:1,focus:1,guard:0,hand:1,recoil:0,strike:0,yaw:0,tilt:0}})
  m.actor.group.updateMatrixWorld(true)
  const position=(k:number)=>new Vector3(-k*.026,-.089,-.005).applyMatrix4(m.actor.flex[k>0?B.wristR:B.wristL].matrixWorld)
  const forward=position(1).z-position(-1).z
  assert.ok(forward>.134&&forward<.39,id+' '+weapon+' '+forward)
 }
})
test('upper deck occupants have distinct seats from the driver and lower deck',()=>{
 const list=seatChart[8]
 assert.ok(list.length>13&&list.length<=32)
 assert.deepEqual(list.map(s=>s.index),list.map((_,j)=>j))
 assert.ok(list.filter(s=>s.y>3).length>7)
 assert.ok(list.filter(s=>s.y<1).length>3)
})

test('close-up surfaces carry local grain coordinates and keep the sight picture clear',()=>{
 const mats=[205,206,207]
 for(const {name,mesh} of handheld().slice(0,3)){
  const {indices,coords,tags}=mesh
  const sets=new Map(mats.map(k=>[k,new Set<number>()]))
  for(let j=0;j<tags.length/4;j++)sets.get(tags[j*4+3])?.add(coords[j*5+3])
  for(const k of name==='Kestrel'?[205,206]:name==='Spindle'?[206]:[206,207]){
   assert.ok(sets.get(k)!.size>=10,name+' lacks local detail UVs '+k)
  }
  assert.ok(indices.length/3<14600,'triangle budget '+name)
  assert.ok(indices.every(v=>v<coords.length/5))
 }
})
