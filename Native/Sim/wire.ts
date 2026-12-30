import {clamp} from '../../src/math'
import type {ControlFrame} from './driver'

export const marker=0x36525145 // EQR6, little endian
export type Command=ControlFrame&{id:number,keys:string[],quality:number,operation:string,subject:string,argument:number}
export function request(text:string):Command{
 if(text.length>8192)throw Error('Message limit')
 const v=JSON.parse(text)
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Command')
 function n(k:string,fallback=0){
  const value=v[k]??fallback
  if(!Number.isFinite(value))throw Error('Expected finite '+k)
  return value as number
 }
 return {
  id:n('id')>>>0,dt:clamp(n('dt'),0,.15),held:n('held')&0xfffff,
  axisX:clamp(n('ax'),-1,1),axisY:clamp(n('ay'),-1,1),dx:clamp(n('dx'),-6.28,6.28),dy:clamp(n('dy'),-3,3),
  scroll:clamp(n('scroll'),-3000,3000),aspect:clamp(n('aspect',16/9),.64,3.56),
  keys:Array.isArray(v.keys)?v.keys.filter((t:unknown)=>typeof t==='string'&&t.length<=48).slice(0,48):[],
  quality:clamp(n('quality',2),0,3)|0,
  operation:typeof v.op==='string'?v.op.slice(0,48):'',
  subject:typeof v.subject==='string'?v.subject.slice(0,v.subject.startsWith('#mix=Q1')?2055:768):'',
  argument:n('arg')
 }
}

export function wire(head:object,arrays:Float32Array[]=[],tail?:Buffer){
 const header=JSON.stringify(head)
 const chars=Buffer.byteLength(header,'utf8')
 let off=(chars+3)&~3
 for(const a of arrays)off+=a.byteLength
 if(tail){
  if(tail.length%4)throw Error('Unaligned scenery')
  off+=tail.length
 }
 if(off>33554432)throw Error('Exceeded frame limit')
 const raw=Buffer.allocUnsafeSlow(off+12)
 raw.writeUInt32LE(marker,0);raw.writeUInt32LE(off,4);raw.writeUInt32LE(chars,8)
 raw.write(header,12,'utf8')
 let start=12+chars
 while(start%4)raw[start++]=0
 for(const a of arrays){
  for(let j=0;j<a.length;j++)if(!Number.isFinite(a[j]))throw Error('Non-finite transform '+j)
  raw.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),start)
  start+=a.byteLength
 }
 if(tail)raw.set(tail,start)
 return raw
}

type XYZ={x:number,y:number,z:number}
export function cameraLens(lens:Float64Array,p:XYZ,e:XYZ,fov:number){
 // The YXZ source lifts the right wing for +Z rotation. Unreal's
 // FRotator lowers it for positive Roll. Match the vehicle quaternion.
 lens.set([-p.z*100,p.x*100,p.y*100,-e.y,e.x,-e.z,fov])
}
