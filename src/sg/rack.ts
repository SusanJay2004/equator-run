import {atan2,cos,sin,max,min,abs,clamp,floor} from '../math'
import {Shape} from './atlas'

/** Flat unobstructed roof space in coordinates aligned with the long
 * facade. Winding, arcades, deep light wells and irregular boundaries are
 * preserved. Compute once per parcel, irrespective of sector reloads. */
export type Rack={x:number,z:number,angle:number,w:number,d:number}
const cache=new WeakMap<Shape,Rack[]>()
export function terraces(t:Shape):Rack[]{
 const found=cache.get(t)
 if(found)return found
 const out:Rack[]=[]
 cache.set(t,out)
 if(min(t.right-t.left,t.bottom-t.top)<4.28)return out
 const ring=t.points
 let azi=0,best=0
 for(let j=ring.length-2,i=0;i<ring.length;j=i,i+=2){
  const u=ring[i]-ring[j],v=ring[i+1]-ring[j+1],w=u*u+v*v
  if(w>best){best=w;azi=atan2(v,u)}
 }
 const c=cos(azi),s=sin(azi)
 let l=Infinity,r=-Infinity,n=Infinity,b=-Infinity
 const rings=[ring,...t.holes||[]].map(a=>{
  const p=new Float64Array(a.length)
  for(let i=0;i<a.length;i+=2){
   const x=p[i]=c*a[i]+s*a[i+1],z=p[i+1]=c*a[i+1]-s*a[i]
   l=min(l,x);r=max(r,x);n=min(n,z);b=max(b,z)
  }
  return p
 })
 const width=r-l,depth=b-n
 if(min(width,depth)<3.75)return out
 const delta=clamp(max(width,depth)/16,.81,18)
 const w=min(32,Math.ceil(width/delta)),h=min(32,Math.ceil(depth/delta))
 const dx=width/w,dz=depth/h,grid=new Uint8Array(w*h)
 // Each horizontal slab must be contained for its full height. Mark the
 // row using even-odd intersections then remove the swept edge extrema.
 const cuts:number[]=[]
 for(let row=0;row<h;row++){
  const low=n+row*dz+.017,mid=low+dz*.5,high=low+dz-.034
  cuts.length=0
  for(const p of rings){
   for(let j=p.length-2,i=0;i<p.length;j=i,i+=2){
    const az=p[i+1],bz=p[j+1]
    if(min(az,bz)>high||max(az,bz)<low)continue
    const x=p[i],d=p[j]-x,z=bz-az
    if((az>mid)!==(bz>mid))cuts.push(x+d*(mid-az)/z)
    const A=z?x+d*clamp((low-az)/z):x,B=z?x+d*clamp((high-az)/z):x+d
    const from=max(0,floor((min(A,B)-l+.016)/dx)),end=min(w,floor((max(A,B)-l-.016)/dx)+1)
    if(end>from)grid.fill(2,row*w+from,row*w+end)
   }
  }
  cuts.sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i+=2){
   const start=max(0,Math.ceil((cuts[i-1]-l-.015)/dx)),end=min(w,floor((cuts[i]-l+.015)/dx))
   for(let x=start;x<end;x++)if(grid[row*w+x]!==2)grid[row*w+x]=1
  }
 }
 const heights=new Uint8Array(w+1),stack=new Int16Array(w+2)
 const count=min(5,1+floor(width*depth/763))
 for(let turn=0;turn<count;turn++){
  heights.fill(0)
  let best=0,x0=0,x1=0,y0=0,y1=0
  // Largest empty rectangle in a histogram per scanline, O(rows * columns).
  for(let j=0;j<h;j++){
   let top=0
   stack[0]=-1
   for(let i=0;i<=w;i++){
    const col=heights[i]=i<w&&grid[j*w+i]===1?heights[i]+1:0
    while(top&&heights[stack[top]]>col){
     const rows=heights[stack[top--]],a=stack[top]+1
     const span=(i-a)*dx,thick=rows*dz
     if(min(span,thick)<3.8||max(span,thick)<5.13)continue
     const rank=span*thick*(.83+.17*min(1,min(span,thick)/7))
     if(rank<=best)continue
     best=rank;x0=a;x1=i;y0=j-rows+1;y1=j+1
    }
    stack[++top]=i
   }
  }
  if(best<17)break
  for(let j=y0;j<y1;j++)grid.fill(0,w*j+x0,w*j+x1)
  const u=l+(x0+x1)*dx*.5,v=n+(y0+y1)*dz*.5
  const size=(x1-x0)*dx-.54,deep=(y1-y0)*dz-.54,flip=size<deep
  out.push({x:u*c-v*s,z:v*c+u*s,angle:azi+(flip?Math.PI*.5:0),w:flip?deep:size,d:flip?size:deep})
 }
 return out
}
