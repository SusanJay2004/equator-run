import test from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import {seatPair,grip} from '../../src/sg/seatShell'
import {passenger} from '../../src/sg/riders'

test('moulded seat pairs leave an aisle, clear the street glass and room for neighbouring rows',()=>{
 for(const side of [-1,1])for(const priority of [false,true]){
  const batch=new Batch()
  seatPair(batch,side,0,0,priority)
  const {coords,indices}=batch.pack()
  assert.ok(indices.length/3>260&&indices.length/3<1700)
  for(let j=0;j<coords.length;j+=5){
   const x=side*coords[j],y=coords[j+1],z=coords[j+2]
   assert.ok(x>.271&&x<1.235,'x '+x)
   assert.ok(y>-.246&&y<.961,'y '+y)
   assert.ok(z>-.362&&z<.387,'z '+z)
  }
 }
 const hand=new Batch()
 grip(hand,0,0,0)
 const {coords}=hand.pack()
 const heights=Array.from(coords).filter((n,i)=>i%5===1)
 assert.ok(Math.min(...heights)<-.314&&Math.max(...heights)<.048)
})
test('passengers rest their shoes on the deck, with a natural separation at the ankles',()=>{
 for(let i=0;i<19;i++){
  const b=new Batch()
  passenger(b,0,.463,0,i)
  const m=b.pack().coords
  const bottom=[]
  for(let j=0;j<m.length;j+=5)if(m[j+1]<.04)bottom.push(m[j])
  assert.ok(bottom.some(x=>x<-.04)&&bottom.some(x=>x>.04))
 }
})

import {dimensions} from '../../src/sg/vehicleSize'
import {vista} from '../../src/sg/vista'
import type {Lettering} from '../../src/sg/wordmarks'

test('full deck shell leaves the aisle and the staircase open',()=>{
 for(const drive of [true,false]){
  const deck=new Batch()
  vista(deck,{map:new Map()} as Lettering,dimensions(8),0,drive)
  const {coords:p,indices:t}=deck.pack()
  function column(x:number,z:number){
   const levels=[]
   for(let k=0;k<t.length;k+=3){
    const a=5*t[k],b=5*t[k+1],c=5*t[k+2]
    const X=p[b]-p[a],Z=p[b+2]-p[a+2],U=p[c]-p[a],V=p[c+2]-p[a+2]
    const det=X*V-Z*U
    if(Math.abs(det)<1.e-6)continue
    const i=((x-p[a])*V-(z-p[a+2])*U)/det,j=((z-p[a+2])*X-(x-p[a])*Z)/det
    if(i>-.000001&&j>-.000001&&i+j<1.00001)levels.push(p[a+1]*(1-i-j)+i*p[b+1]+j*p[c+1])
   }
   return levels
  }
  for(let z=-4.3;z<5.;z+=.245){
   const h=column(.019,z)
   assert.ok(!h.some(y=>y>.36&&y<2.13),'lower aisle at '+z)
   assert.ok(!h.some(y=>y>2.68&&y<3.754),'upper aisle at '+z)
   assert.ok(h.some(y=>y>.296&&y<.33))
   assert.ok(h.some(y=>y>2.59&&y<2.66))
  }
  for(const z of [-3.01,-2.54,-2.13,-1.83]){
   const h=column(.643,z)
   assert.ok(h.some(y=>y>.48&&y<2.34))
   assert.ok(!h.some(y=>y>2.345&&y<2.65),'solid ceiling at '+z)
  }
 }
})
