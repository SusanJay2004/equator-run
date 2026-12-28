import {closeSync,openSync,renameSync,writeFileSync,writeSync} from 'node:fs'
import {join} from 'node:path'
import {deflateSync} from 'node:zlib'
import type {TilePacket} from '../../src/sg/tilePackets'

export type Sapling={x:number;y:number;z:number;height:number;yaw:number;kind:number}
export const payloadMagic=0x36544745,archiveMagic=0x36584745
export function decodeTally(data:Buffer){
 const vertices=data.readUInt32LE(4),indices=data.readUInt32LE(8)
 const lights=data.readUInt32LE(12),trees=data.readUInt32LE(16)
 if(data.readUInt32LE()!==payloadMagic||indices%3||
    data.length!==20+vertices*28+indices*4+24*(lights+trees))throw Error('Malformed tile')
 return {vertices,indices,lights,trees}
}

export function encodeParcel(p:TilePacket,forest:Sapling[]=[]){
 let n=0,m=0
 for(const {batch} of p.surfaces){
  n+=batch.coords.length/5;m+=batch.indices.length
 }
 const size=20+28*n+4*m+24*(p.bulbs.length+forest.length)
 const data=Buffer.allocUnsafeSlow(size)
 const u=new Uint32Array(data.buffer),f=new Float32Array(data.buffer),s=new Int8Array(data.buffer)
 u[0]=payloadMagic;u[1]=n;u[2]=m;u[3]=p.bulbs.length;u[4]=forest.length
 let v=5,t=5+n*7,shift=0
 for(const {batch:{coords,dirs,indices,tags},material} of p.surfaces){
  const count=coords.length/5
  for(let i=0;i<count;i++,v+=7){
   const a=i*5,k=i*3,h=i*4
   f[v]=coords[a];f[v+1]=coords[a+1];f[v+2]=coords[a+2]
   f[v+3]=coords[a+3];f[v+4]=coords[a+4]
   if(!Number.isFinite(f[v]+f[v+1]+f[v+2]+f[v+3]+f[v+4]))throw Error('nonfinite '+p.key)
   const o=v*4+20
   s[o]=dirs[k];s[o+1]=dirs[k+1];s[o+2]=dirs[k+2];data[o+3]=tags[h+3]
   data[o+4]=tags[h];data[o+5]=tags[h+1];data[o+6]=tags[h+2];data[o+7]=material
  }
  if(indices.length%3)throw Error('triangle list '+p.key)
  for(let i=0;i<indices.length;i++){
   if(indices[i]>=count)throw Error('index out of bounds '+p.key)
   u[t++]=indices[i]+shift
  }
  shift+=count
 }
 for(const b of p.bulbs){
  f[t++]=b.x;f[t++]=b.y;f[t++]=b.z;f[t++]=b.r;u[t++]=b.c;f[t++]=b.power
 }
 for(const b of forest){
  f[t++]=b.x;f[t++]=b.y;f[t++]=b.z;f[t++]=b.height;f[t++]=b.yaw;u[t++]=b.kind
 }
 if(t*4!==size)throw Error('invalid length '+p.key)
 return data
}

export class Archive{
 private file:number
 private root:string
 private entries:Buffer[]=[]
 total=0
 raw=0
 get count(){return this.entries.length}
 constructor(dir:string,group:string){
  this.root=join(dir,group)
  this.file=openSync(this.root+'.edb.new','w')
 }
 add(buf:Buffer,x:number,z:number,range:number[],minimum=0,id=0){
  if(range.length!==4||!Number.isFinite(x+z+minimum+range.reduce((a,b)=>a+b)))throw Error('range')
  if(buf.length===20)return
  const compressed=deflateSync(buf,{level:3})
  const row=Buffer.allocUnsafe(48)
  ;[x,z,...range,minimum].forEach((v,i)=>row.writeFloatLE(v,i*4))
  row.writeUInt32LE(id,28)
  row.writeBigUInt64LE(BigInt(this.total),32)
  row.writeUInt32LE(compressed.length,40)
  row.writeUInt32LE(buf.length,44)
  if(writeSync(this.file,compressed)!==compressed.length)throw Error('short write')
  this.total+=compressed.length;this.raw+=buf.length
  this.entries.push(row)
 }
 close(){
  closeSync(this.file)
  const head=Buffer.alloc(8)
  head.writeUInt32LE(archiveMagic);head.writeUInt32LE(this.entries.length,4)
  writeFileSync(this.root+'.eix.new',Buffer.concat([head,...this.entries]))
  renameSync(this.root+'.edb.new',this.root+'.edb')
  renameSync(this.root+'.eix.new',this.root+'.eix')
 }
}

export function readIndices(data:Buffer){
 if(data.readUInt32LE()!==archiveMagic||data.length!==8+data.readUInt32LE(4)*48)throw Error('index damaged')
 return Array.from({length:data.readUInt32LE(4)},(_,i)=>{
  const k=i*48+8
  return {x:data.readFloatLE(k),z:data.readFloatLE(k+4),
    range:Array.from({length:4},(_,n)=>data.readFloatLE(k+8+n*4)),minimum:data.readFloatLE(k+24),
    id:data.readUInt32LE(k+28),start:Number(data.readBigUInt64LE(k+32)),length:data.readUInt32LE(k+40),bytes:data.readUInt32LE(k+44)}
 })
}
