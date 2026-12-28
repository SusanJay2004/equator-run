import test from 'node:test'
import assert from 'node:assert/strict'
import {openSync,closeSync,readSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {inflateSync} from 'node:zlib'
import {readIndices} from '../Forge/parcel'
import {decodeSolid} from '../Sim/decode'

test('every landmark collision span resolves to its own triangles in the installed static parcel',()=>{
 const root=process.env.EQUATOR_CONTENT||join(process.env.EQUATOR_WORK!,'..','Equator','Content')
 const source=join(root,'IsleData','Regions','site')
 const meta=readFileSync(source+'.epx'),rows=readIndices(readFileSync(source+'.eix'))
 const fd=openSync(source+'.edb','r')
 let cur=16,total=0
 const errors:string[]=[]
 assert.equal(meta.readUInt32LE(4),rows.length)
 try{
  for(let index=0;index<rows.length;index++){
   const first=cur
   while(cur<meta.length&&meta.readUInt32LE(cur)===index)cur+=40
   if(first===cur)continue
   const row=rows[index],buf=Buffer.alloc(row.length)
   assert.equal(readSync(fd,buf,0,buf.length,row.start),buf.length)
   const raw=inflateSync(buf)
   try{
    for(const g of decodeSolid(raw,meta.subarray(first,cur))){
     total+=g.index.length/3
     let lowX=Infinity,lowZ=Infinity,hiX=-Infinity,hiZ=-Infinity
     for(let i=0;i<g.a.length;i+=5){
      lowX=Math.min(g.a[i],lowX);lowZ=Math.min(g.a[i+2],lowZ)
      hiX=Math.max(g.a[i],hiX);hiZ=Math.max(g.a[i+2],hiZ)
     }
     assert.deepEqual([lowX,lowZ,hiX,hiZ],[g.x0,g.z0,g.x1,g.z1])
    }
   }catch(e){errors.push(row.id+' '+String(e).slice(0,48))}
  }
 }finally{closeSync(fd)}
 assert.equal(errors.length,0,errors.join(', '))
 assert.equal(cur,meta.length)
 assert.equal(total,meta.readUInt32LE(12))
})
