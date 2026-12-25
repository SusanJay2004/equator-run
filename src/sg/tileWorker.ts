import {parseIsland} from './atlas'
import {factory} from './tileForge'
import {buffers,type Work} from './tilePackets'

let make:ReturnType<typeof factory>
const worker=self as unknown as {postMessage:(v:unknown,list?:Transferable[])=>void;onmessage:(e:MessageEvent<Work>)=>void}
worker.onmessage=async({data})=>{
 try{
  if(!Array.isArray(data)){
   const [map,ground,passages,green,grades]=data.files
   make=factory(await parseIsland(map,ground,passages,green,grades),data)
   worker.postMessage('ready')
   return
  }
  const tiles=data.map(make)
  worker.postMessage(tiles,tiles.flatMap(t=>t.surfaces.flatMap(buffers)))
 }catch(e){
  worker.postMessage({error:String(e)})
 }
}
