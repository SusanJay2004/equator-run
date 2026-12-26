import {type BatchData,sectorBounds} from '../geometry'

// Split only static blocks containing many independent primitives. Keep
// an entire source quad together. The section bounds are recomputed from
// its vertices, so a rail crossing the cut still renders at either end.
// This takes place before index sorting, in the district worker when used.
export function blocks(source:BatchData){
 const {coords:p,indices:ix,bounds}=source
 if(!bounds||ix.length<42000)return [source]
 const size=ix.length>264000?4:ix.length>114000?3:2
 const [lo,hi]=bounds
 const dx=hi[0]-lo[0],dz=hi[2]-lo[2]
 const cols=Math.max(1,Math.min(size,Math.floor(dx/31)))
 const rows=Math.max(1,Math.min(size,Math.floor(dz/31)))
 const n=cols*rows
 if(n===1)return [source]
 const mx=cols/(2*dx+.000001),mz=rows/(2*dz+.000001)
 const group=new Uint8Array(ix.length/3)
 const vertices=new Uint32Array(n),lengths=new Uint32Array(n)
 let v=0
 for(let i=0;i<ix.length;){
  // Batch emits three vertices per triangle or four per quad. Any
  // external/welded mesh uses the unsplit path.
  if(ix[i]!==v||ix[i+1]!==v+1||ix[i+2]!==v+2)return [source]
  const quad=ix[i+3]===v&&ix[i+4]===v+2&&ix[i+5]===v+3
  const step=quad?6:3,count=quad?4:3,j=5*v
  const x=(p[j]+p[j+10]-2*lo[0])*mx,z=(p[j+2]+p[j+12]-2*lo[2])*mz
  const id=(x|0)+cols*(z|0)
  group[i/3]=id
  if(quad)group[i/3+1]=id
  vertices[id]+=count;lengths[id]+=step
  i+=step;v+=count
 }
 if(v*5!==p.length||Math.max(...vertices)>.964*v)return [source]
 const sections=new Map<number,BatchData>()
 for(let id=0;id<n;id++)if(vertices[id]){
  const m=vertices[id]
  sections.set(id,{
   coords:new Float32Array(m*5),tags:new Uint8Array(m*4),dirs:new Int8Array(m*3),
   indices:m>65535?new Uint32Array(lengths[id]):new Uint16Array(lengths[id])
  })
 }
 // Copy consecutive runs in one operation. Transfer buffers cannot be
 // shared between parts or freed while a visible neighbour is using them.
 vertices.fill(0);lengths.fill(0)
 for(let i=0;i<ix.length;){
  const id=group[i/3],start=ix[i]
  let j=i+3
  while(j<ix.length&&group[j/3]===id)j+=3
  const end=ix[j-1]+1,out=sections.get(id)!
  const base=vertices[id],delta=base-start
  out.coords.set(p.subarray(5*start,5*end),base*5)
  out.tags.set(source.tags.subarray(4*start,4*end),base*4)
  out.dirs.set(source.dirs.subarray(3*start,3*end),base*3)
  vertices[id]+=end-start
  let slot=lengths[id]
  for(;i<j;i++)out.indices[slot++]=ix[i]+delta
  lengths[id]=slot
 }
 for(const a of sections.values())a.bounds=sectorBounds(a.coords)
 return Array.from(sections.values())
}
