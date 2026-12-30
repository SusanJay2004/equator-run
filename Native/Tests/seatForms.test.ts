import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import {passenger} from '../../src/sg/riders'
import {busRows} from '../../src/sg/trafficSeats'
import {dimensions} from '../../src/sg/vehicleSize'

test('each seated silhouette wraps around the hip, meets the cushion and clears the backrest',()=>{
 let count=0
 busRows(dimensions(8),(_top,k,_row,_z,id,x)=>{
  if(!x)return
  count++
  const b=new Batch()
  passenger(b,x,0,0,id)
  const {coords:v}=b.pack()
  for(const side of [-1,1]){
   const arc=new Set<number>()
   let low=1,high=-1,edge=0
   for(let i=0;i<v.length;i+=5){
    const w=(v[i]-x)*side,h=v[i+1],z=v[i+2]
    if(w<.074||w>.222||h>.116||h<-.115||z<-.14)continue
    if(w>.105&&z>.021)arc.add(Math.round(z*100))
    if(w<.154)low=Math.min(low,h)
    high=Math.max(high,z)
    if(w>.151&&z>-.065&&z<.068)edge++
   }
   assert.ok(arc.size>=4,'flat hip cap on passenger '+id)
   assert.ok(high<=.097,'backrest '+id)
   assert.ok(low>=-.045&&low<=-.017,'cushion depth '+[id,k,low])
   assert.ok(edge>=6,'silhouette '+id)
  }
 })
 assert.ok(count>12)
})

test('shoes sit on the two decks and do not extend into the seat ahead',()=>{
 for(let id=0;id<36;id++){
  const b=new Batch()
  passenger(b,.951,0,0,id)
  const {coords:v}=b.pack()
  let feet=0
  for(let i=0;i<v.length;i+=5){
   const y=v[i+1],z=v[i+2]
   if(y>-.24)continue
   if(y<=-.457)feet++
   assert.ok(y>=-.467&&z>-.666)
  }
  assert.ok(feet>=10,'heel and forefoot contact '+id)
 }
})

test('fingers curl behind the phone, with the thumb on the display side',async()=>{
 const {G}=await import('../../src/sg/bodies')
 for(let id=1;id<112;id+=3){
  const b=new Batch()
  passenger(b,0,0,0,id)
  const {coords:v,tags:t}=b.pack()
  let tips=0,thumb=0
  for(let j=0;j<v.length/5;j++){
   if(t[4*j+3]!==G.grip)continue
   const x=v[j*5],y=v[j*5+1],z=v[j*5+2]
   if(y<.211||x<-.103||x>-.021)continue
   if(z<-.292&&x>-.068)tips++
   if(z>-.277&&z<-.25&&x>-.071)thumb++
  }
  assert.ok(tips>=16&&thumb>=3,JSON.stringify({id,tips,thumb}))
 }
})

test('the relaxed fingers come to rest on each knee instead of hovering above it',async()=>{
 const {G}=await import('../../src/sg/bodies')
 for(let id=0;id<112;id++){
  const b=new Batch()
  passenger(b,0,0,0,id)
  const {coords:v,tags:t}=b.pack()
  for(const side of [-1,1]){
   if(side<0&&id%3===1||id%5===0&&id%3!==1)continue
   let low=1,pad=0
   for(let j=0;j<v.length/5;j++){
    const x=v[j*5]*side,y=v[j*5+1],z=v[j*5+2]
    if(x<.073||x>.118||z>-.312||z<-.356)continue
    if(t[4*j+3]===G.grip)low=Math.min(low,y)
    else if(t[4*j+3]===G.shirt)pad=Math.max(pad,y)
   }
   assert.ok(low-pad<.009&&low-pad>-.006,JSON.stringify({id,side,low,pad}))
  }
 }
})
