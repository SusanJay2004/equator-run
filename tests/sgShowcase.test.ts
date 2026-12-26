import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../src/sg/facialMesh'
import {Performer} from '../src/sg/performer'
import {floorPlan} from '../src/sg/street/plan'
import {shopModel} from '../src/sg/street/shopModel'
import {makeDisplay,displayBuffers,assemble,staffStyle} from '../src/sg/street/fittings'

const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
function same(g:T.BufferGeometry,f:T.BufferGeometry){
 assert.deepEqual(f.index?.array,g.index?.array)
 assert.deepEqual(Object.keys(f.attributes),Object.keys(g.attributes))
 for(const [name,a] of Object.entries(g.attributes)){
  const b=f.getAttribute(name)
  assert.equal(a.itemSize,b.itemSize)
  assert.equal(a.count,b.count)
  assert.equal(a.normalized,b.normalized)
  assert.deepEqual(a.array,b.array)
  if('offset' in a)assert.ok('offset' in b&&a.offset===b.offset&&a.data.stride===b.data.stride)
 }
}
test('transferred shop and clerk match local full-resolution meshes including all bone weights',()=>{
 const p=floorPlan({x:10,y:1,z:420,yaw:1.47,title:'KOPI LAB',kind:'retail',interior:6,span:8.617,
  id:'walkin-32',seed:7,floor:15,height:72})
 const local=shopModel(p)
 const parcel=makeDisplay(p,data)
 const list=displayBuffers(parcel)
 const q=assemble(structuredClone(parcel,{transfer:list}))
 assert.ok(list.length>=10&&list.every(b=>!b.byteLength))
 same(local.geometry(),q.body)
 same(local.glass.geometry(),q.pane)
 assert.equal(q.start,local.furnitureStart)
 assert.deepEqual(q.glow,local.glow);assert.deepEqual(q.pips,local.pips)
 const {id,style}=staffStyle(local)
 const f={standard:new T.MeshBasicMaterial(),d:{u:{}}} as any,w={map:new Map()} as any
 const staff=new Performer(id,f,w,data,true,style)
 assert.ok(q.host)
 const brought=new Performer(id,f,w,data,true,style,undefined,q.host)
 same(staff.body.geometry,brought.body.geometry)
 assert.equal(staff.face.meshes.length,brought.face.meshes.length)
 for(const [i,m] of staff.face.meshes.entries())same(m.geometry,brought.face.meshes[i].geometry)
 for(const a of [staff,brought]){
  a.pose({clock:1.61,phase:.82,speed:0,greeting:1.26,talk:.82})
  a.group.updateMatrixWorld(true)
 }
 for(const [i,b] of staff.flex.entries())assert.deepEqual(b.matrixWorld,brought.flex[i].matrixWorld)
 for(const a of [staff,brought])a.dispose()
})
test('a moving street camera maps the same light ray to every window corner, including off-axis',async()=>{
 const {frameOpening}=await import('../src/sg/street/window')
 const c=new T.PerspectiveCamera()
 const eye=new T.Vector3()
 for(const x of [-1.173,0,2.341]){
  const opening={x,bottom:.716,top:3.2,width:6.808,inset:.269}
  for(const viewer of [-3,0,2,4])for(const height of [.8,1.714,3.21]){
   eye.set(viewer,height,4.6)
   assert.ok(frameOpening(c,eye,opening,9.21,3.8))
   const light=new T.Vector3(0,0,0)
   for(const side of [-1,1])for(const top of [-1,1]){
    light.set(side,top,0).unproject(c).sub(c.position).normalize()
    const through=new T.Vector3(x+side*opening.width*.5,top>0?opening.top:opening.bottom,-opening.inset)
    assert.ok(through.sub(eye).normalize().distanceTo(light)<1e-5)
   }
  }
  assert.equal(frameOpening(c,eye.set(1,1,-2),opening,9.21,3.8),false)
 }
})
test('hero templates preserve insignia and saved colours without sharing joints or face controls',async()=>{
 const {prepareLead,transferLead,dressLead}=await import('../src/sg/street/fittings')
 const map=new Map(['LAN','FORGE','1°17′N','HAMI','MANTA','ORCHID','MONSOON'].map((k,i)=>[k,[i*.116,.3,.6,.4]]))
 const f={standard:new T.MeshBasicMaterial(),d:{u:{}}} as any,w={map} as any
 for(const [id,kit] of [[0,0],[1,3],[2,0],[3,6]]){
  const parcel=prepareLead(id,kit,w,data)
  const wire=structuredClone(parcel,{transfer:transferLead(parcel)})
  const original=new Performer(id,f,w,data)
  original.wear(kit,w,data)
  const one=new Performer(id,f,w,data,true,undefined,undefined,dressLead(wire))
  const two=new Performer(id,f,w,data,true,undefined,undefined,dressLead(wire))
  same(original.body.geometry,one.body.geometry)
  for(const [i,m] of one.face.meshes.entries())same(m.geometry,original.face.meshes[i].geometry)
  assert.notEqual(one.skeleton,two.skeleton)
  assert.notEqual(one.face.skin.expression,two.face.skin.expression)
  assert.notEqual(one.body.geometry,two.body.geometry)
  assert.equal(one.body.geometry.getAttribute('position').array,two.body.geometry.getAttribute('position').array)
  const ready=one.body.geometry
  one.wear(kit,w,data)
  assert.equal(one.body.geometry,ready)
  one.pose({clock:1,phase:1,speed:7,talk:1,look:.45})
  assert.notDeepEqual(one.face.skin.expression,two.face.skin.expression)
  one.dispose()
  same(original.body.geometry,two.body.geometry)
  two.dispose();original.dispose()
 }
})
