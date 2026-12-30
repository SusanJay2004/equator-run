import type {BatchData} from '../../src/geometry'
import type {Envelope} from '../../src/sg/vehicleSize'
import {frontHinge} from '../../src/sg/trafficSeats'
import {sideDoors} from '../../src/sg/vista'

// Values 1..32 in UV3.y belong to passengers. The next four identify
// rigid moving panels. Clip the finished paint, trim and window together so
// the seam and both sides match exactly even on a curved door.
export function accessPanels(src:BatchData,d:Envelope):BatchData{
 const bus=d.model===8,planes:{side:number,tag:number,limits:number[][]}[]=[]
 if(bus){
  for(const [from,to] of sideDoors){
   const mid=(from+to)*.5
   for(const dir of [-1,1])planes.push({side:-1,tag:dir<0?35:36,limits:[
    [-1,0,0,-1.131],[0,1,0,-.227],[0,-1,0,2.34],
    [0,0,1,-(dir<0?from:mid)],[0,0,-1,dir<0?mid:to]
   ]})
  }
 }else{
  const {x,z,back,bottom,top}=frontHinge(d)
  const slope=(d.roof0+.052-z)/(top-d.belt)
  for(const side of [1,-1])planes.push({side,tag:side===1?33:34,limits:[
   [side,0,0,-x*.74],[0,1,0,-bottom],[0,-1,0,top],
   [0,0,1,-z],[0,0,-1,back],[0,-slope,1,slope*d.belt-z]
  ]})
 }
 const {coords,dirs,tags,indices:tris}=src
 const points=Array.from(coords),norm=Array.from(dirs),tints=Array.from(tags)
 const seats=src.seats?Array.from(src.seats):new Array(coords.length/5).fill(0)
 const indices:number[]=[],duplicates=new Map<number,number>()
 const copy=(a:number,b=a,t=0,tag=0)=>{
  const index=seats.length
  const between=(data:number[],n:number)=>{
   for(let j=0;j<n;j++)data.push(data[n*a+j]*(1-t)+data[n*b+j]*t)
  }
  between(points,5);between(norm,3);between(tints,4);seats.push(tag)
  return index
 }
 const emit=(p:number[],tag=0)=>{
  if(p.length<3)return
  if(tag)for(let j=0;j<p.length;j++){
   const v=p[j],key=v*64+tag
   if(!duplicates.has(key))duplicates.set(key,copy(v,v,0,tag))
   p[j]=duplicates.get(key)!
  }
  for(let j=1;j+1<p.length;j++)indices.push(p[0],p[j],p[j+1])
 }
 for(let j=0;j<tris.length;j+=3){
  const a=tris[j],b=tris[j+1],c=tris[j+2]
  const kind=tints[a*4+3]
  if(seats[a]||seats[b]||seats[c]||kind===17||kind===18||kind===24){indices.push(a,b,c);continue}
  const hi=Math.max(points[a*5],points[b*5],points[c*5]),lo=Math.min(points[a*5],points[b*5],points[c*5])
  if(hi<.55&&lo>-.55){indices.push(a,b,c);continue}
  let pending=[[a,b,c]]
  for(const {side,tag,limits} of planes){
   if(side>0?hi<.55:lo>-.55)continue
   const rest:number[][]=[]
   for(let poly of pending){
    const dot=(i:number,n:number[])=>n[0]*points[i*5]+n[1]*points[i*5+1]+n[2]*points[i*5+2]+n[3]
    // Reject whole triangles before splitting at a partial boundary.
    if(limits.some(n=>poly.every(i=>dot(i,n)<-1e-7))){rest.push(poly);continue}
    for(const limit of limits){
     if(!poly.length)break
     const outside:number[]=[],inside:number[]=[]
     for(let k=0;k<poly.length;k++){
      const i=poly[k],l=poly[(k+1)%poly.length],u=dot(i,limit),v=dot(l,limit)
      if(u>=-1e-7)inside.push(i)
      if(u<=1e-7)outside.push(i)
      if((u>1e-7&&v< -1e-7)||(v>1e-7&&u< -1e-7)){
       const m=copy(i,l,u/(u-v))
       outside.push(m);inside.push(m)
      }
     }
     if(outside.length>=3&&outside.some(i=>dot(i,limit)< -1e-7))rest.push(outside)
     poly=inside
    }
    emit(poly,tag)
   }
   pending=rest
  }
  for(const poly of pending)emit(poly)
 }
 return {coords:Float32Array.from(points),dirs:Int8Array.from(norm,Math.round),
  tags:Uint8Array.from(tints,Math.round),indices:Uint32Array.from(indices),seats:Uint8Array.from(seats)}
}
