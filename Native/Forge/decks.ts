import {L} from '../../src/sg/optics'
import {writeFileSync,renameSync} from 'node:fs'
import type {TilePacket} from '../../src/sg/tilePackets'
export const spanBytes=40
export const deckMagic=0x36505845
export type Span={
 page:number,first:number,length:number,base:number,size:number,kind:number,
 x0:number,z0:number,x1:number,z1:number
}
// The collision index contains ranges only. Geometry is read from the
// same compressed parcel as the corresponding Unreal render proxy.
export function partsOf(packet:TilePacket,page:number){
 const out:Span[]=[]
 let first=0,base=0
 for(const {batch:{coords:c,indices:f},layer,custom,material} of packet.surfaces){
  const size=c.length/5,length=f.length
  const pane=layer===L.glass&&material===4
  if(length&&(pane||layer===L.solid||layer===L.small||layer===L.road||layer===L.cover)){
   let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
   for(let j=0;j<c.length;j+=5){
    x0=Math.min(x0,c[j]);x1=Math.max(x1,c[j])
    z0=Math.min(z0,c[j+2]);z1=Math.max(z1,c[j+2])
   }
   out.push({page,first,length,base,size,kind:(layer===L.road?1:0)|(custom||pane?2:0),x0,z0,x1,z1})
  }
  first+=length;base+=size
 }
 return out
}
export function span(v:Span){
 const b=Buffer.allocUnsafe(spanBytes)
 ;[v.page,v.first,v.length,v.base,v.size,v.kind].forEach((k,i)=>b.writeUInt32LE(k,i*4))
 ;[v.x0,v.z0,v.x1,v.z1].forEach((k,i)=>b.writeFloatLE(k,24+i*4))
 return b
}


// A parcel may have moving geometry stripped immediately before encode.
// Derive contact ranges from that final packet, never from a stale layout.
export class DeckIndex{
 readonly records:Buffer[]=[]
 count=0
 append(packet:TilePacket,page:number){
  for(const v of partsOf(packet,page)){
   this.records.push(span(v))
   this.count+=v.length/3
  }
 }
 save(dest:string,rows:number){
  const head=Buffer.alloc(16)
  head.writeUInt32LE(deckMagic);head.writeUInt32LE(rows,4)
  head.writeUInt32LE(this.records.length,8);head.writeUInt32LE(this.count,12)
  writeFileSync(dest+'.new',Buffer.concat([head,...this.records]))
  renameSync(dest+'.new',dest)
 }
}
