// Even a linked material can stop a moving frame if its first visible draw
// has to synchronously reflect uniforms with a full driver queue.
import {inspection} from './inspect.mjs'
import assert from 'node:assert/strict'
await inspection(process.argv[2]||'preflight',async(p,_,url)=>{
 // Track the exact arrays handed to GL. Holding a weak reference prevents
 // the check from increasing the lifetime of a released mesh.
 await p.addInitScript(()=>{
  const seen=new WeakSet()
  const gl=WebGL2RenderingContext.prototype,put=gl.bufferData
  gl.bufferData=function(...args){
   const result=put.apply(this,args)
   if(ArrayBuffer.isView(args[1]))seen.add(args[1])
   return result
  }
  window.trafficStore=seen
 })
 await p.goto(url)
 await p.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:150000})
 const racks=await p.evaluate(()=>{
  const fleet=er.r.v.cars
  let count=0,pending=0,bytes=0
  for(const {m} of fleet.groups.values()){
   const geom=m.geometry
   const data=[geom.index,m.instanceMatrix,m.instanceColor,...Object.values(geom.attributes)]
   for(const array of new Set(data.map(a=>a.array))){
    count++
    if(!trafficStore.has(array)){pending++;bytes+=array.byteLength}
   }
  }
  const limited=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4||
   (matchMedia('(pointer:coarse)').matches&&Math.min(innerHeight,innerWidth)<930)
  return {groups:fleet.groups.size,count,pending,bytes,limited}
 })
 console.log('Traffic buffers at boot',JSON.stringify(racks))
 assert.ok(racks.groups>=33&&racks.count>=264)
 if(!racks.limited)assert.equal(racks.pending,0,'traffic geometry would be uploaded while driving')
 const stats=await p.evaluate(()=>{
  const r=er.r.d.r,gl=r.getContext()
  let queried=0
  const originals={}
  const keys=['getActiveUniform','getActiveAttrib','getProgramInfoLog']
  for(const key of keys){
   originals[key]=gl[key]
   gl[key]=function(...args){queried++;return originals[key].apply(this,args)}
  }
  try{
   const missing=[]
   for(const program of r.info.programs){
    const old=queried
    program.getUniforms()
    program.getAttributes()
    if(queried!==old)missing.push(program.name||program.id)
   }
   return {total:r.info.programs.length,queried,missing}
  }finally{for(const key of keys)gl[key]=originals[key]}
 })
 console.log('Shader reflection at first use',stats)
 assert.ok(stats.total>=18,'invalid warm-up sample')
 assert.equal(stats.queried,0,'driver metadata needed in the first visible frame')
 const replay=await p.evaluate(()=>{
  const {d,v}=er.r,{r}=d,groups=Array.from(v.cars.groups.values())
  const meshes=groups.map(({m})=>[m.parent,m.visible,m.count,m.boundingSphere,m.layers.mask])
  const order=d.scene.children.slice(),target=r.getRenderTarget()
  const matrix=d.camera.matrixWorld.elements.slice()
  const state=()=>[r.info.render.triangles,r.info.render.calls,r.info.memory.textures]
  const before=state()
  v.cars.upload()
  const after=state()
  return {before,after,restored:target===r.getRenderTarget()&&order.length===d.scene.children.length&&
   order.every((child,i)=>child===d.scene.children[i])&&matrix.every((x,i)=>x===d.camera.matrixWorld.elements[i])&&
   groups.every(({m},i)=>[m.parent,m.visible,m.count,m.boundingSphere,m.layers.mask].every((x,k)=>x===meshes[i][k]))}
 })
 console.log('Repeat upload',replay)
 assert.deepEqual(replay.after,replay.before)
 assert.ok(replay.restored,'preparing traffic changed the visible scene')
 // A canvas backing store resize waits on all in-flight GPU work in Chrome.
 // Adaptive reductions at a fixed viewport must affect only internal buffers.
 const sizes=await p.evaluate(()=>{
  const {r,g}=er,d=r.d,c=d.canvas
  const set=(scale,auto)=>{
   g.level=auto?4:0
   r.auto.q=0
   r.auto.scale=scale
   g.resolution=auto?1:scale
   r.apply(true,false,true)
   return [d.stats.width,d.stats.height,c.width,c.height]
  }
  return [set(.8,true),set(.7,true),set(.59,true),set(.8,true),set(.7,false)]
 })
 const [full,...steps]=sizes
 console.log('Adaptive scene / display size',sizes)
 assert.ok(steps[0][0]<full[0]&&steps[1][0]<steps[0][0])
 for(const pair of steps.slice(0,3))assert.deepEqual(pair.slice(2),full.slice(2))
 assert.deepEqual(steps[3].slice(0,2),steps[3].slice(2))
 const island=await p.evaluate(async()=>{
  const d=er.r.d,v=er.r.v,r=d.r
  const shaders=new Set(r.info.programs)
  const linked=m=>shaders.has(r.properties.get(m).currentProgram)
  const animals=v.habitats.animals
  const wildlife=[animals.material,animals.depth].every(linked)
  await er.go(er.map.pins.find(p=>p.id==='merlion'))
  const jets=[]
  d.scene.traverse(o=>{
   if(o.isPoints&&o.geometry?.attributes.impulse&&o.geometry?.attributes.seed)jets.push(linked(o.material))
  })
  const bayReady=()=>{
   const result=[]
   d.scene.traverse(o=>{
    if(!o.isPoints)return
    const a=o.geometry.attributes
    if(a.phase&&a.position.count===2*53*266)result.push(['spray',linked(o.material)])
    if(a.glow&&a.size&&a.position.count===32000)result.push(['sparks',linked(o.material)])
   })
   return result.sort()
  }
  const bay=[bayReady()]
  const pools=[]
  for(const id of ['infinity','pool']){
   const pin=er.map.pins.find(p=>p.id===id)
   if(!pin)throw Error('Missing pool '+id)
   await er.go(pin)
   const found=[]
   d.scene.traverse(o=>{
    if(o.isMesh&&o.material?.uniforms?.basinY){
     const m=o.material
     // A pool can also be in an off-camera chunk. Only report
     // variants that have reached a draw, including the mirror pass.
     if(r.properties.get(m).currentProgram)found.push([m.transparent,linked(m)])
    }
   })
   pools.push({id,found})
   bay.push(bayReady())
  }
  return {wildlife,jets,pools,bay}
 })
 console.log('Programs ready before the waterfront',island)
 console.log('Bay display at boot and after streaming',JSON.stringify(island.bay))
 for(const found of island.bay){
  assert.deepEqual(found,[['sparks',true],['spray',true]],'arriving at the bay would compile the light show')
 }
 assert.ok(island.wildlife,'first animal at the waterfront needs a shader')
 assert.ok(island.jets.length&&island.jets.every(Boolean),'fountain shader was missing at startup')
 console.log('Pool surfaces ready at boot',JSON.stringify(island.pools))
 for(const {id,found} of island.pools){
  assert.equal(new Set(found.map(([type])=>type)).size,2,id+' both the tile and water surface must draw')
  assert.ok(found.every(([,ready])=>ready),id+' compiled a program after departure')
 }
})
