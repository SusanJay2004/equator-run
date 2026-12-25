// Tileable detail volume used by the troposphere shader. Bake once on a
// developer machine to keep the street loading pass independent of noise
// synthesis speed. R8, 96^3, with X the fastest-changing coordinate.
import {writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const n=96
let state=390139467
function random(){
 state=(Math.imul(state,1664525)+1013904223)>>>0
 return state/4294967296
}
const sat=x=>Math.max(0,Math.min(1,x))
const soft=x=>x*x*(3-2*x)
const lerp=(a,b,x)=>a+(b-a)*x
function field(size,cellular=false){
 const points=new Float32Array(size**3*3)
 for(let i=0;i<points.length;i++)points[i]=random()
 function key(i,j,k){
  return 3*((i+size)%size+size*((j+size)%size+size*((k+size)%size)))
 }
 function row(i,j,k,x){
  return lerp(points[key(i,j,k)],points[key(i+1,j,k)],x)
 }
 return (x,y,z)=>{
  x*=size;y*=size;z*=size
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  if(cellular){
   let r=5
   for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(let c=k-1;c<=k+1;c++){
    const h=key(a,b,c)
    const dx=x-a-points[h],dy=y-b-points[h+1],dz=z-c-points[h+2]
    r=Math.min(r,dx*dx+dy*dy+dz*dz)
   }
   return 1-Math.sqrt(r)
  }
  const u=soft(x-i),v=soft(y-j),w=soft(z-k)
  return lerp(lerp(row(i,j,k,u),row(i,j+1,k,u),v),lerp(row(i,j,k+1,u),row(i,j+1,k+1,u),v),w)
 }
}
const billow=field(9,true),plume=field(18,true),puff=field(32,true)
const base=field(5),rise=field(11),crest=field(23),noise=field(39)
const data=new Uint8Array(n*n*n)
let count=0
const bins=Array(20).fill(0)
for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 const x=(i+.5)/n,y=(j+.5)/n,z=(k+.5)/n
 const a=base(x,y,z),b=rise(x,y,z),c=crest(x,y,z),d=noise(x,y,z)
 const u=x+.043*b,v=y+.038*c,w=z+.024*d
 const billows=.307*billow(u,v,w)+.174*plume(u,v,w)+.096*puff(u,v,w)
 const amp=.358*a+.167*b+.084*c+.034*d+billows
 const v8=Math.round(sat((amp-.569)*1.39+.498)*255)
 data[count++]=v8
 ++bins[Math.floor(v8/12.8)]
}
const path='assets/sg/stratus.sgc'
if(process.argv.includes('--check')){
 const saved=await readFile(path)
 assert.ok(saved.equals(data),'Sky volume differs from seed, rebuild with node tools/sg/vapour.mjs')
}else await writeFile(path,data)
console.log(path,data.length,bins.map(i=>+(100*i/data.length).toFixed(2)))
