import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {composite,G,dimensions} from '../src/sg/bodies'
import {placement} from '../src/sg/roadCabin'
import {Touring} from '../src/sg/touring'
import {playerSize,footprint} from '../src/sg/vehicleSize'
import {K} from '../src/sg/lacquer'
import type {Lettering} from '../src/sg/wordmarks'
import type {Optics} from '../src/sg/optics'

const d={u:{}} as unknown as Optics
const words={map:{get:()=>[.1,.2,.6,.9]}} as unknown as Lettering
const models=[1,2,4,5,6,7]
test('Boarding a street car preserves the contact patch, wheelbase and outer panels',()=>{
 for(const id of models){
  const car=new Touring(d,words,id,0xd3f4fa),spec=dimensions(id)
  try{
   assert.deepEqual(playerSize(id).slice(0,2),footprint(id),'collision changes on entry '+id)
   assert.equal(car.wheels.length,4)
   for(const {front,pivot,side} of car.wheels){
    assert.ok(Math.abs(pivot.position.z-(front?spec.front:spec.back))<.0001)
    assert.ok(Math.abs(pivot.position.y-spec.radius)<.0001)
    assert.ok(Math.abs(pivot.position.x-spec.track*side)<.0001)
   }
   const exterior=composite(spec,words,0,true).pack()
   const key=(x:number,y:number,z:number)=>[x,y,z].map(f=>f.toFixed(5)).join(',')
   const tags=new Set<number>(),panels=new Set<string>()
   car.shape.traverse(child=>{
    if(!(child instanceof T.Mesh))return
    const v=child.geometry.getAttribute('position'),k=child.geometry.getAttribute('surface')
    for(let i=0;i<v.count;i++){
     tags.add(k.getX(i))
     if(k.getX(i)===K.coat)panels.add(key(v.getX(i),v.getY(i),v.getZ(i)))
    }
   })
   assert.ok(panels.size>500,'paint '+id)
   assert.ok([K.glass,K.leather,K.head,K.tail,K.label,K.coat,K.indicator].every(t=>tags.has(t)),'incomplete surfaces '+id+' '+[...tags])
   if(id===6)assert.ok(tags.has(K.policeR)&&tags.has(K.policeB))
   let total=0
   for(let j=0;j<exterior.coords.length;j+=5){
    if(exterior.tags[j/5*4+3]!==G.paint)continue
    const p=key(exterior.coords[j],exterior.coords[j+1],exterior.coords[j+2])
    assert.ok(panels.has(p),'panel missing on '+id+' at '+p)
    total++
   }
   assert.ok(total>1000)
  }finally{car.dispose()}
 }
})

test('Taxi door carries the actual liner, markings and side glass, leaving the dash fixed',()=>{
 const car=new Touring(d,words,5,0x208094)
 const ink=car.paintwork.enamel
 try{
  car.doorsOpen(1)
  car.group.updateMatrixWorld(true)
  const p=new T.Vector3(),l=new T.Vector3()
  const parts:{mesh:T.Mesh;far:number;tag:Set<number>}[]=[]
  car.group.traverse(obj=>{
   if(!(obj instanceof T.Mesh)||!obj.geometry.index)return
   const g=obj.geometry,tag=new Set<number>()
   const v=g.getAttribute('position'),m=g.getAttribute('surface')
   let far=0
   for(const j of g.index!.array){
    p.fromBufferAttribute(v,j).applyMatrix4(obj.matrixWorld)
    far=Math.max(far,-p.x);tag.add(m.getX(j))
   }
   if(far>1.3)parts.push({mesh:obj,far,tag})
  })
  const panel=parts.find(r=>r.tag.has(K.leather)&&r.tag.has(K.mesh))
  const glass=parts.find(r=>r.tag.has(K.glass))
  const shell=parts.find(r=>r.tag.has(K.coat)&&r.tag.has(K.label))
  assert.ok(panel?.mesh.material===ink&&glass&&shell,'missing liner, glass or door decal')
  assert.ok(panel.far>1.53&&panel.far<1.821)
  const v=panel.mesh.geometry.getAttribute('position')
  const closed=()=>l.fromBufferAttribute(v,0).applyMatrix4(panel.mesh.matrixWorld).clone()
  const start=closed()
  car.doorsOpen(0);car.group.updateMatrixWorld(true)
  assert.ok(closed().x>-.86)
  car.doorsOpen(1);car.group.updateMatrixWorld(true)
  assert.ok(start.distanceTo(closed())<1e-5)
  car.sweep(.82,0)
  car.inside(true)
  assert.ok(!car.glass.visible&&!glass.mesh.visible)
  car.sweep(1.45,.51)
  assert.ok(car.glass.visible&&glass.mesh.visible)
 }finally{car.dispose()}
})

import {readFileSync} from 'node:fs'
import {SuperSport} from '../src/sg/superSport'
import {Performer} from '../src/sg/performer'
import {unpackFaces} from '../src/sg/facialMesh'
import type {Fabric} from '../src/sg/fabric'
import {C} from '../src/sg/cut'

test('Driver soles reach the footwell and hair clears curved roofs at steering lock',()=>{
 const skins=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 const mat={standard:new T.MeshBasicMaterial(),d} as unknown as Fabric
 const actors=[0,1,2,3].map(id=>new Performer(id,mat,words,skins,true))
 const v=new T.Vector3(),q=new T.Vector3()
 for(const id of [...models,0,3,12]){
  const race=id===3||id===0
  const car=race?new SuperSport(d,words,id,0xbb3355):new Touring(d,words,id,0xbb3355)
  const spec=dimensions(id),van=id===7,retro=id===4,suv=id===1
  const floor=race?.247:id===12?.287:van?.483:spec.sill+.087
  try{
   for(const m of actors){
    const g=m.body.geometry,p=g.getAttribute('position'),s=g.getAttribute('surface')
    let clear=5,off=0
    for(const turn of [-1,0,1]){
     car.pose({steering:turn,wheel:0,speed:8,brake:(turn+1)*.5})
     car.seat(m,.314,turn,false)
     car.group.updateMatrixWorld(true)
     m.skeleton.update()
     const gap=[5,5]
     for(let i=0;i<p.count;i++){
      if(s.getX(i)!==C.sole)continue
      const side=p.getX(i)<0?0:1
      v.fromBufferAttribute(p,i)
      m.body.applyBoneTransform(i,v).applyMatrix4(m.body.matrixWorld)
      gap[side]=Math.min(gap[side],v.y-floor)
     }
     assert.ok(gap.every(n=>Math.abs(n)<.004),'footwell '+[id,m.id,turn,...gap])
     if(!race&&id!==12)m.face.group.traverse(mesh=>{
      if(!(mesh instanceof T.Mesh))return
      const a=mesh.geometry.getAttribute('position')
      for(let i=0;i<a.count;i++){
       v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld)
       const u=v.x/(spec.beam*(van?.901:suv?.782:.694))
       const dz=u*u*(retro?.048:van?.065:.121)
       const t=(v.z-spec.roof0-dz)/(spec.roof1-spec.roof0-2*dz)
       const roof=spec.height-(.04*u*u+.039*u**6)-(van?.013:.053)*(2*t-1)**2
       clear=Math.min(clear,roof-v.y)
       if(Math.abs(u)>1||t<0||t>1)off++
      }
     })
     const helm=car instanceof Touring?car.helm:car.control
     for(let i=0;i<2;i++){
      const k=i?1:-1
      v.set((m.cut.male?-.042:-.035)*k,m.cut.male?-.087:-.082,-.005).applyMatrix4(m.flex[7+4*i].matrixWorld)
      q.set((id===12?.188:.166)*k,.033,0).applyMatrix4(helm.matrixWorld)
      assert.ok(v.distanceTo(q)<.0011,'hand gap '+[id,m.id,turn])
     }
    }
    assert.ok(clear>.025&&!off,'roof '+[id,m.id,clear,off])
    car.leave(m)
   }
  }finally{car.dispose()}
 }
 for(const m of actors)m.dispose()
 mat.standard.dispose()
})

test('All rear-view mirrors have an unobstructed sight line from the cockpit',()=>{
 const hit=new T.Raycaster(),camera=new T.PerspectiveCamera()
 hit.layers.enableAll()
 const q=new T.Vector3()
 for(const id of models){
  const car=new Touring(d,words,id,0x2123a2)
  const rig=placement(dimensions(id))
  const at=new T.Vector3(...rig.rear)
  try{
   car.pose({steering:.52,wheel:0,speed:0})
   car.inside(true);car.group.updateMatrixWorld(true);car.cockpit(camera)
   for(const x of [-.084,0,.084])for(const y of [-.021,.0,.021]){
    q.copy(at);q.x+=x;q.y+=y
    hit.far=camera.position.distanceTo(q)-.0004
    hit.set(camera.position,q.sub(camera.position).normalize())
    const seen=hit.intersectObjects([car.cabin,car.shell,car.helm],false)
    assert.equal(seen.length,0,'mirror blocked at '+[id,x,y,seen[0]?.point.toArray()])
   }
  }finally{car.dispose()}
 }
})
