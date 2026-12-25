import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch} from '../src/geometry'
import {loadCity} from '../tools/sg/read'
import {centres,hotelForm,links} from '../src/sg/atria'
import {ir2,block,blade,horizon,hotelSection,roof,floors,towerPosition,projectedIR2} from '../src/sg/skyloopPlan'
import {expoLots,pavilionPoint,vaultPoint} from '../src/sg/galleria'
import {allees,misters,onPromontory,quayEdge} from '../src/sg/quayGarden'
import {inShape} from '../src/sg/atlas'
import {edges} from '../src/sg/buildings'
import {scheme,spireWall} from '../src/sg/spires'
import {Monuments} from '../src/sg/atelier'
import {tropical} from '../src/sg/tropical'
import {springLot,greenLot,oasiaLot} from '../src/sg/gardenDeck'
import {greenLevels} from '../src/sg/capitaSpring'
import {petal,coolVoid} from '../src/sg/capitaGreen'
import {bower,halfRun,terraces,bowerHeight} from '../src/sg/oasia'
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

test('Shop canopy and south glass pavilion keep their spans and do not fold over near a bend',()=>{
 for(let i=0;i<216;i++){
  const t=i/216,next=(i+1)/216
  const a=vaultPoint(t,0),b=vaultPoint(t,1)
  const span=Math.hypot(a[0]-b[0],a[2]-b[2])
  assert.ok(span>25.4&&span<42.72)
  assert.ok(a[1]<=15&&b[1]<=15&&vaultPoint(t,.5)[1]>26)
  for(const u of [0,.5,1]){
   const p=vaultPoint(t,u),p1=vaultPoint(next,u)
   assert.ok((p1[0]-p[0])*(b[2]-a[2])-(p1[2]-p[2])*(b[0]-a[0])>0)
  }
 }
 const diameter=2*pavilionPoint(0,0)[0]
 assert.ok(Math.abs(diameter-30)<.13)
 assert.ok(Math.abs(17.326-pavilionPoint(0,0)[1]-17)<.05)
 for(const id of expoLots){
  const all=atlas.towers.filter(t=>t.id===id)
  assert.ok(all.some(t=>t.arcade===2&&t.base===4&&t.h===25))
  assert.ok(all.some(t=>t.arcade===1&&!t.base&&t.h===4))
 }
})

test('The 2070 resort projection leaves the east-west link and the surrounding roadways clear',()=>{
 const shells=atlas.towers.filter(t=>t.id===ir2)
 assert.equal(shells.length,projectedIR2().length)
 const low=shells.filter(t=>t.base<2)
 assert.equal(low.length,2)
 for(const z of [-2,2,6])for(let u=-66;u<=66;u+=.5){
  const [x,,v]=horizon(u,0,z,block)
  assert.ok(!low.some(a=>inShape(x,v,a)))
 }
 for(const s of atlas.streets){
  if(s.left>951||s.right<661||s.top>721||s.bottom<403||s.flags&32)continue
  for(let j=2;j<s.points.length;j+=2){
   const x=s.points[j-2],z=s.points[j-1],dx=s.points[j]-x,dz=s.points[j+1]-z
   const d=Math.hypot(dx,dz)
   if(!d)continue
   for(const side of [-.5,0,.5])for(let i=0;i<=d;i+=2.13){
    const u=x+dx*i/d+side*s.width*dz/d
    const v=z+dz*i/d-side*s.width*dx/d
    assert.ok(!low.some(a=>inShape(u,v,a)),s.name+' #'+s.index)
   }
  }
 }
 const [cx,,cz]=towerPosition(0,0,0)
 assert.ok(low.some(a=>inShape(cx,cz,a)))
 for(const top of [false,true])for(let j=0;j<72;j++){
  const a=blade(j/72,top),b=blade(j/72+1,top)
  assert.ok(a.every((n,i)=>Math.abs(n-b[i])<1e-9))
  assert.ok(a[1]>roof&&a[1]<roof+25)
 }
 for(let k=0;k<floors;k++){
  for(let i=0;i<=44;i++){
   const [x,y,z]=hotelSection(i/44,k)
   const [u,v,w]=hotelSection(i/44,k+1)
   assert.ok(v>y+3.82&&Math.hypot(u-x,w-z)<.61)
  }
 }
})

test('The three original lobby spans narrow northwards without a gap in the upper tower',()=>{
 let last=Infinity
 for(const [i,[x,z,theta]] of centres.entries()){
  const {base,west,side,offset,depth}=hotelForm(i)
  assert.ok(base<last&&base>5)
  last=base
  assert.ok(offset>west&&depth>12)
  const body=atlas.towers.find(t=>t.id===[116801004,172307472,172307471][i])
  assert.ok(body&&body.h>192)
  for(const u of [west+1.4,side(0)+depth-1.44]){
   assert.ok(inShape(x+Math.cos(theta)*u,z+Math.sin(theta)*u,body))
  }
  for(let h=0;h<=193;h++){
   assert.ok(side(h)>=side(h+1))
   assert.ok(side(h)>offset)
   if(h>=85)assert.ok(side(h)-offset<.35)
  }
 }
 assert.ok(links.every(id=>atlas.towers.some(t=>t.id===id&&t.h>=13)))
})

test('The harbour office terraces, rooftop wind scoop and Oasia bower follow the surveyed lots',()=>{
 const [a,b]=greenLevels
 assert.equal(a,100)
 assert.equal(b-a,35)
 for(let j=0;j<4;j++)for(let i=0;i<=16;i++){
  const u=i/16,base=petal(j,u,0),lip=petal(j,u,1)
  assert.ok(Math.hypot(base[0],base[2])<8.4)
  assert.ok(Math.hypot(lip[0],lip[2])>10)
  assert.ok(lip[1]>=220&&lip[1]<=coolVoid[1]+.01)
 }
 assert.equal(petal(0,.5,1)[1],242)
 assert.equal(terraces.length,4)
 assert.ok(Math.abs(bowerHeight-terraces[3]-42.9)<.001)
 for(let i=0;i<101;i++){
  const y=4+(bowerHeight-4)*i/100
  const a=bower(halfRun,y),b=bower(-halfRun,y)
  assert.ok(Math.abs(a[0]+b[2])<.001&&Math.abs(a[2]-b[0])<.001,'open corner at '+y)
  assert.ok(-bower(0,y)[2]>=17.6)
 }
 for(const [id,height] of [[springLot,280],[greenLot,242],[oasiaLot,bowerHeight]]){
  const entries=atlas.towers.filter(t=>t.id===id)
  assert.ok(Math.abs(Math.max(...entries.map(e=>e.h))-height)<.1,String(id))
 }
})

test('Garden towers export separate opaque, glazing, sign and foliage meshes with finite coordinates',()=>{
 const seen:number[]=[]
 const words={name(b:Batch,label:string,x:number,y:number,z:number,w:number,h:number,yaw:number,c:number){
  assert.ok(label&&w>0&&h>0)
  b.panel(x,y,z,w,h,yaw,c,140)
 }}
 const city=new Monuments({a:atlas} as never,{} as never,words as never,{put(){}} as never,{} as never)
 city.omit=ids=>seen.push(...ids)
 tropical(city)
 assert.deepEqual(seen,[springLot-1,springLot,greenLot,oasiaLot])
 assert.equal(city.acts.length,3)
 for(const [index,site] of city.acts.entries()){
  const room=city.stage({} as never)
  site.draw(room)
  const counts=[],key=site.job!.key
  assert.equal(room.tick.length,0)
  for(const batch of [room.b,room.g,room.sign,room.leaves]){
   assert.ok(batch.count>0,key)
   counts.push(batch.count)
   const mesh=batch.pack(true)
   assert.ok(mesh.coords.every(Number.isFinite),key)
   assert.ok(mesh.indices.every(i=>i*5<mesh.coords.length),key)
   for(let j=0;j<mesh.dirs.length;j+=3){
    if(Math.hypot(mesh.dirs[j],mesh.dirs[j+1],mesh.dirs[j+2])<122)
     assert.fail(key+' invalid normal at vertex '+j/3+': '+Array.from(mesh.coords.slice(j/3*5,j/3*5+3)))
   }
   if(batch===room.b){
    const [lo,hi]=mesh.bounds!
    assert.ok(lo[1]<0&&Math.abs(hi[1]-[280,242,190.9][index])<1.2,key+' height '+hi[1])
   }
  }
  const full=counts.reduce((a,b)=>a+b,0)
  const simple=city.stage({} as never)
  site.alternative!.design.draw(simple)
  const out=[simple.b,simple.g,simple.leaves].map(b=>b.pack(true))
  const reduced=out.reduce((a,b)=>a+b.indices.length/3,0)
  console.log(key,full,'->',reduced)
  for(const b of out){
   assert.ok(b.coords.length>0&&b.coords.every(Number.isFinite))
   assert.ok(b.indices.every(i=>i*5<b.coords.length))
  }
  assert.ok(reduced<full*.14,key+' distant detail')
  const [lo,hi]=out[0].bounds!
  assert.ok(lo[1]<30&&Math.abs(hi[1]-[280,242,190.9][index])<1.2,key+' distant bounds')
 }
})

test('The skyline mesh stays visible during delayed swaps and avoids churn next to a boundary',()=>{
 let resets=0
 const d={quality:2,invalidate(){resets++}}
 const city=new Monuments({a:atlas} as never,{d} as never,{} as never,{} as never,{} as never)
 const live=new Set<string>()
 const draw=(name:string)=>(s:ReturnType<Monuments['stage']>)=>{
  assert.equal(live.size,0)
  live.add(name)
  s.chunk.cleanup(()=>live.delete(name))
 }
 city.site(0,0,4100,draw('near'),'proof',{swapAt:750,draw:draw('far')})
 let wait=false
 city.background={
  take:(_,c,force)=>wait&&!force?'later':'local',
  close(){},plan(){}
 }
 const step=(x:number,want:string)=>{
  city.update({x,z:0},true)
  assert.deepEqual([...live],want?[want]:[],'at '+x)
 }
 step(1400,'far')
 const jobs:Parameters<Monuments['reserve']>[1]=[]
 city.reserve({x:831,z:0},jobs)
 assert.deepEqual(jobs.map(j=>j.key),['site/proof'])
 step(722,'far')
 wait=true
 step(551,'far')
 wait=false
 step(595,'near')
 for(const d of [759,723,779,704,759])step(d,'near')
 wait=true
 step(948,'near')
 wait=false
 step(973,'far')
 d.quality=0
 step(522,'far')
 wait=true
 step(108,'near')
 wait=false
 step(503,'far')
 step(4707,'')
 step(141,'near')
 assert.equal(resets,2)
 city.dispose()
 assert.equal(live.size,0)
})
