import {createWriteStream} from 'node:fs'
import {once} from 'node:events'
import {loadCity} from './read'
import {Roadbed} from '../../src/sg/roadbed'

// Partition the data into two line-oriented streams. Heights include the
// grade propagation used by the simulator so the LODs share one clearance.
async function exportCity(){
 const a=loadCity(false),r=new Roadbed(a)
 const out=createWriteStream('output/sg2070/civil.jsonl')
 const tenth=(n:number)=>Math.round(n*10)
 const pairs=(p:Float32Array)=>Array.from(p,tenth)
 for(let i=0;i<a.towers.length;i++){
  const t=a.towers[i]
  if(t.base>22)continue
  const row=[0,i,t.id,tenth(a.height.y(t.x,t.z)),tenth(t.base),tenth(t.h),[pairs(t.points),...t.holes?.map(pairs)||[]]]
  if(!out.write(JSON.stringify(row)+'\n'))await once(out,'drain')
 }
 for(const s of a.streets){
  if(s.kind>5)continue
  const p=s.points
  const path:number[]=[]
  const point=(x:number,z:number,dy:number)=>{path.push(tenth(x),tenth(z),tenth(a.height.y(x,z)+dy+r.level(s)))}
  for(let j=0;j<p.length-2;j+=2){
   const dx=p[j+2]-p[j],dz=p[j+3]-p[j+1]
   const div=Math.max(1,Math.ceil(Math.hypot(dx,dz)/((s.flags&48)?7:22)))
   for(let i=0;i<div;i++){
    const u=i/div
    point(p[j]+dx*u,p[j+1]+dz*u,r.value(s,j,u))
   }
  }
  point(p[p.length-2],p[p.length-1],r.value(s,p.length-4,1))
  const row=[1,s.kind,tenth(s.width),s.flags,s.index,path]
  if(!out.write(JSON.stringify(row)+'\n'))await once(out,'drain')
 }
 out.end()
 await once(out,'close')
 console.log('Ground and elevated roadway limits exported',r.depths.size)
}
exportCity()
