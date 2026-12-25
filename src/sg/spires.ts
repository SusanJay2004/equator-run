import * as T from 'three'
import {type V,Batch,sub,unit,cross,add,tone} from '../geometry'
import {clamp,cos,sin} from '../math'
import type {Tower} from './atlas'
import {F} from './fabric'
import type {Lettering} from './wordmarks'

// Individual envelopes on surveyed lots. Architectural heights come from
// the model, not from ornament. The chamfer is cut below the highest edge.
// The sails use a sequence of distinct floor plates above a fixed podium.
type Scheme={
 style:number;glass:number;metal:number;light:number
 slope:number;axis:number;band:number;bow:number;line:number
}
const registry=new Map<number,Scheme>()
function register(ids:number[],style:number,glass:number,metal:number,light:number,slope:number,angle:number,band:number,bow=0,line=1){
 const scheme={style,glass,metal,light,slope,axis:angle*Math.PI/180,band,bow,line}
 for(const id of ids)registry.set(id,scheme)
}
// KPF's crystalline office cluster and its two residential neighbours.
register([116905040],0,0x547780,0x607581,0x9efff6,12,-128,7.88)
register([116905042],1,0x536c7b,0x425069,0x91caff,16,137,10.3)
register([509003529],2,0x475e69,0x586775,0xffd398,9,8,9)
register([509003527],2,0x40536a,0x4f5f73,0xffd398,12,-164,7.4)
register([509003526,509003528],2,0x374c62,0x698494,0x9aeaff,3,80,5,0,.36)
register([116905045],3,0x3d6177,0x88aabd,0x61d5fd,9,-72,8.3)
register([393092728],3,0x557080,0x94765f,0xffaf77,7,127,6,0,.64)
// The Sail @ Marina Bay. The direction is the local long axis of each wing.
register([325793771],4,0x537f89,0x8ca5ae,0x8ffff2,24,32,9.8,6.61)
register([325793747],4,0x3a7282,0x9db0af,0xffddad,17,-58,7.7,4.18)
register([172915345],5,0x58747c,0x4a585c,0xfda552,4.12,-32,10.9,0,.71)
register([172915347],5,0x6f7d81,0x826535,0xfda552,2.8,-60,7.2,0,.64)
// Ocean Financial Centre, the silver triangles of One Raffles Place,
// Republic Plaza, and the river-facing bank towers.
register([46595387],6,0x87a2a1,0xbac2b8,0xbefff1,27.64,143,11.68)
register([325793773],7,0xacb6b4,0xd3dbda,0xfff4da,4,113,14.31)
register([325793737],7,0x839198,0x9fadc3,0xfff4dc,2.4,-90,6.56,0,.69)
register([407705559],7,0x8197a0,0xbad1dc,0x7ddfff,10,69,8.5)
register([407705571],8,0x767c84,0xafa492,0xffb456,0,90,13.87)
register([407705516,407705532,407705537,407705560],8,0x636569,0x758290,0xffd39d,1.24,45,6.45,0,.32)
register([46595418],5,0x44697b,0x7d817c,0xc7fbff,3.4,-50,9.45,0,.52)
register([1075240988],7,0x8e7866,0xd7ba8e,0xffad38,12,-86,9.75,0,.72)
register([1566865514],9,0x4e7a6e,0x98afa2,0xff5444,2.48,-63,6.72)
register([1157548672],9,0x688482,0xb3c7cb,0xacffc1,1.54,93,6.71)
register([393100845],10,0x747985,0x557581,0xffad54,0,0,3,0,.71)
register([393100848],10,0x6e7a80,0xae947d,0xffca87,2,77,9.55)
register([1455780800],11,0x907d6d,0xcdac7d,0xffb86d,2.51,149,10.67)
register([1455780799,1455780798],11,0x927e6b,0xd2bb9b,0xffb259,0,140,5.86,0,.83)

export function scheme(t:Tower){
 if(t.arcade===1||t.h-t.base<48)return
 return registry.get(t.id)
}

const metalDark=0x25343f
type Deck=(x:number,z:number,h:number)=>V

function crown(o:Batch,t:Tower,q:Scheme,y:number,low:number){
 const p=t.points,c=cos(q.axis),s=sin(q.axis)
 let max=-Infinity,min=Infinity
 for(let j=0;j<p.length;j+=2){
  const d=p[j]*c+p[j+1]*s
  max=Math.max(max,d);min=Math.min(min,d)
 }
 const width=Math.max(1,max-min)
 const toe=(x:number,z:number)=>clamp((x*c+z*s-min)/width)
 const top=y+t.h,cut=top-q.slope-q.band-(q.slope?.021:0)
 const span=top-low
 const elevation=(x:number,z:number)=>top-q.slope*toe(x,z)
 const rise=(x:number,z:number,h:number)=>{
  if(!q.bow)return 0
  const v=toe(x,z),u=clamp((h-y-26.48)/(t.h-26.48))
  return q.bow*(.32+.68*v)*sin(Math.PI*u)*(1.28*u+.42)
 }
 const offset=t.part&&!t.arcade?.0021*(1+(t.seed%7)*.32):0
 const at:Deck=(x,z,h)=>{
  const k=rise(x,z,h)
  return [x+(t.x-x)*offset+c*k,h,z+(t.z-z)*offset+s*k]
 }
 const n=p.length/2
 const contour:T.Vector2[]=[]
 const contour3:V[]=[]
 for(let i=0;i<n;i++){
  const x=p[2*i],z=p[2*i+1]
  contour.push(new T.Vector2(x,z))
  contour3.push(at(x,z,elevation(x,z)))
 }
 const tri=T.ShapeUtils.triangulateShape(contour,[])
 for(const [a,d,e] of tri){
  const A=contour3[a],B=contour3[d],C=contour3[e]
  const v=unit(cross(sub(B,A),sub(C,A)))
  o.tri(A,B,C,metalDark,F.grate,v[1]>0?v:[-v[0],-v[1],-v[2]])
 }
 return {top,cut,span,at,elevation}
}

export function spireWall(b:Batch,o:Batch,t:Tower,q:Scheme,y:number,low:number){
 const {top,cut,span,at,elevation} = crown(o,t,q,y,low)
 const style=q.style
 const frame=(value:number)=>y+t.base+(t.h-t.base)*value
 const tiers=q.bow?[low,y+26.48,frame(.34),frame(.51),frame(.64),frame(.79),cut]:[low,cut]
 return (x:number,z:number,c:number,s:number,width:number,inner:boolean,ofs:number)=>{
  const point=(d:number,h:number,off=0):V=>{
   const pos=at(x+c*d,z+s*d,h)
   pos[0]+=s*off;pos[2]-=c*off
   return pos
  }
  const summit=(d:number)=>elevation(x+c*d,z+s*d)
  const a=summit(0),e=summit(width)
  const strip=(batch:Batch,left:number,right:number,lo:number,hi:number,back:number,brow:number,
    extrude:number,paint:number,code:number)=>{
   if(right-left<.024)return
   const p=point(left,lo,extrude),q=point(right,back,extrude)
   const w=point(right,brow,extrude),v=point(left,hi,extrude)
   const n=unit(cross(add(sub(v,p),sub(w,q)),sub(q,p)))
   batch.quad(p,q,w,v,paint,code,code===F.crownGlass?[ofs+left,style+.019,ofs+right,style+.981]:[ofs+left,lo-y,ofs+right,hi-y],n)
  }
  const ribbon=(lo:number,hi:number,offset:number,paint:number,code:number)=>{
   strip(o,0,width,a-hi,a-lo,e-hi,e-lo,offset,paint,code)
  }
  const wall=(lo:number,hi:number,back=lo,brow=hi)=>{
   const step=208+style+(t.base>1?12:0)
   strip(b,0,width,lo,hi,back,brow,0,q.glass,step)
  }
  for(let k=1;k<tiers.length;k++)wall(tiers[k-1],tiers[k])
  // Glass reaches the bottom of the sculpted cornice. UV height on these
  // slanted edges comes from world height in the material.
  if(q.slope)wall(cut,a-q.band,cut,e-q.band)
  const gap=q.band
  const trace=tone(q.light,q.line)
  ribbon(0,gap,0,style===4?q.metal:q.light,F.crownGlass)
  ribbon(0,.439,.261,q.metal,F.silver)
  ribbon(.458,style===7?2.012:1.112,.294,trace,F.skyline)
  if(style!==2&&style!==5)ribbon(gap-.583,gap+.064,.241,tone(q.light,.673),F.skyline)
  ribbon(gap+.096,gap+.822,.193,metalDark,F.flute)
  if(span>122&&width>4.1){
   const thick=style===7||style===9?.81:.472
   const stroke=width>26&&style!==3?.724:.26
   const lightFace=style!==2&&style!==5&&style!==8&&style!==9
   for(let k=1;k<tiers.length;k++){
    let start=tiers[k-1],end=tiers[k]
    start=Math.max(start,y+5.261)
    if(k===tiers.length-1)end=a
    if(start>=end)continue
    strip(o,0,thick*1.66,start,end,start,end,.166,q.metal,F.silver)
    if(lightFace&&width>6.8){
     const band=style===11?.119:.072
     strip(o,band,band+stroke,start,end,start,end,.236,tone(trace,.73),F.skyline)
    }
   }
   // Split plant belts and their illuminated soffits. No opaque volume
   // protrudes into paths at street elevation.
   if(style===9&&t.id===1157548672)return
   if((style===0||style===5||style===11)&&width>20){
    const s=width*.127,k=width*.783
    const x=style===5?k:s
    strip(o,x,x+1.747,y+4.73,summit(x),y+4.73,summit(x+1.747),.338,metalDark,F.silver)
    strip(o,x,x+.387,y+4.73,summit(x),y+4.73,summit(x+.387),.426,trace,F.skyline)
   }
   const delta=[48.33,52.18,54.26,38.4,53.04,56.55,63.,56.55,49.01,53.12,41.38,43.24][style]
   for(let j=1;j*delta+16.64<cut-low;j++){
    const h=y+t.base+delta*j
    if(style===4||style===7)continue
    const size=style===5||style===8?4.33:style===3?1.82:2.67
    strip(o,0,width,h-size,h,h-size,h,.246,metalDark,F.flute)
    strip(o,0,width,h-size-.454,h-size,h-size-.454,h-size,.336,j%2?q.metal:trace,j%2?F.silver:F.skyline)
    if(style===11||style===1||style===8){
     const length=width*.269
     for(const u of [0,width-length])strip(o,u,u+length,h-.723,h-.117,h-.723,h-.117,.348,trace,F.skyline)
    }
   }
  }
  if(width<7||inner)return
  const cols=Math.max(2,Math.round(width/(style===7?3.452:style===4?6.759:4.747)))
  const crownFace=style===3||style===7||style===10
  for(let i=0;i<cols;i++){
   const x=width*i/cols+.372,to=x+.336
   strip(o,x,to,summit(x)-gap,summit(x)-.29,summit(to)-gap,summit(to)-.29,.271,q.metal,F.silver)
   if(i%3===1&&crownFace){
    strip(o,x+.176,to+.183,summit(x)-gap,summit(x)-.29,summit(to)-gap,summit(to)-.29,.333,trace,F.skyline)
   }
  }
  if(width>18&&a>top-7.1&&style!==8){
   const pos=point(1.35,summit(1.35)+.581,-1.753)
   o.cyl(...pos,.205,2.347,0x65666f,F.steel,6)
   o.oval(pos[0],pos[1]+1.011,pos[2],.343,.462,.343,0xff4524,F.bulb,6,4)
  }
 }
}

// Near the roof the louvers open into distinctive lettering and
// navigation marks. Only a few buildings carry a tenant sign.
const marque=new Map<number,[string,number]>([
 [116905040,['PACIFIC',0x65ffd8]],
 [116905042,['ULTRA',0x65daff]],
 [509003529,['NAMI',0xff8c58]],
 [172915345,['VOLT / SG',0xfbb559]],
 [46595387,['MERIDIAN',0x71dfef]],
 [325793773,['STRATOS',0xff463d]],
 [407705571,['KAIROS',0xff4c52]],
 [46595418,['RELAY',0x46caff]],
 [393100848,['HELIOS',0xff9345]],
 [1075240988,['SOLA',0xffbe48]],
 [1455780800,['R I S E',0xffcd84]]
])
export function skySign(o:Batch,t:Tower,w:Lettering,y:number){
 const q=scheme(t),name=marque.get(t.id)
 if(!q||!name)return
 const uv=w.map.get(name[0])
 if(!uv)return
 const p=t.points,n=p.length/2
 let best=12.1,index=-1
 for(let j=0;j<n;j++){
  const k=(j+1)%n,dx=p[2*k]-p[2*j],dz=p[2*k+1]-p[2*j+1]
  const u=(p[j*2]+p[k*2])*.5-t.x,v=(p[j*2+1]+p[k*2+1])*.5-t.z
  const l=Math.hypot(dx,dz)
  const away=dz*u-dx*v>0?1:-1
  const radial=Math.hypot(451-t.x,254-t.z)
  const face=away*(dz*(451-t.x)-dx*(254-t.z))/(radial*l)
  if(face<.25)continue
  const score=l*Math.sqrt(face)
  if(score>best){best=score;index=j}
 }
 if(index<0)return
 const j=index*2,k=(j+2)%p.length
 const dx=p[k]-p[j],dz=p[k+1]-p[j+1],a=(p[j]+p[k])*.5,b=(p[j+1]+p[k+1])*.5
 const length=Math.hypot(dx,dz)
 const scale=Math.min(1,(length-2.2)/(name[0].length*3.32+6.12))
 if(scale<.471)return
 const theta=Math.atan2(dz,dx)+(dz*(a-t.x)-dx*(b-t.z)>0?0:Math.PI)
 const width=(name[0].length*3.26+1.21)*scale,h=5.952*scale
 const level=y+t.h-q.slope-q.band-h*.531-1.386
 const hue=name[1]
 o.place(a,level,b,theta,()=>{
  const mid=-width*.485-h*.558
  o.box(0,0,-.406,width+h*1.057,h*1.283,.448,0x172731,F.steel,0,false)
  const base=mid+h*.481
  if(q.style%3===0){
   for(let i=0;i<3;i++)o.beam([base-h*.46+.225*i*h,-h*.326,-1.125],[base+(.225*i-.112)*h,h*.326,-1.125],.145*h,hue,F.skyline,.38)
  }else if(q.style%3===1){
   for(let i=0;i<3;i++){
    const s=(i-1)*.213*h
    o.box(base+s,0,-.89,.149*h,(i===1?.83:.519)*h,.271,hue,F.skyline)
   }
  }else{
   o.ring([base,0,-.931],.296*h,.152*h,hue,F.skyline,8,true)
  }
  o.panel(h*.443,0,-.84,width,h,0,0xfcfff6,F.towerName,uv)
 })
}
