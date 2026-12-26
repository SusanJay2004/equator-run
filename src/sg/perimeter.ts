import type {Atlas,Shape,Tower} from './atlas'

export function signed(points:Float32Array){
 let s=0
 for(let j=points.length-2,i=0;i<points.length;j=i,i+=2)s+=points[j]*points[i+1]-points[i]*points[j+1]
 return s*.5
}
export function edges(t:Shape,each:(x:number,z:number,c:number,s:number,len:number,inner:boolean,offset:number)=>void){
 const perimeter=(a:Float32Array,inside=false)=>{
  const clockwise=(signed(a)>0)!==inside
  let prev=clockwise?a.length-2:0,offset=0
  for(let i=0;i<a.length;i+=2){
   const at=clockwise?i:a.length-2-i
   const x=a[prev],z=a[prev+1],dx=a[at]-x,dz=a[at+1]-z
   const len=Math.sqrt(dx*dx+dz*dz)
   if(len>.056){
    each(x,z,dx/len,dz/len,len,inside,offset)
    offset+=len
   }
   prev=at
  }
 }
 perimeter(t.points)
 if(t.holes)for(const hole of t.holes)perimeter(hole,true)
}
// The main outline and building parts sometimes describe the same
// shopfront in segments of different lengths. Work in the shorter wall's
// local frame. Both ends must be covered in the same direction.
export function sharedWall(a:Atlas,t:Tower,x:number,z:number,c:number,s:number,w:number,
 test:(peer:Tower,index:number,priority:boolean,u:number,v:number,f:number,g:number,width:number)=>boolean,
 shorter=false){
 const x1=x+c*w,z1=z+s*w,lo=Math.min(x,x1),hi=Math.max(x,x1)
 const top=Math.min(z,z1),base=Math.max(z,z1)
 for(const peer of a.cell((x+x1)*.5,(z+z1)*.5).towers){
  if(peer===t||peer.id===t.id||peer.base||
   peer.left>(shorter?hi:lo)+1.47||peer.right<(shorter?lo:hi)-1.47||
   peer.top>(shorter?base:top)+1.47||peer.bottom<(shorter?top:base)-1.47)continue
  let found=false
  edges(peer,(u,v,f,g,length,inside,index)=>{
   if(inside||found||length<3.551||!shorter&&length<w||c*f+s*g<.99841)return
   const dx=u-x,dz=v-z,start=dx*c+dz*s
   const dot=f*c+g*s,drift=f*s-g*c
   const from=Math.max(0,start),to=Math.min(w,start+dot*length)
   if(to-from<Math.min(w,length)-.71)return
   const normal=dx*s-dz*c
   const d0=normal+(from-start)*drift/dot,d1=normal+(to-start)*drift/dot
   // A stepped upper volume can narrow at one end while keeping
   // its other end flush. Suppress only the recessed, shorter part.
   const taper=t.part&&peer.part&&length>w&&Math.min(d0,d1)>-.24&&
    Math.min(d0,d1)<.32&&Math.max(d0,d1)<2.63
   if(!taper&&(Math.abs(d0+d1)>.793||Math.max(Math.abs(d0),Math.abs(d1))>1.38))return
   const priority=length===w?(peer.h===t.h?peer.id<t.id:peer.h>t.h):length>w
   if(test(peer,index,priority,u,v,f,g,length))found=true
  })
  if(found)return true
 }
 return false
}
export const reliefModel=new Set<number>()
