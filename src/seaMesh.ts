import * as T from 'three'
import {abs,clamp,max,round,smooth} from './math'
import {S} from './geometry'
import {first,last,north,south} from './star'
import {GROUND,type Display} from './render'
import {swellRange,tideLine} from './swell'
import type {WakeRace} from './wakeline'

// Snap the fine part of the mesh in integer multiples of its inner
// spacing so the nearest waves keep the same triangle boundaries.
export function axisOfSea(half=116){
 const a:number[]=[],fine=half>100?.483:.731
 const extra=swellRange-fine*half
 for(let i=-half;i<=half;i++){
  const x=clamp((abs(i)/half-.481)/.519)
  a.push(fine*i+Math.sign(i)*extra*x*x*x)
 }
 return a
}
export class SeaMesh{
 private mesh:T.Mesh
 private axis:number[]
 private edge:Float32Array
 private uv:T.BufferAttribute
 private x=-1e5
 private z=-1e5
 private snap:number
 constructor(public display:Display){
  const axis=this.axis=axisOfSea(display.quality===0?82:116)
  const n=axis.length,total=n*n
  this.snap=axis[(n>>1)+5]
  const pos=new Float32Array(total*3),normals=new Int8Array(total*3)
  const indices=new Uint16Array((n-1)*(n-1)*6)
  this.edge=new Float32Array(total)
  this.uv=new T.BufferAttribute(new Float32Array(total*2),2).setUsage(T.DynamicDrawUsage)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
   const u=i+n*j
   pos[u*3]=axis[i];pos[u*3+2]=axis[j];normals[u*3+1]=127
   this.edge[u]=1-smooth(155,swellRange,max(abs(axis[i]),abs(axis[j])))
   if(!i||!j)continue
   indices[k++]=u-n-1;indices[k++]=u-1;indices[k++]=u-n
   indices[k++]=u;indices[k++]=u-n;indices[k++]=u-1
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(indices,1))
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  geo.setAttribute('uv',this.uv)
  geo.setAttribute('tint',new T.BufferAttribute(new Uint8Array(total*3),3,true))
  geo.setAttribute('surface',new T.BufferAttribute(new Uint8Array(total).fill(S.swell),1))
  this.mesh=new T.Mesh(geo,display.shore)
  this.mesh.frustumCulled=false
  this.mesh.layers.set(GROUND)
  display.scene.add(this.mesh)
 }
 private reform(x:number,z:number){
  this.x=x;this.z=z
  this.mesh.position.set(x,tideLine,z)
  const a=this.axis,n=a.length,data=this.uv.array
  for(let i=0;i<n;i++){
   const wx=x+a[i],n0=north(wx),s0=south(wx)
   const shore=max(first-wx,wx-last)
   for(let j=0;j<n;j++){
    const wz=z+a[j],k=i+j*n
    const m=max(n0-wz,wz-s0)
    data[2*k]=this.edge[k]*smooth(887,951,wz)*smooth(8,89,max(shore,m))
    data[2*k+1]=max(m,shore)
   }
  }
  this.uv.needsUpdate=true
 }
 update(race?:WakeRace){
  const u=this.display.uniforms
  this.mesh.visible=!!race
  if(!race){u.uSwell.value.w=0;return}
  const s=race.sea,p=race.bike,f=this.snap
  const x=round(p.x/f)*f,z=round(p.z/f)*f
  if(x!==this.x||z!==this.z)this.reform(x,z)
  u.uSwell.value.set(x,z,s.t,s.strength)
  for(let i=0;i<s.washes.length;i++){
   const w=s.washes[i]
   u.uWake.value[i].set(w.x,w.z,w.u,w.v)
   u.uWakePower.value.setComponent(i,w.power)
  }
 }
}
