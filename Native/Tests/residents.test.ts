import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {StreetEncounter} from '../../src/sg/encounter'
import type {Island} from '../../src/sg/island'
import type {Walker} from '../../src/sg/parade'
import {Residents,PERSON} from '../Sim/residents'

const person=(seed:number,x=18243.6):Walker=>({
 x,y:26.75,z:-12554.12,yaw:.92,style:seed%16,phase:2.38,speed:1.35,seed,look:.34
})

test('near residents hold one identity across distance cuts and seat or stand without losing head or hands',()=>{
 const crowd=new Residents()
 const p=person(31)
 const local=[12554.12*100,18243.6*100,2675]
 const pos=new Vector3(p.x,p.y+1.7,p.z+2),eye=new Vector3(0,0,-1)
 const take=(t:number,who:Walker[])=>crowd.draw([who],pos,eye,local,t,t,2)
 const check=(f:Float32Array)=>{
  assert.ok(f.every(Number.isFinite))
  assert.equal(f.length%PERSON,0)
  for(let j=0;j<f.length;j+=PERSON){
   assert.ok(f[j+8]>.8&&f[j+8]<1.22)
   for(let n=0;n<13;n++){
    const off=j+28+n*7
    assert.ok(Math.abs(Math.hypot(...f.subarray(off+3,off+7))-1)<.00001)
    assert.ok(Math.hypot(...f.subarray(off,off+3))<250)
   }
  }
 }
 p.umbrella=true
 const data=take(1,[p])
 check(data)
 assert.ok(data.length===PERSON&&data[2]===2&&data[4]&1)
 const id=data[0],face=data[3],coat=data[16]
 assert.equal(face%2,1)
 pos.z+=60
 const distant=take(2,[p])
 assert.equal(distant[0],id);assert.equal(distant[3],face);assert.equal(distant[16],coat)
 assert.equal(distant[2],0)
 check(distant)
 pos.z-=60
 p.umbrella=false;p.phone=true;p.seat=.451
 const group=Array.from({length:16},(_,i)=>person(i,p.x+3+2*i))
 const near=take(3,[...group,p])
 check(near)
 assert.equal(near[0],id)
 assert.equal(near[3],face)
 assert.ok(near[4]&2)
 assert.equal(near.length,17*PERSON)
 assert.equal(new Set(Array.from({length:17},(_,i)=>near[i*PERSON])).size,17)
})

test('a fallen bystander drops hand props and settles to a support plane while the face stays attached',()=>{
 const p=person(10),crowd=new Residents(),pos=new Vector3(p.x,p.y+1.5,p.z+2)
 p.officer=true;p.umbrella=true
 p.response={kind:'fall',age:0,duration:4,turn:1,power:1.1,lift:.38,home:p} as unknown as Walker['response']
 for(let j=0;j<74;j++){
  p.response!.age=j*.05
  const data=crowd.draw([[p]],pos,new Vector3(0,0,-1),[0,0,0],1+j*.05,1,2)
  assert.equal(data[4],4)
  assert.ok(data.every(Number.isFinite))
  const shoulder=28,head=35
  assert.ok(Math.hypot(data[shoulder]-data[head],data[shoulder+1]-data[head+1],data[shoulder+2]-data[head+2])<63)
 }
})


test('a narrow lens keeps fitted hair in focus, while the crowd respects its groom limit',()=>{
 const crowd=new Residents(),anchor=[0,0,0],eye=new Vector3(0,0,-1)
 const p=person(16),cam=new Vector3(p.x,p.y+1.48,p.z+2)
 const visible=(n:number,t:number,people:Walker[],fov=54)=>{
  const data=crowd.draw([people],cam,eye,anchor,t,t,n,fov)
  return Array.from(data).filter((_,j)=>j%PERSON===4&&!!(data[j]&8)).length
 }
 assert.equal(visible(0,1,[p]),0)
 assert.equal(visible(2,1.11,[p]),1)
 cam.z+=1.684
 assert.equal(visible(2,1.19,[p]),1)
 cam.z+=4
 assert.equal(visible(2,1.21,[p]),0)
 assert.equal(visible(2,1.23,[p],18),1)
 cam.z=p.z+1.83
 const queue=[0,1,2,3,4,5,10,11,13,14].map((n,i)=>person(n,p.x+(i-4)*.231))
 assert.equal(visible(2,2,queue),3)
 assert.equal(visible(3,2.13,queue),5)
 assert.equal(visible(3,3.14,[6,7,8,9,15].map(n=>person(n))),4)
 assert.equal(visible(3,3.33,[person(7)]),0)
 p.officer=true
 assert.equal(visible(3,4,[p]),0)
 p.officer=false
 cam.z=p.z-2.11
 assert.equal(visible(2,5,[p]),0)
})

test('an officer receives dark shoes, a navy shirt and a cap even outside a street patrol',()=>{
 const g=new Residents(),p=person(88)
 p.officer=true
 const lens=new Vector3(p.x,p.y+1.65,p.z+1.9)
 for(const role of [undefined,'security',undefined] as const){
  p.role=role
  const a=g.draw([[p]],lens,new Vector3(0,0,-1),[-p.z*100,p.x*100,p.y*100],2,2,2)
  assert.equal(a[16],0x102945)
  assert.equal(a[21],0x1a1d26)
  assert.equal(a[4]&12,4)
 }
})

test('only the lead officer turns an open palm towards the driver, then relaxes it',()=>{
 for(const seed of [8140,8141]){
  const p=person(seed),crowd=new Residents(),pos=new Vector3(p.x,p.y+1.5,p.z+2)
  p.officer=true;p.speed=0
  const action=new StreetEncounter({} as Island).react(p,'chase',{x:p.x,z:p.z-1.66},9.1)
  action.age=.76
  const signal=()=>{
   const flags=crowd.draw([[p]],pos,new Vector3(0,0,-1),[0,0,0],3,1,2)[4]
   assert.equal(flags&31,4)
   return [(flags>>>5)&511,(flags>>>14)&511]
  }
  assert.deepEqual(signal(),seed%2?[0,255]:[255,0])
  action.cover=1
  assert.deepEqual(signal(),[0,0])
  action.cover=0
  action.age=.29
  assert.ok(signal()[seed%2]>20&&signal()[seed%2]<200)
  p.response=undefined
  assert.deepEqual(signal(),[0,0])
 }
})

test('long lenses skip off-screen poses, keeping frame corners, nearby shadows and identity through a turn',()=>{
 const crowd=new Residents()
 const eye=new Vector3(0,1,0),anchor=[0,0,0]
 const one=(t:number,x:number,z:number)=>({...person(t),x,z,y:0})
 const front=one(1,2,-90),side=one(2,93,-2),edge=one(3,72,-63),near=one(4,9,1)
 const look=(yaw:number,aspect:number,fov:number,frame:number)=>crowd.draw([[front,side,edge,near]],eye,
  new Vector3(Math.sin(yaw),0,-Math.cos(yaw)),anchor,frame,frame,3,fov,undefined,aspect)
 const view=look(0,16/9,19,1)
 assert.equal(view.length,2*PERSON)
 const id=view[PERSON]
 const across=look(Math.PI/2,16/9,19,2)
 assert.equal(across.length,2*PERSON)
 assert.notEqual(across[PERSON],id)
 assert.equal(look(0,16/9,19,3)[PERSON],id)
 assert.equal(look(0,3.56,60,4).length,3*PERSON)
 assert.equal(look(0,0,60,5).length,4*PERSON)
})
