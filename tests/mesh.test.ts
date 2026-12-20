import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {build} from 'esbuild'
import {Batch,S,unpack} from '../src/geometry'
import {depthMaterial,depthShell} from '../src/prepass'
import {sceneryCount,layerOrder,lanes} from '../src/cityPlan'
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

test('Scratch buffers never leak into packed or live geometry when batches grow together',()=>{
 const a=new Batch(),b=new Batch()
 for(let i=0;i<6200;i++){
  a.tri([i,.5,1],[i,.25,1],[i,0,2],0xffffff)
  b.tile(-i,4,0,8,7,0x224477)
 }
 const first=a.geometry(),second=b.pack(true)
 for(let n=0;n<1600;n++)b.box(5,1,4,8,4,3,0x558899)
 const last=b.pack(true)
 assert.equal(first.index!.count,6200*3)
 assert.equal(first.attributes.position.getX(6199*3),6199)
 assert.equal(second.indices.at(-1),24799)
 assert.equal(second.coords[6199*4*5],-6203)
 assert.equal(last.indices.length,1600*36)
 assert.deepEqual(last.bounds?.slice(0,2),[[1,-1,2.5],[9,3,5.5]])
 assert.ok(last.indices.every(i=>i<1600*24))
})

test('Global geometry and each individual block are assigned once on phones and desktops',()=>{
 const n=sceneryCount(new World())
 for(let cores=1;cores<=16;cores++){
  const jobs=lanes(n,cores)
  assert.equal(jobs.length,cores)
  assert.ok(jobs.every(q=>q.length))
  assert.deepEqual(jobs.flat().sort((a,b)=>a-b),Array.from({length:n},(_,i)=>i))
 }
})

test('All street packets survive a real worker transfer with finite vertices, valid indices and material IDs',async t=>{
 const code=await build({entryPoints:['src/blockWorker.ts'],bundle:true,minify:true,target:'es2020',
  write:false,format:'iife',alias:{three:'./tools/worker-only.cjs'},loader:{'.webp':'dataurl'},define:{__DEV__:'false'}})
 const declarations="const {parentPort}=require('node:worker_threads');global.self={postMessage:(m,o)=>parentPort.postMessage(m,o.transfer)};"
 const boot=";parentPort.on('message',data=>self.onmessage({data}));"
 const worker=new Worker(declarations+code.outputFiles[0].text+boot,{eval:true})
 const world=new World(),ids=Array.from({length:sceneryCount(world)},(_,i)=>i)
 const valid=new Set<number>(Object.values(S)),material=depthMaterial()
 const roles=new Set<string>()
 let seats=0,lights=0,shadows=0,costumes=0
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
     if(block.costume){assert.ok(block.id>=layerOrder.length);costumes++}
     seats+=block.benches.length;lights+=block.lights.length;shadows+=block.shades.length
     for(const m of block.meshes){
      if(m.role)roles.add(m.role)
      const {coords,dirs,tags,indices}=m.data
      const n=coords.length/5
      assert.equal(dirs.length,n*3)
      assert.equal(tags.length,n*4)
      assert.equal(indices.length%3,0)
      for(let i=0;i<coords.length;i++)if(!Number.isFinite(coords[i]))throw Error('Invalid vertex in block '+block.id)
      for(let i=0;i<indices.length;i++)if(indices[i]>=n)throw Error('Index out of range in block '+block.id)
      if(m.role!=='leaf')for(let i=3;i<tags.length;i+=4)if(!valid.has(tags[i]))throw Error('Unknown material '+tags[i])
      assert.ok(Number.isFinite(m.x)&&Number.isFinite(m.z)&&m.range>0)
      if(!Number.isFinite(m.range))assert.ok(block.id<layerOrder.length)
      // Independent reference path on the receiving side. Exact bounds
      // are needed for culling at the edges of the rear mirror and shadows.
      const g=unpack(m.data),box=g.boundingBox!.clone(),ball=g.boundingSphere!.clone()
      g.computeBoundingBox();g.computeBoundingSphere()
      assert.ok(box.equals(g.boundingBox!)&&ball.equals(g.boundingSphere!))
      if(m.role==='leaf'||m.role==='skyGlass'||m.layer===7||!isFinite(m.range))assert.equal(m.cut,null)
      else if([0,1,5,6].includes(m.layer)){
       const pass=depthShell(g,material,7)
       assert.equal(pass?.far,m.cut?.far)
       assert.deepEqual(pass?.mesh.geometry.index!.array,m.cut?.indices)
      }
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
 assert.ok(total>4e6)
 assert.ok(seats>=188&&lights>3800&&shadows>410&&costumes>=30)
 assert.deepEqual([...roles].sort(),['awning','leaf','sea','shadow','skyGlass','trunk'])
})
