import './paper'
import {Harbour} from '../Sim/harbour'
import {loadCity} from '../../tools/sg/read'
import {goldenShoe} from '../../src/sg/island'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
const a=loadCity(),h=new Harbour(a)
const mode=process.argv[2]||'map'
const {slots,side}=h.signs
writeFileSync(join(process.env.EQUATOR_WORK!,'type.json'),JSON.stringify({slots,side}))
console.log('catalogue',a.towers.length,a.streets.length,h.city.acts.length,slots.length,h.layers.map(v=>v.group))
const report={ops:[] as any[],errors:[] as any[],totals:{} as Record<string,{jobs:number,tris:number,bytes:number,lights:number,guests:number}>}
const list=mode==='map'?h.plan(goldenShoe,2):h.city.acts.flatMap((item,i)=>['site',...(item.alternative?['distant']:[])].map(group=>({group,x:item.x,z:item.z,side:item.r,key:group+'_'+i,weight:1})))
for (const j of list){
 const r=report.totals[j.group]??={jobs:0,tris:0,bytes:0,lights:0,guests:0}
 const start=performance.now()
 try{
  const p=h.draw(j)
  let tris=0,bytes=0
  for(const {batch:b} of p.surfaces){
   tris+=b.indices.length/3
   bytes+=b.coords.byteLength+b.dirs.byteLength+b.tags.byteLength+b.indices.byteLength
   if(!b.coords.every(Number.isFinite))throw Error('nonfinite vertices')
  }
  r.jobs++;r.tris+=tris;r.bytes+=bytes;r.lights+=p.bulbs.length;r.guests+=p.guests?.length??0
  const elapsed=performance.now()-start
  report.ops.push({...j,tris,bytes,elapsed})
 }catch(e){
  const err=e as Error
  report.errors.push({...j,error:err.message,stack:err.stack?.split('\n').slice(0,5)})
 }
}
writeFileSync(join(process.env.EQUATOR_WORK!,mode+'.json'),JSON.stringify(report))
console.log(report.totals)
console.log('failed',report.errors.length,new Set(report.errors.map(q=>q.error)))
if(report.errors.length)process.exitCode=1
