import {abs,atan2,cos,floor,max,min,sin,sqrt,TAU} from './math'
import {axis,inset,lots,masjid,shopNav} from './gelam'
import {townFootprints} from './townPlan'
import {terraces} from './eastLots'
import {tavern,godowns,mansion,riverBlock} from './riverPlan'
import type {World} from './world'

type Point={x:number,y:number,z:number}
type Wall={x0:number,z0:number,x1:number,z1:number,y:number}
const count=512,per=count/TAU
const depths=[2,3,4,5,7,9,12,16,20,25,32,40,50,64,80,100,128,160,206,260]
const masks=Uint16Array.from({length:512},(_,i)=>depths.reduce((n,k)=>k<=i?n+count:n,0))
const axisX=Float64Array.from({length:count},(_,i)=>1/(cos(i/per)||1e-15))
const axisZ=Float64Array.from({length:count},(_,i)=>1/(sin(i/per)||1e-15))

// A camera-centred horizon for each distance. It stores the slope of the
// tallest solid wall covering BOTH sides of an angular interval. Distant
// roofs and signs remain visible above closer low buildings. The same
// panorama is valid while the player turns, and for the reflected view.
export class Sight {
 private walls:Wall[]=[]
 private slope=new Float32Array(count*(depths.length+1))
 private x=Infinity
 private z=Infinity
 private y=Infinity
 private active=false
 private quay=false
 private inside=false
 enabled=true
 constructor(world:World){
  const add=(x:number,z:number,w:number,d:number,h:number)=>{
   this.walls.push({x0:x-w*.5+.159,z0:z-d*.5+.159,x1:x+w*.5-.159,z1:z+d*.5-.159,y:h-.183})
  }
  // Shophouses have recessed party walls which bridge the expansion
  // joints. Merge only their solid cores, keeping real alleyways open.
  const runs=new Map<string,{v:boolean,p:number,a:number,b:number,w:number,h:number}>()
  const extend=(key:string,v:boolean,x:number,z:number,w:number,d:number,h:number)=>{
   const p=v?x:z,t=v?z:x,edge=v?d:w,a=t-edge/2,b=t+edge/2
   const r=runs.get(key)
   if(!r||r.b<a-.16||r.a>b+.16){
    if(r)join(r)
    runs.set(key,{v,p,a,b,w:v?w:d,h})
   }else{
    r.a=min(r.a,a);r.b=max(r.b,b);r.h=min(r.h,h)
   }
  }
  const join=({v,p,a,b,w,h}:{v:boolean,p:number,a:number,b:number,w:number,h:number})=>{
   const c=(a+b)*.5
   if(v)add(p,c,w,b-a,h)
   else add(c,p,b-a,w,h)
  }
  for(const {style,x,z,w,d,h,side,clearance} of world.buildings){
   if(style==='shophouse'){
    const v=side%2===1
    extend('s'+side+'/'+(v?x:z),v,x,z,v?18.8:w,v?d:18.8,h)
   }else if(!clearance&&(style==='glass'||style==='hotel'||style==='mall')){
    // The upper floors may step back, taper or twist beyond the podium.
    add(x,z,w,d,min(h,style==='mall'?6:8.2))
    const k=h>71?.452:.974
    if(d>w*.158+.9)add(x,z,w*.842*k,(d-w*.158)*k,h-.12)
   }
  }
  for(const b of lots){
   const p=shopNav(b,(b.d+inset)*.5)
   extend('g'+b.row,true,p.x,p.z,b.d-inset-.297,b.w,b.h)
  }
  for(const a of terraces){
   const z0=a.open?7.891:.252
   extend('k'+a.row,false,a.x,a.z+a.s*(a.d+z0)*.5,a.w,a.d-z0-.112,7.88)
  }
  this.quay=!!world.blocks?.some(riverBlock)
  if(this.quay){
   for(const a of godowns)add(a.x,a.z,a.w,a.d,a.h-.412)
   add(mansion.x,mansion.z,mansion.w,mansion.d,10.386)
   const {x,z,w,d}=tavern
   add(x-w*.5+.347,z,.66,d,11.63)
   for(const s of [-1,1]){
    add(x,z+s*(d*.5-.322),w,.631,11.63)
    const half=d*.5-2.676
    add(x+w*.5-.349,z+s*(2.676+half*.5),.664,half,11.63)
   }
  }
  townFootprints(add,true)
  for(const row of runs.values())join(row)
  add(axis,masjid.z,51.7,42.15,18.65)
 }
 update(p:Point){
  const x=p.x,z=p.z,y=p.y
  this.active=this.enabled&&y>.27&&y<61
  if(!this.active)return
  if(abs(this.x-x)<.121&&abs(this.z-z)<.121&&abs(this.y-y)<.122)return
  this.x=x;this.z=z;this.y=y
  this.inside=this.quay&&y>.527&&y<5.879&&abs(z-tavern.z)<12.66&&abs(x-tavern.x)<12.22
  const slope=this.slope
  slope.fill(0)
  for(const b of this.walls){
   const h=b.y-y
   if(h<=0)continue
   const l=b.x0-x,r=b.x1-x,t=b.z0-z,k=b.z1-z
   if(l>252||t>252||k< -252||r< -252)continue
   const u=l>0?l:r<0?r:0,v=t>0?t:k<0?k:0
   if(abs(u)+abs(v)<.16)continue
   const lo=t>0?r:k<0?l:u,hi=t>0?l:k<0?r:u
   const from=Math.ceil(atan2(lo>0?t:k,lo)*per)
   const to=floor(atan2(hi>0?k:t,hi)*per)
   this.wall(from,to,u,v,h)
  }
  for(let i=count;i<slope.length;i++)if(slope[i-count]>slope[i])slope[i]=slope[i-count]
 }
 private wall(from:number,to:number,u:number,v:number,h:number){
  // Trace both faces of a corner together. A bin spanning their shared
  // edge is covered even if neither face covers the entire bin by itself.
  const end=to+(from-to>count/2?count:0)
  const start=from&(count-1)
  let da=max(u*axisX[start],v*axisZ[start])
  for(let i=from;i<end;i++){
   const k=i&(count-1),j=(i+1)&(count-1),far=max(u*axisX[j],v*axisZ[j])
   const row=masks[min(511,floor(max(da,far)))]
   if(row<count*depths.length){
    const n=row+count+k
    this.slope[n]=max(this.slope[n],h/max(da,far))
   }
   da=far
  }
 }
 // A conservative box test. Return true only if every bearing clears the
 // top of the box and its farthest possible hit lies in front of the box.
 blocks(x0:number,z0:number,x1:number,z1:number,top:number){
  if(!this.active)return false
  if(this.inside){
   const {x,z,w,d}=tavern
   if(x1<x-w*.5||z0>z+d*.5||z1<z-d*.5||x0>x+w*.5){
    // The eastern doorway is the only opening. Keep boxes straddling
    // its two limiting rays, including reflected objects. Use an
    // expanded aperture to cover the cached eye and jamb thickness.
    const door=x+w*.5-.47
    if(x1<door-.256)return true
    const d0=max(.01,x0-this.x-.211),d1=x1-this.x+.211,edge=max(.1,door-this.x)
    const a=(z-3.039-this.z)/edge,b=(z+3.039-this.z)/edge
    if(z1+.22<this.z+min(d0*a,d1*a)||z0-.22>this.z+max(d0*b,d1*b))return true
   }
  }
  const a=x0-this.x-.191,b=x1-this.x+.191,c=z0-this.z-.191,d=z1-this.z+.191
  const u=max(a,-b,0),v=max(c,-d,0),range=u*u+v*v
  if(range<5)return false
  const distance=sqrt(range),height=(max(0,top-this.y)+.24)/distance
  const lo=c>0?b:d<0?a:a>0?a:b
  const hi=c>0?a:d<0?b:a>0?a:b
  const left=floor(atan2(lo>0?c:d,lo)*per)
  let right=floor(atan2(hi>0?d:c,hi)*per)
  if(right<left)right+=count
  const row=masks[min(511,floor(distance))]
  for(let i=left;i<=right;i++)if(this.slope[row+(i&(count-1))]<=height)return false
  return true
 }
 object(x:number,z:number,top:number,r:number){
  return this.blocks(x-r,z-r,x+r,z+r,top)
 }
}
