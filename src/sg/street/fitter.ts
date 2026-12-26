import {unpackFaces,type Faces} from '../facialMesh'
import {makeDisplay,displayBuffers,transferLead,prepareLead,type CastOrder} from './fittings'
import type {FloorPlan} from './plan'

// This worker has its own queue. A detailed head can take longer than a
// furniture pass and must never displace a time-critical district tile.
let people:Faces
const scope=self as unknown as {postMessage:(v:unknown,list?:Transferable[])=>void;onmessage:(e:MessageEvent<FloorPlan|Uint8Array|CastOrder>)=>void}
scope.onmessage=({data})=>{
 try{
  if(data instanceof Uint8Array){people=unpackFaces(data);return}
  if('order' in data){
   for(const id of data.order){
    const lead=prepareLead(id,data.kit,data,people)
    scope.postMessage(lead,transferLead(lead))
   }
   return
  }
  const parcel=makeDisplay(data,people)
  scope.postMessage(parcel,displayBuffers(parcel))
 }catch{
  scope.postMessage(null)
 }
}
