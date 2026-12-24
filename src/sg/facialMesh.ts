import {V,add,scale,between,sub,unit,cross,color} from '../geometry'
import * as T from 'three'
import {binary} from './media'
import {clamp,lerp} from '../math'
export type FaceData={points:V[][],rims:number[][],quads:number[][]}
export type Faces=ReturnType<typeof unpackFaces>
export async function portraits(){return unpackFaces(await binary('sg/portraits.mesh'))}
export function unpackFaces(a:Uint8Array){
 const u=new Uint16Array(a.buffer,a.byteOffset,a.byteLength>>1)
 if(u[0]!==0x484d||u[1]!==0x3830)throw Error('Face mesh')
 const i16=new Int16Array(a.buffer,a.byteOffset,a.byteLength>>1)
 let k=2
 const take=(n:number)=>Array.from(u.subarray(k,k+=n))
 const unpack=():FaceData=>{
  const [nv,nq,nr,nm]=take(4)
  const quads=Array.from({length:nq},()=>take(4))
  const rims=Array.from({length:nr},()=>take(u[k++]))
  const points=Array.from({length:nm},()=>Array.from({length:nv},():V=>[i16[k++]*.00001,i16[k++]*.00001,i16[k++]*.00001]))
  return {quads,rims,points}
 }
 const heads=unpack(),gloves=unpack()
 if(u.length!==k)throw Error('Mesh incomplete')
 return {heads,gloves}
}
const avg=(points:V[],idx:number[])=>{
 let x=0,y=0,z=0
 for(const v of idx){const p=points[v];x+=p[0];y+=p[1];z+=p[2]}
 return [x/idx.length,y/idx.length,z/idx.length] as V
}
// Catmull-Clark split used only on the close-up hero. Preserve open rims.
export function refine(points:V[],faces:number[][]){
 type E={a:number,b:number,i:number,mid:number[]}
 const edges=new Map<number,E>()
 const link=Array.from(points,()=>({v:[] as number[],f:[] as number[]}))
 const out=points.slice(),quads:number[][]=[]
 for(const q of faces){
  const f=out.push(avg(points,q))-1,ring:number[]=[]
  for(let j=0;j<4;j++){
   const a=q[j],b=q[(j+1)&3],k=Math.min(a,b)*65536+Math.max(a,b)
   let e=edges.get(k)
   if(!e){
    e={a,b,i:out.push(between(points[a],points[b],.5))-1,mid:[]}
    edges.set(k,e)
    link[a].v.push(b);link[b].v.push(a)
   }
   link[a].f.push(f);e.mid.push(f)
   ring.push(e.i)
  }
  for(let j=0;j<4;j++)quads.push([q[j],ring[j],f,ring[(j+3)&3]])
 }
 for(const {i,mid} of edges.values())if(mid.length===2)out[i]=between(out[i],avg(out,mid),.5)
 for(let i=0;i<points.length;i++){
  const {v,f}=link[i],n=v.length
  if(n<2||n!==f.length)continue
  out[i]=between(points[i],between(avg(points,v),avg(out,f),.5),2/n)
 }
 return {points:out,faces:quads}
}
export function surfaceMesh(points:V[],faces:number[][],c:number,m:number){
 const col=color(c),uv=new Float32Array(2*points.length)
 const indices=faces.flatMap(([a,b,c,d])=>[a,b,c,a,c,d])
 const g=new T.BufferGeometry()
 g.setIndex(indices)
 g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
 g.setAttribute('surface',new T.Float32BufferAttribute(new Float32Array(points.length).fill(m),1))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 const pigment=new Float32Array(points.length*3)
 for(let i=0;i<points.length;i++)pigment.set(col,3*i)
 g.setAttribute('tint',new T.BufferAttribute(pigment,3))
 g.computeVertexNormals()
 g.computeBoundingSphere()
 return g
}
export function glove(f:Faces,male:boolean,side:number,c:number,m:number){
 const d=f.gloves
 const points=d.points[+male].map(([x,y,z]):V=>[x*side*.92,y*(male?.92:1.034),z*.83])
 return surfaceMesh(points,side<0?d.quads.map(q=>q.slice().reverse()):d.quads,c,m)
}
// Intersection with the outer face for fitting liners and brows. Barycentric
// interpolation avoids stair-steps even on the lower density head.
export function conform(points:V[],faces:number[][]){
 const bins=new Map<number,number[][]>()
 for(const [a,b,c,d] of faces){
  if(points[a][2]>=-.005||points[a][1]<.027||points[a][1]>.23)continue
  const ps=[points[a],points[b],points[c],points[d]]
  const xs=ps.map(p=>Math.floor(p[0]*100)),ys=ps.map(p=>Math.floor(p[1]*100))
  for(let x=Math.min(...xs);x<=Math.max(...xs);x++)for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
   const k=y*64+x
   let l=bins.get(k)
   if(!l)bins.set(k,l=[])
   l.push([a,b,c],[a,c,d])
  }
 }
 return (x:number,y:number,z=-.015)=>{
  for(const [a,b,c] of bins.get(Math.floor(y*100)*64+Math.floor(x*100))??[]){
   const p=points[a],q=points[b],r=points[c]
   if(x<Math.min(p[0],q[0],r[0])||x>Math.max(p[0],q[0],r[0])||y<Math.min(p[1],q[1],r[1])||y>Math.max(p[1],q[1],r[1]))continue
   const u=q[0]-p[0],v=q[1]-p[1],w=r[0]-p[0],h=r[1]-p[1]
   const det=u*h-v*w
   if(Math.abs(det)<1e-12)continue
   const i=((x-p[0])*h-(y-p[1])*w)/det,j=((y-p[1])*u-(x-p[0])*v)/det
   if(i>=0&&j>=0&&i+j<=1)z=Math.min(z,p[2]*(1-i-j)+q[2]*i+r[2]*j)
  }
  return z
 }
}
