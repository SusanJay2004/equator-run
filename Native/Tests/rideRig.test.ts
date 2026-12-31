import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import type {OwnerCue} from '../../src/sg/ownerCalls'
import {Vector3} from 'three'
import {cuts} from '../../src/wardrobe'
import {wardrobe} from '../../src/sg/parade'
import {Residents} from '../Sim/residents'
import {occupant} from '../../src/sg/takeover'
import type {TrafficPose} from '../../src/sg/traffic'

test('a patrol driver wears a cap under the uniform badge and keeps her original portrait',()=>{
 const w=occupant({model:6,id:375,x:0,y:0,z:0,yaw:0} as TrafficPose)
 const f=new Residents().draw([[w]],new Vector3(2,1.62,3),new Vector3(0,0,-1),[0,0,0],1,1,3)
 assert.equal(f[3],w.passenger!.face)
 assert.equal(f[1],wardrobe(w))
 assert.equal(cuts[f[1]][2],f[3]%2)
 assert.ok(f[4]&4)
 assert.equal(cuts[f[1]][1],4,'a badge requires the full uniform cap')
})

test('riders hold the bars with a bent elbow, boots straddle the bike and the same face lands on the kerb',()=>{
 const crowd=new Residents(),pos=new Vector3(2,1.62,3),eye=new Vector3(0,0,-1)
 const w=occupant({model:9,id:412,x:0,y:0,z:0,yaw:0} as TrafficPose)
 const draw=()=>crowd.draw([[w]],pos,eye,[0,0,0],1,1,3)
 w.ride={side:1,bike:true,sitting:1,hip:.948,duck:0,twist:0,reach:1,
  flail:0,shout:0,stride:0,lift:0}
 const f=draw(),identity=f[0],face=f[3]
 const at=(n:number)=>{
  const k=28+n*7
  return new Vector3(f[k+1],f[k+2],-f[k]).multiplyScalar(f[8]*.01)
 }
 assert.equal(face,w.passenger?.face)
 assert.ok(Math.abs(at(0).y-.948)<.033)
 assert.ok(at(1).z<-.189)
 for(let i=0;i<2;i++){
  const hip=at(i*4+2),knee=at(i*4+3),ankle=at(i+10)
  assert.ok(ankle.x*(i?1:-1)>.171&&ankle.y>.258)
  assert.ok(Math.abs(hip.distanceTo(knee)-.404*f[8])<.005)
  assert.ok(Math.abs(knee.distanceTo(ankle)-.364*f[8])<.009)
  const arm=at(i*4+4),elbow=at(i*4+5)
  assert.ok(Math.abs(arm.distanceTo(elbow)-.268*f[8])<.005)
  assert.ok(elbow.z<-.18&&elbow.y<arm.y)
 }
 for(let j=0;j<=60;j++){
  const u=j/60
  w.ride.sitting=1-u;w.ride.stride=u;w.ride.twist=Math.sin(Math.PI*u)
  w.ride.lift=w.ride.twist;w.ride.shout=u
  const f=draw()
  assert.equal(f[0],identity)
  assert.equal(f[3],face)
  assert.ok(f.every(Number.isFinite))
  for(let n=0;n<12;n++){
   const k=28+n*7
   assert.ok(Math.abs(Math.hypot(...f.subarray(k+3,k+7))-1)<.0001)
  }
 }
 assert.ok(f[13]>.53,'the face reacts')
})

test('owner jaw follows the actual 16 recordings through dismount and stops between phrases',()=>{
 const bank=readFileSync(join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData','Foley.eqs'))
 const crowd=new Residents(),pos=new Vector3(2,1.62,3),eye=new Vector3(0,0,-1)
 const w=occupant({model:9,id:412,x:0,y:0,z:0,yaw:0} as TrafficPose)
 const seconds=(t:number)=>crowd.draw([[w]],pos,eye,[0,0,0],7+t/.981,1,3)[11]
 let count=0
 for(let n=12;n<bank.length;){
  const cue=bank.toString('ascii',n,n+16).replace(/\0.*/,'') as OwnerCue
  const length=bank.readUInt32LE(n+16),base=n+24
  n=base+length*4
  if(!cue.startsWith('owner'))continue
  count++
  w.speech={cue,start:7,rate:.981}
  w.ride={side:1,bike:true,sitting:0,hip:.948,duck:0,twist:0,reach:0,flail:.3,shout:1,stride:.81,lift:0}
  assert.equal(seconds(-.1),0)
  let peaks=0,rests=0
  for(let i=0;i<length;i+=1920){
   let sum=0
   for(let j=i;j<Math.min(i+1920,length);j++)sum+=(bank.readInt16LE(base+j*4)/32768)**2
   const rms=Math.sqrt(sum/1920)
   if(i>length*.7)w.ride=undefined
   const jaw=seconds((i+960)/48000)
   assert.ok(jaw>=0&&jaw<=1)
   if(rms>.11){assert.ok(jaw>.4,cue+' peak '+i);peaks++}
   if(rms<.002){assert.ok(jaw<.16,cue+' rest '+i);rests++}
  }
  assert.ok(peaks>=2&&rests>=1,cue+' audible phrasing')
  assert.equal(seconds(length/48000+.1),0)
 }
 assert.equal(count,16)
})

test('each scooter keeps an open-face helmet and one portrait through a close-up and a dismount',()=>{
 const people=new Residents(),eye=new Vector3(0,0,-1),faces=new Set<number>()
 for(let id=371;id<=386;id++){
  const vehicle={model:9,id,x:0,y:0,z:0,yaw:0} as TrafficPose
  const w=occupant(vehicle),onFoot=occupant(vehicle)
  assert.equal(!!w.helmet,true)
  assert.deepEqual(w.passenger,onFoot.passenger)
  const face=w.passenger!.face
  faces.add(face)
  assert.equal(cuts[wardrobe(w)][2],face%2)
  assert.ok(![4,5,6,8,9].includes(cuts[wardrobe(w)][1]),'no cap, headphones or hood inside the shell')
  for(const distance of [2,42,3]){
   const f=people.draw([[w]],new Vector3(0,1.4,distance),eye,[0,0,0],1,1,3)
   assert.equal(f[3],face)
   assert.ok(f[4]&(1<<23))
   assert.equal(f[4]&(8|4),0,'do not allocate a groom or a police cap')
   assert.ok(f[4]<2**24&&Number.isInteger(f[4]),'exactly represented by the float stream')
  }
 }
 assert.equal(faces.size,16)
 const cab=occupant({model:5,id:373,x:0,y:0,z:0,yaw:0} as TrafficPose)
 assert.equal(!!cab.helmet,false)
})
