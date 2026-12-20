import type {Block,Building} from './world'
import {at,offset} from './math'

// Shared dimensions for the art, seats, collision grid and pursuit rays.
// Keep one continuous nine metre bay between pillars on the west side.
export const serviceBox=at(-662.62,-770.34)
export const dragon=at(-645.5,-731.15)
export const dragonHead=at(dragon.x-6.72,dragon.z)
export const underTrees=[at(dragon.x-4.1,dragon.z+9.165),at(dragon.x+6.33,dragon.z+9.165),
 at(dragon.x+8.05,dragon.z-13.067),at(dragon.x-8.35,dragon.z-14.03)]
export const clubId=(b:Building,i:number)=>i===0&&b.unit!==undefined&&b.unit>=4&&b.unit<=6?b.unit-4:-1
export const linkSpan=61.54
export const linkColumns=Array.from({length:8},(_,i)=>7.79*(i-3.5))
export function neighbourTables(b:Building){
 const seed=1210397+b.unit!*917
 return [{x:b.x-12.85,z:b.z+(b.unit!%2===0?2.85:-3.134),seed,yaw:0},
  {x:b.x+b.w*.372,z:b.z-3.14,seed:seed+227,yaw:Math.PI*.5}]
}
export function commonCourt(b:Block){
 if(b.park||b.zone!=='estate')return
 const dragonPark=b.x===-612.5
 const link=b.x+b.w*.28-4.78
 const garden=b.x+b.w*.28+13.2
 const west=b.x-b.w*.28-13.13
 return {link,garden,west,dragonPark}
}
type Fixture=(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void
export function neighbourhoodVolumes(blocks:Block[],buildings:Building[],add:Fixture){
 add(serviceBox.x,serviceBox.z,1.115,.779,2.232)
 for(const b of buildings){
  if(b.style!=='hdb'||b.z> -635)continue
  for(const t of neighbourTables(b)){
   add(t.x,t.z,1.09,1.09,.982)
   for(let i=0;i<4;i++){
    const q=offset(t,t.yaw+Math.PI*.5*i,.978)
    add(q.x,q.z,.396,.407,.598)
   }
  }
  const west=b.x-21.25
  add(west,b.z,4.18,.907,2.286)
  for(const side of [-1,1]){
   add(b.x+3.57,b.z+side*9.03,3.34,.166,2.726)
   for(const s of [-1,1])add(b.x+s*b.w*.337,b.z+side*13.692,6.12,1.52,.925)
  }
 }
 for(const b of blocks){
  const c=commonCourt(b)
  if(!c)continue
  const {link,garden,west,dragonPark}=c
  add(link,b.z,4.764,linkSpan,3.73,3.117)
  for(const i of linkColumns){
   for(const dx of [-1.78,1.78])add(link+dx,b.z+i,.19,.19,3.4)
  }
  for(const x of [garden,west]){
   const zs=dragonPark&&x===west?[16.8]:[-15.7,15.7]
   for(const dz of zs){
    add(x,b.z+dz,9.12,8.12,.618)
    add(x,b.z+dz,.77,.757,6.855)
   }
  }
  for(const s of [-1,1])add(b.x-18.81,b.z+s*14.271,4.174,1.148,1.932)
 }
 add(dragon.x+10.03,dragon.z+2.078,1.404,.123,1.797)
 add(dragonHead.x,dragonHead.z,3.392,2.346,4.875)
 add(dragonHead.x-.26,dragonHead.z-3.464,1.873,4.847,1.96)
 add(dragonHead.x-.26,dragonHead.z-6.671,1.723,1.721,.887)
 add(dragon.x+.833,dragon.z,11.74,1.738,4.353)
 add(dragon.x+8.021,dragon.z,3.761,1.56,2.694)
 add(dragon.x-4.771,dragon.z-1.981,.343,.343,2.603)
 for(const q of underTrees){
  add(q.x,q.z,.684,.689,5.4)
  add(q.x,q.z,5.511,2.287,.64)
 }
}
