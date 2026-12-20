import {packetCount} from './katong'

// Keep render order independent of CPU scheduling. Names also pin the
// measured build costs to their geometry when new streets are added.
const layers={coast:5,roads:12,metro:2,gardens:5,centre:7,harbour:1,
 shore:4,hotels:3,village:2,parks:3,market:11}
export type LandLayer=keyof typeof layers
export const layerOrder=Object.keys(layers) as LandLayer[]
export const sceneryCount=(w:{blocks:readonly unknown[]})=>layerOrder.length+packetCount(w)

// A few large, city-wide jobs can cost more than ten regular blocks. Spread
// those first, then level the load with the smaller neighbourhoods. A worker
// can queue its entire lane without waiting for the GPU thread to respond.
export function lanes(packets:number,workers:number){
 const groups:number[][]=Array.from({length:workers},()=>[])
 const cost=Array<number>(workers).fill(0)
 const weight=(i:number)=>layers[layerOrder[i]]??1
 const order=Array.from({length:packets},(_,i)=>i)
 for(const id of order.sort((a,b)=>weight(b)-weight(a))){
  const lane=cost.indexOf(Math.min(...cost))
  groups[lane].push(id)
  cost[lane]+=weight(id)
 }
 return groups
}
