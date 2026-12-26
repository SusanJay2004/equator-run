import {riady} from './townPlan'
import {projectedIR2} from './skyloopPlan'
import {setbackRoof,arcadeLevel,shaft,podium} from './robinsonPlan'
import {roofElevation} from './skylineData'
import {alignEaves} from './gelamTiles'
import {readProfiles} from './profiles'
import {CoverField} from './coverField'
import {clamp,P} from '../math'

// All horizontal coordinates in the simulation, mesher and atlas are metres.
// Positive X is east, positive Z is south. Never round-trip a car through GPS.
export const xOrigin=103.852,zOrigin=1.286,mLon=111292,mLat=110575
export const gps=(p:P)=>({longitude:xOrigin+p.x/mLon,latitude:zOrigin-p.z/mLat})
export const xy=(longitude:number,latitude:number)=>({x:(longitude-xOrigin)*mLon,z:(zOrigin-latitude)*mLat})
export {limits} from './extent'
export const cellSide=192
export const cellId=(x:number,z:number)=>Math.floor(z/cellSide)*1024+Math.floor(x/cellSide)
export const cellCentre=(id:number)=>{const z=Math.floor((id+512)/1024);return {x:(id-z*1024+.5)*cellSide,z:(z+.5)*cellSide}}
export type Bounds={left:number,right:number,top:number,bottom:number}
export type Shape=Bounds & {points:Float32Array,holes:Float32Array[]|null}
export type Area=Shape&{kind:number}
export type Tower=Area&P&{id:number,h:number,base:number,seed:number,form:number,part:boolean,arcade?:number,ceilingIndex?:number,terrace?:number}
export type Street=Bounds&{points:Float32Array,kind:number,width:number,flags:number,name:string,index:number}
export type Feature=P&{kind:number}
export function bounds(points:Float32Array):Bounds{
 let l=Infinity,t=l,b=-l,r=-l
 for(let i=0;i<points.length;i+=2){
  const x=points[i],z=points[i+1]
  if(x<l)l=x;if(x>r)r=x;if(z<t)t=z;if(z>b)b=z
 }
 return {left:l,right:r,top:t,bottom:b}
}
export function containsXY(p:Bounds,x:number,z:number,r=0){
 return x>=p.left-r&&x<=p.right+r&&z>=p.top-r&&z<=p.bottom+r
}
export function inRing(x:number,z:number,pts:Float32Array){
 let inside=false
 for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
  const a=pts[i+1],b=pts[j+1]
  if((a>z)!==(b>z)&&x<pts[i]+(pts[j]-pts[i])*(z-a)/(b-a))inside=!inside
 }
 return inside
}
export function inShape(x:number,z:number,p:Shape){
 return containsXY(p,x,z)&&inRing(x,z,p.points)&&(!p.holes||!p.holes.some(q=>inRing(x,z,q)))
}
export function distanceToBox2(p:Bounds,x:number,z:number){
 const a=Math.max(p.left-x,x-p.right,0),b=Math.max(p.top-z,z-p.bottom,0)
 return a*a+b*b
}
// Static clearances include diagonal party walls, concave corners and
// internal courtyards. A centre-in-polygon test misses the flared foot of
// a pier and a bounding box alone rejects entire open spaces.
export function touchesShape(x:number,z:number,r:number,p:Shape){
 const rr=r*r
 if(distanceToBox2(p,x,z)>rr)return false
 if(inShape(x,z,p))return true
 const near=(v:Float32Array)=>{
  for(let i=0,j=v.length-2;i<v.length;j=i,i+=2){
   const dx=v[i]-v[j],dz=v[i+1]-v[j+1],a=x-v[j],b=z-v[j+1]
   const t=Math.max(0,Math.min(1,(dx*a+dz*b)/(dx*dx+dz*dz||1)))
   if((a-t*dx)**2+(b-t*dz)**2<=rr)return true
  }
  return false
 }
 return near(p.points)||!!p.holes?.some(near)
}
export function nearBuilding(a:Atlas,x:number,z:number,r:number){
 let hit=false
 cellRange(x-r,z-r,x+r,z+r,id=>{
  if(!hit&&a.cells.get(id)?.towers.some(t=>touchesShape(x,z,r,t)))hit=true
 })
 return hit
}
export function cellRange(left:number,top:number,right:number,bottom:number,f:(id:number)=>void){
 const r=Math.floor(right/cellSide),b=Math.floor(bottom/cellSide),l=Math.floor(left/cellSide)
 for(let z=Math.floor(top/cellSide);z<=b;z++)for(let x=l;x<=r;x++)f(x+1024*z)
}
export class Parcel{
 towers:Tower[]=[]
 streets:Street[]=[]
 areas:Area[]=[]
 furniture:Feature[]=[]
}
export class Elevation{
 v:Uint16Array
 w:number;h:number;step:number;x:number;z:number
 constructor(buffer:ArrayBuffer){
  const d=new DataView(buffer)
  if(d.getUint32(0)!==0x53474831)throw Error('Invalid terrain header')
  this.w=d.getUint16(4,true);this.h=d.getUint16(6,true)
  this.step=d.getUint16(8,true);this.x=d.getInt16(10,true);this.z=d.getInt16(12,true)
  this.v=new Uint16Array(buffer,14)
  if(this.w*this.h!==this.v.length||!this.step)throw Error('Invalid relief field')
 }
 y(x:number,z:number){
  const a=(x-this.x)/this.step,b=(z-this.z)/this.step
  if(a<0||b<0||a>=this.w-1||b>=this.h-1)return 0
  const i=Math.floor(a),j=Math.floor(b),s=a-i,t=b-j,k=j*this.w+i,v=this.v,l=k+this.w
  return ((v[k]*(1-s)+v[k+1]*s)*(1-t)+(v[l]*(1-s)+v[l+1]*s)*t)*.03125
 }
}

class Read{
 data:Uint8Array
 offset=4
 x=0;z=0
 constructor(b:ArrayBuffer){
  this.data=new Uint8Array(b)
  if(new DataView(b).getUint32(0)!==0x53473430)throw Error('Invalid Singapore vector header')
 }
 u(){
  const d=this.data
  let v=0,j=0
  for(;j<35;j+=7){
   const b=d[this.offset++]
   if(b===undefined)break
   v|=(b&127)<<j
   if(b<128)return v>>>0
  }
  throw Error('Corrupt map record at '+this.offset)
 }
 s(){const i=this.u();return (i>>>1)^-(i&1)}
 points(){
  const size=this.u()*2
  if(size<4||size>this.data.length-this.offset)throw Error('Invalid road or surface')
  const a=new Float32Array(size)
  for(let i=0;i<size;i+=2){a[i]=(this.x+=this.s())*.2;a[i+1]=(this.z+=this.s())*.2}
  return a
 }
 shape():Shape{
  const n=this.u()
  if(!n)throw Error('Missing outline')
  const points=this.points(),holes=n===1?null:[] as Float32Array[]
  if(holes)for(let i=1;i<n;i++)holes.push(this.points())
  return {...bounds(points),points,holes}
 }
}
export function entropy(x:number){
 let q=Math.imul(x^(x>>>16),0x7feb352d)
 q=Math.imul(q^(q>>>15),0x846ca68b)
 return (q^(q>>>16))>>>0
}
export function unitHash(n:number){return entropy(n)/4294967296}

// Where OSM has no height/levels, use a district-specific envelope. Do not
// interpret a low historic shop as a podium for a procedural supertall.
export function massing(id:number,x:number,z:number,area:number,k:number,h:number){
 h=roofElevation(id,h)
 const r=unitHash(id)
 if(area<116&&k===0&&!h)h=3.75
 const old=(x> -1420&&x< -400&&z> -250&&z<1290)||(x>310&&x<1390&&z> -2230&&z< -1340)||(x>3900&&x<7200&&z> -3800&&z< -1500)
 const cbd=x> -995&&x<493&&z> -150&&z<1320
 const centre=x> -3360&&x<1490&&z> -2650&&z<1200
 const home=k===1||k===2||k===0&&area<330
 const form=area<560&&old?1:k===7?7:k===4?4:k===5?5:k===6?6:home&&area<378&&h<13?1:k===2||k===0&&!centre&&area>430?2:3
 if(!h){
  const stories=area<62?1:form===1?2+Math.floor(r*1.63):form===4?2+r*1.85:form===5?3+r*3.1:form===6?3+r*3.84:
   k===7?4:area>900&&cbd?10+r*21:k===2&&area>350?7+r*11:area>640&&centre?5+10*r:area>700?3+r*6:2+r*2.3
  h=Math.max(3.3,Math.round(stories)*(form===4?5.1:form===3?3.84:3.31))
 }
 return {h,form}
}
export class Atlas{
 vegetation?:CoverField
 profiles=new Map<number,Float32Array>()
 cells=new Map<number,Parcel>()
 areas:Area[]=[]
 towers:Tower[]=[]
 streets:Street[]=[]
 cuts:{x:number,z:number,tx:number,tz:number,w:number}[]=[]
 posts:Feature[]=[]
 names:string[]=[]
 private static empty=new Parcel()
 private populate(p:Bounds,f:(c:Parcel)=>void,margin=0){
  cellRange(p.left-margin,p.top-margin,p.right+margin,p.bottom+margin,id=>f(this.make(id)))
 }
 private make(id:number){
  let c=this.cells.get(id)
  if(!c){c=new Parcel();this.cells.set(id,c)}
  return c
 }
 constructor(vector:ArrayBuffer,public height:Elevation){
  const reader=new Read(vector),text=new TextDecoder()
  for(let n=reader.u();n>0;n--){
   const len=reader.u(),offset=reader.offset
   this.names.push(text.decode(reader.data.subarray(offset,offset+len)))
   reader.offset+=len
  }
  for(let n=reader.u();n>0;n--){
   const p={kind:reader.u(),...reader.shape()}
   this.areas.push(p)
   this.populate(p,c=>c.areas.push(p))
  }
  let uid=0
  for(let n=reader.u();n>0;n--){
   const id=uid+=reader.u(),role=reader.u(),kind=role&7,ht=reader.u()*.1,base=reader.u()*.1
   const s=reader.shape(),x=(s.left+s.right)*.5,z=(s.top+s.bottom)*.5
   if(role&16)continue
   // At promenade height the Rain Oculus opens towards Event Plaza.
   // The single OSM roof polygon also covers the lower shopping level.
   // Use an open recess here for both the facade and physical collisions.
   if(id===2298319&&s.holes?.length===1){
    const a=Array.from(s.points)
    for(let j=0;j+5<a.length;j+=2){
     if(Math.abs(a[j]-758.6)>.15||Math.abs(a[j+1]-194.6)>.15||Math.abs(a[j+4]-708)>.15)continue
     a.splice(j,4,767,188.1,781.4,195.6,744.3,263.3,728.5,259.6)
     s.points=Float32Array.from(a);s.holes=null
     break
    }
   }
   const {form,h}=massing(id,x,z,(s.right-s.left)*(s.bottom-s.top),kind,ht)
   const p={id,kind,x,z,points:s.points,holes:s.holes,left:s.left,right:s.right,top:s.top,bottom:s.bottom,form,h,base,part:!!(role&8),seed:entropy(id)}
   this.towers.push(p)
   this.populate(p,c=>c.towers.push(p),2)
  }
  const total=reader.u()
  for(let i=0;i<total;i++){
   const k=reader.u(),w=reader.u()*.1,f=reader.u(),name=this.names[reader.u()],a=reader.points(),b=bounds(a)
   // The trunk fallback used for a five-lane, one-way OSM street
   // gives 18.35 m. Apply the LTA major-road guide (3.2 m per lane)
   // to the unmeasured central section, preserving its path and turns.
   const width=name==='Robinson Road'&&(f&15)===13&&Math.abs(w-18.35)<.06?16:w
   const p={index:i,kind:k,width,flags:f,name,points:a,left:b.left,top:b.top,right:b.right,bottom:b.bottom}
   this.streets.push(p)
   this.populate(p,c=>c.streets.push(p),w*.5+4.8)
  }
  for(let n=reader.u();n>0;n--){
   const p={kind:reader.u(),x:(reader.x+=reader.s())*.2,z:(reader.z+=reader.s())*.2}
   this.posts.push(p)
   this.make(cellId(p.x,p.z)).furniture.push(p)
  }
  if(reader.offset!==reader.data.length)throw Error('Vector data mismatch')
  // Append authored 2070 volumes after the complete vector stream. Archive
  // references (including passage offsets) must retain their original index.
  for(const part of [...projectedIR2(),setbackRoof()]){
   const b=bounds(part.points)
   const t:Tower={...part,...b,x:(b.left+b.right)*.5,z:(b.top+b.bottom)*.5,kind:3,form:3,seed:entropy(part.id),part:true,holes:null}
   this.towers.push(t)
   this.populate(t,c=>c.towers.push(t),2)
  }
  // The split-level UTown sports centre has layer -1 in the source.
  // Preserve its upper levels and the unobstructed pedestrian colonnade.
  const centre:Tower={...riady,kind:3,form:3,seed:entropy(riady.id),part:true}
  this.towers.push(centre)
  this.populate(centre,c=>c.towers.push(centre),2)
  this.prepareMask()
 }
 /** Apply precomputed arcade polygons before streaming buildings. Keep the
  * parcel bounds, original datum and id shared between halves so seams
  * never separate on a slope or disappear across chunk boundaries. */
 passages(raw:ArrayBuffer){
  type Row=[number,number,number,number,number[][][]]
  const records:Row[]=JSON.parse(new TextDecoder().decode(raw))
  const unpack=(l:number[])=>Float32Array.from(l,n=>n*.1)
  for(const [j,id,base,height,parts] of records){
   const t=this.towers[j]
   if(!t||t.id!==id||height<=base)throw Error('Mismatched Singapore passages at building '+id)
   const sill=arcadeLevel(id,base*.1)
   for(const piece of parts){
    const b:Tower={...t,part:false,points:unpack(piece[0]),holes:piece.length>1?piece.slice(1).map(unpack):null,h:sill,arcade:1,ceilingIndex:j}
    this.towers.push(b)
    this.populate(b,c=>c.towers.push(b),2)
   }
   t.arcade=parts.length?2:3
   t.base=id===shaft?podium-.028:sill
   t.h=roofElevation(id,height*.1)
  }
  for(const t of this.towers)if(t.x>=683&&t.x<=941)alignEaves(t)
  return this
 }
 cell(x:number,z:number){return this.cells.get(cellId(x,z))||Atlas.empty}
 // Mark only squares touched by a coastline, so open water and land
 // lookups never need to test the 4,000+ edges of the main island.
 private wetCells=new Map<number,boolean|Area[]>()
 private prepareMask(){
  const crossed=new Set<number>()
  for(const area of this.areas){
   if(area.kind>1)break
   for(const edge of [area.points,...area.holes||[]]){
    for(let j=edge.length-2,i=0;i<edge.length;j=i,i+=2){
     const x=edge[i],z=edge[i+1],u=edge[j],v=edge[j+1]
     cellRange(Math.min(x,u),Math.min(z,v),Math.max(x,u),Math.max(z,v),id=>crossed.add(id))
    }
   }
  }
  for(const [id,cell] of this.cells){
   const shapes=cell.areas.filter(s=>s.kind<=1)
   if(crossed.has(id)){this.wetCells.set(id,shapes);continue}
   const {x,z}=cellCentre(id)
   this.wetCells.set(id,this.testWater(x,z,shapes))
  }
 }
 private testWater(x:number,z:number,list:Area[]){
  let sea=true
  for(const p of list)if(inShape(x,z,p)){
   if(p.kind===0)sea=false
   else return true
  }
  return sea
 }
 water(x:number,z:number){
  const w=this.wetCells.get(cellId(x,z))
  return typeof w==='object'?this.testWater(x,z,w):w??true
 }
 distanceToStreet(x:number,z:number,r=24,filter=(s:Street)=>s.kind<=5&&!(s.flags&32)){
  let road:Street|undefined,at=-1,t=0,best=r*r,xx=x,zz=z,yaw=0
  const scan=(id:number)=>{
   const c=this.cells.get(id)
   if(!c)return
   for(const s of c.streets){
    if(!filter(s)||distanceToBox2(s,x,z)>best)continue
    const a=s.points
    for(let i=2;i<a.length;i+=2){
     const u=a[i-2],v=a[i-1],dx=a[i]-u,dz=a[i+1]-v
     const q=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)),px=u+dx*q,pz=v+dz*q
     const d=(x-px)**2+(z-pz)**2
     if(d<best){best=d;road=s;at=i-2;t=q;xx=px;zz=pz;yaw=Math.atan2(dx,-dz)}
    }
   }
  }
  if(r<=4.5)scan(cellId(x,z))
  else cellRange(x-r,z-r,x+r,z+r,scan)
  return {road,index:at,t,x:xx,z:zz,d:Math.sqrt(best),yaw}
 }
}
export async function decompress(input:Uint8Array<ArrayBuffer>){
 const stream=new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip'))
 return new Response(stream).arrayBuffer()
}
export async function parseIsland(vectors:Uint8Array<ArrayBuffer>,elevations:Uint8Array<ArrayBuffer>,cuts?:Uint8Array<ArrayBuffer>,canopy?:Uint8Array<ArrayBuffer>,levels?:Uint8Array<ArrayBuffer>){
 const [raw,dem,r,veg,raise]=await Promise.all([decompress(vectors),decompress(elevations),cuts?decompress(cuts):undefined,canopy?decompress(canopy):undefined,levels?decompress(levels):undefined])
 const a=new Atlas(raw,new Elevation(dem))
 if(raise)a.profiles=readProfiles(raise,a.streets.length)
 if(veg)a.vegetation=new CoverField(veg)
 return r?a.passages(r):a
}
