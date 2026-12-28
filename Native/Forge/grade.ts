import {MeshoptSimplifier as reduce} from 'meshoptimizer'
import type {BatchData} from '../../src/geometry'
import type {Piece} from './coachbuild'
import type {outfit} from './outfit'

export const ready=reduce.ready

// All inputs use the same bind pose, wardrobe, draw order and material
// slots as the close mesh. Compacting by *index* keeps the original
// tangent, UV, weights, palette key and prop joint of every survivor.
export function compact(mesh:BatchData,indices:Uint32Array,binding?:Piece['binding']){
 const [remap,count]=reduce.compactMesh(indices)
 const coords=new Float32Array(5*count)
 const dirs=new Int8Array(3*count)
 const tags=new Uint8Array(4*count)
 const weights=new Float32Array(4*count)
 const joints=new Uint8Array(4*count)
 for(let i=0;i<remap.length;i++){
  const j=remap[i]
  if(j===0xffffffff)continue
  for(let k=0;k<5;k++)coords[5*j+k]=mesh.coords[5*i+k]
  for(let k=0;k<3;k++)dirs[3*j+k]=mesh.dirs[3*i+k]
  for(let k=0;k<4;k++){
   tags[4*j+k]=mesh.tags[4*i+k]
   if(binding){
    weights[4*j+k]=binding.weights[4*i+k]
    joints[4*j+k]=binding.joints[4*i+k]
   }
  }
 }
 return {mesh:{coords,dirs,tags,indices},binding:{weights,joints}}
}

export function graded(close:ReturnType<typeof outfit>,who:number,level:number){
 if(level===2)return close
 const [{mesh,binding}]=close.parts
 const {coords,dirs,tags,indices}=mesh
 const count=coords.length/5
 const attr=new Float32Array(count*4)
 for(let i=0;i<count;i++){
  for(let j=0;j<3;j++)attr[i*4+j]=dirs[i*3+j]/127
  if(binding)for(let j=0;j<4;j++)attr[i*4+3]+=binding.joints[i*4+j]*binding.weights[i*4+j]
 }
 // Group by both material and palette slot to preserve the piping and
 // cuffs. Error tolerance is in metres. A heavier normal penalty helps
 // preserve the oval profile of arms and the edge of the hat.
 const groups=new Map<number,number[]>()
 const paint=new Uint32Array(tags.buffer,tags.byteOffset,count)
 for(let i=0;i<indices.length;i+=3){
  const key=paint[indices[i]]
  let arr=groups.get(key)
  if(!arr)groups.set(key,arr=[])
  arr.push(indices[i],indices[i+1],indices[i+2])
 }
 const combined:number[]=[]
 for(const [key,arr] of groups){
  const m=key>>>24
  const fine=m===36||m===4||m===44||m===6
  const rate=(level?.175:.047)*(fine?.55:m===2?.589:1.)
  const goal=Math.max(level?17:fine?1:5,Math.round(rate*arr.length/3))
  if(fine&&goal<3&&!level)continue
  const [cut]=reduce.simplifyWithAttributes(Uint32Array.from(arr),coords,5,
    attr,4,[.0026,.0026,.0026,.0042],null,Math.min(goal*3,arr.length),level?.057:.157,
    ['Sparse','Permissive','Prune','RegularizeLight','ErrorAbsolute'])
  for(const i of cut)combined.push(i)
 }
 return {key:'Walker'+(16*level+who),bones:close.bones,
  parts:[{...compact(mesh,Uint32Array.from(combined),binding),group:level,bone:0,section:'Street'}]}
}
