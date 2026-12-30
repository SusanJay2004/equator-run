import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Quaternion,Matrix4} from 'three'
import {Motion} from '../Sim/actor'
import {B} from '../../src/sg/cut'
import {jacket} from '../../src/sg/jacket'
import {unpackFaces} from '../../src/sg/facialMesh'
import {stepMetres} from '../../src/sg/stride'
import {TAU} from '../../src/math'

function cycle(measure:(speed:number,m:Motion)=>void){
 const m=new Motion(3)
 for(const speed of [0,1.4,3.8,6.4,9.59])for(let i=0;i<180;i++){
  const w=i/180
  m.sample({speed,phase:w*TAU,clock:w*2*stepMetres(speed||1)/(speed||1),street:true})
  m.actor.group.updateMatrixWorld(true)
  measure(speed,m)
 }
}

test('the split coat hangs from the waist even as the body pitches forwards at a sprint',()=>{
 const axis=new Vector3(),q=new Quaternion()
 cycle((speed,{actor:{flex}})=>{
  for(const j of [B.tailL,B.tailR]){
   axis.set(0,-1,0).applyQuaternion(flex[j].getWorldQuaternion(q))
   assert.ok(axis.y<-(speed<=1.4?.84:.63),'tail at '+speed+' m/s points '+axis.y.toFixed(3)+' vertically')
  }
 })
})

test('the lined coat and both pocket edges stay outside the driving thigh and recovering shin',()=>{
 const cut=new Motion(3).actor.cut
 jacket(cut,{map:new Map()},unpackFaces(new Uint8Array(readFileSync('assets/sg/portraits.mesh'))))
 cut.parts=cut.parts.filter(({part})=>part==='coat')
 const cloth=cut.bind(),pos=cloth.getAttribute('position'),ids=cloth.getAttribute('skinIndex'),weights=cloth.getAttribute('skinWeight')
 const surface=new Map<string,{point:Vector3,j:number,w:number}>()
 for(let i=0;i<pos.count;i++){
  const point=new Vector3().fromBufferAttribute(pos,i)
  if(point.y>.935||weights.getX(i)<=0)continue
  const key=point.toArray().map(x=>Math.round(x*50)).join(',')
  surface.set(key,{point,j:ids.getX(i),w:weights.getX(i)})
 }
 assert.ok(surface.size>500)
 const base=cut.rig.map(({point:[x,y,z]})=>new Matrix4().makeTranslation(-x,-y,-z))
 const pose=base.map(()=>new Matrix4())
 const v=new Vector3(),w=new Vector3(),d=new Vector3()
 const legs=[B.thighL,B.thighR].flatMap(i=>[i,i+1].map(j=>({
  j,a:new Vector3(),dir:new Vector3(),radius:i===j?.085:.061,end:i===j?.061:.044
 })))
 let deepest=0
 cycle((_,{actor:{flex,scale}})=>{
  for(const j of [0,B.tailL,B.tailR])pose[j].multiplyMatrices(flex[j].matrixWorld,base[j])
  for(const {j,a,dir} of legs){
   a.setFromMatrixPosition(flex[j].matrixWorld).divideScalar(scale)
   dir.setFromMatrixPosition(flex[j+1].matrixWorld).divideScalar(scale).sub(a)
  }
  for(const {point,j,w:weight} of surface.values()){
   v.copy(point).applyMatrix4(pose[j]).lerp(w.copy(point).applyMatrix4(pose[0]),1-weight).divideScalar(scale)
   for(const {a,dir,radius,end} of legs){
    d.subVectors(v,a)
    const t=Math.max(0,Math.min(1,d.dot(dir)/dir.lengthSq()))
    deepest=Math.max(deepest,radius+t*(end-radius)-d.addScaledVector(dir,-t).length())
   }
  }
 })
 assert.equal(deepest,0)
})
