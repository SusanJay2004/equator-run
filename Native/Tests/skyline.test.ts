import assert from 'node:assert/strict'
import {test} from 'node:test'
import {FieldMask,projectTile,surveyPlane,planeSize} from '../Forge/districtPlan'
import {type Area,type Tower,bounds} from '../../src/sg/atlas'

const polygon=(kind:number,...coords:number[]):Area=>{
 const points=Float32Array.from(coords)
 return {...bounds(points),points,holes:null,kind}
}
test('regional projection covers every corner, keeps north at the top and has no centre seam',()=>{
 for(const x of [-27800,-.1,0,26600])for(const z of [-20800,-.1,0,11050]){
  const uv=surveyPlane(x,z)
  assert.ok(uv.x>0&&uv.x<8192&&uv.z>0&&uv.z<4096)
  assert.ok(Math.abs(8*uv.x-32768-x)<.00001)
  assert.ok(Math.abs(8*uv.z-21504-z)<.00001)
 }
 assert.deepEqual(projectTile(-.01,.01),[-planeSize,0])
})
test('water holes, street lighting, tree crowns and roof footprints remain separate',()=>{
 const plate=new FieldMask(48,32,1,0,0)
 const main=polygon(0,1,1,45,1,45,31,1,31)
 main.holes=[polygon(1,9,9,16,9,16,15,9,15).points]
 plate.area(main);plate.area(polygon(2,2,2,7,2,7,29,2,29))
 assert.equal(plate.pixel(11,12)[3],0)
 assert.equal(plate.pixel(21,19)[3],255)
 assert.ok(plate.pixel(5,5)[0]>157)
 plate.road(2,6,38,6,5,2)
 assert.ok(plate.pixel(11,6)[2]>plate.pixel(11,22)[2]+100)
 const home=polygon(8,28,15,33,15,33,20,28,20)
 plate.roof({...home,h:12,seed:84,form:1} as Tower)
 assert.ok(plate.pixel(30,16)[1]>plate.pixel(25,16)[1])
 plate.tree(25,18,13)
 assert.ok(plate.pixel(25,18)[0]>94)
 assert.equal(plate.pixel(25,18)[3],255)
})

import {airBlock,groupTrees,TownMesh,addRelief} from '../Forge/townMesh'
import {decodeTally,encodeParcel} from '../Forge/parcel'
test('regional blocks preserve courtyards and band heights inside a strictly visual parcel',()=>{
 for(const [h,band] of [[13,1],[24,2],[95,3]]){
  const t={...polygon(5,0,0,24,0,24,28,0,28),id:7,x:12,z:14,form:2,base:0,h,seed:480,part:false}
  t.holes=[polygon(0,6,6,18,6,18,22,6,22).points]
  const m=new TownMesh()
  airBlock(m,t,()=>8)
  const packet=m.packet('air')
  assert.equal(packet.walls.length,0)
  const {vertices,indices,lights,trees}=decodeTally(encodeParcel(packet))
  assert.equal(vertices,40);assert.equal(indices,24*3)
  assert.equal(lights+trees,0)
  const {coords,indices:i,tags}=packet.surfaces[0].batch
  let roofArea=0
  for(let j=0;j<i.length;j+=3){
   const a=i[j],b=i[j+1],c=i[j+2]
   assert.ok([a,b,c].every(n=>coords[5*n+1]<=8+h&&coords[5*n+1]>=1))
   const face=tags[4*a+3]
   assert.ok(face===band||face===band+3)
   if(face===band+3){
    const x=coords[5*a],z=coords[5*a+2]
    roofArea+=.5*Math.abs((coords[5*b]-x)*(coords[5*c+2]-z)-(coords[5*c]-x)*(coords[5*b+2]-z))
   }
  }
  assert.ok(roofArea>439&&roofArea<480)
 }
})
test('shores stay open, adjacent grids share heights and isolated street trees never become hills',()=>{
 const plate=new FieldMask(240,240,1,-120,-120)
 plate.area(polygon(0,-90,-90,90,-90,90,90,-90,90))
 const h=(x:number,z:number)=>8+Math.abs(x)*.014-z*.017
 const strip=(x:number)=>{
  const m=new TownMesh()
  addRelief(m,plate,h,x,-48,96,24)
  const b=m.packet('shore').surfaces[0].batch
  return [...new Set(b.indices)].filter(i=>b.coords[5*i]===0).map(i=>b.coords[5*i+1]).sort()
 }
 assert.equal(strip(0).length,5);assert.deepEqual(strip(0),strip(-96))
 const water=new TownMesh()
 addRelief(water,plate,h,240,240,96,24)
 assert.equal(water.triangles,0)
 const wood=new TownMesh()
 groupTrees(wood,[{x:1,z:1,y:5,h:13}])
 assert.equal(wood.triangles,0)
 groupTrees(wood,[{x:2,z:2,y:5,h:14},{x:10,z:4,y:5,h:12},{x:18,z:7,y:5,h:11},{x:4,z:7,y:6,h:10}])
 assert.ok(wood.triangles>=5&&wood.triangles<=12)
})

import {groveKey} from '../Forge/townMesh'
test('distant canopy is not a square plantation, even over uniform woodland',()=>{
 const buckets=new Map<number,Array<{x:number,y:number,z:number,h:number}>>()
 for(let z=-336;z<=336;z+=8)for(let x=-336;x<=336;x+=8){
  const key=groveKey(x,z)
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key)!.push({x,y:2,z,h:11.83})
 }
 const m=new TownMesh()
 for(const b of buckets.values())groupTrees(m,b)
 const g=m.packet('t').surfaces[0].batch
 let crowns=0
 const impulses=[0,0,0,0],tops=[]
 for(let n=0;n<g.coords.length;n+=5){
  if(g.coords[n+4]<.85)continue
  crowns++
  tops.push(g.coords[n+1])
  for(let k=0;k<2;k++){
   const rad=g.coords[n+k*2]*Math.PI/16
   impulses[k*2]+=Math.sin(rad)
   impulses[k*2+1]+=Math.cos(rad)
  }
 }
 assert.ok(crowns>321&&m.triangles<7100,JSON.stringify({crowns,triangles:m.triangles}))
 assert.ok(Math.max(...tops)-Math.min(...tops)>.907)
 for(const i of [0,2])assert.ok(Math.hypot(impulses[i],impulses[i+1])/crowns<.128)
})

test('dense tropical stands keep separate high crowns on both sides of a bearing change',()=>{
 for(const turn of [0,.28,1.39,2.71]){
  const canopy=new TownMesh()
  const c=Math.cos(turn),s=Math.sin(turn)
  const grove=[]
  for(const i of [-14,-7,0,7,14])for(const j of [-8,0,8]){
   grove.push({x:i*c-j*s,z:i*s+j*c,y:4,h:12+.24*j})
  }
  groupTrees(canopy,grove)
  const {coords}=canopy.packet('wood').surfaces[0].batch
  const crests:number[]=[]
  for(let j=0;j<coords.length;j+=5)if(coords[j+4]>.85)crests.push(coords[j]*c+coords[j+2]*s)
  assert.ok(Math.min(...crests)<-2.8&&Math.max(...crests)>2.8,'a single peak covers a 28 metre stand')
  assert.ok(canopy.triangles<=16)
 }
})

import {quaySites} from '../../src/sg/southernPlan'
import {cape,fieldPoint} from '../../src/sg/cape'

test('the aerial survey inherits the waterfront plots, runway and hangars without changing the coastline',()=>{
 const district=new FieldMask(840,546,4,-3300,1350)
 const edge=polygon(0,-3300,1350,-471,1350,-471,3534,-3300,3534)
 district.area(edge)
 const before=district.data.filter((_,n)=>n%4===3)
 district.districts()
 const sample=(m:FieldMask,p:{x:number,z:number})=>m.pixel(Math.floor((p.x-m.west)/m.metres),Math.floor((p.z-m.north)/m.metres))
 for(const p of quaySites){
  if(p.x> -500)continue
  const pixel=sample(district,p)
  if(p.use==='park'||p.use==='meadow'||p.use==='verge')assert.ok(pixel[0]>123,'missing park '+p.index)
  if(p.use==='arcade'||p.use==='loft'||p.use==='garden')assert.ok(pixel[1]>144,'missing roof '+p.index)
 }
 assert.deepEqual(district.data.filter((_,n)=>n%4===3),before)
 const coast=new FieldMask(402,402,4,cape.x-804,cape.z-804)
 coast.area(polygon(0,cape.x-804,cape.z-804,cape.x+804,cape.z-804,cape.x+804,cape.z+804,cape.x-804,cape.z+804))
 coast.districts()
 for(const z of [-440,-70,0,410])assert.ok(sample(coast,fieldPoint(0,z))[1]<94,'runway')
 for(const z of [-64,69,143])assert.ok(sample(coast,fieldPoint(130,z))[1]>145,'hangar')
})
test('every distant tree triangle exposes its exact edge to the silhouette shader',()=>{
 const m=new TownMesh()
 groupTrees(m,[{x:1,z:9,y:12,h:14},{x:12,z:1,y:11,h:13},{x:4,z:1,y:10,h:19}])
 const {coords,indices}=m.packet('wood').surfaces[0].batch
 assert.ok(indices.length>0)
 for(let i=0;i<indices.length;i+=3){
  const uv=[0,1,2].map(q=>coords[indices[i+q]*5+4])
  assert.deepEqual(uv,[1,0,0])
 }
})

test('continuous stands cover spent hardscape, isolated roadside trees do not recolour the block',()=>{
 const m=new FieldMask(72,48,8,0,0)
 m.area(polygon(0,0,0,550,0,550,369,0,369))
 // A patch of former hard standing beside the field, and an ornamental row.
 for(let z=68;z<288;z+=16)for(let x=68;x<292;x+=16)m.tree(x,z,13)
 for(let z=68;z<288;z+=16)m.tree(430,z,13)
 m.road(75,120,274,120,12,1)
 m.pixel(20,20)[1]=184
 m.pixel(22,21)[3]=0
 const water=Buffer.from(m.pixel(22,21)),roof=Buffer.from(m.pixel(20,20)),road=Buffer.from(m.pixel(17,15))
 const lone=Buffer.from(m.pixel(54,19)),paving=Buffer.from(m.pixel(45,23))
 m.understorey()
 assert.deepEqual(m.pixel(22,21),water)
 assert.deepEqual(m.pixel(20,20),roof)
 assert.deepEqual(m.pixel(17,15),road)
 assert.deepEqual(m.pixel(54,19),lone)
 assert.deepEqual(m.pixel(45,23),paving)
 for(let x=14;x<29;x++)for(let z=18;z<31;z++){
  const [green,tone,lane,land]=m.pixel(x,z)
  if(!land||tone>146||lane)continue
  assert.ok(green>=200&&tone<=119,'exposed ground at '+x+', '+z+' with green '+green)
 }
})
