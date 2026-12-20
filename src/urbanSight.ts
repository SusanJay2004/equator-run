import {abs,cos,dist,floor,lerp,max,min,P,sin} from './math'
import type {CarPose} from './vehicles'
import {water,type World} from './world'

export type Eye=P&{y:number}

// Parameter of first entry into a closed box, measured along a finite ray.
// Test vertical clearance too. A void deck can hide someone from above and
// still leave a clear view between two columns at street level.
function entry(x:number,y:number,z:number,dx:number,dy:number,dz:number,w:number,d:number,low:number,high:number){
 let lo=0,hi=1
 if(abs(dx)<1e-7){if(abs(x)>w)return Infinity}
 else{
  const u=(-w-x)/dx,v=(w-x)/dx
  lo=max(lo,min(u,v));hi=min(hi,max(u,v))
  if(lo>hi)return Infinity
 }
 if(abs(dz)<1e-7){if(abs(z)>d)return Infinity}
 else{
  const u=(-d-z)/dz,v=(d-z)/dz
  lo=max(lo,min(u,v));hi=min(hi,max(u,v))
  if(lo>hi)return Infinity
 }
 if(abs(dy)<1e-7){if(y<low||y>high)return Infinity}
 else{
  const u=(low-y)/dy,v=(high-y)/dy
  lo=max(lo,min(u,v));hi=min(hi,max(u,v))
 }
 return lo<=hi?lo:Infinity
}

export function clipCity(w:World,a:Eye,b:Eye,r=0,standing=false){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
 let hit=Infinity,cell=-Infinity
 // Each world bucket includes a 7 m border. A step of 9 m guarantees
 // that even a 20 cm post on the corner of a bucket gets tested.
 const count=max(1,Math.ceil(max(abs(dx),abs(dz))/9))
 for(let i=0;i<=count;i++){
  const q={x:a.x+dx*i/count,z:a.z+dz*i/count}
  const key=floor(q.x/64)*256+floor(q.z/64)
  if(key===cell)continue
  cell=key
  for(const v of w.near(q)){
   hit=min(hit,entry(a.x-v.x,a.y,a.z-v.z,dx,dy,dz,v.w*.5+r,v.d*.5+r,(v.clearance??-10)-(standing?1.83:r),v.h+r))
  }
 }
 return hit
}

// Open water separates certain parts of the grid. Bridge decks are the
// road surface, not buildings, so clip against the same elevation as cars.
function bridge(w:World,a:Eye,b:Eye,end:number){
 if(max(a.y,b.y)<-2||min(a.y,b.y)>16.25)return end
 const count=max(1,Math.ceil(dist(a,b)/3.5))
 let gap=Infinity
 for(let i=0;i<=count;i++){
  const u=i/(count||1)
  if((i-1)/count>=end)break
  const x=lerp(a.x,b.x,u),z=lerp(a.z,b.z,u)
  if(!water(x,z)){gap=Infinity;continue}
  const m=w.road.nearest({x,z,y:lerp(a.y,b.y,u)},true)
  if(m.d>10.22||!m.e.kind){gap=Infinity;continue}
  const now=lerp(a.y,b.y,u)-m.y
  if(gap!==Infinity){
   if(gap>=-.04&&now<-.04)return min(end,(i-1+(gap+.04)/(gap-now))/count)
   if(gap<=-1.55&&now>-1.55)return min(end,(i-1+(gap+1.55)/(gap-now))/count)
  }
  if(now>-1.55&&now<-.04)return min(end,u)
  gap=now
 }
 return end
}

export function clipCars(a:Eye,b:Eye,cars:readonly CarPose[],r=0,omit?:CarPose){
 let hit=Infinity
 const x0=min(a.x,b.x)-4-r,x1=max(a.x,b.x)+4+r,z0=min(a.z,b.z)-4-r,z1=max(a.z,b.z)+4+r
 for(const v of cars){
  if(v===omit||v.x<x0||v.x>x1||v.z<z0||v.z>z1||v.model===9)continue
  const x=a.x-v.x,z=a.z-v.z,dx=b.x-a.x,dz=b.z-a.z,c=cos(v.yaw),s=sin(v.yaw)
  const h=v.model===7?2.72:v.model===1?1.86:1.41
  hit=min(hit,entry(x*c+z*s,a.y,z*c-x*s,dx*c+dz*s,b.y-a.y,dz*c-dx*s,1+r,2.04+r,v.y,v.y+h))
 }
 return hit
}

export function firstCover(w:World,a:Eye,b:Eye,cars:readonly CarPose[]=[]){
 return bridge(w,a,b,min(clipCity(w,a,b),clipCars(a,b,cars)))
}
export function walkway(w:World,a:Eye,b:Eye,cars:readonly CarPose[],r=.353){
 if(clipCity(w,a,b,r,true)<=1||clipCars(a,b,cars,r)<=1)return false
 const count=Math.ceil(dist(a,b)/3.6)
 for(let i=1;i<=count;i++){
  const k=i/count
  const x=lerp(a.x,b.x,k),z=lerp(a.z,b.z,k)
  if(water(x,z)){
   const m=w.road.nearest({x,z,y:lerp(a.y,b.y,k)},true)
   if(m.d>10-r||abs(m.y-lerp(a.y,b.y,k))>1.23)return false
  }
 }
 return true
}
