import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dimensions,composite,G} from '../src/sg/bodies'
import {detailTable} from '../src/sg/screenDetail'
import {unpackFaces} from '../src/sg/facialMesh'
import type {Lettering} from '../src/sg/wordmarks'

const faces=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
detailTable(readFileSync('assets/sg/distance.mesh'))
const words={map:{get:()=>[.1,.2,.6,.9]}} as unknown as Lettering
const models=[1,2,4,5,6,7,14,15,16,17]

test('front seat occupants have textured faces below the roof and no faces behind opaque glass',()=>{
 for(const model of models){
  const d=dimensions(model)
  const {coords,tags}=composite(d,words,0,false,faces).pack()
  const x=new Set<number>(),uv=new Set<number>()
  let low=Infinity,top=-Infinity,n=0
  for(let j=0;j<tags.length/4;j++){
   if(tags[j*4+3]!==G.face)continue
   n++
   const [px,y,z,u,v]=coords.subarray(j*5,j*5+5)
   assert.ok(u>=0&&v>=0&&u<=1&&v<=1)
   x.add(Math.sign(px));uv.add(u)
   assert.ok(z>d.glass0&&z<d.roof1)
   low=Math.min(y,low);top=Math.max(y,top)
  }
  const wanted=model===5||model%3===1?2:1
  assert.equal(x.size,wanted,'passengers '+model)
  assert.ok(uv.size>450&&n<=wanted*9200,'UVs / compact geometry '+[model,n,uv.size])
  assert.ok(low<d.belt+(model===7?.295:.135)&&top<d.height-.069&&top>d.belt+.142,'head '+[model,low,top])
  if(model===7)assert.ok(top>d.belt+.398&&low>d.belt+.073,'delivery driver too low '+[low,top])
  const a=composite(d,words,1,false,faces).pack().tags
  for(let j=3;j<a.length;j+=4)assert.notEqual(a[j],G.face)
 }
})

test('the driver steers even on the lower deck of a double-decker',()=>{
 const {coords,tags}=composite(dimensions(8),words,0,false,faces).pack()
 let head=0,hands=0,upper=0,lower=0
 for(let j=0;j<tags.length/4;j++){
  if(tags[4*j+3]===G.face){
   head++
   assert.ok(coords[5*j]>.563&&coords[5*j+1]<1.67&&coords[5*j+2]<-4.753)
  }
  if(tags[4*j+3]===G.grip)hands++
  if(tags[4*j+3]===G.rider){
   if(coords[j*5+1]>2.5)upper++
   else lower++
  }
 }
 assert.ok(head>3000&&hands>400)
 assert.ok(upper>12000&&lower>10000&&upper+lower<59000,'two passenger decks '+[upper,lower])
})

test('both hands wrap round the rim on right hand drive cars',()=>{
 for(const id of models){
  const d=dimensions(id),cx=d.beam*([1,16,7].includes(id)?.485:.443),y=d.belt-.074+(id===7?.165:0),z=d.roof0+.161-.388
  const {coords,tags}=composite(d,words,0,false,faces).pack()
  const touch=[0,0]
  for(let j=0;j<tags.length/4;j++){
   if(tags[j*4+3]!==G.grip)continue
   const dx=coords[5*j]-cx,dy=coords[5*j+1]-y,dz=coords[5*j+2]-z
   const rad=Math.hypot(dx,dy*.878/.9236-dz*.391/.9236)
   const plane=dy*.391/.961+dz*.878/.961
   if(Math.abs(dx)>.13&&Math.hypot(rad-.166,plane)<.026)touch[Number(dx>0)]++
  }
  assert.ok(touch.every(n=>n>20),'hand disconnected '+[id,...touch])
 }
})
