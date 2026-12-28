import assert from 'node:assert/strict'
import test from 'node:test'
import {Batch,type V} from '../../src/geometry'
test('continuous strand rings reuse vertices and retain every split UV, winding and normal',()=>{
 const b=new Batch(),target=new Batch()
 for(const sides of [3,5,11,5]){
  let index:number|undefined,prior:V[]=[]
  const normals:V[]=Array.from({length:sides},(_,i)=>[Math.cos(i),Math.sin(i),0])
  for(let r=0;r<=30;r++){
   const row:V[]=normals.map(([x,y])=>[x,y,r])
   index=b.strandRing(row,normals,r/30,0x71abff,2,index)
   if(r)for(let i=0;i<sides;i++){
    const k=(i+1)%sides
    target.quad(prior[i],prior[k],row[k],row[i],0x71abff,2,[i/sides,(r-1)/30,(i+1)/sides,r/30],[normals[i],normals[k],normals[k],normals[i]])
   }
   prior=row
  }
 }
 for(let i=0;i<12;i++){
  b.box(3,4,i,3,4,5,0x454f58,7)
  target.box(3,4,i,3,4,5,0x454f58,7)
 }
 const a=b.pack(),t=target.pack()
 assert.ok(a.coords.length<t.coords.length*.45)
 assert.equal(a.indices.length,t.indices.length)
 for(const k of ['dirs','coords','tags'] as const){
  const stride=a[k].length/(a.coords.length/5)
  for(let i=0;i<a.indices.length;i++)for(let j=0;j<stride;j++)
   assert.equal(a[k][a.indices[i]*stride+j],t[k][t.indices[i]*stride+j])
 }
})
