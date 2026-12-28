import type {Team} from '../../src/sg/teamKit'
import {laneColors} from '../../src/shortCourse'

export const laneKits=[9,10,8,11,12,13]
export const laneField=[2,3,0,0,1,3]
export const rallyField=[3,2,1]
export const boxAlt=[3,3,0,1]
export function teamStyle(k:number):Team{
 if(k>=8&&k<=13){
  const lane=laneKits.indexOf(k)
  return {kit:'pool',stripe:laneColors[lane],number:lane+1}
 }
 if(k===14||k===15)return {kit:'hall',stripe:k===14?0x42dadf:0xff673e,second:k===14?0x202a48:0xe3e6d6}
 if(k>=16&&k<=19)return {kit:'boxing',stripe:[0x61ffdf,0xff5537,0xff5eae,0xf7b244][k-16],second:[0x102134,0x421b22,0x220c38,0x342315][k-16]}
 if(k>=20&&k<=22)return {kit:'court',stripe:[0xffb047,0xff61af,0x51fedf][k-20],second:[0x162f3e,0x342139,0x143050][k-20]}
 throw Error('Unknown team uniform '+k)
}
export function requiredLooks(id:number){
 const wardrobe=[8,14,16,20,21,22]
 if(rallyField.includes(id))wardrobe.push(15)
 for(let k=1;k<=3;k++)if(id===k||boxAlt[k]===id)wardrobe.push(16+k)
 for(let j=0;j<6;j++)if(j!==2&&laneField[j]===id)wardrobe.push(laneKits[j])
 return wardrobe.sort((x,y)=>x-y)
}
