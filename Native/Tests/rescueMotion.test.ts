import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Vector3,Quaternion} from 'three'
import {Residents} from '../Sim/residents'
import {linkJoint} from '../../src/twoLinks'
import {offset} from '../../src/math'
import {cuts} from '../../src/wardrobe'
import type {Walker} from '../../src/sg/parade'
import {rememberWalk} from '../../src/sg/inbetween'
import {seatChart,passengerLook} from '../../src/sg/trafficSeats'

const eye=new Vector3(),dir=new Vector3(0,0,-1)
function sample(x:number,y:number,z:number,yaw:number,reach:number,tend:number){
 const patient={x,y,z,yaw}
 const aide:Walker={...offset(patient,yaw,reach),y,yaw:yaw+Math.PI,style:8,seed:7432,role:'medic',
  speed:.24,phase:.52,look:0,care:{tend,grip:1,cot:patient}}
 const f=new Residents().draw([[aide]],eye.set(x,y+1,z+5),dir,[-z*100,x*100,y*100],4,0,3)
 const joint=(k:number)=>new Vector3().fromArray(f,28+k*7)
 for(const i of [4,8])assert.ok(Math.abs(joint(i).distanceTo(joint(i+1))-26.8)<.033,'upper arm at '+[x,y,z])
 return f.slice(28,112)
}
function point(f:ArrayLike<number>,k:number,d=0){
 const j=28+7*k
 const turn=new Quaternion(-f[j+4],-f[j+5],f[j+3],f[j+6])
 return new Vector3(0,-d,0).applyQuaternion(turn)
  .add(new Vector3(f[j+1]*.01,f[j+2]*.01,-f[j]*.01)).multiplyScalar(f[8])
}
test('a rolling stretcher keeps both palms on the raised handles',()=>{
 const actors=new Residents(),cot={x:0,y:0,z:0,yaw:0}
 const helper:Walker={x:0,y:0,z:-1.396,yaw:Math.PI,style:8,seed:7432,role:'medic',
  speed:1.35,phase:0,look:0,care:{tend:0,grip:1,cot}}
 for(let j=0;j<36;j++){
  helper.phase=j*Math.PI/18
  const f=actors.draw([[helper]],eye.set(0,1,4),dir,[0,0,0],4+j/60,0,3)
  for(const s of [-1,1]){
   const palm=point(f,s<0?5:9,.342);palm.z+=helper.z
   assert.ok(palm.distanceTo(new Vector3(-s*.292,.887,-1.144))<.039,'handle '+palm.toArray())
  }
 }
})
test('a patient on the pad keeps elbows and wrists within the raised guard rails',()=>{
 const actors=new Residents()
 for(let n=0;n<cuts.length*3;n++){
  const w:Walker={x:0,y:0,z:0,yaw:0,style:n%cuts.length,seed:9587+n,speed:0,phase:0,look:0,
   response:{kind:'fall',air:.713,turn:n%2?1:-1,power:.78,age:6,duration:16} as NonNullable<Walker['response']>}
  const f=actors.draw([[w]],eye.set(0,1,4),dir,[0,0,0],6,0,3)
  for(const k of [5,9]){
   for(const p of [point(f,k),point(f,k,.341)]){
    assert.ok(Math.abs(p.x)<.277&&p.y>.748&&p.y<1.112,'forearm '+n+' '+p.toArray())
   }
  }
 }
})
test('medic arm pose does not depend on the neighbourhood or elevation of the stretcher',()=>{
 for(const angle of [-2.91,-.7,0,1.277,2.78])for(const tend of [0,.25,.62,1])for(const reach of [1.396,2.37]){
  const a=sample(0,0,0,angle,reach,tend),b=sample(-8482.9,17,3797,angle,reach,tend)
  assert.ok(a.every((q,j)=>Math.abs(q-b[j])<.001))
 }
})
test('even a coincident or out of reach target keeps a finite upper limb',()=>{
 const a=new Vector3(5,10,-1)
 for(const r of [0,.042,.5,.893,1.15,5,16574])for(const hint of [new Vector3(0,1,0),new Vector3(1,0,0),new Vector3()]){
  const b=a.clone().add(new Vector3(r,0,0))
  const j=linkJoint(a,b,hint,.42,.49)
  assert.ok(Math.abs(j.distanceTo(a)-.42)<.0001)
  if(r>=.07&&r<=.91)assert.ok(Math.abs(j.distanceTo(b)-.49)<.0001)
 }
})
test('an interpolated passenger keeps the original seated head and coat on both decks',()=>{
 const people=new Residents()
 for(const [model,row] of seatChart.entries())for(const seat of row){
  const passenger=passengerLook(model,seat)
  const w:Walker={x:1,y:0,z:0,yaw:.81,speed:.5,phase:0,seed:4336,look:0,style:passenger.face,passenger}
  rememberWalk(w,2,.02)
  w.x+=.01
  const f=people.draw([[w]],eye.set(0,1,4),dir,[0,0,0],2.01,2.01,3)
  assert.equal(f[3],passenger.face)
  assert.equal(f[16],passenger.coat)
 }
})

import {firstResponse} from '../Sim/firstResponse'
import {SceneProps} from '../Sim/sceneProps'
import {smooth} from '../../src/math'
import type {Driver} from '../Sim/driver'

test('the stretcher posts extend to the two moving grips at every height of the lift',()=>{
 const crowd=new Residents(),scene=new SceneProps()
 for(let j=0;j<=96;j++){
  const age=1.2+j/48
  const air=.713*smooth(1.32,2.96,age)
  const cot={x:0,y:0,z:0,yaw:0,response:{air}}
  const tend=1-smooth(1.473,2.787,age)
  const helper:Walker={x:0,y:0,z:-1.396,yaw:Math.PI,style:8,seed:7432,role:'medic',
   speed:0,phase:0,look:0,care:{tend,grip:1,cot}}
  const visit={phase:'lift',age,medic:helper,patient:cot,id:2,van:{x:0,y:0,z:-7,yaw:0}}
  const street={wallets:[],medical:{calls:[visit]}}
  scene.pieces.length=0;scene.occupants.length=0;scene.lamps.length=0
  firstResponse(scene,{career:{},i:{p:{x:9e3,z:9e3},clock:3,street}} as unknown as Driver)
  const prop=(id:number)=>{
   const k=scene.pieces.findIndex((v,j)=>j%12===1&&v===id)-1
   assert.ok(k>=0,'missing lift component '+id+' at '+age)
   return {y:scene.pieces[k+4]*.01,height:scene.pieces[k+10]}
  }
  const base=prop(902),stem=prop(907),grip=prop(908)
  assert.ok(Math.abs(base.y+.608*base.height-stem.y)<.006)
  assert.ok(Math.abs(stem.y+.261*stem.height-grip.y)<.006)
  assert.equal(grip.height,1)
  const f=crowd.draw([[helper]],eye.set(0,1,4),dir,[0,0,0],age,0,3)
  for(const s of [-1,1]){
   const palm=point(f,s<0?5:9,.342);palm.z+=helper.z
   const gap=palm.distanceTo(new Vector3(-s*.292,grip.y+.018,-1.144))
   assert.ok(gap<.041,'palm '+[age,s,gap])
  }
 }
})
