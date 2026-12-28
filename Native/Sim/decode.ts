import type {SolidGeometry} from '../../src/sg/pavement'
import type {Plant} from '../../src/sg/stems'
export function tally(raw:Buffer){
 const n=raw.readUInt32LE(4),f=raw.readUInt32LE(8),b=raw.readUInt32LE(12),t=raw.readUInt32LE(16)
 if(raw.readUInt32LE(0)!==0x36544745||20+28*n+4*f+24*b+24*t!==raw.length||f%3)throw Error('Damaged region data')
 return {n,f,b,t}
}
export function decodeTrees(raw:Buffer){
 const {n,f,b,t}=tally(raw)
 const plants:Plant[]=[]
 for(let i=0,j=20+28*n+4*f+24*b;i<t;i++,j+=24){
  const x=raw.readFloatLE(j),y=raw.readFloatLE(j+4),z=raw.readFloatLE(j+8)
  const height=raw.readFloatLE(j+12),yaw=raw.readFloatLE(j+16),kind=raw.readUInt32LE(j+20)
  if(!Number.isFinite(x+y+z+height+yaw)||kind>3||height<=0)throw Error('Invalid planting')
  plants.push({x,y,z,height,yaw,kind})
 }
 return plants
}
export function decodeSolid(raw:Buffer,index:Buffer):SolidGeometry[]{
 const {n,f}=tally(raw)
 if(index.length%40||raw.byteOffset%4)throw Error('Invalid data alignment')
 const verts=new Float32Array(raw.buffer,raw.byteOffset+20,n*7)
 const indices=new Uint32Array(raw.buffer,raw.byteOffset+20+28*n,f)
 const records:SolidGeometry[]=[]
 for(let k=0;k<index.length;k+=40){
  const first=index.readUInt32LE(k+4),length=index.readUInt32LE(k+8)
  const base=index.readUInt32LE(k+12),size=index.readUInt32LE(k+16),flags=index.readUInt32LE(k+20)
  const x0=index.readFloatLE(k+24),z0=index.readFloatLE(k+28),x1=index.readFloatLE(k+32),z1=index.readFloatLE(k+36)
  if(base+size>n||first+length>f||length%3||length===0||flags>3||!Number.isFinite(x0+z0+x1+z1)||x1<x0||z1<z0)throw Error('Invalid collision range')
  const a=new Float32Array(size*5),tag=new Uint8Array(size*4)
  const indexArray=size<=65535?new Uint16Array(length):new Uint32Array(length)
  for(let i=0,o=base*7;i<size;i++,o+=7){
   a[i*5]=verts[o];a[i*5+1]=verts[o+1];a[i*5+2]=verts[o+2]
   tag[i*4+3]=raw[20+o*4+23]
  }
  for(let i=0;i<length;i++){
   const v=indices[first+i]-base
   if(v<0||v>=size)throw Error('Invalid collision triangle')
   indexArray[i]=v
  }
  records.push({a,tag,index:indexArray,x0,z0,x1,z1,road:!!(flags&1),custom:!!(flags&2)})
 }
 return records
}
