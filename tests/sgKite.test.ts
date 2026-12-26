import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Motor} from '../src/motion'
import {TwoWheels} from '../src/sg/twoWheels'
import type {Traveller} from '../src/sg/traveller'
import {K} from '../src/sg/lacquer'

function fixture(){
 const bike=new TwoWheels({u:{}} as any,{map:new Map()} as any,9,0x525665)
 const p=new Motor({x:0,y:0,z:0,yaw:0}) as Traveller
 p.model=9
 const pose=()=>{bike.pose(p);bike.drive(p);bike.group.updateMatrixWorld(true)}
 return {bike,p,pose}
}
test('Kite cockpit is in view, faces the eye and reports actual speed',()=>{
 const {p,pose,bike}=fixture()
 const cam=new T.PerspectiveCamera(64,16/9,.1,2800)
 p.speed=33;pose()
 assert.equal(bike.lacquer.washer.z,33)
 bike.cockpit(cam)
 cam.updateMatrixWorld(true)
 let n=0
 const point=new T.Vector3(),normal=new T.Vector3(),corners:T.Vector3[]=[]
 bike.group.traverse(obj=>{
  if(!(obj instanceof T.Mesh))return
  const geo=obj.geometry,tag=geo.getAttribute('surface')
  for(let j=0;j<tag.count;j++)if(tag.getX(j)===K.gauge){
   n++
   point.fromBufferAttribute(geo.getAttribute('position'),j).applyMatrix4(obj.matrixWorld)
   normal.fromBufferAttribute(geo.getAttribute('normal'),j).transformDirection(obj.matrixWorld)
   assert.ok(normal.dot(cam.position.clone().sub(point).normalize())>.77)
   corners.push(point.clone())
   const q=point.project(cam)
   assert.ok(Math.abs(q.x)<.65&&q.y<-.23&&q.y>-.991&&q.z>0&&q.z<1,'screen edge '+q.toArray())
  }
 })
 assert.ok(n>=4)
 const ray=new T.Raycaster()
 ray.layers.enableAll()
 for(let j=0;j<=4;j++)for(let i=0;i<=8;i++){
  const bottom=corners[0].clone().lerp(corners[1],i/8)
  const top=corners[3].clone().lerp(corners[2],i/8)
  const to=bottom.lerp(top,j/4)
  ray.set(cam.position,to.clone().sub(cam.position).normalize())
  ray.far=to.distanceTo(cam.position)-.001
  const hits=ray.intersectObjects(bike.group.children,true)
  assert.equal(hits.length,0,'an opaque part obstructs screen at '+[i,j])
 }
 bike.pose({speed:-3.25,wheel:0,steering:0})
 assert.equal(bike.lacquer.washer.z,3.25)
 bike.dispose()
})
test('front and rear tyres stay on the ground through lean and rotate independently',()=>{
 const {p,pose,bike}=fixture(),q=new T.Vector3()
 for(const roll of [0,-.33,.6]){
  p.roll=roll
  p.wheel=.775;p.frontWheel=.334
  pose()
  assert.equal(bike.front.rotation.x,-.334)
  assert.equal(bike.back.rotation.x,-.775)
  for(const o of [bike.front,bike.back]){
   const a=o.geometry.getAttribute('position')
   let min=Infinity
   for(let j=0;j<a.count;j++){
    q.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld)
    min=Math.min(min,q.y)
   }
   assert.ok(Math.abs(min)<.018,'wheel gap '+min)
  }
 }
 p.roll=0;p.wheelie=.62;pose()
 assert.ok(bike.front.getWorldPosition(q).y>1.02)
 assert.ok(Math.abs(bike.back.getWorldPosition(q).y-.338)<.007)
 bike.dispose()
})
test('all installed parts have finite unit normals and a compact material set',()=>{
 const {bike,pose}=fixture()
 pose()
 let faces=0,count=0
 const tags=new Set<number>()
 bike.group.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  count++
  const g=o.geometry
  const n=g.getAttribute('normal'),tag=g.getAttribute('surface')
  const q=new T.Vector3()
  for(let j=0;j<n.count;j++){
   const length=q.fromBufferAttribute(n,j).length()
   assert.ok(Math.abs(length-1)<.03,'unit normals')
   assert.ok(Number.isFinite(q.fromBufferAttribute(g.getAttribute('position'),j).lengthSq()))
   tags.add(tag.getX(j))
  }
  faces+=g.index!.count/3
 })
 for(const k of [K.carbon,K.silver,K.brake,K.coat,K.rubber,K.leather,K.indicator,K.gauge])assert.ok(tags.has(k),'missing surface '+k)
 assert.ok(count<=9)
 console.log('Kite triangles',faces,'meshes',count)
 bike.dispose()
})
