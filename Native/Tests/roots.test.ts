import {test} from 'node:test'
import assert from 'node:assert/strict'
import {outfit} from '../Forge/outfit'

test('every near cut closes the occipital contour, including both caps',()=>{
 for(let who=0;who<16;who++){
  const {bones,parts}=outfit(who,2)
  const {mesh,binding}=parts[0]
  const [negZ,,H]=bones[2].pos
  const edge=new Float32Array(7)
  for(let j=0;j<mesh.coords.length;j+=5){
   if(binding!.joints[j/5*4]!==2||Math.abs(mesh.coords[j])>.016)continue
   const h=Math.round((mesh.coords[j+1]*1000-H*10-90)/10)
   if(h>=0&&h<7)edge[h]=Math.max(edge[h],mesh.coords[j+2]*1000+negZ*10)
  }
  const required=[96,104,108,113,114,114,113]
  assert.ok(edge.every((v,j)=>v>=required[j]),who+' '+JSON.stringify(Array.from(edge,Math.floor)))
 }
})
