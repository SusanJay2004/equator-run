import {bakeBlock} from './blockData'
import {World} from './world'

// The world is deterministic. Sending numeric block IDs avoids cloning its
// road graph and collision grid for every job.
const world=new World()
self.onmessage=(event:MessageEvent<number[]>)=>{
 for(const id of event.data){
  const result=bakeBlock(world,id)
  const buffers=result.meshes.flatMap(({data})=>[data.coords.buffer,data.indices.buffer,data.dirs.buffer,data.tags.buffer])
  self.postMessage(result,{transfer:buffers as ArrayBuffer[]})
 }
}
