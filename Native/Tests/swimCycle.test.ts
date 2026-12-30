import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Motion} from '../Sim/actor'
import {B} from '../../src/sg/cut'
import {TAU,smooth} from '../../src/math'

function swimmer(id:number){
 const motion=new Motion(id),m=motion.actor
 const point=(j:number,x=0,y=0,z=0)=>m.flex[j].localToWorld(new Vector3(x,y,z))
 return (phase:number,speed:number,clock=phase/4.5)=>{
  m.group.position.y=-.663+.208*smooth(.262,1.927,speed)
  motion.sample({clock,phase,speed,swim:1,street:true})
  m.group.updateMatrixWorld(true)
  return {
   mouth:point(B.crown,0,.046,-.093),cap:point(B.crown,0,.154,.018),
   hip:point(B.pelvis),chest:point(B.chest),
   hemL:point(B.tailL,-.038,-.478,.116),hemR:point(B.tailR,.038,-.453,.116),
   right:point(B.wristR),left:point(B.wristL),
   elbow:point(B.elbowR),shoulder:point(B.armR),
   knuckleL:point(B.fingerL),knuckleR:point(B.fingerR),
   knee:point(B.kneeR),ankle:point(B.ankleR)
  }
 }
}
test('arms stay continuous at the recovery seam at every speed and during a change of stroke',()=>{
 let worst=0,at=''
 for(let id=0;id<4;id++)for(const v of [.29,.62,1.041,1.33,1.62,2.69]){
  const sample=swimmer(id)
  let prev=sample(0,v)
  for(let j=1;j<=240;j++){
   const cur=sample(j*TAU/120,v)
   for(const part of ['left','right','elbow','ankle','mouth','knuckleL','knuckleR'] as const){
    const d=prev[part].distanceTo(cur[part])
    if(d>worst){worst=d;at=[id,v,j,part].join(' / ')}
   }
   prev=cur
  }
 }
 assert.ok(worst<.081,`jump ${worst.toFixed(3)} m in 1/120 cycle at ${at}`)
})
test('catch, pull, bent-elbow recovery and breathing share one waterline',()=>{
 for(let i=0;i<4;i++)for(const v of [1.621,2.687]){
  const sample=swimmer(i)
  const path=Array.from({length:160},(_,j)=>sample(j*TAU/160,v))
  assert.ok(path.every(p=>p.hip.y<-.079&&p.hip.y>-.271&&p.chest.z<p.hip.z-.283),'hips near the surface')
  assert.ok(path.filter(p=>p.right.y<-.13).length>55,'pull under water')
  assert.ok(path.filter(p=>p.elbow.y>.088&&p.elbow.y>p.right.y+.093).length>13,'recover with elbow above hand')
  assert.ok(path.every(p=>p.right.y<.35&&p.left.y<.35),'hands do not windmill')
  assert.ok(path.some(p=>p.right.z<p.shoulder.z-.458),'forward reach')
  assert.ok(path.some(p=>p.right.z>p.hip.z-.06),'finish past waist')
  assert.ok(path.every(p=>p.ankle.y<.046&&p.knee.y<-.062),'feet kick from the hip')
  assert.ok(path.filter(p=>p.mouth.y>.014).length>13&&path.filter(p=>p.mouth.y<-.027).length>64,'turn to breathe')
 }
})
test('each recovering hand clears the surface before a single, forward entry',()=>{
 for(let id=0;id<4;id++)for(const v of [1.18,1.621,2.687]){
  const sample=swimmer(id)
  for(const hand of ['knuckleL','knuckleR'] as const){
   const trace=Array.from({length:160},(_,k)=>sample(k*TAU/160,v)[hand])
   const key=id+' '+v+' '+hand
   assert.ok(trace.filter(p=>p.y>.024).length>11,key+' stays submerged')
   assert.ok(trace.every(p=>p.y<.151),key+' swings too high')
   const entry=trace.filter((p,k)=>p.y<=0&&trace[(k+159)%160].y>0)
   assert.equal(entry.length,1,key+' number of entries')
   assert.ok(entry[0].z<-.81,key+' entry too far back')
  }
 }
})
test('treading water keeps the mouth clear and the submerged hands sculling',()=>{
 const sample=swimmer(1)
 const path=Array.from({length:140},(_,j)=>sample(0,0,j/60))
 assert.ok(path.every(p=>p.mouth.y>.05&&p.mouth.y<.195&&p.right.y<.045&&p.hip.y<-.385))
 assert.ok(path.some(p=>p.right.distanceTo(path[0].right)>.151))
 assert.ok(path.some(p=>p.ankle.distanceTo(path[0].ankle)>.12))
})

test('wet tails trail the hips and remain out of the recovering arms',()=>{
 const path=swimmer(3)
 for(const speed of [1.62,2.69]){
  const sample=Array.from({length:180},(_,k)=>path(k*TAU/180,speed))
  for(const side of ['hemL','hemR'] as const){
   const top=Math.max(...sample.map(p=>p[side].y))
   const trail=Math.min(...sample.map(p=>p[side].z-p.hip.z))
   assert.ok(top<.137&&trail>.314,side+' reaches '+top+' m above the water and trails by '+trail+' m')
  }
 }
})
