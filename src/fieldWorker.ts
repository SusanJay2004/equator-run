import {makeBank} from './nightVoice'
import {tape,timbres} from './fieldTapes'
import {mastering} from './pressing'

// Render only once, on first use. Return the original sample arrays to keep
// memory use flat when the theatre and the driving game share this mixer.
self.onmessage=({data})=>{
 if(data==='booth'){
  const samples=makeBank()
  self.postMessage(samples,{transfer:samples.map(v=>v.pulse.buffer)})
  return
 }
 if(data==='press'){
  const job=mastering()
  for(;;){
   const part=job.next()
   if(part.done){
    const {left,right}=part.value
    self.postMessage({left,right},{transfer:[left.buffer,right.buffer]})
    return
   }
   self.postMessage({progress:part.value})
  }
 }
 if(data==='field')for(let i=0;i<timbres.length;i++){
  const samples=tape(i)
  self.postMessage({i,samples},{transfer:[samples.buffer]})
 }
}
