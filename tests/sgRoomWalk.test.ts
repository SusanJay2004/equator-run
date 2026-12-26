import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stepRate} from '../src/sg/stride'
import {RoomWalk} from '../src/sg/street/roomWalk'

const dt=1/60
test('indoor steps match the street at every speed and stop at the furniture',()=>{
 const rig=new RoomWalk()
 const p={x:0,z:-3.087}
 let phase=0
 for(const speed of [1.57,3.22,3.59,3.61,5.72,0])for(let k=0;k<60;k++){
  const old=p.z
  p.z-=speed*dt
  rig.tick(p,0,p.z-old,0,dt)
  phase+=speed*dt*stepRate(speed)
  assert.ok(Math.abs(phase-rig.phase)<1e-9)
 }
 assert.ok(rig.pace<.001)
})
test('interior cameras interpolate translation but never delay mouse look, including across floors',()=>{
 const rig=new RoomWalk()
 const p={x:0,z:-2}
 const dt=1/60
 for(let k=0;k<60;k++){
  p.x+=.042
  rig.tick(p,.042,0,0,dt)
  for(const f of [0,.125,.5,.72,1]){
   const q=rig.sample(p,.537,1,(k+1)*dt,f)
   assert.ok(Math.abs(q.x-.042*(k+f))<1e-7)
   assert.ok(Math.abs(q.clock-(k+f)*dt)<1e-7)
   assert.equal(q.yaw,.537)
   assert.equal(q.feet.length,2)
  }
 }
 p.z=8
 const jump=rig.sample(p,-.1,1,1.1,.07)
 assert.equal(jump.z,8)
 assert.equal(jump.stride,0)
 assert.equal(rig.phase,0)
})
test('a planted indoor boot stays put while the body turns or decelerates',()=>{
 for(const id of [0,1,2,3]){
  const rig=new RoomWalk()
  const p={x:0,z:0}
  let hits=0,err=0
  const last:[number,number,number][]=[]
  for(let i=0;i<180;i++){
   const yaw=i*.0064,speed=2.71+.395*Math.sin(i*.129)
   const dx=speed*Math.sin(yaw)*dt,dz=-speed*Math.cos(yaw)*dt
   p.x+=dx;p.z+=dz;rig.tick(p,dx,dz,yaw,dt)
   const step=rig.sample(p,yaw,id,(i+1)*dt,1)
   for(const [j,f] of step.feet.entries()){
    const x=p.x+f.x*Math.cos(yaw)-f.ankle*Math.sin(yaw)
    const z=p.z+f.x*Math.sin(yaw)+f.ankle*Math.cos(yaw)
    const anchor=last[j]
    if(i>15&&anchor&&f.cycle>anchor[0]&&f.cycle<f.plant-.026){
     err=Math.max(err,Math.hypot(x-anchor[1],z-anchor[2]));hits++
    }
    last[j]=[f.cycle,x,z]
   }
  }
  assert.ok(hits>120&&err<.001,[id,hits,err].join(' '))
 }
})
