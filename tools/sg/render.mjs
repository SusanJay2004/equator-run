import {run} from './harness.mjs'
const all=process.argv.slice(3).map(q=>q.split(',').map((v,i)=>i?Number.isNaN(+v)?v:Number(v):v))
const scale=+process.env.ER_SCALE||1
await run('tools/sg/clapper.ts',async(p,shot)=>{
 await p.waitForFunction(()=>typeof window.view==='function'||window.error,null,{timeout:120000})
 const err=await p.evaluate(()=>window.error)
 if(err)throw Error(err)
 for(const s of all){
  const [name,...cfg]=s
  console.log(name,await p.evaluate(c=>window.view(...c),cfg))
  await shot(name)
  if(Number(process.env.COMPARE_MIRROR)>0)console.log(name,'full mirror',await p.evaluate(n=>window.bench(n,true),+process.env.COMPARE_MIRROR))
  if(Number(process.env.FRAMES_ALL)>0)console.log(name,'frames',await p.evaluate(n=>window.bench(n),+process.env.FRAMES_ALL))
 }
 if(Number(process.env.FPS)>0)console.log(await p.evaluate(n=>window.bench(n),+process.env.FPS))
},Math.round(scale*1440),Math.round(scale*810),process.argv[2]||'v001')
