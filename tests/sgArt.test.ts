import * as T from 'three'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {unpackFaces} from '../src/sg/facialMesh'
import {Performer} from '../src/sg/performer'
import {Coach} from '../src/sg/coach'
import {forging} from '../src/sg/rims'
import {TAU} from '../src/math'
import type {Fabric} from '../src/sg/fabric'
import type {Lettering} from '../src/sg/wordmarks'
const lettering={map:new Map()} as unknown as Lettering
test('2070 / all four adult silhouettes close the footwear to the walking surface',()=>{
 const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 const standard=new T.MeshBasicMaterial()
 const material={standard,d:{u:{}}} as unknown as Fabric
 for(const id of [0,1,2,3]){
  const m=new Performer(id,material,lettering,data)
  const g=m.body.geometry,a=g.getAttribute('position'),bones=g.getAttribute('skinIndex')
  const candidates:number[]=[]
  const probe=new T.Vector3()
  for(let j=0;j<a.count;j++){
   const n=bones.getX(j)
   if((n===15||n===18)&&a.getY(j)<.039)candidates.push(j)
  }
  assert.ok(candidates.length>250)
  assert.ok(Number.isFinite(g.boundingSphere?.radius))
  for(const speed of [0,1.64,2.92]){
   for(let j=0;j<32;j++){
    m.pose({clock:j*.037,phase:j*TAU/32,speed})
    m.group.updateMatrixWorld(true);m.skeleton.update()
    let min=Infinity
    for(const i of candidates){
     probe.fromBufferAttribute(a,i)
     m.body.applyBoneTransform(i,probe)
     min=Math.min(min,probe.y)
    }
    assert.ok(Math.abs(min)<.012,'foot offset '+min+' m, profile '+id+' step '+j)
   }
  }
  m.dispose()
 }
 standard.dispose()
})
import {Lacquer} from '../src/sg/lacquer'
import type {Optics} from '../src/sg/optics'
test('2070 / undamaged paint starts with four undistorted quarter panels',()=>{
 const l=new Lacquer({u:{}} as Optics)
 assert.deepEqual(l.damage.toArray(),[0,0,0,0])
 l.dispose()
})
test('2070 / both tyre envelopes clear their front wheel arches through 21 steering steps',()=>{
for (const model of [0,3]) {
 const c=new Coach(model,lettering)
 const ax=c.spec.front
 for(const s of [-1,1]){
  const g=forging(ax,s,0,model===3).rim
  const p=g.getAttribute('position')
  let clearance=10,contact=0,minRad=10
  const v=new T.Vector3(),h=new T.Object3D()
  for(let k=-10;k<=10;k++){
   const rate=k/10,turn=-rate*(.424+.041*s*rate)
   h.position.set(s*(ax.track-.031*Math.abs(turn)),ax.r,ax.z)
   h.rotation.set(0,turn,.019*s,'YXZ')
   h.updateMatrix()
   for(let i=0;i<p.count;i++){
    if(g.getAttribute('surface').getX(i)!==215)continue
    v.fromBufferAttribute(p,i).applyMatrix4(h.matrix)
    const d=c.lip(v.z)-v.y
    const radius=ax.arch-Math.hypot(v.z-ax.z,Math.max(v.y-ax.r,0))
    minRad=Math.min(minRad,radius)
    if(Math.abs(v.x)<.635||v.y<c.apron(v.z))continue
    clearance=Math.min(clearance,d)
    if(d<0)contact++
   }
  }
  assert.equal(contact,0)
   assert.ok(minRad>.012&&clearance>.012)
   g.dispose()
 }
}
})

import {SuperSport} from '../src/sg/superSport'
import {handAnchor} from '../src/sg/grip'
test('2070 / driver palm tracks a point on the tilted steering wheel in both cockpits',()=>{
 const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 const standard=new T.MeshBasicMaterial()
 const material={standard,d:{u:{}}} as unknown as Fabric
 const v=new T.Vector3(),q=new T.Vector3()
 const people=[0,1,2,3].map(i=>new Performer(i,material,lettering,data,false))
 for(const id of [0,3]){
  const car=new SuperSport(material.d,lettering,id,0xde1605)
  for(const m of people){
   for(let j=-10;j<=10;j++){
    const steering=j/10
    car.pose({steering,wheel:0,speed:0})
    car.seat(m,2.51,steering)
    car.group.updateMatrixWorld(true)
    for(let i=0;i<2;i++){
     const s=i?1:-1
     handAnchor(car.control,s,q)
     v.set((m.cut.male?-.042:-.035)*s,m.cut.male?-.087:-.082,-.005).applyMatrix4(m.flex[7+4*i].matrixWorld)
     assert.ok(v.distanceTo(q)<.001,'hand misses wheel on '+id+' driver '+m.id+' steer '+j)
    }
   }
   car.leave(m)
   assert.equal(m.group.scale.x,m.scale)
   assert.ok(m.face.group.visible)
  }
  car.dispose()
 }
 for(const m of people)m.dispose()
 standard.dispose()
})

test('2070 / hair clears the roof over the full steering arc of both cars',()=>{
 const w=lettering,mat={standard:new T.MeshBasicMaterial(),d:{u:{}}} as unknown as Fabric
 const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 for(const id of [0,3]){
  const car=new SuperSport(mat.d,w,id,0xffaa00)
  const v=new T.Vector3()
  for(const profile of [0,1,2,3]){
   const m=new Performer(profile,mat,w,data,true)
   let clearance=2,max=0,bad=0,off=0,limit=''
   for(let i=-5;i<=5;i++){
    car.pose({steering:i/5,speed:0,wheel:0})
    car.seat(m,1.807,i/5)
    car.group.updateMatrixWorld(true)
    m.face.group.traverse((mesh)=>{
     if(!(mesh instanceof T.Mesh))return
     const a=mesh.geometry.getAttribute('position')
     if(!a)return
     for(let j=0;j<a.count;j++){
      v.fromBufferAttribute(a,j).applyMatrix4(mesh.matrixWorld)
      max=Math.max(max,v.y)
      const d=car.template
      const s=v.x/(d.fast?.557:.579)
      const t=(v.z-d.roofZ(true,s))/(d.roofZ(false,s)-d.roofZ(true,s))
      const head=d.roof(s,t)[1]-v.y
      if(head<clearance){
       clearance=head;limit=[v.x,v.y,v.z,s,t].map(a=>a.toFixed(3)).join(',')
      }
      if(head<0)bad++
      if((Math.abs(s)>1||t<0||t>1)&&v.y>d.spec.roof-.058)off++
     }
    })
   }
   assert.ok(clearance>.015&&max<car.template.spec.roof&&bad===0&&off===0,'head clearance '+clearance+'m at '+limit+' in '+id+' driver '+profile)
   car.leave(m);m.dispose()
  }
  car.dispose()
 }
 mat.standard.dispose()
})
