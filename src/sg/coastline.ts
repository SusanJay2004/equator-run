import {Atlas,cellId,cellRange,inShape} from './atlas'
import {clamp} from '../math'
export const seaSurface=-1.37
export const strandSpan=3.74
export const shoreSide=512
export const shoreId=(u:number,v:number)=>v*512+u
interface End{x:number;z:number;u:number;v:number;sand:number}
interface Bank{a:End;b:End}
const shores=new WeakMap<Atlas,Coastline>()
export const coast=(a:Atlas)=>{
 let s=shores.get(a)
 if(!s){s=new Coastline(a);shores.set(a,s)}
 return s
}
// Interpolate the actual shoreline normals. Otherwise even a small cove
// would open a crack in the tidal shelf between consecutive segments.
export class Coastline{
 private lookup=new Map<number,Bank[]>()
 private beaches=new Map<number,Bank[]>()
 constructor(readonly map:Atlas){
  for(const a of map.areas)if(a.kind<=1){
   this.rim(a.points,a.kind===0?1:-1,a.kind===0)
   for(const ring of a.holes||[])this.rim(ring,a.kind===0?-1:1,a.kind===0)
  }
 }
 private rim(r:Float32Array,side:number,sea:boolean){
  let twice=0
  const last=r.length-2
  for(let j=0,k=last;j<r.length;k=j,j+=2)twice+=r[k]*r[j+1]-r[j]*r[k+1]
  if(!twice)return
  const s=side*Math.sign(twice)
  const points:End[]=[]
  for(let j=0,k=last;j<r.length;k=j,j+=2){
   const n=j===last?0:j+2,x=r[j],z=r[j+1]
   const u=x-r[k],v=z-r[k+1],a=r[n]-x,b=r[n+1]-z
   const l=Math.hypot(u,v)||1,h=Math.hypot(a,b)||1
   const nx=(v/l+b/h)*s,nz=-(u/l+a/h)*s
   const t=1/Math.max(.92,1+(u*a+v*b)/(l*h))
   const sand=sea&&this.map.height.y(x,z)<.517&&this.map.cell(x,z).areas.some(p=>p.kind===4&&(
    inShape(x,z,p)||inShape(x-nx*t*2,z-nz*t*2,p)||inShape(x-nx*t*7,z-nz*t*7,p)))
   points.push({x,z,u:nx*t,v:nz*t,sand:sand?1:0})
  }
  for(let j=0,k=points.length-1;j<points.length;k=j++){
   const a=points[k],b=points[j],q={a,b}
   if(Math.abs(a.x-b.x)+Math.abs(a.z-b.z)<.011)continue
   const id=shoreId(Math.floor((a.x+b.x)/1024),Math.floor((a.z+b.z)/1024))
   const group=this.lookup.get(id)
   if(group)group.push(q)
   else this.lookup.set(id,[q])
   if(!a.sand&&!b.sand)continue
   cellRange(Math.min(a.x,b.x)-6,Math.min(a.z,b.z)-6,Math.max(a.x,b.x)+6,Math.max(a.z,b.z)+6,id=>{
    const cell=this.beaches.get(id)
    if(cell)cell.push(q)
    else this.beaches.set(id,[q])
   })
  }
 }
 tile(x:number,z:number){return this.lookup.get(shoreId(x,z))}
 // The same side slope is used for walk / swim transitions and keel tests.
 // Only queried outside the mapped land polygon, never along the roads.
 sandShelf(x:number,z:number){
  const edges=this.beaches.get(cellId(x,z))
  let value=-Infinity
  if(!edges)return value
  for(const {a,b} of edges){
   const dx=b.x-a.x,dz=b.z-a.z
   const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz))
   const xx=a.x+t*dx,zz=a.z+t*dz
   const d=Math.hypot(x-xx,z-zz),w=a.sand+t*(b.sand-a.sand)
   if(d>strandSpan*w||w<.08)continue
   const h=this.map.height.y(xx,zz)+.018
   value=Math.max(value,h+(seaSurface-h)*d/(strandSpan*w))
  }
  return value
 }
}
