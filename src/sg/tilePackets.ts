import type {BatchData,UV} from '../geometry'
import type {Walker} from './parade'
import type {Shell} from './sight'
import type {TileJob} from './stream'

export type DistrictFiles=Uint8Array<ArrayBuffer>[]
export type DistrictSetup={
 files:DistrictFiles;plates:Map<string,UV>;streets:Map<string,UV>
 custom:number[];bridges:number[]
}
export type Surface={
 batch:BatchData;material:number;layer:number;order:number
 custom:boolean;range:number;counts?:Int32Array
}
// Compact instance transform. In the street volume "height" is the
// length ratio along the original east-west axis of the local mesh.
export type VergeAnchor={kind:number;x:number;y:number;z:number;yaw:number;height:number}
export type TilePacket={
 fixtures?:VergeAnchor[]
 key:string;surfaces:Surface[];walls:Shell[];guests?:Walker[]
 bulbs:{x:number;y:number;z:number;r:number;c:number;power:number}[]
}
export type Work=DistrictSetup|TileJob[]
export type Delivery='ready'|TilePacket[]
export function buffers(s:Surface){
 const {coords,dirs,indices,tags}=s.batch
 return [coords.buffer,dirs.buffer,indices.buffer,tags.buffer] as ArrayBuffer[]
}
