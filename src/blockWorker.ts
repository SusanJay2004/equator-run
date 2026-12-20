import {bakeBlock,landmarks} from './blockData'
import {World} from './world'
import {castPattern,tailorBuffers} from './silhouette'

// The world is deterministic. Sending numeric block IDs avoids cloning its
// road graph and collision grid for every job.
const world=new World()
self.onmessage=(event:MessageEvent<number[]>)=>{
 for(const id of event.data){
  const result=bakeBlock(world,id)
  const buffers=result.meshes.flatMap(({data})=>[data.coords.buffer,data.indices.buffer,data.dirs.buffer,data.tags.buffer])
  for(const {cut} of result.meshes)if(cut)buffers.push(cut.indices.buffer)
  const suit=id>=landmarks.length?castPattern(id-landmarks.length):undefined
  if(suit){
   const data=tailorBuffers(suit[1])
   result.costume=[suit[0],data]
   buffers.push(data.coords.buffer,data.indices.buffer,data.dirs.buffer,data.tags.buffer,data.ids.buffer)
  }
  self.postMessage(result,{transfer:buffers as ArrayBuffer[]})
 }
}
