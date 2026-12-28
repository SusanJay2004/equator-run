import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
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
