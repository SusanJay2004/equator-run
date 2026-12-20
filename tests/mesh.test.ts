import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {build} from 'esbuild'
import {Batch,S,unpack} from '../src/geometry'
import {packetCount} from '../src/katong'
import type {BlockData} from '../src/blockData'
import {World} from '../src/world'

test('Large batches preserve 32-bit indices. Reuse starts with a clean 16-bit buffer',()=>{
 const b=new Batch()
 for(let i=0;i<16385;i++)b.tile(i,.5,0,1,1,0xfebc12,S.road)
 const first=b.pack()
 assert.ok(first.indices instanceof Uint32Array)
 assert.equal(first.indices.at(-1),65539)
 const g=unpack(first)
 assert.equal(g.attributes.position.count,65540)
 assert.equal(g.attributes.surface.getX(0),S.road)
 assert.ok(Number.isFinite(g.boundingSphere!.radius))
 b.tile(9,.5,7,1,1,0xf1d8b3,S.festival)
 const last=b.pack()
 assert.ok(last.indices instanceof Uint16Array)
 assert.deepEqual([...last.indices],[0,1,2,0,2,3])
 assert.deepEqual([...last.tags.slice(0,4)],[241,216,179,S.festival])
})

test('All street packets survive a real worker transfer with finite vertices, valid indices and material IDs',async t=>{
 const code=await build({entryPoints:['src/blockWorker.ts'],bundle:true,minify:true,target:'es2020',
  write:false,format:'iife',alias:{three:'./tools/worker-only.cjs'},loader:{'.webp':'dataurl'},define:{__DEV__:'false'}})
 const declarations="const {parentPort}=require('node:worker_threads');global.self={postMessage:(m,o)=>parentPort.postMessage(m,o.transfer)};"
 const boot=";parentPort.on('message',data=>self.onmessage({data}));"
 const worker=new Worker(declarations+code.outputFiles[0].text+boot,{eval:true})
 const world=new World(),ids=Array.from({length:packetCount(world)},(_,i)=>i)
 const valid=new Set<number>(Object.values(S))
 let total=0,seen=0,count=0
 try{
  await new Promise<void>((resolve,reject)=>{
   worker.on('error',reject)
   worker.on('messageerror',reject)
   worker.on('exit',()=>{if(seen!==ids.length)reject(Error('Early worker exit'))})
   worker.on('message',(block:BlockData)=>{
    try{
     assert.equal(block.id,ids[seen++])
     assert.ok(block.meshes.length>0)
     for(const m of block.meshes){
      const {coords,dirs,tags,indices}=m.data
      const n=coords.length/5
      assert.equal(dirs.length,n*3)
      assert.equal(tags.length,n*4)
      assert.equal(indices.length%3,0)
      for(let i=0;i<coords.length;i++)if(!Number.isFinite(coords[i]))throw Error('Invalid vertex in block '+block.id)
      for(let i=0;i<indices.length;i++)if(indices[i]>=n)throw Error('Index out of range in block '+block.id)
      if(m.role!=='leaf')for(let i=3;i<tags.length;i+=4)if(!valid.has(tags[i]))throw Error('Unknown material '+tags[i])
      for(const num of [m.x,m.z,m.range])assert.ok(Number.isFinite(num))
      total+=indices.length/3
      count++
     }
     if(seen===ids.length)resolve()
    }catch(e){reject(e)}
   })
   worker.postMessage(ids)
  })
 }finally{await worker.terminate()}
 t.diagnostic(seen+' blocks · '+count+' batches · '+total+' faces')
 assert.ok(total>1e6)
})
