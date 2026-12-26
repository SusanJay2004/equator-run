import type {Lettering} from '../wordmarks'
import type {Faces} from '../facialMesh'
import {dressLead,type CastOrder,type Lead} from './fittings'

declare const __SG_FITTER__:string
export function startFitter(name:string,data:Faces){
 if(typeof __SG_FITTER__==='undefined'||typeof Worker==='undefined')return
 const src=URL.createObjectURL(new Blob([__SG_FITTER__],{type:'text/javascript'}))
 let worker:Worker|undefined
 try{
  worker=new Worker(src,{name})
  worker.postMessage(data.source)
  return worker
 }catch{
  worker?.terminate()
  return
 }finally{URL.revokeObjectURL(src)}
}

// A different lettering atlas means a different set of stitched badges.
// Cache against the atlas, not a global character number.
const cuts=new WeakMap<Lettering,Map<number,Lead>>()
export function readyLead(words:Lettering,id:number){
 const record=cuts.get(words)?.get(id)
 return record&&dressLead(record)
}
export function fitCast(words:Lettering,data:Faces,kit:number,first:number){
 if(typeof navigator==='undefined'||(navigator.hardwareConcurrency||8)<4||
    ((navigator as Navigator&{deviceMemory?:number}).deviceMemory||8)<4)return
 const thread=startFitter('equator-cast',data)
 if(!thread)return
 const order=[0,1,2,3].sort((a,b)=>+(b===first)-+(a===first))
 const wardrobe=new Map<number,Lead>()
 cuts.set(words,wardrobe)
 const release=()=>{clearTimeout(alarm);thread.terminate()}
 const alarm=window.setTimeout(release,45000)
 thread.onmessage=({data}:MessageEvent<Lead|null>)=>{
  if(!data){release();return}
  wardrobe.set(data.id,data)
  if(wardrobe.size===order.length)release()
 }
 thread.onerror=e=>{e.preventDefault();release()}
 thread.onmessageerror=release
 const request:CastOrder={order,kit,map:words.map}
 thread.postMessage(request)
 return ()=>{release();cuts.delete(words)}
}
