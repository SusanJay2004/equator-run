import type {Atlas,Street} from './atlas'
import {lerp,clamp} from '../math'

// The road file records topology and covered sections, not survey levels.
// Propagate depth from the real entry nodes. A short underpass uses a
// shallower cut, while the longer coastal bores descend below sea level.
const gradient=.093,cap=10.2
export function vault(a:Atlas,key:(x:Float32Array,i:number)=>number) {
 const covered:Street[]=[]
 const depth=new Map<number,number>()
 for(const s of a.streets)if(s.flags&32){
  covered.push(s)
  for(let i=0;i<s.points.length;i+=2)depth.set(key(s.points,i),cap)
 }
 for(const s of a.streets)if(!(s.flags&32)&&s.kind<6){
  const pts=s.points
  for(let i=0;i<pts.length;i+=2){
   const k=key(pts,i)
   if(depth.has(k))depth.set(k,0)
  }
 }
 for(let pass=0;pass<64;pass++){
  let changed=false
  for(const r of covered){
   const p=r.points
   for(let j=0;j<2;j++)for(let i=j?p.length-4:0;i>=0&&i+2<p.length;i+=j?-2:2){
    const s=key(p,i),t=key(p,i+2)
    const max=Math.hypot(p[i]-p[i+2],p[i+1]-p[i+3])*gradient
    const dx=depth.get(s)!,dz=depth.get(t)!
    if(dx>dz+max+.00001){depth.set(s,dz+max);changed=true}
    else if(dz>dx+max+.00001){depth.set(t,dx+max);changed=true}
   }
  }
  if(!changed)break
 }
 const ramps=new Map<Street,Float32Array>()
 a.cuts.length=0
 for(const s of covered){
  const p=s.points
  const h=new Float32Array(p.length/2)
  ramps.set(s,h)
  for(let i=0;i<p.length;i+=2)h[i>>1]=depth.get(key(p,i))!
  for(let i=0;i+2<p.length;i+=2){
   const u=h[i>>1],v=h[(i>>1)+1],x=p[i],z=p[i+1],tx=p[i+2],tz=p[i+3]
   const k=7.38,d=Math.hypot(tx-x,tz-z)*gradient
   if(u>k&&v>k||d<.0001)continue
   if(u<k&&v<k&&u+v+d<2*k){a.cuts.push({x,z,tx,tz,w:s.width});continue}
   if(u<k){
    const t=clamp((k-u)/d)
    a.cuts.push({x,z,tx:lerp(x,tx,t),tz:lerp(z,tz,t),w:s.width})
   }
   if(v<k){
    const t=clamp((k-v)/d)
    a.cuts.push({x:lerp(tx,x,t),z:lerp(tz,z,t),tx,tz,w:s.width})
   }
  }
 }
 return ramps
}
export function depthOffset(h:Float32Array,i:number,length:number,t:number){
 const u=h[i],v=h[i+1],s=length*gradient
 return -Math.min(cap,u+t*s,v+(1-t)*s)
}
