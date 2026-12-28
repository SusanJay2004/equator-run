import type {BatchData} from '../../src/geometry'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

export type Hardpoint={name:string,parent:number,pos:number[]}
export type Blend={joints:Uint8Array,weights:Float32Array}
export type Piece={mesh:BatchData,bone:number,section:string,group?:number,binding?:Blend}

/** Join independently articulated parts into a single skeletal mesh, with
 * one draw section per material. Bind pivots are in actor centimetres.
 * Geometry uses the old right-handed authoring basis until final export. */
export function weld(name:string,joints:Hardpoint[],pieces:Piece[]){
 const blocks=[Buffer.from('EAR6')]
 const u=(...ints:number[])=>blocks.push(Buffer.from(Uint32Array.from(ints).buffer))
 const word=(s:string)=>{
  if(!/^[a-zA-Z][a-zA-Z0-9_]{0,78}$/.test(s))throw Error('Bad name: '+s)
  u(s.length);blocks.push(Buffer.from(s))
 }
 const sections=[...new Set(pieces.map(p=>p.section))]
 if(joints.length<1||joints.length>160||!sections.length||sections.length>64)throw Error('Rig limits')
 if(new Set(joints.map(j=>j.name.toLowerCase())).size!==joints.length)throw Error('Repeated joint')
 word(name)
 u(joints.length,0,sections.length)
 for(const [i,j] of joints.entries()){
  if(j.parent>=i||j.parent<(i===0?-1:0)||j.pos.length!==3||!j.pos.every(Number.isFinite))throw Error('Parent or position')
  word(j.name);u(j.parent);blocks.push(Buffer.from(Float32Array.from(j.pos).buffer))
 }
 let tris=0
 for(const section of sections){
  const pp=pieces.filter(p=>p.section===section)
  const nv=pp.reduce((n,p)=>n+p.mesh.coords.length/5,0),ni=pp.reduce((n,p)=>n+p.mesh.indices.length,0)
  if(!Number.isInteger(nv)||nv<3||nv>3000000||ni%3||ni<3)throw Error('Invalid buffer: '+section)
  word(section);u(nv,ni/3);tris+=ni/3
  const binary=Buffer.alloc(nv*84)
  const v=new Float32Array(binary.buffer,binary.byteOffset,21*nv)
  const ix=new Uint32Array(ni)
  let a=0,b=0
  for(const {mesh:{coords:c,dirs:d,tags:t,indices:idx},bone,group=0,binding} of pp){
   const n=c.length/5
   if(!joints[bone]||t.length!==4*n||d.length!==3*n||idx.length%3||!c.every(Number.isFinite))throw Error('Malformed piece')
   if(binding&&(binding.joints.length!==n*4||binding.weights.length!==n*4))throw Error('Invalid binding')
   for(let j=0;j<n;j++){
    const k=(a+j)*21,x=c[5*j],y=c[5*j+1],z=c[5*j+2]
    v[k]=-z*100;v[k+1]=x*100;v[k+2]=y*100
    v[k+3]=-d[3*j+2]/127;v[k+4]=d[3*j]/127;v[k+5]=d[3*j+1]/127
    v[k+6]=c[j*5+3];v[k+7]=c[j*5+4];v[k+8]=group;v[k+9]=t[4*j+3]
    v[k+10]=x;v[k+11]=y;v[k+12]=z;v[k+13]=bone
    for(let t0=0;t0<3;t0++)binary[k*4+56+t0]=t[4*j+t0]
    binary[k*4+59]=255
    if(!binding){binary[k*4+60]=bone;v[k+17]=1}
    else{
     let sum=0
     for(let it=0;it<4;it++){
      const joint=binding.joints[j*4+it],w=binding.weights[j*4+it]
      if(!joints[joint]||!(w>=0&&w<=1))throw Error('Invalid skin weight')
      binary[k*4+60+it*2]=joint
      v[k+17+it]=w
      sum+=w
     }
     if(Math.abs(sum-1)>.0001)throw Error('Unbound cloth')
     v[k+13]=binding.joints[j*4]-1
    }
   }
   for(const n0 of idx){
    if(n0>=n)throw Error('Index in '+section)
    ix[b++]=a+n0
   }
   a+=n
  }
  for(let k=0;k<ni;k+=3){
   const i=ix[k]*21,j=ix[k+1]*21,h=ix[k+2]*21
   const x=v[j]-v[i],y=v[j+1]-v[i+1],z=v[j+2]-v[i+2]
   const X=v[h]-v[i],Y=v[h+1]-v[i+1],Z=v[h+2]-v[i+2]
   const dot=(y*Z-z*Y)*(v[i+3]+v[j+3]+v[h+3])+(z*X-x*Z)*(v[i+4]+v[j+4]+v[h+4])+(x*Y-y*X)*(v[i+5]+v[j+5]+v[h+5])
   if(dot>0){const hold=ix[k+1];ix[k+1]=ix[k+2];ix[k+2]=hold}
  }
  blocks.push(binary,Buffer.from(ix.buffer))
 }
 return {payload:Buffer.concat(blocks),tris,sections}
}
export function saveCoach(key:string,joints:Hardpoint[],parts:Piece[]){
 const path=join(process.env.EQUATOR_WORK!,'Cast')
 const {payload,tris,sections}=weld(key,joints,parts)
 mkdirSync(path,{recursive:true})
 writeFileSync(join(path,key+'.era'),payload)
 console.log(key,joints.length,'joints',tris,'triangles',sections.join('/'),payload.length)
}
