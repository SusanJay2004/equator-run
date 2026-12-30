import type {BatchData} from '../../src/geometry'
import {join} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'

/** Authored LODs, in descending order of projected diameter. All use
 * identical material slot order, even if a decal disappears at LOD 2. */
export type Part={name:string,mesh:BatchData,group?:number}
export type Detail={screen:number,parts:Part[]}
export function prop(name:string,cuts:Detail[]){
 const parts:Buffer[]=[Buffer.from('EAS6')]
 const int=(n:number)=>{const b=Buffer.alloc(4);b.writeInt32LE(n);parts.push(b)}
 const scalar=(n:number)=>{const b=Buffer.alloc(4);b.writeFloatLE(n);parts.push(b)}
 const word=(k:string)=>{
  if(!/^[a-zA-Z][\w]{0,75}$/.test(k))throw Error('Invalid slot '+k)
  int(k.length);parts.push(Buffer.from(k))
 }
 const slots=cuts[0].parts.map(s=>s.name)
 if(!cuts.length||cuts.length>6||new Set(slots).size!==slots.length||!slots.length)throw Error('Invalid prototype')
 word(name);int(cuts.length);int(slots.length)
 slots.forEach(word)
 const faces:number[]=[]
 let previous=Infinity
 for(const lod of cuts){
  if(!(lod.screen<previous&&lod.screen>0)||lod.parts.length!==slots.length)throw Error('LOD order')
  previous=lod.screen
  scalar(lod.screen)
  let count=0
  for(const [i,part] of lod.parts.entries()){
   if(part.name!==slots[i])throw Error('Slot order')
   const {coords:c,dirs:n,tags:t,indices:f}=part.mesh
   const size=c.length/5
   if(c.length%5||n.length!==size*3||t.length!==size*4||f.length%3||!c.every(Number.isFinite))throw Error('Bad prop '+name)
   if(!f.every(k=>k<size))throw Error('Indices beyond range')
   int(part.group??i);int(size);int(f.length)
   const raw=Buffer.alloc(size*28)
   for(let j=0;j<size;j++){
    const o=j*28
    for(let k=0;k<5;k++)raw.writeFloatLE(c[5*j+k],o+4*k)
    raw[o+23]=part.mesh.seats?.[j]??0
    raw[o+20]=n[3*j];raw[o+21]=n[3*j+1];raw[o+22]=n[3*j+2]
    for(let k=0;k<4;k++)raw[o+24+k]=t[j*4+k]
   }
   parts.push(raw,Buffer.from(Uint32Array.from(f).buffer))
   count+=f.length/3
  }
  if(!count)throw Error('Empty level')
  faces.push(count)
 }
 return {raw:Buffer.concat(parts),faces}
}
export function saveProp(name:string,cuts:Detail[]){
 const dir=join(process.env.EQUATOR_WORK!,'Cast')
 const data=prop(name,cuts)
 mkdirSync(dir,{recursive:true})
 writeFileSync(join(dir,name+'.eas'),data.raw)
 console.log(name,'triangles',data.faces.join(' / '),'bytes',data.raw.length)
}
