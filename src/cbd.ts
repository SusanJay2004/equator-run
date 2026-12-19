import {Batch,Ink,S,V,between,tone} from './geometry'
import {abs,clamp,cos,hypot,lerp,max,min,RNG,sin,TAU} from './math'
import type {Building} from './world'
import {profileOf} from './crown'

const steel=0x506373,cream=0xc7c4b1,dark=0x202d3c,brass=0xba8756,white=0xdedbcc
const facade=[0x365c7e,0x5395a3,0x457c8e,0x467486,0x2d556f,0x35698a,0x427986]
const lights=[0xffcb8a,0x78e1eb,0xd9eeff,0xffd07c,0xffb371,0xb3dbef,0xe67173]
function wall(b:Batch,a:V,q:V,k:V,l:V,c:Ink,s:number,y:number){
 const w=hypot(q[0]-a[0],q[2]-a[2])
 b.quad(a,q,k,l,c,s,[0,y,w,y+min(k[1]-q[1],l[1]-a[1])])
}

// Distinct forms along the waterline. Keep the whole structural shell in the
// long-range batch, with plantings, maintenance rails and crown slats near by.
export function financial(base:Batch,mid:Batch,p:Building,lobby:number,w:number,d:number){
 const {x,z,h,seed}=p
 const {kind,shell,mast,high}=profileOf(h,seed)
 const r=new RNG(seed+17521)
 const tint=tone(facade[kind],r.range(.89,1.14)),accent=lights[kind]
 const outer=r.pick([steel,cream,dark,0x9b9fa5])
 const begin=lobby+.09
 const roofY=h+shell
 const full=(b:Batch,y:number,u:number,color:Ink,depth=.6,offset=0)=>{
  const dx=w*u*.5,dz=d*u*.5
  for(const s of [-1,1]){
   b.box(x+s*dx,y,z+offset,depth,depth,dz*2+depth,color,S.strip)
   b.box(x,y,z+offset+s*dz,dx*2,depth,depth,color,S.strip)
  }
 }
 function signal(x:number,y:number,z:number,height:number){
  base.cyl(x,y+height*.5,z,.58,height,steel,0,8,.113)
  base.cyl(x,y+height,z,.41,1.182,0xe22e36,S.strip,6)
  mid.ring([x,y+height*.55,z],.742,.139,0xff573d,S.strip,8)
 }
 if(kind===1||kind===2){
  // Fine metal mullions follow the changing edges of the faceted curtain wall.
  const n=kind===1?12:18,count=kind===1?13:5
  const ring=(k:number,j:number,extra=0):V=>{
   const t=k/count
   const a=TAU*(j/n+(kind===1?t*.212:0))+.037
   const radius=kind===1?1.028-.076*t-.252*t**3:.967-.058*t
   const u=(w*.5*radius+extra)*cos(a),v=(d*.5*radius+extra)*sin(a)
   return [x+u,lerp(begin,roofY,t),z+v]
  }
  for(let i=0;i<n;i++){
   for(let k=0;k<count;k++){
    const a=ring(k,i),b=ring(k,i+1),c=ring(k+1,i+1),t=ring(k+1,i)
    wall(base,a,b,c,t,tint,S.office,a[1]-begin)
    const braced=kind===1||i%3===1
    base.beam(a,t,braced?.426:.24,braced?outer:steel)
    if(k>0&&k<count-1)mid.beam(a,b,.245,steel)
    if(kind===1&&i%3===0)base.beam(ring(k,i,.247),ring(k+1,i,.247),.214,accent,S.strip)
    if(kind===2&&(i%3===0||i%3===1)){
     const p=between(a,c,.5),e=between(b,t,.5)
     const pos:V=[(p[0]+e[0])/2,p[1],(p[2]+e[2])/2]
     for(const q of [a,b,c,t])base.beam(q,pos,.366,white)
    }
   }
   const a=ring(count,i),b=ring(count,i+1)
   base.tri([x,roofY,z],b,a,steel)
   base.beam(a,b,.57,accent,S.strip)
   base.beam(ring(count-1,i),ring(count-1,i+1),.523,outer)
   for(let k=1;k<=4;k++)mid.beam(between(ring(count-1,i),a,k/5),between(ring(count-1,i+1),b,k/5),.322,k===3?accent:dark,k===3?S.strip:0)
  }
  base.cyl(x,roofY+1.261,z,min(w,d)*.211,2.52,dark,0,n)
  if(kind===1)signal(x,roofY+1.24,z,2.87)
  return
 }
 if(kind===4){
  // Hanging gardens wrap alternating faces of a recessed core.
  const floors=high?6:4
  const height=(roofY-begin)/floors
  base.box(x,begin+(roofY-begin)*.5,z,w*.65,roofY-begin,d*.57,0x39575e,S.glass)
  for(let i=0;i<floors;i++){
   const sign=i%2?-1:1,level=begin+i*height
   const dx=w*.867,dz=d*.854
   const cx=x+w*.058*sign,cz=z-d*.058*sign
   base.box(cx,level+height*.514,cz,dx,height-4.38,dz,tint,S.office)
   base.box(cx,level+height-2.1,cz,dx+.77,1.28,dz+.92,0xb19f72)
   for(const s of [-1,1]){
    base.box(cx+s*dx*.5,level+height-2.59,cz,1.27,.247,dz+.67,accent,S.strip)
    base.box(cx,level+height-2.59,cz+s*dz*.5,dx+.97,.247,1.27,accent,S.strip)
    for(let j=-2;j<=2;j++){
     const u=cx+dx*j*.178,v=cz+s*(dz*.5-1.73),y=level+height-1.24
     mid.cyl(u,y+1.16,v,.116,2.47,brass,0,5)
     mid.oval(u,y+1.784,v,2.481,1.416,1.75,r.pick([0x40764a,0x578331,0x639447]),S.foliage,6,4,true)
     mid.box(cx+s*dx*.5,level+height*.481,cz+dz*j*.191,.471,height-4.35,.427,steel)
    }
   }
  }
  base.box(x,roofY-2.742,z,w*.995,.786,d*.999,0xe6cb9a)
  return
 }

 const setback=kind===0||kind===6
 const cut=h*(setback?.715:1)
 base.box(x,(begin+cut)*.5,z,w,cut-begin,d,tint,S.office)
 if(setback){
  base.box(x,(cut+h)*.5,z,w*.795,h-cut,d*.793,tone(tint,1.07),S.office)
  base.box(x,cut,z,w+.591,1.319,d+.581,outer)
  full(base,cut-.645,1,accent,.366)
 }
 const w1=setback?w*.793:w,d1=setback?d*.793:d
 for(const s of [-1,1]){
  if(kind===3){
   const cx=x+s*w*.485
   base.box(cx,h*.54,z,w*.083,h*.954,d*.378,steel,S.glass)
   base.box(cx,h*.54,z+s*d*.178,w*.105,h*.955,1.376,brass)
   base.box(x+s*w*.257,h*.522,z-s*d*.491,3.07,h*.977,1.943,dark,S.glass)
  }
  for(let j=-2;j<=2;j++){
   base.box(x+w*j*.246,(begin+cut)*.5,z+s*d*.504,j%2?.97:.469,cut-begin,.647,outer)
   base.box(x+s*w*.503,(begin+cut)*.5,z+d*j*.246,.722,cut-begin,j%2?.544:.89,outer)
  }
  if(kind===5){
   // A sloping cap and external diagonal lattice.
   const count=high?5:3,a=x+s*w*.507
   const grid=(k:number):V=>[a,lerp(begin,h,k/count),z+(k%2?1:-1)*d*.49]
   for(let j=0;j<count;j++){
    base.beam(grid(j),grid(j+1),1.116,cream)
    if(s===1&&j%2===1){
     const q=grid(j),t=grid(j+1)
     base.beam([q[0]+.543,q[1],q[2]],[t[0]+.543,t[1],t[2]],.274,accent,S.strip)
    }
   }
  }
  const i=40+seed%8
  base.label(x,h-4.54,z+s*(d1*.5+1.36),min(w1*.56,21),4.019,s>0?Math.PI:0,i)
  if(kind===6||kind===0)base.box(x+s*w*.492,(begin+cut)*.5,z-d*.513,.317,cut-begin,.326,accent,S.strip)
 }
 if(kind===0){
  const count=5
  for(let j=0;j<count;j++){
   const u=1-j*.158,w2=w1*u,d2=d1*u
   const level=h+j*shell/count
   base.box(x,level+shell/(count*2),z,w2,shell/count+.38,d2,tint,S.glass)
   full(base,level,.797*u,accent,.428)
   for(const s of [-1,1])for(const t of [-1,1]){
    base.box(x+s*w2*.5,level+shell/(count*2),z+t*d2*.5,.871,shell/count+.54,.881,outer)
   }
  }
 }else if(kind===3){
  base.box(x,h+shell*.39,z,w*.824,shell*.72,d*.812,dark,S.glass)
  for(const sign of [-1,1]){
   base.box(x,h+shell*.441,z+sign*d*.395,w*.839,shell*.781,.535,0x987743,S.grate)
   for(let j=-3;j<=3;j++)base.box(x+w*.138*j,h+shell*.46,z+sign*d*.436,.36,shell*1.06,.395,goldBrass(j),j%2?S.strip:0)
  }
  base.box(x,roofY,z,w*.895,.925,d*.912,cream)
  full(base,h,1,accent,.455)
 }else{
  const ring=(i:number,upper:boolean):V=>{
   const sx=i===0||i===3?-1:1,sz=i%4<2?-1:1
   const lean=upper?(kind===5?.86:.933):1
   const slope=kind===5?sx:sz
   return [x+sx*w1*.5*lean,h+(upper?shell*(slope>0?1:.156):0),z+sz*d1*.5*lean]
  }
  for(let i=0;i<4;i++){
   const a=ring(i,false),q=ring((i+1)%4,false),b=ring(i,true),c=ring((i+1)%4,true)
   wall(base,a,q,c,b,tint,S.glass,0)
   base.beam(b,c,.77,accent,S.strip)
   base.beam(a,b,.88,steel)
   for(let j=1;j<8;j++)mid.beam(between(a,q,j/8),between(b,c,j/8),.43,j%2?outer:steel)
  }
  base.quad(ring(0,true),ring(3,true),ring(2,true),ring(1,true),steel)
 }
 if(mast)signal(x,roofY-.49,z+(kind===6?d1*.224:0),mast)
}
const goldBrass=(i:number)=>i%2?0xffc984:0x946749
