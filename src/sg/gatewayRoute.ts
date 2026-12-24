import {inShape,type Area} from './atlas'
import type {Roadbed} from './roadbed'

// The west path is the through alignment between VivoCity and Sentosa.
// Its parallel branches include two unroofed lookout decks.
export const coveredWalk=198853
export const boatLane=(x:number,z:number)=>x> -3245&&x< -3087&&Math.abs(z-2951.2-.256*(x+3160))<36.8
export const boardwalkFootprint=(p:Area)=>p.kind===9&&Math.abs(p.left+3212.4)<.12&&Math.abs(p.top-2537.2)<.12
export const gardenPaths=new Set([197877,198402,198403,198404,198406,198857,198858,198859,coveredWalk])
export const rampX=(z:number)=>-3188.5-.184*(z-2998)
export const walkY=(z:number)=>z<2579.6?Math.max(.065,5.511-(2579.6-z)*.1296):
 Math.max(.06,5.511-Math.max(z-2998,0)*.1048)
export function sentosaDeck(r:Roadbed,x:number,z:number,y:number){
 if(x> -3149||x< -3216||z<2536||z>3050.1||y<walkY(z)-.733)return
 if(z>=2997.74&&Math.abs(x-rampX(z))<11.342)return walkY(z)
 const p=r.section(r.a.streets[coveredWalk],x,z)
 if(p.s>=3.962&&p.s<=416.038&&p.dist<5.632)return p.height+.131+(p.dist<2.19?.017:0)
 if(r.a.cell(x,z).areas.some(t=>boardwalkFootprint(t)&&inShape(x,z,t)))return walkY(z)
}
