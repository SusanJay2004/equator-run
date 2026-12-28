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
 for(let i=0;i<24;i++){
  const b=new Batch()
  passenger(b,0,.77,0,i)
  const {coords,indices}=b.pack()
  const p=[]
  for(let k=0;k<coords.length;k+=5)p.push([coords[k],coords[k+1],coords[k+2]])
  assert.ok(p.every(([x,y,z])=>Math.abs(x)<.271&&y>.272&&y<1.621&&z>-.626&&z<.302),'seat '+i)
  assert.ok(indices.length/3<7100)
 }
})
