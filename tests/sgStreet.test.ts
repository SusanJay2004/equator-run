import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../src/geometry'
import {Pavement} from '../src/sg/pavement'
import {Parade} from '../src/sg/parade'
import {streetDress,residentFace} from '../src/sg/resident'
import {GroundContacts} from '../src/sg/contacts'
import {crossNow} from '../src/sg/pedestrians'
import {unpackFaces} from '../src/sg/facialMesh'
import {readFileSync} from 'node:fs'
import * as T from 'three'
test('2070 / ground resolution, vertical clearance, sloping decks and chunk removal',()=>{
 const pavement=new Pavement()
 const blocks=new Batch()
 blocks.box(0,.141,0,40,.02,33,42,42)
 blocks.box(1,4,0,40,.262,33,42,42)
 blocks.box(1,1,0,.2,2,3,42,42)
 blocks.quad([-3,1,-4],[-3,3,-7],[4,3,-7],[4,1,-4],123,42)
 const g=blocks.geometry(true),release=pavement.register(g)
 pavement.update({x:0,z:0})
 assert.ok(Math.abs(pavement.surface(-1,1,.15)-.151)<1e-6)
 assert.ok(Math.abs(pavement.surface(-1,1,4.1)-4.131)<1e-5)
 assert.ok(Math.abs(pavement.surface(0,-5.5,2)-2)<1e-6)
 const p=pavement.bump(.791,.16,0,.31)
 assert.ok(p.x<-.999&&p.push>.2&&p.push<.202)
 const head=pavement.bump(.791,2.11,0,.31)
 assert.equal(head.push,0)
 assert.ok(Math.abs(pavement.trace({x:-1,y:1.5,z:0},{x:2,y:1,z:0})-Math.hypot(1.9,1.9/6))<1e-6)
 pavement.update({x:2005,z:-588})
 assert.equal(pavement.surface(0,0,.15),-Infinity)
 pavement.update({x:-4,z:0})
 assert.ok(pavement.surface(0,0,.15)>.15)
 release();g.dispose()
 assert.equal(pavement.surface(0,0,.15),-Infinity)
})
test('2070 / pedestrian starts obey their light and crossing clearance time',()=>{
 for(const phase of [0,23])for(let j=0;j<920;j++){
  const t=j*.05
  for(const speed of [1.1,1.45,2.2])for(const width of [4.1,9.8,15.2,20.2]){
   if(!crossNow(t,phase,width,speed))continue
   assert.ok((t+phase)%46>=21.45)
   assert.ok((t+phase)%46+width/speed<46)
  }
 }
})
test('2070 / every crowd outfit plants its support shoe throughout a stride',()=>{
 const faces=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 const rig=new Parade(),p={x:0,y:0,z:0,yaw:0,seed:638,look:0,speed:1.4,phase:0}
 const weights=new T.Matrix4(),v=new T.Vector3()
 for(let i=0;i<16;i++){
  const g=streetDress(i,2)
  const a=g.getAttribute('position'),bone=g.getAttribute('joint')
  const feet=[]
  for(let k=0;k<a.count;k++)if(bone.getX(k)>=10&&a.getY(k)<-.09)feet.push(k)
  assert.ok(feet.length>80)
  for(let j=0;j<60;j++){
   p.phase=j*Math.PI/30
   rig.pose(p,0,i,2,2,{put:()=>{}} as unknown as GroundContacts,0)
   let low=100
   for(const k of feet){
    const n=bone.getX(k)*12
    const [r,s,t,u,w,x,y,z,l,m,b,d]=rig.data.subarray(n,n+12)
    weights.set(r,s,t,u,w,x,y,z,l,m,b,d,0,0,0,1)
    v.fromBufferAttribute(a,k).applyMatrix4(weights)
    low=Math.min(low,v.y)
   }
   assert.ok(Math.abs(low)<.0049)
  }
  g.dispose()
 }
 for(let i=0;i<4;i++){
  const g=residentFace(i,faces)
  assert.ok(g.index!.count>21000)
  assert.ok(g.getAttribute('position').count>4500)
  g.dispose()
 }
})
