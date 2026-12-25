import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {unpack} from '../src/geometry'
import {loadCity} from '../tools/sg/read'
import {Monuments} from '../src/sg/atelier'
import {Roadbed} from '../src/sg/roadbed'
import {mcCallum} from '../src/sg/canopy'

test('2070 / the McCallum roof covers the walk without closing a bus lane or stair landing',()=>{
 const a=loadCity(),r=new Roadbed(a)
 const labels:string[]=[]
 const site=new Monuments(r,{} as any,{name:(_b:unknown,key:string)=>labels.push(key)} as any,{put(){}} as any,{} as any)
 mcCallum(site)
 const q=site.stage({} as any)
 const designs=site.designs()
 assert.equal(designs.length,1)
 designs[0].draw(q)
 assert.deepEqual(labels,['M C C A L L U M','M C C A L L U M'])
 const frame=q.b.pack()
 for(const {coords} of [frame,q.leaves.pack()]){
  assert.ok(coords.length>1000)
  assert.ok(coords.every(Number.isFinite))
 }
 const material=new T.MeshBasicMaterial({side:T.DoubleSide})
 const mesh=new T.Mesh(unpack(frame),material)
 const ray=new T.Raycaster()
 const ceiling=(x:number,y:number,z:number)=>{
  ray.set(new T.Vector3(x,y+.08,z),new T.Vector3(0,1,0))
  return (ray.intersectObject(mesh,false)[0]?.distance??Infinity)+.08
 }
 const deck=a.streets[190355]
 assert.ok(deck.kind===7&&deck.flags&16)
 const turn=a.streets[190312]
 for(const s of [deck,turn]){
  assert.equal(s.width,2)
  for(let d=s===turn?3.01:0;d<r.length(s);d+=.535){
   const p=r.at(s,d),h=ceiling(p.x,p.y,p.z)
   assert.ok(h>2.18&&h<4.44,'Gap or low roof at '+[s.index,d,h])
  }
 }
 let lanes=0
 for(let d=.09;d<r.grade(deck).path[1];d+=.366){
  const {x,z}=r.at(deck,d),st=a.distanceToStreet(x,z,18,t=>t.name==='Robinson Road')
  assert.ok(st.road)
  if(st.d>st.road.width/2-.1)continue
  lanes++
  const y=a.height.y(x,z)+r.level(st.road)+r.value(st.road,st.index,st.t)
  const h=ceiling(x,y,z)
  assert.ok(h>4.62,'Overhead obstruction at '+[x,z,h])
 }
 assert.ok(lanes>23)
 material.dispose()
 mesh.geometry.dispose()
})
