import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/geometry'
import {loadCity} from '../tools/sg/read'
import {allees,misters,onPromontory,quayEdge} from '../src/sg/quayGarden'
import {inShape} from '../src/sg/atlas'
import {edges} from '../src/sg/buildings'
import {scheme,spireWall} from '../src/sg/spires'
import {tenancies} from '../src/sg/windowField'

const atlas=loadCity()

test('Waterfront parent envelopes respect measured roofs instead of default commercial heights',()=>{
 for(const [id,h] of [[99348745,8.64],[986973998,23],[182819156,4.801],[1097416995,4.692],[986973996,3.92],[116905040,186.1],[116905042,245],[116905045,222],[509003529,240],[325793771,245],[325793747,215]]){
  const heights=atlas.towers.filter(t=>t.id===id)
  assert.ok(heights.length>0)
  assert.ok(Math.abs(Math.max(...heights.map(t=>t.h))-h)<.01,String(id))
  assert.ok(heights.every(t=>t.h>t.base))
 }
})

test('Every bespoke crown is closed at the correct altitude and the sails have changing floor plates',()=>{
 let count=0,vertices=0
 for(const t of atlas.towers){
  const q=scheme(t)
  if(!q)continue
  count++
  const b=new Batch(),o=new Batch()
  const y=atlas.height.y(t.x,t.z),low=y+(t.base||-2.34)
  edges(t,spireWall(b,o,t,q,y,low))
  const g=b.pack(true),trim=o.pack(true)
  vertices+=g.coords.length/5+trim.coords.length/5
  for(const data of [g,trim]){
   assert.ok(data.coords.every(Number.isFinite))
   assert.ok(data.indices.every(i=>i*5<data.coords.length))
   assert.ok(data.dirs.every((_,j)=>j%3!==0||Math.hypot(data.dirs[j],data.dirs[j+1],data.dirs[j+2])>122),String(t.id))
  }
  assert.ok(Math.abs(g.bounds![0][1]-low)<.005)
  assert.ok(Math.abs(g.bounds![1][1]+q.band-y-t.h)<.005,'glass '+t.id)
  assert.ok(trim.bounds![1][1]>=y+t.h-.005&&trim.bounds![1][1]<y+t.h+3)
  if(q.bow){
   const a=g.coords
   const rows=new Set<number>(),plans=new Set<number>()
   for(let j=0;j<a.length;j+=5){
    rows.add(a[j+1])
    plans.add(Math.round(a[j]*100))
   }
   assert.ok(rows.size>6&&plans.size>t.points.length)
  }
 }
 assert.ok(count>=26)
 assert.ok(vertices>4000)
})

test('Remote windows retain bright sources, dark space and filtered transitions',()=>{
 const office=tenancies(false),home=tenancies(true)
 const stats=(t:T.DataTexture)=>{
  const {data,width:w}=t.image
  assert.ok(t.generateMipmaps&&t.wrapS===T.RepeatWrapping&&t.wrapT===T.RepeatWrapping)
  assert.equal(w,1024)
  let bright=0,lit=0,total=0
  for(let i=0;i<data.length;i+=4){
   const b=data[i]+data[i+1]+data[i+2]
   if(b>262)bright++
   if(b>42)lit++
   total++
  }
  assert.ok(bright>1000&&lit>total*.07&&lit<total*.54)
  return bright
 }
 assert.notEqual(stats(office),stats(home))
 office.dispose();home.dispose()
})

test('Piers, mist towers and ordered tree rows follow the survey and leave the central lawn clear',()=>{
 const posts=misters.map(([x,z])=>({x,z})).concat(...allees)
 assert.ok(onPromontory(232,487))
 assert.equal(onPromontory(214,392),false)
 for(const {x,z} of posts){
  const where=x+','+z
  assert.equal(atlas.water(x,z),false,where+' in the reservoir')
  assert.ok(!atlas.cell(x,z).towers.some(t=>t.base<3.5&&inShape(x,z,t)),where+' in a lobby')
  const route=atlas.distanceToStreet(x,z,12,s=>s.kind>=6&&s.kind<=8)
  assert.ok(route.d>1.92,where+' over a pedestrian centreline at '+route.d.toFixed(2))
  const road=atlas.distanceToStreet(x,z,18)
  if(road.road)assert.ok(road.d-road.road.width*.5>.84,where+' on the carriageway')
 }
 for(let j=1;j<quayEdge.length;j++){
  const [x,z]=quayEdge[j-1],[u,v]=quayEdge[j]
  const d=Math.hypot(u-x,v-z)
  for(const t of [.22,.5,.78]){
   const a=x+(u-x)*t,b=z+(v-z)*t,dx=.5*(v-z)/d,dz=.5*(x-u)/d
   assert.ok(atlas.water(a+dx,b+dz)&&!atlas.water(a-dx,b-dz),'detached edge '+j)
  }
 }
})
