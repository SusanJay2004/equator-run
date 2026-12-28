import './paper'
import {closeSync,openSync,readFileSync,readSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {inflateSync} from 'node:zlib'
import {loadCity} from '../../tools/sg/read'
import {Harbour} from '../Sim/harbour'
import {DancingWater} from './dancingWater'
import {readIndices,encodeParcel} from './parcel'
import {deckMagic,partsOf,span} from './decks'

const work=process.env.EQUATOR_WORK!
const root=process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content')
const dir=join(root,'IsleData','Regions')
const map=loadCity(),h=new Harbour(map)
const requested=process.argv.slice(2)
const jobs=requested.length?requested:['site',...h.layers.map(l=>l.group)]
for(const group of jobs){
 const dest=join(dir,group+'.epx')
 if(!requested.length&&existsSync(dest)&&process.env.EQUATOR_REBUILD!=='1')continue
 const rows=readIndices(readFileSync(join(dir,group+'.eix')))
 const fd=openSync(join(dir,group+'.edb'),'r')
 const layer=h.layers.find(l=>l.group===group)
 const records:Buffer[]=[]
 const movement=group==='site'?new DancingWater():undefined
 const started=performance.now()
 let count=0
 console.log('Verifying geometry and collision spans',group,rows.length)
 try{
  for(let n=0;n<rows.length;n++){
   const row=rows[n]
   const {x,z,id}=row
   const side=layer?.side??h.city.acts[id].r
   const task=layer?{x:x-side/2,z:z-side/2,key:group+'_'+(x-side/2)+'_'+(z-side/2),side,group,weight:1}:
    {x:h.city.acts[id].x,z:h.city.acts[id].z,key:group+'_'+id,side,group,weight:1}
   const packet=h.draw(task,movement)
   const source=Buffer.allocUnsafe(row.length)
   if(readSync(fd,source,0,row.length,row.start)!==row.length)throw Error('Short read')
   const disk=inflateSync(source)
   const current=encodeParcel(packet)
   if(!disk.equals(current))throw Error('Stale graphics parcel '+task.key+' '+disk.length+' vs '+current.length)
   for(const v of partsOf(packet,n)){
    records.push(span(v))
    count+=v.length/3
   }
  }
 }finally{closeSync(fd)}
 const head=Buffer.alloc(16)
 head.writeUInt32LE(deckMagic);head.writeUInt32LE(rows.length,4);head.writeUInt32LE(records.length,8);head.writeUInt32LE(count,12)
 writeFileSync(dest+'.new',Buffer.concat([head,...records]))
 renameSync(dest+'.new',dest)
 console.log('Verified',group,records.length,'surfaces',count,'triangles',((performance.now()-started)/1000).toFixed(1),'s')
}
