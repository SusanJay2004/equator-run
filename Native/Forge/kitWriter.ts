import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import type {Batch,BatchData} from '../../src/geometry'
import {encodeParcel} from './parcel'

const out=join(process.env.EQUATOR_CONTENT||join(process.env.EQUATOR_WORK!,'..','Equator','Content'),'IsleData','StreetKit')
const registry=new Set<number>()
export function writeProp(id:number,items:(Batch|BatchData)[],glass:(Batch|BatchData)[]=[],tag?:number){
 if(!Number.isInteger(id)||id<22||id>999||registry.has(id))throw Error('Duplicated surface '+id)
 mkdirSync(out,{recursive:true})
 const wrap=(list:typeof items,material:number)=>list.map(b=>({batch:'pack' in b?b.pack():b,
   material,layer:0,order:0,range:0,custom:false})).filter(p=>p.batch.indices.length)
 const list=wrap(items,0)
 const tint=wrap(glass,4)
 if(tag!==undefined)for(const t of tint)for(let i=3;i<t.batch.tags.length;i+=4)t.batch.tags[i]=tag
 const packet=encodeParcel({key:'scenery'+id,walls:[],bulbs:[],surfaces:[...list,...tint]})
 if(packet.length<=20)throw Error('No geometry '+id)
 writeFileSync(join(out,id+'.eqp'),packet)
 registry.add(id)
 return packet.length
}
