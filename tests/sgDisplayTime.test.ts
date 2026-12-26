import {test} from 'node:test'
import assert from 'node:assert/strict'
import {motionTime,rememberWalk,walkAt,rememberGuest,guestAt} from '../src/sg/inbetween'
import type {TrafficPose} from '../src/sg/traffic'
import type {Walker} from '../src/sg/parade'

function check(a:number,b:number){
 assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)
}
const tick=1/60
test('144 Hz: highway clock matches interpolated driver time over a complete lap',()=>{
 const dt=1/144
 let now=0,run=0,previous=0
 for(let i=0;i<144*18;i++){
  run+=dt
  while(run>=tick){now+=tick;run-=tick}
  const draw=motionTime(now,tick,run/tick)
  if(i>4)check(draw-previous,dt)
  previous=draw
 }
 check(motionTime(0,tick,0),0)
 check(motionTime(37,tick,1),37)
})
test('curb walkers move continuously at both decision rates without moving their collision bodies',()=>{
 for(const rate of [15,30,60]){
  const step=1/rate
  const w={seed:7,x:0,y:0,z:0,yaw:Math.PI-.06,speed:1,look:.7,phase:6.27} as Walker
  rememberWalk(w,step,step)
  w.x=step;w.yaw=-Math.PI+.06;w.phase=.01;w.look=.1
  const p=walkAt(w,step+step/2)
  check(p.x,step/2);check(p.look,.4);check(p.yaw,Math.PI)
  check(p.phase,(6.28+2*Math.PI)*.5)
  check(w.x,step)
  assert.equal(walkAt(w,step+step*.71),p)
  assert.equal(walkAt(w),w)
  w.x=19
  assert.equal(walkAt(w,step+step*.71),w)
 }
})
test('reaction timing and fall height sample the same pose and reset when a new reaction starts',()=>{
 const w={seed:37,x:0,y:0,z:0,yaw:0,speed:0,look:0,phase:0,response:{kind:'fall',age:.2,air:.3}} as Walker
 rememberWalk(w,3.2,tick)
 w.response!.age+=tick;w.response!.air=.51
 const p=walkAt(w,3.2+tick*.5)
 check(p.response!.age,.2+tick*.5);check(p.response!.air,.405)
 check(w.response!.air,.51)
 w.response=undefined
 assert.equal(walkAt(w,3.2),w)
})
test('pursuit car view preserves its identity and snaps on relocation or a new model',()=>{
 const c={id:19,model:6,x:1,y:.6,z:2,pitch:.07,roll:0,yaw:Math.PI-.03,steering:0,wheel:6.26} as TrafficPose
 const first=guestAt(c,1,0)
 rememberGuest(c,1+tick)
 c.x=1.5;c.y=.5;c.yaw=-Math.PI+.03;c.wheel=.03;c.steering=1
 const view=guestAt(c,1+tick,.5)
 assert.equal(view,first)
 check(view.x,1.25);check(view.y,.55);check(view.yaw,Math.PI);check(view.steering,.5)
 check(c.x,1.5)
 c.model=4
 check(guestAt(c,1+tick,.5).x,c.x)
 c.model=6;c.x=151.5
 check(guestAt(c,1+tick,.5).x,c.x)
})
