import {quaySites} from '../../src/sg/southernPlan'
import {cape,fieldPoint} from '../../src/sg/cape'
import type {Area,Shape,Tower} from '../../src/sg/atlas'
import {crc32,deflateSync} from 'node:zlib'

// Shared with Horizon.ush. Keep an ocean gutter around all four edges
// so the texture never repeats at the limits of the original survey.
export const planeSize=1152
export const projectTile=(x:number,z:number)=>[Math.floor(x/planeSize)*planeSize,Math.floor(z/planeSize)*planeSize]
export const surveyPlane=(x:number,z:number)=>({x:(x+32768)/8,z:(z+21504)/8})
const vegetation=[36,0,222,162,32,26,65,21,54,9,88]
const tone=[120,101,83,108,191,113,103,114,117,124,104]

export class FieldMask{
 readonly data:Buffer
 constructor(readonly width=8192,readonly height=4096,readonly metres=8,readonly west=-32768,readonly north=-21504){
  this.data=Buffer.alloc(width*height*4)
 }
 pixel(col:number,row:number){
  const v=(row*this.width+col)*4
  return this.data.subarray(v,v+4)
 }
 // Scan through texel centres, with holes and islands handled by the
 // same even-odd fill. Store scanline crossings instead of all pixels.
 private fill(area:Shape,plot:(k:number)=>void,dx=0,dz=0){
  const {metres:r,width:w,height:h}=this
  const x0=this.west-dx,z0=this.north-dz
  const first=Math.max(0,Math.ceil((area.top-z0)/r-.5))
  const last=Math.min(h,Math.ceil((area.bottom-z0)/r-.5))
  if(last<=first)return
  const rows:number[][]=Array.from({length:last-first},()=>[])
  for(const ring of [area.points,...(area.holes||[])]){
   for(let j=0,i=ring.length-2;j<ring.length;i=j,j+=2){
    const za=ring[i+1],zb=ring[j+1]
    if(za===zb)continue
    const low=Math.max(first,Math.ceil((Math.min(za,zb)-z0)/r-.5))
    const high=Math.min(last,Math.ceil((Math.max(za,zb)-z0)/r-.5))
    const slope=(ring[j]-ring[i])/(zb-za)
    for(let t=low;t<high;t++){
     const x=ring[i]+(z0+(t+.5)*r-za)*slope
     rows[t-first].push(Math.ceil((x-x0)/r-.5))
    }
   }
  }
  for(let t=first;t<last;t++){
   const row=rows[t-first]
   row.sort((a,b)=>a-b)
   for(let j=1;j<row.length;j+=2){
    const end=Math.min(w,row[j])
    for(let x=Math.max(0,row[j-1]);x<end;x++)plot((t*w+x)*4)
   }
  }
 }
 area(a:Area){
  const m=this.data,k=a.kind
  this.fill(a,n=>{
   if(k===0)m[n+3]=255
   if(k===1)m[n+3]=0
   m[n]=vegetation[k]??42
   m[n+1]=tone[k]??118
  })
 }
 // Preserve the original land/water classification. The district is
 // layered before the individual trees, street lights and roof shadows.
 districts(){
  const r=this.metres,buf=this.data
  const parcel=(p:{x:number,z:number},yaw:number,w:number,d:number,green:number,tone:number,rim=0)=>{
   const c=Math.cos(yaw),s=Math.sin(yaw)
   const spanX=.5*(w*Math.abs(c)+d*Math.abs(s)),spanZ=.5*(d*Math.abs(c)+w*Math.abs(s))
   const i0=Math.max(0,Math.floor((p.x-spanX-this.west)/r)),i1=Math.min(this.width,Math.ceil((p.x+spanX-this.west)/r))
   const j0=Math.max(0,Math.floor((p.z-spanZ-this.north)/r)),j1=Math.min(this.height,Math.ceil((p.z+spanZ-this.north)/r))
   for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
    const k=4*(j*this.width+i)
    if(!buf[k+3])continue
    const u=this.west+(i+.5)*r-p.x,v=this.north+(j+.5)*r-p.z
    const edge=Math.min(w*.5-Math.abs(c*u+s*v),d*.5-Math.abs(c*v-s*u))
    if(edge<0)continue
    const hedge=edge<rim
    buf[k]=hedge?156:green
    buf[k+1]=hedge?104:tone
   }
  }
  for(const p of quaySites){
   const {yaw,w,d,use}=p
   if(use==='park'||use==='meadow'||use==='verge')parcel(p,yaw,w,d,198,106)
   else if(use==='shore')parcel(p,yaw,w,d,136,116)
   else if(use!=='crane')parcel(p,yaw,w,d,18,use==='canopy'?154:173,Math.min(9,d*.163))
  }
  parcel(cape,cape.yaw,58,1054,23,105)
  parcel(cape,cape.yaw,37,1054,14,69)
  parcel(fieldPoint(96,0),cape.yaw,138,456,27,138)
  for(const z of [-64,69,143])parcel(fieldPoint(130,z),cape.yaw,57,49,49,172)
 }
 roof(b:Tower){
  const m=this.data
  const shade=Math.min(42,3+b.h*.317)
  this.fill(b,n=>{m[n+1]=Math.min(m[n+1],64);m[n]>>=1},-shade*.71,shade*.68)
  const v=151+Math.abs(b.seed%69)
  this.fill(b,n=>{m[n]=10;m[n+1]=v})
 }
 private stems?:Uint8Array
 // Hard standing on a survey can have continuous tree cover in the
 // finished world. Look for trunks wrapping around a cell, not a lone
 // crown or an avenue cutting through the middle of a paved square.
 understorey(){
  const {width:w,height:h,data:m,stems}=this
  if(!stems)return
  const radius=Math.max(2,Math.round(24/this.metres))
  const step=1/Math.max(1,radius-1)
  for(let z=radius;z<h-radius;z++)for(let x=radius;x<w-radius;x++){
   const cell=z*w+x,p=4*cell
   if(!m[p+3]||m[p]>203||m[p+1]>143||m[p+1]<71||m[p+2]>29)continue
   let count=0,mask=0
   for(let v=-radius;v<=radius;v++)for(let u=-radius;u<=radius;u++){
    if(!stems[cell+v*w+u])continue
    count++
    if(u*v)mask|=1<<((u>0?1:0)+(v>0?2:0))
   }
   if(count<6||!(mask===7||mask===11||mask===13||mask>=14))continue
   const cover=Math.min(1,(count-5)*step*.53)
   m[p]=Math.max(m[p],Math.round(103+111*cover))
   m[p+1]=Math.min(m[p+1],Math.round(121-27*cover))
  }
  this.stems=undefined
 }
 tree(x:number,z:number,height:number){
  const {data:m,width:w,height:h,metres:r}=this
  const cx=(x-this.west)/r-.5,cy=(z-this.north)/r-.5
  if(height>=4.1&&cx>=-.5&&cx<w-.5&&cy>=-.5&&cy<h-.5){
   this.stems??=new Uint8Array(w*h)
   this.stems[Math.round(cy)*w+Math.round(cx)]=1
  }
  const size=Math.max(.89,.46+height*.479/r)
  for(let j=Math.max(0,Math.ceil(cy-size));j<=Math.min(h-1,cy+size);j++){
   for(let i=Math.max(0,Math.ceil(cx-size));i<=Math.min(w-1,cx+size);i++){
    const f=1-((i-cx)**2+(j-cy)**2)/(size*size)
    if(f<=0)continue
    const p=4*(j*w+i)
    m[p]=Math.max(m[p],Math.min(251,48+f*219))
    m[p+1]=Math.min(m[p+1],115-43*f)
   }
  }
 }
 road(x:number,z:number,u:number,v:number,width:number,kind:number){
  const {data:m,width:w,height:h,metres:r}=this
  const d=u-x,e=v-z,span=Math.hypot(d,e)
  if(span<.04)return
  const a=(x-this.west)/r-.5,b=(z-this.north)/r-.5
  const reach=Math.max(.785,.536+.498*width/r)
  const value=kind<2?255:kind<=3?218:kind<=5?163:97
  const count=Math.ceil(span/(.682*r))
  for(let k=0;k<=count;k++){
   const cx=a+d*k/count/r,cy=b+e*k/count/r
   for(let j=Math.max(0,Math.ceil(cy-reach));j<=Math.min(h-1,cy+reach);j++){
    for(let i=Math.max(0,Math.ceil(cx-reach));i<=Math.min(w-1,cx+reach);i++){
     const f=Math.min(1,1.52*(1-((cx-i)**2+(cy-j)**2)/(reach*reach)))
     if(f>0){
      const p=(j*w+i)*4
      m[p+2]=Math.max(m[p+2],value*f)
     }
    }
   }
  }
 }
 // Raw data, including a land mask in alpha. A colour canvas would
 // premultiply RGB by alpha and erase the seaward side of a bridge.
 png(){
  const tag=(name:string,body:Buffer)=>{
   const b=Buffer.alloc(body.length+12)
   b.writeUInt32BE(body.length);b.write(name,4,4,'ascii')
   body.copy(b,8)
   b.writeUInt32BE(crc32(b.subarray(4,b.length-4)),b.length-4)
   return b
  }
  const header=Buffer.alloc(13),pitch=this.width*4
  header.writeUInt32BE(this.width);header.writeUInt32BE(this.height,4);header[8]=8;header[9]=6
  const pixels=Buffer.alloc((pitch+1)*this.height)
  for(let t=0;t<this.height;t++)this.data.copy(pixels,t*(pitch+1)+1,t*pitch,(t+1)*pitch)
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),tag('IHDR',header),
   tag('IDAT',deflateSync(pixels,{level:6})),tag('IEND',Buffer.alloc(0))])
 }
}
