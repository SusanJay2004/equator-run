import * as T from 'three'
import {P,RNG,lerp,cos,sin,TAU,clamp} from '../math'
import {Batch,V,unit,add,tone} from '../geometry'
import {Atlas,cellSide,cellId,entropy,inShape,Street} from './atlas'
import {F,Fabric} from './fabric'
import {Streams,Chunk} from './stream'
import {L} from './optics'
import {Lettering,marques} from './wordmarks'
import {pipe,arc,up,xyz} from './loft'
import {garden} from './trees'
import {promenade} from './elevated'
import {rims,reliefModel} from './buildings'
import {avenue,Roadbed} from './roadbed'
export type Crossing={x:number,z:number,y:number,len:number,yaw:number,kind:number,colour:number,anchors:[number,number]}
const alloy=0x8c9190,coal=0x293134,sand=0xcfbb94,steel=0x464e4d,blue=0x212f3c,accent=0x8bffee
// A fictional 2070 pedestrian concourse. Test actual opposite building
// prisms at both ends; a low, narrow retail kiosk cannot anchor a sky park.
export function overwalks(a:Atlas,r:Roadbed){
 const result:Crossing[]=[]
 function across(x:number,z:number,yaw:number,level:number,kind:number,flex=false){
  const rad=yaw*Math.PI/180
  const fx=cos(rad),fz=sin(rad)
  const hit=(side:number)=>{
   for(let u=8;u<84;u+=1.596){
    const xx=x+fx*u*side,zz=z+fz*u*side
    let roof=0,id=-1
    for(const t of a.cell(xx,zz).towers){
     if(t.h<19||!inShape(xx,zz,t)||reliefModel.has(t.id))continue
     // A tower over a distinct podium can take a link where that
     // specific upper volume meets the requested floor.
     if(kind>=4?t.base>level-1.49||t.h<level+6.75:t.base>10)continue
     if(t.h>roof){roof=t.h;id=t.id}
    }
    if(roof>0){
     if(kind<4)return {roof:roof+a.height.y(xx,zz),id,d:u+1.22}
     // One corner of a skew span may miss the wall even where its
     // axis is well inside it. Try the full bearing width, including
     // the two service housings, against this storey's floor plate.
     for(let d=u+1.46;d<u+9.18;d+=.31){
      let clear=true
      for(let j=-5;j<=5;j++){
       const px=x+fx*d*side-fz*j*.93,pz=z+fz*d*side+fx*j*.93
       if(!a.cell(px,pz).towers.some(b=>b.id===id&&b.base<=level-1.49&&b.h>=level+6.75&&inShape(px,pz,b))){clear=false;break}
      }
      if(clear)return {roof:roof+a.height.y(xx,zz),id,d}
     }
     return
    }
   }
  }
  const A=hit(-1),B=hit(1)
  if(!A||!B||A.id===B.id)return
  const len=A.d+B.d,dx=(B.d-A.d)*.5
  if(len>123||len<17)return
  const y=Math.min(level+a.height.y(x,z),A.roof-6.94,B.roof-6.94)
  if(y<a.height.y(x,z)+12.1)return
  const q:Crossing={x:x+fx*dx,z:z+fz*dx,y,len,yaw:rad,kind,anchors:[A.id,B.id],colour:rims[entropy(Math.floor(x*10+z))%rims.length]}
  if(result.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<(flex?105:21)))return
  result.push(q)
 }
 across(-389,850,27,27.363,4)
 across(-372.939,823.357,32,15.971,5)
 across(-342.903,774.913,32,35.99,6)
 across(-303.91,712.021,14,16.3,7)
 across(-286.52,683.97,64,43.72,5)
 across(-424.58,906.648,31,13.18,7)
 across(-241,496,-59,27.33,1)
 across(-205,335,139,13.6,3)
 across(-171,392,169,20.68,0)
 across(-2466,-2227,129,19.43,1)
 across(-2359,-2172,91,22.98,0)
 across(-2509,-2248,117,27.64,2)
 across(117,193,18,14.1,1)
 across(-150,747,32,23.43,2)
 for(const s of a.streets){
  if(!avenue(s)||s.flags&80||!s.name||s.width<7)continue
  const px=(s.left+s.right)*.5,pz=(s.top+s.bottom)*.5
  const cbd=px<383&&px> -781&&pz>8&&pz<1438
  const orchard=px< -971&&px> -3257&&pz< -1045&&pz> -2586
  const bugis=px> -86&&px<1287&&pz< -483&&pz> -1887
  const west=px< -12505&&px> -14340&&pz> -6156&&pz< -4676
  if(!(cbd||orchard||bugis||west))continue
  const len=r.length(s),rnd=new RNG(entropy(s.index))
  if(len<28||rnd.next()>(cbd?.612:.293))continue
  const p=r.at(s,rnd.range(.32,.68)*len)
  across(p.x,p.z,p.yaw*180/Math.PI+rnd.range(-17,17),rnd.range(16,61),rnd.int(4),true)
 }
 return result
}
function tubeWalk(b:Batch,t:Batch,l:Batch,c:Crossing,w:Lettering){
 const half=c.len*.5,k=c.kind,length=c.len
 const arch=(u:number)=>Math.sin(u*Math.PI)*(k===0?1.252:k===1?.52:1.954)
 const z=(u:number)=>Math.sin(u*TAU)*(k===3?.0:1.216)
 const side=(u:number,angle:number):V=>[
  lerp(-half,half,u),
  2.314+arch(u)+2.394*sin(angle),
  z(u)+3.126*cos(angle)
 ]
 const count=Math.ceil(length/3.47),facets=k===0?10:8
 const frame=k===1?0xdecbae:k===2?0xa3a7a0:0x566066
 const light=k<=1?0xffd6a6:c.colour
 const alpha=2.451,beta=-.733
 const tn=(a:number):V=>[0,sin(a),cos(a)]
 for(let j=0;j<count;j++){
  const u=j/count,v=(j+1)/count
  const corner=(t:number,d:number,h:number):V=>[lerp(-half,half,t),arch(t)+h,z(t)+d]
  for(let i=0;i<facets;i++){
   const A=lerp(beta,Math.PI-beta,i/facets),B=lerp(beta,Math.PI-beta,(i+1)/facets)
   const a=side(u,A),c=side(u,B),e=side(v,B),d=side(v,A)
   const glass=i!==0&&i!==facets-1
   b.quad(a,d,e,c,glass?0x283b49:frame,glass?F.darkGlass:F.silver,[0,0,length,2.26],[tn(A),tn(A),tn(B),tn(B)])
   if(k!==2||j%2===0)b.beam(a,c,.143,frame,F.silver)
   if(i===1||i===facets-1||i===facets/2){
    b.beam(a,d,.134,frame,F.silver)
   }
  }
  for(const s of [-1,1]){
   const A=corner(u,s*2.77,-.14),B=corner(v,s*2.77,-.14)
   b.beam(A,B,.53,coal,F.silver,.815)
   b.beam(corner(u,s*3.06,.071),corner(v,s*3.06,.071),.086,light,F.led,.121)
   if(k===0||k===3){
    b.beam(corner(u,s*3.088,j%2===0?1.534:3.3),corner(v,s*3.088,j%2===0?3.3:1.534),.173,frame,F.steel)
    b.beam(corner(u,s*3.133,1.177),corner(v,s*3.133,1.177),.068,light,F.led)
   }
  }
  b.beam(corner(u,0,-.28),corner(v,0,-.28),5.46,0x394147,F.stone,.877)
  b.beam(corner(u,-2.29,-.739),corner(u,2.29,-.739),.179,0x7a8180,F.silver,.13)
  if(j%3===0)b.beam(corner(u,-1.711,-.794),corner(u,1.711,-.794),.117,light,F.bulb,.035)
 }
 for(const x of [-half+1.52,half-1.52]){
  b.box(x,2.411,0,3.44,6.211,7.18,coal,F.silver)
  b.box(x,2.74,0,2.791,5.31,7.34,steel,F.silver)
  for(const s of [-1,1]){
   b.panel(x,2.73,3.681*s,1.289,4.988,(s+1)*Math.PI*.5,0x17252f,F.darkGlass)
   b.panel(x,2.73,3.697*s,.139,4.488,(s+1)*Math.PI*.5,light,F.led)
  }
 }
 if(k===1){
  const r=new RNG(38177)
  for(let j=1;j<count;j++){
   const u=j/count,x=lerp(-half,half,u)
   b.box(x,5.032+arch(u),z(u),3.68,.962,2.841,steel,F.silver)
   garden(l,x,5.572+arch(u),z(u)+r.range(-.46,.46),r.range(1.319,2.781),r,4)
  }
 }
 if(k===2||k===3){
  const width=Math.min(12.813,half)
  for(const s of [-1,1]){
   const z=s*4.282
   b.box(0,4.029,z,width,1.884,.386,0x171e22,F.silver)
   w.name(t,k===2?'SKYWAY':'SINGAPORE',0,4.05,z+s*.202,width*.673,.969,s===-1?0:Math.PI,light)
   b.box(0,3.101,z,width,.066,.426,light,F.led)
   for(const j of [-1,1])b.box(j*width*.448,3.012,z*.811,.348,3.341,1.691,gunMetal,F.silver)
  }
 }
}
const gunMetal=0x313a3d
export function skywalks(stream:Streams,a:Atlas,r:Roadbed,m:Fabric,word:Lettering,greens:T.ShaderMaterial){
 const list=overwalks(a,r)
 stream.layer(384,[337,556,723,1082],(chunk,s)=>{
  const b=new Batch(),t=new Batch(),l=new Batch(),g=new Batch()
  for(const c of list){
   if(c.x<s.x||c.z<s.z||c.x>=s.x+s.side||c.z>=s.z+s.side)continue
   const {x,y,z,yaw}=c
   b.place(x,y,z,yaw,()=>t.place(x,y,z,yaw,()=>l.place(x,y,z,yaw,()=>{
    if(c.kind<4)tubeWalk(b,t,l,c,word)
    else g.place(x,y,z,yaw,()=>promenade(b,t,l,g,c,word))
   })))
  }
  chunk.static(b,m.standard,L.solid)
  chunk.static(t,m.standard,L.glass)
  chunk.static(l,greens,L.garden,4)
  chunk.static(g,m.laminate,L.glass,5)
 },1,'bridge')
 return list
}
