import assert from 'node:assert/strict'
import test from 'node:test'
import {inflateSync} from 'node:zlib'
import {rmSync,mkdtempSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {encodeParcel,Archive,readIndices,decodeTally} from '../Forge/parcel'
import {Batch} from '../../src/geometry'
import type {TilePacket} from '../../src/sg/tilePackets'
function sample():TilePacket{
 const b=new Batch()
 b.box(14300,51.88,-17123,1.9,3.4,.45,0x14789f,149)
 const one=b.pack(true)
 return {key:'West',surfaces:[one,one].map((batch,i)=>({batch,material:i+1,custom:false,layer:i,range:40,order:1})),walls:[],
 bulbs:[{x:1,y:2,z:3,r:8,c:0x126782,power:.51}]}
}
test('tile payload joins groups, keeps full UVs, sRGB colour and surface code when rebasing indices',()=>{
 const item=sample(),b=encodeParcel(item)
 const t=decodeTally(b)
 assert.equal(t.vertices,48)
 assert.equal(t.indices,72)
 assert.equal(t.lights,1)
 assert.equal(t.trees,0)
 assert.equal(b[20+23],149)
 assert.deepEqual(Array.from(b.subarray(44,48)),[0x14,0x78,0x9f,1])
 assert.deepEqual(Array.from(b.subarray(44+28*24,48+28*24)),[0x14,0x78,0x9f,2])
 assert.equal(b.readUInt32LE(20+48*28+36*4),24)
 assert.equal(b.readUInt32LE(b.length-8),0x126782)
 assert.ok(Math.abs(b.readFloatLE(20+4)-item.surfaces[0].batch.coords[1])<.00001)
 assert.throws(()=>decodeTally(b.subarray(1)))
 assert.throws(()=>decodeTally(b.subarray(0,-1)))
})
test('stream index is random-access, zlib and independently decodable',t=>{
 const dir=mkdtempSync(join(process.env.EQUATOR_WORK||tmpdir(),'parcel-')),a=new Archive(dir,'lobby')
 t.after(()=>rmSync(dir,{recursive:true,force:true,maxRetries:2}))
 const b=encodeParcel(sample())
 for(let id=0;id<4;id++)a.add(b,226+id,-120,[100,300,700,1000],0,id)
 a.close()
 const rows=readIndices(readFileSync(join(dir,'lobby.eix')))
 const data=readFileSync(join(dir,'lobby.edb'))
 assert.equal(rows.length,4)
 const row=rows[2]
 assert.equal(row.x,228)
 assert.equal(row.z,-120)
 assert.equal(row.id,2)
 assert.deepEqual(row.range,[100,300,700,1000])
 assert.equal(row.bytes,b.length)
 const slice=data.subarray(row.start,row.start+row.length)
 assert.deepEqual(inflateSync(slice),b)
})
