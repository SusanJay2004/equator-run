import {limits} from '../../src/sg/extent'
import {districts} from '../../src/sg/mapInk'
import type {P} from '../../src/math'

export const sheet={x:-28672,z:-21504,pixels:1024,metres:[.5,1,4,16,64],districts}
export function boxOf(level:number){
 const span=sheet.metres[level]*sheet.pixels
 return {span,u:Math.ceil((limits.east-sheet.x)/span),v:Math.ceil((limits.south-sheet.z)/span)}
}
export function detail(x:number,z:number){
 const inBox=(u:number,v:number,w:number,h:number)=>Math.abs(x-u)<w&&Math.abs(z-v)<h
 return inBox(0,160,3200,3160)||inBox(-3550,3300,2160,1460)||inBox(-8500,-1500,1370,1120)||
  inBox(-19070,-6370,1670,1200)||inBox(15440,-8060,1910,1690)||inBox(-1780,-2880,2360,1240)
}
export const cell=(p:P,level:number)=>{
 const span=sheet.metres[level]*sheet.pixels
 return {x:Math.floor((p.x-sheet.x)/span),y:Math.floor((p.z-sheet.z)/span)}
}
