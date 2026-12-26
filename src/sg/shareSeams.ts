import * as T from 'three'

// The cloth and hair generators sample tiny quads. At HD the largest
// styling has over half a million corners, many of them identical. Weld
// only complete attribute tuples, so seams keep their distinct UVs,
// weights, hard normals and brush directions. Never edits a live mesh.
export function shareSeams(g:T.BufferGeometry){
 const p=g.getAttribute('position') as T.InterleavedBufferAttribute
 const ix=g.index
 if(!ix||!p?.isInterleavedBufferAttribute||(p.data.stride!==12&&p.data.stride!==13)||p.offset)return g
 const data=p.data.array
 if(!(data instanceof Float32Array))return g
 const aux:T.BufferAttribute[]=[]
 for(const a of Object.values(g.attributes)){
  if('isInterleavedBufferAttribute' in a){
   if(a.data!==p.data)return g
  }else{
   if(a.count!==p.count)return g
   aux.push(a)
  }
 }
 const stride=p.data.stride
 const count=p.count,bits=new Uint32Array(data.buffer,data.byteOffset,data.length)
 const mask=(1<<Math.ceil(Math.log2(count+1)))-1
 const table=new Uint32Array(mask+1),remap=new Uint32Array(count)
 let size=0
 for(let i=0;i<count;i++){
  const a=i*stride
  let h=Math.imul(bits[a]^bits[a+1],0x31ed23ab)^Math.imul(bits[a+2],0x27d4eb2d)
  h^=Math.imul(bits[a+10],0x85ebca6b)^bits[a+11]^bits[a+9]
  h=Math.imul(h^(h>>>15),0x21f0aaad)
  let slot=(h^(h>>>14))&mask
  let j=table[slot]-1
  for(;j!==-1;slot=(slot+1)&mask,j=table[slot]-1){
   const b=j*stride
   let k=0
   while(k<stride&&bits[a+k]===bits[b+k])k++
   if(k!==stride)continue
   let ok=true
   for(let t=0;t<aux.length&&ok;t++){
    const {itemSize:n,array:v}=aux[t]
    for(let k=0;k<n;k++)if(v[i*n+k]!==v[j*n+k]){ok=false;break}
   }
   if(ok)break
  }
  if(j===-1){
   j=size++;table[slot]=j+1
   if(j<i){
    for(let t=0;t<stride;t++)bits[stride*j+t]=bits[a+t]
    for(const {itemSize:n,array:v} of aux)for(let k=0;k<n;k++)v[j*n+k]=v[i*n+k]
   }
  }
  remap[i]=j
 }
 if(size===count)return g
 const compact=new T.InterleavedBuffer(data.slice(0,stride*size),stride)
 for(const [key,attr] of Object.entries(g.attributes)){
  if('isInterleavedBufferAttribute' in attr){
   g.setAttribute(key,new T.InterleavedBufferAttribute(compact,attr.itemSize,attr.offset,attr.normalized))
  }else g.setAttribute(key,new T.BufferAttribute(attr.array.slice(0,attr.itemSize*size),attr.itemSize,attr.normalized))
 }
 const index=size<65535?new Uint16Array(ix.count):new Uint32Array(ix.count)
 for(let i=0;i<index.length;i++)index[i]=remap[ix.array[i]]
 g.setIndex(new T.BufferAttribute(index,1))
 return g
}
