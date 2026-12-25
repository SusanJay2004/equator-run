import {inspection} from './inspect.mjs'
import assert from 'node:assert/strict'
const label=process.argv[2]||'tile-audit'
await inspection(label,async(page,shot,url)=>{
 await page.goto(url+'#robinson',{timeout:110000})
 await page.waitForFunction(()=>er?.ready&&er.playing,undefined,{timeout:155000})
 await page.waitForFunction(()=>er.r.v.stream.background?.ready||er.r.v.stream.background?.closed,undefined,{timeout:22000})
 const results=await page.evaluate(async()=>{
  const {r}=er,{d,v}=r,s=v.stream,q=s.background
  if(!q?.ready||q.closed)throw Error('No worker')
  er.show('pause')
  const Chunk=s.list[0].live.values().next().value.c.constructor
  const jobs=[]
  for(const m of s.list)if(m.group){
   const side=m.side
   const probes=m.group==='bridge'?[{x:-382,z:678}]:
    m.group==='pier'?[{x:621,z:184},{x:-3795,z:3911}]:
    [{x:-413,z:887},{x:-165,z:616},{x:-578,z:417},{x:828,z:-240},{x:-1168,z:-2737}]
   const found=new Set()
   for(const p of probes){
    const x=Math.floor(p.x/side)*side,z=Math.floor(p.z/side)*side,key=m.group+'#'+x+'/'+z
    if(!found.has(key))jobs.push({group:m.group,key,x,z,side,weight:1})
    found.add(key)
   }
  }
  const sites=v.landmarks.designs().filter(a=>a.job)
  for(const site of sites)jobs.push(site.job)
  q.plan(jobs.slice())
  const start=performance.now()
  const stat={jobs:0,draws:0,triangles:0,bulbs:0,walls:0,bytes:0,layers:{}}
  const matches=(a,b,tag)=>{
   if(JSON.stringify(a)!==JSON.stringify(b))throw Error(tag+' metadata mismatch')
  }
  const equal=(a,b,tag)=>{
   if(a?.length!==b?.length||a?.constructor.name!==b?.constructor.name)throw Error(tag+' size mismatch '+a?.length+' '+b?.length)
   if(!a)return
   for(let i=0;i<a.length;i++)if(a[i]!==b[i])throw Error(tag+' differs at '+i+': '+a[i]+' '+b[i])
   stat.bytes+=a.byteLength
  }
  const features=(mesh)=>Array.from(d.visibility.pieces).find(e=>e.mesh===mesh)
  const districts=d.visibility.horizon.districts
  for(const job of jobs){
   while(!q.packets.has(job.key)){
    if(q.closed||performance.now()-start>46000)throw Error('Missing '+job.key)
    await new Promise(f=>setTimeout(f,17))
   }
   const source=s.list.find(m=>m.group===job.group)
   const site=sites.find(m=>m.job.key===job.key)
   const a=new Chunk(d),b=new Chunk(d),count=districts.size
   const key=job.key
   try{
    let guests
    if(site){
     const stage=v.landmarks.stage(a)
     site.draw(stage);stage.finish()
     guests=stage.people
    }else source.build(a,job)
    const local=Array.from(districts).slice(count)
    if(q.take(job,b,false)!=='ready')throw Error(key+' not delivered')
    const remote=Array.from(districts).slice(count+local.length)
    matches(local,remote,key+' walls')
    matches(guests,b.guests,key+' guests')
    matches(v.lights.order.get(a),v.lights.order.get(b),key+' lighting')
    if(a.items.length!==b.items.length)throw Error(key+' layers')
    for(let i=0;i<a.items.length;i++){
     const m=a.items[i],other=b.items[i],layer=key+'-'+i
     matches([m.material.id,m.layers.mask,m.renderOrder],[other.material.id,other.layers.mask,other.renderOrder],layer)
     const g=m.geometry,h=other.geometry
     matches(g.boundingBox,h.boundingBox,layer)
     matches(g.boundingSphere,h.boundingSphere,layer)
     for(const name of ['position','normal','tint'])equal(g.attributes[name].array,h.attributes[name].array,layer+' '+name)
     equal(g.index.array,h.index.array,layer+' faces')
     const old=features(m),fresh=features(other)
     equal(old.counts,fresh.counts,layer+' ranges')
     matches(old.range,fresh.range,layer+' cull radius')
     stat.triangles+=g.index.count/3
     stat.draws++
    }
    stat.jobs++
    stat.layers[job.group]=(stat.layers[job.group]||0)+a.items.length
    stat.bulbs+=v.lights.order.get(a)?.length||0
    stat.walls+=local[0]?.length||0
   }finally{a.dispose();b.dispose()}
   if(districts.size!==count)throw Error(key+' leaked a district')
  }
  return stat
 })
 console.log('Foreground and worker',JSON.stringify(results))
 assert.ok(results.draws>31&&results.walls>0&&results.bulbs>0)
 assert.ok(results.triangles>250000)
},{w:1200,h:675,dpr:1})
