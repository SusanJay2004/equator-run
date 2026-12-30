import * as T from 'three'
import type {P} from '../math'
import type {Bumper} from './bumper'
import {clamp} from '../math'
import {Stem,type Plant} from './stems'

/**
 * The stream owns the geometry. This index only retains face numbers and
 * reads the same interleaved vertex buffer as the rasteriser. Each resident
 * mesh is indexed lazily, on the first approach to its bounding box.
 */
export type SolidGeometry={
 a:Float32Array,index:Uint16Array|Uint32Array,tag:Uint8Array,
 x0:number,z0:number,x1:number,z1:number,road:boolean,custom:boolean,
}
type Geo=SolidGeometry&{
 pages?:Map<number,Page>
 pending?:{start:number;tiles:Map<number,Page>}
}
type Page={geo:Geo,list:number[];boxes?:Float32Array;wall?:boolean}
type PageSet={groups:Set<Page>,trees:Set<Stem>}
export interface Point extends P{y:number}
export type Contact={x:number,z:number,push:number}
const cell=6
const batch=8192
const id=(x:number,z:number)=>Math.floor(x/cell)+batch*Math.floor(z/cell)
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),tri=new T.Triangle(a,b,c)
const aa=new T.Vector3(),bb=new T.Vector3(),normal=new T.Vector3()
const ray=new T.Ray(),cross=new T.Vector3()
const direction=new T.Vector3()
function xyz(g:Geo,i:number){
 const x=g.a,k=g.index
 let j=k[i]*5
 a.set(x[j],x[j+1],x[j+2])
 j=k[i+1]*5;b.set(x[j],x[j+1],x[j+2])
 j=k[i+2]*5;c.set(x[j],x[j+1],x[j+2])
}
// A pavement page can contain every storey of a building. Add one
// enclosing box per run of faces, preserving contact order for the
// narrow phase. Keep both levels contiguous and release them together.
const run=16
function outside(box:Float32Array,i:number,x0:number,x1:number,z0:number,z1:number,y0:number,y1:number){
 return y1<box[i+4]||y0>box[i+5]||x1<box[i]||x0>box[i+1]||z1<box[i+2]||z0>box[i+3]
}
function indexPage(p:Page){
 const n=p.list.length
 if(p.boxes||n<28)return p.boxes
 const box=p.boxes=new Float32Array((n+Math.ceil(n/run))*6)
 for(let base=0,bound=n*6;base<n;base+=run,bound+=6){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
  const end=Math.min(n,base+run)
  for(let j=base,k=j*6;j<end;j++,k+=6){
   xyz(p.geo,p.list[j])
   x0=Math.min(x0,box[k]=Math.min(a.x,b.x,c.x));x1=Math.max(x1,box[k+1]=Math.max(a.x,b.x,c.x))
   z0=Math.min(z0,box[k+2]=Math.min(a.z,b.z,c.z));z1=Math.max(z1,box[k+3]=Math.max(a.z,b.z,c.z))
   y0=Math.min(y0,box[k+4]=Math.min(a.y,b.y,c.y));y1=Math.max(y1,box[k+5]=Math.max(a.y,b.y,c.y))
  }
  box[bound]=x0;box[bound+1]=x1;box[bound+2]=z0;box[bound+3]=z1;box[bound+4]=y0;box[bound+5]=y1
 }
 return box
}
function ignored(code:number){
 return code===13||code===14||code===23||code===33||code===39||code===41||code===136||code>=138&&code<=149||code===152
}
function step(g:Geo,i:number){
 // Custom shaders may pack IDs, palette indices or animation data in the
 // fourth byte. Only standard surface tags have non-solid material IDs.
 if(g.custom)return true
 const tag=g.tag[g.index[i]*4+3]
 if(g.road)return tag<20
 return !ignored(tag)
}
export class Pavement{
 private tiles=new Map<number,PageSet>()
 private sources=new Set<Geo>()
 private nearby:{geo:Geo;gap:number}[]=[]
 private anchor={x:Infinity,z:Infinity}
 private dirty=true
 private page(k:number){
  let page=this.tiles.get(k)
  if(!page)this.tiles.set(k,page={groups:new Set(),trees:new Set()})
  return page
 }
 private prune(k:number,s:PageSet){
  if(!s.groups.size&&!s.trees.size)this.tiles.delete(k)
 }
 private query=0
 vegetation(trees:Plant[]){
  const spots:Stem[]=[]
  const cells=(p:Stem,put:boolean)=>{
   for(let j=Math.floor(p.z0/cell);j<=Math.floor(p.z1/cell);j++){
    for(let k=Math.floor(p.x0/cell);k<=Math.floor(p.x1/cell);k++){
     const key=j*batch+k
     if(put)this.page(key).trees.add(p)
     else{
      const page=this.tiles.get(key)
      if(page){page.trees.delete(p);this.prune(key,page)}
     }
    }
   }
  }
  const add=(p:Stem)=>{spots.push(p);cells(p,true)}
  for(const p of trees)Stem.add(p,add)
  return ()=>{for(const p of spots)cells(p,false)}
 }
 register(g:T.BufferGeometry,road=false,custom=false){
  const v=g.getAttribute('position') as T.InterleavedBufferAttribute
  const tag=g.getAttribute('surface') as T.InterleavedBufferAttribute
  if(!g.index||!g.boundingBox||v.data?.stride!==5||tag.data?.stride!==4)throw Error('Unexpected static layout')
  const {min,max}=g.boundingBox
  const source:Geo={x0:min.x,z0:min.z,x1:max.x,z1:max.z,
   a:v.data.array as Float32Array,index:g.index.array as Uint16Array|Uint32Array,tag:tag.data.array as Uint8Array,road,custom}
  return this.packed(source)
 }
 packed(source:SolidGeometry){
  this.sources.add(source)
  this.dirty=true
  return ()=>{this.forget(source);this.sources.delete(source);this.dirty=true}
 }
 private forget(g:Geo){
  if(g.pages)for(const [k,p] of g.pages){
   const s=this.tiles.get(k)
   if(s){s.groups.delete(p);this.prune(k,s)}
  }
  g.pages=undefined;g.pending=undefined
 }
 private build(g:Geo,limit=Infinity){
  const chunk=g.pending??={start:0,tiles:new Map<number,Page>()}
  const groups=chunk.tiles
  const n=Math.min(g.index.length,chunk.start+limit)
  for(let i=chunk.start;i<n;i+=3){
   if(!step(g,i))continue
   xyz(g,i)
   const x0=Math.min(a.x,b.x,c.x),z0=Math.min(a.z,b.z,c.z)
   const x1=Math.max(a.x,b.x,c.x),z1=Math.max(a.z,b.z,c.z)
   if(!g.road&&Math.max(x1-x0,z1-z0,Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y))<.067)continue
   const wall=g.road&&Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y)>.192&&Math.abs(tri.getNormal(normal).y)<.52
   const top=Math.floor(z0/cell),bottom=Math.floor(z1/cell)
   const left=Math.floor(x0/cell),right=Math.floor(x1/cell)
   for(let z=top;z<=bottom;z++)for(let x=left;x<=right;x++){
    const k=x+batch*z
    let sub=groups.get(k)
    if(!sub){
     sub={geo:g,list:[]}
     groups.set(k,sub)
    }
    if(wall)sub.wall=true
    sub.list.push(i)
   }
  }
  chunk.start=n
  if(limit!==Infinity)return
  // Publish an entire mesh atomically at the original collision radius.
  g.pages=groups;g.pending=undefined
  for(const [k,group] of groups)this.page(k).groups.add(group)
 }
 update(p:P){
  const list=this.nearby
  if(this.dirty||(p.x-this.anchor.x)**2+(p.z-this.anchor.z)**2>=8**2){
   this.dirty=false
   list.length=0
   this.anchor.x=p.x;this.anchor.z=p.z
   for(const g of this.sources){
    const d=Math.max(g.x0-p.x,p.x-g.x1,g.z0-p.z,p.z-g.z1)
    if(!g.pages&&d<58)this.build(g)
    if(g.pages&&d>93||g.pending&&d>212)this.forget(g)
    if(!g.pages&&d<168&&g.index.length>7704&&g.pending?.start!==g.index.length)list.push({geo:g,gap:d})
   }
   list.sort((a,b)=>b.gap-a.gap)
  }
  // Prepare dense nearby areas a few thousand faces at a time while
  // approaching. A teleport still completes the whole index immediately.
  if(list.length){
   const g=list[list.length-1].geo
   this.build(g,3*5384)
   if(g.pending!.start>=g.index.length)list.pop()
  }
 }
 // Return the highest deck below the permitted step-up height. The
 // underside of an overpass is never eligible from the street below it.
 surface(x:number,z:number,y:number,step=.358,drop=4.08,roadsOnly=false){
  const tile=this.tiles.get(id(x,z))
  if(!tile)return -Infinity
  const upper=y+step,lo=y-drop
  let best=-Infinity
  for(const page of tile.groups){
   const {geo:g,list}=page
   if(roadsOnly&&!g.road)continue
   const boxes=indexPage(page)
   for(let base=0,bound=list.length*6;base<list.length;base+=run,bound+=6){
    if(boxes&&outside(boxes,bound,x,x,z,z,lo-.02,upper+.02))continue
    const end=Math.min(list.length,base+run)
    for(let j=base,k=base*6;j<end;j++,k+=6){
     if(boxes&&outside(boxes,k,x,x,z,z,lo-.02,upper+.02))continue
     const i=list[j]
     xyz(g,i)
     if(x<Math.min(a.x,b.x,c.x)||x>Math.max(a.x,b.x,c.x)||z<Math.min(a.z,b.z,c.z)||z>Math.max(a.z,b.z,c.z))continue
     const dx=b.x-a.x,dz=b.z-a.z,mx=c.x-a.x,mz=c.z-a.z
     const det=dx*mz-dz*mx
     if(Math.abs(det)<.00003)continue
     const u=((x-a.x)*mz-(z-a.z)*mx)/det
     const v=(dx*(z-a.z)-dz*(x-a.x))/det
     if(u<-.00001||v<-.00001||u+v>1.00001)continue
     const h=a.y+(b.y-a.y)*u+(c.y-a.y)*v
     if(h<=best||h>upper||h<lo)continue
     if(!g.road&&Math.abs(tri.getNormal(normal).y)<.648)continue
     best=h
    }
   }
  }
  return best
 }
 private result={x:0,z:0,push:0}
 // Against the vertical part of a capsule, clip the triangle to the
 // walker's height range before projecting onto the horizontal plane.
 bump(x:number,y:number,z:number,r:number,bottom=.331,height=1.579,tiny=true,hull?:Bumper){
  const rx=hull?.reachX??r,rz=hull?.reachZ??r,spread=hull?.spread??0
  const x0=Math.floor((x-rx-.446)/cell),x1=Math.floor((x+rx+.446)/cell)
  const z0=Math.floor((z-rz-.446)/cell),z1=Math.floor((z+rz+.446)/cell)
  const hit=hull??this.result,stamp=++this.query
  hit.x=hit.z=hit.push=0
  const lo=y+bottom,hi=y+height,minY=lo-spread,maxY=hi+spread
  const test=(ax:number,az:number,range:number)=>{
   const dx=x-ax,dz=z-az,d=dx*dx+dz*dz
   if(d<range*range&&d>1e-11){
    const len=Math.sqrt(d)
    if(range-len>hit.push){
     hit.x=dx/len;hit.z=dz/len;hit.push=range-len
    }
   }
  }
  for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
   const page=this.tiles.get(j*batch+k)
   if(!page)continue
   for(const p of page.trees){
    if(p.stamp===stamp||p.x1<x-rx||p.x0>x+rx||p.z1<z-rz||p.z0>z+rz)continue
    p.stamp=stamp
    p.contact(lo,hi,hull,r,test)
   }
   for(const group of page.groups){
    const {geo:g,list}=group
    if(g.road&&!group.wall)continue
    const boxes=indexPage(group)
    for(let base=0,bound=list.length*6;base<list.length;base+=run,bound+=6){
     if(boxes&&outside(boxes,bound,x-rx,x+rx,z-rz,z+rz,minY,maxY))continue
     const end=Math.min(list.length,base+run)
     for(let t=base,q=base*6;t<end;t++,q+=6){
      if(boxes&&outside(boxes,q,x-rx,x+rx,z-rz,z+rz,minY,maxY))continue
      const i=list[t]
      xyz(g,i)
      if(x+rx<Math.min(a.x,b.x,c.x)||x-rx>Math.max(a.x,b.x,c.x)||z+rz<Math.min(a.z,b.z,c.z)||z-rz>Math.max(a.z,b.z,c.z))continue
      if(minY>Math.max(a.y,b.y,c.y)||maxY<Math.min(a.y,b.y,c.y))continue
      const n=tri.getNormal(normal)
      if(Math.abs(n.y)>(g.road?.52:.764))continue
      if(hull){
       // Compare with the sloping chassis. Side faces of a street kerb
       // (F.curb) are tyre support, not a wall across the front bumper.
       if(!g.road&&!g.custom&&g.tag[g.index[i]*4+3]===50&&Math.max(a.y,b.y,c.y)<y+.418+spread)continue
       a.y-=hull.offset(a.x,a.z);b.y-=hull.offset(b.x,b.z);c.y-=hull.offset(c.x,c.z)
       if(lo>Math.max(a.y,b.y,c.y)||hi<Math.min(a.y,b.y,c.y))continue
      }
      if(!tiny&&Math.max(Math.abs(b.y-a.y),Math.abs(c.y-a.y),Math.abs(c.y-b.y))<.095&&Math.abs(n.y)>.177)continue
      // Horizontal edges nearest the player, plus intersections of
      // both caps with this face. This also handles slanted pillars.
      const low=cap1,high=cap2
      low.x=high.x=Infinity
      for(let h=0;h<3;h++){
       const u=h===0?a:h===1?b:c,v=h===0?b:h===1?c:a
       if(Math.max(u.y,v.y)<lo||Math.min(u.y,v.y)>hi)continue
       let start=0,end=1
       if(Math.abs(v.y-u.y)>1e-7){
        const a1=(lo-u.y)/(v.y-u.y),a2=(hi-u.y)/(v.y-u.y)
        if(a1>0&&a1<1){
         aa.lerpVectors(u,v,a1)
         if(low.x===Infinity)low.copy(aa)
         else if(hull)hull.edge(low,aa)
         else segment(low,aa,x,z,r,test)
        }
        if(a2>0&&a2<1){
         bb.lerpVectors(u,v,a2)
         if(high.x===Infinity)high.copy(bb)
         else if(hull)hull.edge(high,bb)
         else segment(high,bb,x,z,r,test)
        }
        start=Math.max(0,Math.min(a1,a2));end=Math.min(1,Math.max(a1,a2))
       }
       if(hull)hull.edge(u,v,start,end)
       else segment(u,v,x,z,r,test,start,end)
      }
     }
    }
   }
  }
  return hit
 }
 // Segment visibility for the boom camera, pick-ups and NPC sight lines.
 trace(from:Point,to:Point,margin=.02){
  direction.set(to.x-from.x,to.y-from.y,to.z-from.z)
  const len=direction.length()
  if(len<.000001)return len
  ray.origin.set(from.x,from.y,from.z);ray.direction.copy(direction).multiplyScalar(1/len)
  let best=len
  const minX=Math.min(from.x,to.x),maxX=Math.max(from.x,to.x)
  const minY=Math.min(from.y,to.y),maxY=Math.max(from.y,to.y)
  const minZ=Math.min(from.z,to.z),maxZ=Math.max(from.z,to.z)
  const stamp=++this.query
  const x0=Math.floor(minX/cell),x1=Math.floor(maxX/cell)
  const z0=Math.floor(minZ/cell),z1=Math.floor(maxZ/cell)
  for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
   const page=this.tiles.get(j*batch+k)
   if(!page)continue
   for(const group of page.groups){
    const {geo:g,list}=group,bounds=indexPage(group)
    for(let base=0,bound=list.length*6;base<list.length;base+=run,bound+=6){
     if(bounds&&outside(bounds,bound,minX,maxX,minZ,maxZ,minY,maxY))continue
     const end=Math.min(list.length,base+run)
     for(let u=base,t=base*6;u<end;u++,t+=6){
      if(bounds&&outside(bounds,t,minX,maxX,minZ,maxZ,minY,maxY))continue
      xyz(g,list[u])
      if(Math.min(from.y,to.y)>Math.max(a.y,b.y,c.y)||Math.max(from.y,to.y)<Math.min(a.y,b.y,c.y))continue
      if(ray.intersectTriangle(a,b,c,false,cross)){
       const d=cross.distanceTo(ray.origin)
       if(d>margin&&d<best)best=d
      }
     }
    }
   }
   for(const p of page.trees){
    if(p.stamp===stamp)continue
    p.stamp=stamp
    best=p.trace(from,ray.direction,margin,best)
   }
  }
  return best
 }
}
const cap1=new T.Vector3(),cap2=new T.Vector3()
function segment(u:Point,v:Point,x:number,z:number,r:number,test:(x:number,z:number,r:number)=>void,s=0,t=1){
 const dx=v.x-u.x,dz=v.z-u.z
 const k=clamp(((x-u.x)*dx+(z-u.z)*dz)/(dx*dx+dz*dz||1),s,t)
 test(u.x+dx*k,u.z+dz*k,r)
}
