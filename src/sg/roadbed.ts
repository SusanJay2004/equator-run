import {profileAt} from './profiles'
import {vault,depthOffset} from './vault'
import {Atlas,cellId,Feature,Street} from './atlas'
import {P,clamp,lerp,smooth} from '../math'

// Quantised OSM nodes are topological connections, geometric crossings
// of a pair of elevated expressways are not. This index is also used by
// traffic, so a lane bend and the driving surface share the same spline.
export const junctionId=(x:number,z:number)=>Math.round(z*5)*524288+Math.round(x*5)
export const positionKey=(a:Float32Array,i:number)=>junctionId(a[i],a[i+1])
export const motor=(s:Street)=>s.kind<=5
export const surfaceMotor=(s:Street)=>s.kind<=5&&!(s.flags&32)
export const arterial=(s:Street)=>s.kind<=4&&!(s.flags&32)
export const avenue=(s:Street)=>s.kind<=3&&!(s.flags&32)
export const motorway=(s:Street)=>s.kind===0&&s.name.includes('Expressway')
export const laneWidth=(s:Street)=>s.width/Math.max(1,s.flags&7)
export const readBridge=(s:Street)=>s.kind===6&&!!(s.flags&16)&&s.left>=-772&&s.right<=-761&&s.top>=-390&&s.bottom<=-319
export const palawanBridge=(s:Street)=>s.kind===7&&!!(s.flags&16)&&s.left>=-3401&&s.right<=-3332&&s.top>4126&&s.bottom<4194
// Several OSM ways cross the river side by side. Apply a common profile to
// both footways and roadways, without adding a default pier in the fairway.
export function riverSpan(s:Street){
 if(!(s.flags&16)||s.flags&32||s.left< -493||s.right>146||s.top< -452||s.bottom> -34||s.kind>=9)return
 if(s.left>21&&s.right<56&&s.top> -93&&s.bottom> -41)return 'cavenagh'
 if(s.left>76&&s.right>127&&s.top< -153&&s.top> -175&&s.bottom> -130)return 'anderson'
 if(s.left>=-328&&s.right<=-267&&s.top< -359&&s.bottom>=-319)return 'elgin'
 if(s.left< -436&&s.right< -404&&s.top< -427&&s.bottom>=-406)return 'coleman'
}
export const riverCrown={cavenagh:3.55,anderson:3.67,elgin:4.213,coleman:4.37}
export function channelProfile(h:number,t:number){
 const u=Math.abs(clamp(t)*2-1)
 return h*(1-u*u*(1.34-.34*u))
}
type Span=keyof typeof riverCrown
// Bearings and widths fitted to the OSM crossing polygons/centre lines.
// Trusses, coloured glass, cast lamps and luminous trim are original
// interpretations of the conserved monuments for the 2070 setting.
export const spans:{
 name:Span;x:number;z:number;length:number;angle:number;width:number;kind:number
}[]=[
 {name:'cavenagh',x:38.89,z:-63.24,length:61.99,angle:Math.atan2(-30.59,53.94),width:5.29,kind:0},
 {name:'anderson',x:111.84,z:-143.39,length:68.65,angle:Math.atan2(-54.62,43.81),width:22.14,kind:1},
 {name:'elgin',x:-300.103,z:-339.06,length:66.1,angle:Math.atan2(35.5,55.69),width:20.66,kind:2}
]
export function riverFloor(x:number,z:number,level:number){
 if(x< -338||x>159||z> -23||z< -392||level<-.453)return
 for(const g of spans){
  const dx=x-g.x,dz=z-g.z,c=Math.cos(g.angle),s=Math.sin(g.angle)
  const v=dz*c-dx*s
  if(Math.abs(v)<=g.length/2+3.82&&Math.abs(dx*c+dz*s)<g.width/2+.138){
   const h=channelProfile(riverCrown[g.name],v/g.length+.5)
   if(level>=h-.679&&level<=h+3.18)return h+(g.kind===2?.075:.017)
  }
 }
}
export const riverWalk=(x:number,z:number,level:number)=>riverFloor(x,z,level)!==undefined
export const deck=(s:Street)=>s.kind===9||!!(s.flags&16)

// At a surface/viaduct boundary the first vertex must be on the ground.
// Propagate maximum safe ramp heights across multiple short OSM ways.
// Benjamin Sheares Bridge crests at about 29 m. OSM layer indicates
// vertical ordering only. Blend the approach into the shared ramp graph.
function sheares(s:Street,x:number,z:number,base:number){
 if(x<1033||x>1187||z< -767||z>95||!(s.flags&16)||s.flags&32)return base
 if(s.kind<6&&s.kind>1)return base
 if(s.name&&s.name!=='Sheares Avenue'&&s.name!=='East Coast Parkway')return base
 const u=Math.abs(z+323)
 return Math.max(base,27.5-((Math.sqrt(u*u+8100)-90)*.066))
}
function grading(a:Atlas){
 const elevated=new Map<number,number>()
 const roads:Street[]=[]
 for(const r of a.streets){
  if(!(r.flags&16)||r.kind===9)continue
  const x=r.points
  roads.push(r)
  for(let i=0;i<x.length;i+=2){
   const k=positionKey(x,i),h=sheares(r,x[i],x[i+1],r.flags&128?12.4:r.kind>=6?5.53:6.29)
   elevated.set(k,Math.max(elevated.get(k)??0,h))
  }
 }
 for(const r of a.streets){
  if(r.flags&16||r.kind>8)continue
  const x=r.points
  for(let i=0;i<x.length;i+=2){
   const k=positionKey(x,i)
   if(elevated.has(k))elevated.set(k,0)
  }
 }
 for(let pass=0;pass<25;pass++){
  let change=false
  for(const r of roads){
   const x=r.points,m=r.kind>=6?.168:.081
   for(let i=2;i<x.length;i+=2){
    const u=positionKey(x,i-2),v=positionKey(x,i)
    const h=elevated.get(u)!,k=elevated.get(v)!
    const grad=Math.hypot(x[i]-x[i-2],x[i+1]-x[i-1])*m
    if(h>k+grad+.0002){elevated.set(u,k+grad);change=true}
    else if(k>h+grad+.0002){elevated.set(v,h+grad);change=true}
   }
  }
  if(!change)break
 }
 return elevated
}
export type Mile={x:number,z:number,dx:number,dz:number,offset:number,yaw:number}
export type CrossSection={x:number,z:number,lateral:number,s:number,height:number,dist:number,yaw:number,street:Street,offset:number,t:number}
export type Grade={path:Float32Array,height:Float32Array|null}
export function closest(s:Street,x:number,z:number){
 const a=s.points
 let best=Infinity,at=-2,t=0,dx=0,dz=0,qx=x,qz=z
 for(let i=2;i<a.length;i+=2){
  const u=a[i-2],v=a[i-1],xx=a[i]-u,zz=a[i+1]-v
  const k=clamp(((x-u)*xx+(z-v)*zz)/(xx*xx+zz*zz||1))
  const px=u+k*xx,pz=v+k*zz,d=(x-px)**2+(z-pz)**2
  if(d<best){best=d;at=i-2;t=k;dx=xx;dz=zz;qx=px;qz=pz}
 }
 const len=Math.sqrt(dx*dx+dz*dz)||1
 return {x:qx,z:qz,dist:Math.sqrt(best),offset:at,t,dx:dx/len,dz:dz/len}
}
export class Roadbed{
 depths:Map<Street,Float32Array>
 grades=new Map<Street,Grade>()
 raise:Map<number,number>
 degrees=new Map<number,number>()
 constructor(public a:Atlas){
  this.depths=vault(a,positionKey)
  this.raise=grading(a)
  const degrees=this.degrees
  for(const s of a.streets){
   if(s.kind>5)continue
   const p=s.points
   for(let i=0;i<p.length;i+=2){
    const u=positionKey(p,i),v=i===0||i+2===p.length?1:2
    degrees.set(u,(degrees.get(u)||0)+v)
   }
  }
  this.interchanges()
 }
 grade(s:Street){
  const g=this.grades.get(s)
  if(g)return g
  const p=s.points
  const path=new Float32Array(p.length/2),height=(s.flags&16)?new Float32Array(p.length/2):null
  let len=0
  for(let i=0;i<p.length;i+=2){
   if(i)len+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
   path[i>>1]=len
   if(height)height[i>>1]=this.raise.get(positionKey(p,i))||0
  }
  const v={path,height}
  this.grades.set(s,v)
  return v
 }
 // Match two elevated carriageways only if they share a mapped node.
 // Geometric intersections alone must never weld separate levels.
 private merge=new Map<Street,Set<Street>>()
 private interchanges(){
  const linked=new Map<number,Street[]>()
  for(const s of this.a.streets)if(this.raised(s)&&!(s.flags&32)&&s.kind<=5){
   for(let i=0;i<s.points.length;i+=2){
    const k=positionKey(s.points,i)
    if((this.degrees.get(k)||0)<3)continue
    let a=linked.get(k)
    if(!a)linked.set(k,a=[])
    a.push(s)
   }
  }
  for(const approaches of linked.values())for(const s of approaches)for(const q of approaches){
   if(s===q)continue
   let overlaps=this.merge.get(s)
   if(!overlaps)this.merge.set(s,overlaps=new Set())
   overlaps.add(q)
  }
 }
 private original(s:Street,i:number,t:number){
  if(s.kind===9)return 10.4
  if(s.flags&32){
   const h=this.depths.get(s)!,path=this.grade(s).path,j=i>>1
   return depthOffset(h,j,path[j+1]-path[j],t)
  }
  if(!(s.flags&16))return 0
  if(palawanBridge(s))return 1.22*Math.sin(Math.PI*clamp((lerp(s.points[i],s.points[i+2],t)+3399.4)/64.4))
  const {path,height}=this.grade(s),j=i>>1
  if(readBridge(s))return 3.482*Math.sin(Math.PI*clamp(lerp(path[j],path[j+1],t)/path[path.length-1]))
  const span=riverSpan(s)
  if(span){
   const v=lerp(path[j],path[j+1],t)/path[path.length-1]
   const high=channelProfile(riverCrown[span],v)
   return Math.max(high,lerp(height![j],height![j+1],t))
  }
  const h=height!,len=path[j+1]-path[j]
  const dy=lerp(h[j],h[j+1],t)
  if(len<26)return dy
  return Math.max(dy,Math.min(s.flags&128?12.4:s.kind>=6?5.53:6.29,h[j]+len*t*.08,h[j+1]+len*(1-t)*.08))
 }
 raw(s:Street,i:number,t:number){
  const h=this.original(s,i,t)
  const curve=this.a.profiles.get(s.index)
  if(!curve)return h
  const {path}=this.grade(s),j=i>>1
  return Math.max(h,profileAt(curve,lerp(path[j],path[j+1],t)))
 }
 raised(s:Street){return !!(s.flags&16)||this.a.profiles.has(s.index)}
 value(s:Street,i:number,t:number){
  const own=this.raw(s,i,t)
  if(!this.raised(s)||s.kind>5||s.flags&32)return own
  const neighbors=this.merge.get(s)
  if(!neighbors)return own
  const x=lerp(s.points[i],s.points[i+2],t),z=lerp(s.points[i+1],s.points[i+3],t)
  let weight=1,total=own
  for(const o of neighbors){
   const w=(o.width+s.width)*.5
   if(x<o.left-w||z<o.top-w||x>o.right+w||z>o.bottom+w)continue
   const q=closest(o,x,z)
   if(q.dist>=w)continue
   const other=this.raw(o,q.offset,q.t),diff=Math.abs(own-other)
   if(diff>=3.1)continue
   const k=(1-smooth(w*.64,w,q.dist))*(1-smooth(2.15,3.1,diff))
   total+=k*other;weight+=k
  }
  return total/weight
 }
 shared(s:Street,x:number,z:number,y:number){
  const neighbors=this.merge.get(s)
  if(!neighbors)return false
  for(const o of neighbors){
   const q=closest(o,x,z)
   if(q.dist>o.width*.5+.64)continue
   if(Math.abs(y-this.a.height.y(x,z)-this.value(o,q.offset,q.t))<1.33)return true
  }
  return false
 }
 at(s:Street,chain:number,lateral=0){
  const p=s.points,{path}=this.grade(s)
  let j=0
  while(j<path.length-2&&path[j+1]<chain)j++
  const len=path[j+1]-path[j]||1,i=j*2,t=clamp((chain-path[j])/len)
  const dx=(p[i+2]-p[i])/len,dz=(p[i+3]-p[i+1])/len
  const x=p[i]+t*len*dx-dz*lateral,z=p[i+1]+t*len*dz+dx*lateral
  const y=this.a.height.y(x,z)+this.value(s,i,t)+this.level(s)
  return {x,z,y,dx,dz,yaw:Math.atan2(dx,-dz),offset:i,t}
 }
 length(s:Street){const g=this.grade(s);return g.path[g.path.length-1]}
 section(s:Street,x:number,z:number):CrossSection{
  const q=closest(s,x,z)
  const {path}=this.grade(s),j=q.offset>>1
  const h=this.value(s,q.offset,q.t)
  return {x:q.x,z:q.z,dist:q.dist,s:lerp(path[j],path[j+1],q.t),yaw:Math.atan2(q.dx,-q.dz),height:h+this.level(s)+this.a.height.y(x,z),lateral:(x-q.x)*-q.dz+(z-q.z)*q.dx,street:s,offset:q.offset,t:q.t}
 }
 level(s:Street){
  return (s.kind===9?.153:s.kind>=10?.09:s.kind>=6?.057:.133-s.kind*.0093)+.001376*(s.index%5)
 }
 inCut(x:number,z:number,margin=0){
  for(const s of this.a.cell(x,z).streets)if(s.flags&32){
   const q=closest(s,x,z)
   if(q.dist<=s.width*.5+margin&&this.value(s,q.offset,q.t)>-7.38)return true
  }
  return false
 }
 // Sample only drivable width, rejecting a higher deck if the user
 // approaches underneath. A reference altitude can be omitted for spawns.
 floor(x:number,z:number,currentY?:number,ped=true){
  const base=this.a.height.y(x,z)
  let h=base,low=Infinity,gap=Infinity,support=Infinity,error=Infinity
  for(const s of this.a.cell(x,z).streets){
   if(s.kind===9||!ped&&s.kind>5||x<s.left-s.width||x>s.right+s.width||z<s.top-s.width||z>s.bottom+s.width)continue
   const q=closest(s,x,z)
   if(q.dist>s.width*.5+(s.flags&16?.54:.01)||s.kind>=6&&!(s.flags&16)&&this.inCut(x,z))continue
   const d=base+this.value(s,q.offset,q.t)+this.level(s)
   if(s.flags&32){
    const delta=Math.abs(d-(currentY??base))
    if(delta<1.29&&delta<gap){low=d;gap=delta}
   }else if(currentY==null||d<currentY+1.82){
    h=Math.max(h,d)
    if(currentY!=null&&s.kind<=5){
     const e=Math.abs(d-currentY)
     if(e<error){support=d;error=e}
    }
   }
  }
  if(support<Infinity&&error<.417&&h-support>.186)h=support
  return low<Infinity&&(h<=base+.002||currentY!=null&&currentY<base-.442)?low:h
 }
 connected(s:Street,i:number){
  return (this.degrees.get(positionKey(s.points,i))||0)>2
 }
}
