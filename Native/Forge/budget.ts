import './paper'
import {loadCity} from '../../tools/sg/read'
import {cellCentre} from '../../src/sg/atlas'
import {Harbour} from '../Sim/harbour'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {deflateRawSync} from 'node:zlib'

const a=loadCity(),port=new Harbour(a)
const list=Array.from(a.cells.entries(),([k,v])=>({c:cellCentre(k),v}))
const bounds=list.reduce((b,{c:{x,z}})=>[Math.min(b[0],x),Math.max(b[1],x),Math.min(b[2],z),Math.max(b[3],z)],[0,0,0,0])
console.log('cells',list.length,bounds,'groups',port.layers.length)
const budget=Number(process.argv[2]||100)
const out=[]
for(const layer of port.layers){
 const {group,side}=layer
 const q=new Map<number,[number,number]>()
 for (const {c,v} of list){
  if(!v.streets.length&&!v.furniture.length&&!v.towers.length&&!v.areas.some(v=>v.kind>1))continue
  const x1=Math.floor((c.x-96)/side),z1=Math.floor((c.z-96)/side)
  for(let x=x1;x*side<c.x+96;x++)for(let z=z1;z*side<c.z+96;z++)q.set(x*100000+z,[x*side,z*side])
 }
 const qs=Array.from(q.values())
 let salt=348374
 let tris=0,bytes=0,zip=0,n=0,non=0
 const start=performance.now()
 for(let i=0;i<budget;i++){
  salt=(Math.imul(salt,1664525)+1013904223)>>>0
  const [x,z]=qs[salt%q.size]
  const p=port.draw({group,side,x,z,key:group+'_'+x+'_'+z,weight:1})
  n++
  if(p.surfaces.length)non++
  for(const {batch:b} of p.surfaces){
   tris+=b.indices.length/3
   const all=Buffer.concat([b.coords,b.dirs,b.tags,b.indices].map(u=>Buffer.from(u.buffer,u.byteOffset,u.byteLength)))
   bytes+=all.length
   zip+=deflateRawSync(all,{level:1}).length
  }
 }
 const factor=q.size/n
 const res={group,side,total:q.size,non:Math.round(non*factor),mt:+(tris*factor/1e6).toFixed(2),mb:Math.round(bytes*factor/1e6),mbzip:Math.round(zip*factor/1e6),seconds:Math.round((performance.now()-start)*factor/1000)}
 out.push(res)
 console.log(Object.values(res).join(' '))
}
writeFileSync(join(process.env.EQUATOR_WORK!,'budget.json'),JSON.stringify(out))
