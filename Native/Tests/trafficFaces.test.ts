import test from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import {driverHead,driverStyle} from '../../src/sg/driverHead'
import {riders,seatId} from '../Forge/riders'
import {passenger} from '../../src/sg/riders'
import {G} from '../../src/sg/bodies'

test('drivers and upper deck retain all 16 baked portraits without another draw section',async()=>{
 await riders()
 for(const lite of [true,false]){
  const unique=new Set<number>()
  for(let id=0;id<16;id++){
   const b=new Batch()
   driverHead(b,undefined,id,lite)
   const {coords:c,tags:t,indices}=b.pack()
   const ix=seatId(id,lite)
   unique.add(ix)
   let head=0,hair=0,neck=0,low=1,high=-1
   for(let i=0;i<c.length/5;i++){
    const mat=t[4*i+3]
    assert.ok(mat!==G.glaze&&mat!==G.face&&mat!==G.rider)
    if(mat>=140&&mat<=155){
     head++
     assert.equal(mat,140+ix)
     for(let j=0;j<2;j++){
      const a=((ix>>j)&1)*.5,u=c[5*i+3+j]
      assert.ok(u>=a-.0001&&u<=a+.5001)
     }
    }
    if(mat===G.groom||mat===G.shirt)hair++
    if(mat===G.grip)neck++
    low=Math.min(low,c[i*5+1]);high=Math.max(high,c[i*5+1])
   }
   assert.ok(high>.196&&high<.365&&low<-.065)
   assert.ok(head>1630&&hair>120&&neck>20)
   let triangles=0
   for(let j=0;j<indices.length;j+=3)if(t[4*indices[j]+3]===140+ix)triangles++
   assert.ok(triangles>=(lite?1210:2180),'profile '+ix+' has '+triangles+' facial triangles')
   assert.ok(indices.length/3<(lite?4100:9500),'triangles '+indices.length/3)
   assert.ok(c.every(Number.isFinite))
   const {skin}=driverStyle(id,lite)
   assert.ok(skin>0x492814)
  }
  assert.equal(unique.size,16)
 }
})

test('phone, seat and jacket stay within a single aisle or window berth',async()=>{
 await riders()
 for(let i=0;i<112;i++){
  const b=new Batch()
  passenger(b,0,.77,0,i)
  const {coords,indices}=b.pack()
  const p=[]
  for(let k=0;k<coords.length;k+=5)p.push([coords[k],coords[k+1],coords[k+2]])
  assert.ok(p.every(([x,y,z])=>Math.abs(x)<.271&&y>.272&&y<1.621&&z>-.626&&z<.302),'seat '+i)
  assert.ok(indices.length/3<7100,'seat '+i+' at '+indices.length/3)
 }
})

test('the seating numbers submitted to the shader cover every passenger and no trim',async()=>{
 await riders()
 const {cabin}=await import('../../src/sg/trafficCabin')
 const {dimensions}=await import('../../src/sg/vehicleSize')
 const b=new Batch()
 cabin(b,dimensions(1))
 const data=b.pack()
 assert.ok(data.seats)
 assert.deepEqual([...new Set(data.seats)].sort(),[0,1,2])
 for(let j=0;j<data.indices.length;j+=3){
  const seat:number=data.seats![data.indices[j]]
  for(let k=1;k<3;k++)assert.equal(data.seats![data.indices[j+k]],seat)
 }
})

test('the player-operated 36 bus keeps the face blend mask separate from upholstery and glazing',async()=>{
 const {readFileSync}=await import('node:fs')
 const {join}=await import('node:path')
 const buf=readFileSync(join(process.env.EQUATOR_WORK!,'Cast','Ride10.era'))
 let pos=4,wrong=0,heads=0
 const u=()=>{pos+=4;return buf.readUInt32LE(pos-4)}
 const word=()=>{const n=u();pos+=n;return buf.subarray(pos-n,pos).toString()}
 assert.equal(word(),'Ride10')
 const pins=u()
 assert.equal(u(),0)
 const count=u()
 for(let i=0;i<pins;i++){word();pos+=16}
 for(let i=0;i<count;i++){
  const surface=word(),points=u(),tris=u()
  for(let j=0;j<points;j++,pos+=84){
   const m=buf.readFloatLE(pos+36)
   if(surface==='Bodywork'&&m===214&&buf[pos+56]>226&&buf[pos+57]<11&&buf[pos+58]<4)wrong++
   if(m<140||m>155)continue
   assert.equal(surface,'Bodywork')
   for(let k=0;k<2;k++){
    const v=buf.readFloatLE(pos+24+4*k),base=(((m-140)>>k)&1)*.5
    assert.ok(v>=base-.0001&&v<=base+.5001)
   }
   heads++
  }
  pos+=12*tris
 }
 assert.equal(pos,buf.length)
 assert.equal(wrong,0,'face mask treated as red paint')
 assert.ok(heads>3000,'missing or untagged heads')
})

test('front, aisle and upstairs passengers have different clothing and at least three seated attitudes',async()=>{
 await riders()
 const {seatChart}=await import('../../src/sg/trafficSeats')
 const seats=seatChart[8].slice(1),coats=new Set<number>(),levels=new Set<number>()
 const aisle=new Set<number>()
 for(const {style:id,x} of seats){
  const b=new Batch()
  passenger(b,x,.77,0,id)
  const {coords:c,tags:t}=b.pack()
  const hues=new Map<number,number>()
  let top=0
  for(let j=0;j<c.length/5;j++){
   const n=j*4,y=c[j*5+1]
   if(t[n+3]>=140&&t[n+3]<=155)top=Math.max(y,top)
   if(t[n+3]!==G.shirt||y>1.111||y<.81)continue
   const rgb=t[n]*65536+t[n+1]*256+t[n+2]
   hues.set(rgb,1+(hues.get(rgb)||0))
  }
  const main=[...hues].sort((a,b)=>b[1]-a[1])[0][0]
  coats.add(main);levels.add(Math.round(top*50))
  if(Math.abs(x)<.8)aisle.add(main)
 }
 assert.ok(levels.size>=3&&coats.size>=11&&aisle.size>=4,[levels.size,coats.size,aisle.size].join(' '))
})

test('both lens rims, bridge and temples survive reduction on the bus and in traffic',async()=>{
 await riders()
 for(const lite of [true,false])for(let id=0;id<16;id++){
  const face=seatId(id,lite)
  if(![4,8,13,14].includes(face))continue
  const b=new Batch()
  driverHead(b,undefined,id,lite)
  const {coords:c,tags:t}=b.pack()
  let bridge=0
  const frames=[0,0],temples=[0,0],lenses=[0,0]
  for(let k=0;k<t.length/4;k++){
   const x=c[k*5],y=c[k*5+1],z=c[k*5+2],material=t[k*4+3]
   const side=Number(x>0)
   if(y<.087||y>.136)continue
   if(material===G.lens&&z<-.104)lenses[side]++
   if(material!==G.pins)continue
   if(z<-.119&&Math.abs(x)<.008)bridge++
   if(z<-.107&&Math.abs(x)>.011)frames[side]++
   if(z>-.091&&z<-.01&&Math.abs(x)>.065)temples[side]++
  }
  assert.ok(bridge>=3&&frames.every(n=>n>=26)&&temples.every(n=>n>=5),
   JSON.stringify({face,lite,bridge,frames,temples}))
  if(face===8||face===14)assert.ok(lenses.every(n=>n>=12))
 }
})
