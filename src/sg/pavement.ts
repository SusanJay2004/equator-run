import * as T from 'three'
import type {P} from '../math'
import {clamp} from '../math'

/**
 * The stream owns the geometry. This index only retains face numbers and
 * reads the same interleaved vertex buffer as the rasteriser. Each resident
 * mesh is indexed lazily, on the first approach to its bounding box.
 */
type Geo={
 a:Float32Array,index:Uint16Array|Uint32Array,tag:Uint8Array,
 x0:number,z0:number,x1:number,z1:number,road:boolean,custom:boolean,
 pages?:Map<number,Page>
 pending?:{start:number;tiles:Map<number,Page>}
}
type Page={geo:Geo,list:number[];boxes?:Float32Array}
type PageSet={groups:Set<Page>,trees:Set<Trunk>}
interface Trunk extends P{y:number;size:number}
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
// Most foot probes hit the same six metre block several times in a row.
// Remember exact float32 triangle extents only on dense blocks actually
// queried. The narrow phase uses the original vertices and normal tests.
function indexPage(p:Page){
 const n=p.list.length
 if(p.boxes||n<28)return p.boxes
 const box=p.boxes=new Float32Array(n*6)
 for(let j=0,k=0;j<n;j++,k+=6){
  xyz(p.geo,p.list[j])
  box[k]=Math.min(a.x,b.x,c.x);box[k+1]=Math.max(a.x,b.x,c.x)
  box[k+2]=Math.min(a.z,b.z,c.z);box[k+3]=Math.max(a.z,b.z,c.z)
  box[k+4]=Math.min(a.y,b.y,c.y);box[k+5]=Math.max(a.y,b.y,c.y)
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
 vegetation(trees:{x:number,y:number,z:number,height:number,kind:number}[]){
  const spots:Trunk[]=[]
  for(const p of trees){
   const v={x:p.x,y:p.y,z:p.z,size:(p.kind===2?.132:.182)*p.height}
   spots.push(v)
   this.page(id(p.x,p.z)).trees.add(v)
  }
  return ()=>{
   for(const p of spots){
    const k=id(p.x,p.z),s=this.tiles.get(k)
    if(s){s.trees.delete(p);this.prune(k,s)}
   }
  }
 }
 register(g:T.BufferGeometry,road=false,custom=false){
  const v=g.getAttribute('position') as T.InterleavedBufferAttribute
  const tag=g.getAttribute('surface') as T.InterleavedBufferAttribute
  if(!g.index||!g.boundingBox||v.data?.stride!==5||tag.data?.stride!==4)throw Error('Unexpected static layout')
  const {min,max}=g.boundingBox
  const source:Geo={x0:min.x,z0:min.z,x1:max.x,z1:max.z,
   a:v.data.array as Float32Array,index:g.index.array as Uint16Array|Uint32Array,tag:tag.data.array as Uint8Array,road,custom}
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
   const top=Math.floor(z0/cell),bottom=Math.floor(z1/cell)
   const left=Math.floor(x0/cell),right=Math.floor(x1/cell)
   for(let z=top;z<=bottom;z++)for(let x=left;x<=right;x++){
    const k=x+batch*z
    let sub=groups.get(k)
    if(!sub){
     sub={geo:g,list:[]}
     groups.set(k,sub)
    }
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
   for(let j=0,k=0;j<list.length;j++,k+=6){
    if(boxes&&(x<boxes[k]||x>boxes[k+1]||z<boxes[k+2]||z>boxes[k+3]||upper+.02<boxes[k+4]||lo-.02>boxes[k+5]))continue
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
  return best
 }
 private result={x:0,z:0,push:0}
 // Against the vertical part of a capsule, clip the triangle to the
 // walker's height range before projecting onto the horizontal plane.
 bump(x:number,y:number,z:number,r:number,bottom=.331,height=1.579,tiny=true){
  const x0=Math.floor((x-r-.376)/cell),x1=Math.floor((x+r+.376)/cell)
  const z0=Math.floor((z-r-.376)/cell),z1=Math.floor((z+r+.376)/cell)
  const hit=this.result
  hit.x=hit.z=hit.push=0
  const lo=y+bottom,hi=y+height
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
   for(const p of page.trees)if(p.y<hi&&p.y+4.52>lo)test(p.x,p.z,r+p.size)
   for(const group of page.groups){
    const {geo:g,list}=group
    if(g.road)continue
    const boxes=indexPage(group)
    for(let t=0,q=0;t<list.length;t++,q+=6){
     if(boxes&&(hi<boxes[q+4]||lo>boxes[q+5]||x+r<boxes[q]||x-r>boxes[q+1]||z+r<boxes[q+2]||z-r>boxes[q+3]))continue
     const i=list[t]
     xyz(g,i)
     if(x+r<Math.min(a.x,b.x,c.x)||x-r>Math.max(a.x,b.x,c.x)||z+r<Math.min(a.z,b.z,c.z)||z-r>Math.max(a.z,b.z,c.z))continue
     if(lo>Math.max(a.y,b.y,c.y)||hi<Math.min(a.y,b.y,c.y))continue
     const n=tri.getNormal(normal)
     if(Math.abs(n.y)>.764)continue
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
        else segment(low,aa,x,z,r,test)
       }
       if(a2>0&&a2<1){
        bb.lerpVectors(u,v,a2)
        if(high.x===Infinity)high.copy(bb)
        else segment(high,bb,x,z,r,test)
       }
       start=Math.max(0,Math.min(a1,a2));end=Math.min(1,Math.max(a1,a2))
      }
      segment(u,v,x,z,r,test,start,end)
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
  const x0=Math.floor(Math.min(from.x,to.x)/cell),x1=Math.floor(Math.max(from.x,to.x)/cell)
  const z0=Math.floor(Math.min(from.z,to.z)/cell),z1=Math.floor(Math.max(from.z,to.z)/cell)
  for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
   const page=this.tiles.get(j*batch+k)
   if(!page)continue
   for(const group of page.groups){
    const {geo:g,list}=group,bounds=indexPage(group)
    for(let u=0,t=0;u<list.length;u++,t+=6){
     if(bounds&&(Math.min(from.y,to.y)>bounds[t+5]||Math.max(from.y,to.y)<bounds[t+4]||
      Math.max(from.x,to.x)<bounds[t]||Math.min(from.x,to.x)>bounds[t+1]||
      Math.max(from.z,to.z)<bounds[t+2]||Math.min(from.z,to.z)>bounds[t+3]))continue
     xyz(g,list[u])
     if(Math.min(from.y,to.y)>Math.max(a.y,b.y,c.y)||Math.max(from.y,to.y)<Math.min(a.y,b.y,c.y))continue
     if(ray.intersectTriangle(a,b,c,false,cross)){
      const d=cross.distanceTo(ray.origin)
      if(d>margin&&d<best)best=d
     }
    }
   }
   for(const p of page.trees){
    const dist2=ray.distanceSqToSegment(aa.set(p.x,p.y,p.z),bb.set(p.x,p.y+4.8,p.z),cross)
    if(dist2<p.size*p.size){
     const d=cross.distanceTo(ray.origin)-Math.sqrt(p.size*p.size-dist2)
     if(d>margin&&d<best)best=d
    }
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
