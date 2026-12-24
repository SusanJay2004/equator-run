import {roofH,spans,roofVertex,roofFrame,poolStart,poolEnd,poolA,poolB,serviceKiosks} from './skyPath'
import {belvedere,skyDetail} from './skyPark'
import {Batch,V,unit,sub,add,scale,between,cross} from '../geometry'
import {RNG,clamp,lerp,sin,cos,smooth,TAU} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {arc,up,pipe,smoothChain,xyz,lathe,pi,changeY,plus} from './loft'
import {garden,spray,coconut} from './trees'
import {ceiling,edges} from './buildings'
const pearl=0xe6e4d9,slate=0x424950,iron=0x636b71,cap=0xc5bca6,warm=0xffdfa9,cyan=0x94ebff,bronze=0x9e876c
export function terracePalm(q:Studio,p:V,h:number,r:RNG){
 coconut(q.leaves,q.b,p,h,r,h>=9.2)
}
function mbsTower(q:Studio,index:number){
 const {b,g}=q
 const depth=14.88
 // Western slabs stand vertical. The eastern slabs splay towards the
 // gardens, enclosing the atrium before meeting the west near level 23.
 const base=[26.8,19.56,6.37][index]
 const w=[55.81,57.2,49.122][index]
 const west=[-17.28,-17.11,-15.46][index]
 const storey=193/55
 for(const side of [-1,1]){
  const orient=side===1
  const shift=orient?-3.876:3.08
  const r=orient?depth-.875:depth
  const edge=(y:number)=>west+(orient?depth+.34+base*Math.pow(Math.max(.0,1-y/84.8),1.427):0)
  const z0=shift-w*.5,z1=shift+w*.5
  const num=orient?26:1
  for(const side2 of [0,1]){
   const visible=orient?!!side2:!side2
   for(let j=0;j<num;j++){
    const y0=j===0?-.513:j*193/num,y1=(j+1)*193/num
    const x0=edge(y0)+r*side2,x1=edge(y1)+r*side2
    const n=unit([side2?1:-1,(x0-x1)/(y1-y0)*(side2?1:-1),0])
    g.quad([x0,y0,z0],[x0,y0,z1],[x1,y1,z1],[x1,y1,z0],visible?0x7a8f92:0x566a72,133,[0,y0,w,y1],n)
   }
  }
  for(const front of [-1,1]){
   const z=front===1?z1:z0
   for(let i=0;i<num;i++){
    const y0=i===0?-.427:i*193/num,y1=(i+1)*193/num
    const x0=edge(y0),x1=edge(y1)
    b.quad([x0,y0,z],[x0+r,y0,z],[x1+r,y1,z],[x1,y1,z],pearl,F.stone,[0,y0,r,y1],[0,0,front])
    const k=side===-1?.219:r-.219
    b.beam([x0+k,y0,z],[x1+k,y1,z],.396,0xf7edce,F.silver,.827)
    b.beam([x0+k,y0,z+front*.437],[x1+k,y1,z+front*.437],.159,warm,F.led)
   }
  }
  for(let floor=1;floor<55;floor++){
   const y=floor*storey
   const dx=orient?edge(y)+r:edge(y)
   const radius=orient?1.48:.453
   b.box(dx+side*radius*.34,y,shift,radius,.268,w+.22,orient?0xd1d1c6:0x9cabb0,F.silver,0,false)
   if(orient||floor%6===1)b.box(dx+side*radius*.832,y+.179,shift,.152,.125,w-.144,floor%6===1?warm:0xf6efd9,orient?F.slab:F.strip,0,false)
   if(orient)for(const k of [-1,1])b.box(dx+.744,y+1.476,z0+w*(.5+.48*k),1.854,2.924,.196,pearl,F.silver)
  }
  if(!orient){
   for(let j=0;j<=17;j++){
    const z=z0+(z1-z0)*j/17
    b.box(west-.377,96.4,z,.788,193.193,.223,0xb6bfc1,F.silver)
    if(j%4===0)b.box(west-.919,96.41,z,.261,192.169,.29,index===1?0x97ddff:warm,F.strip)
   }
  }
  b.box(edge(193)+r*.5,195.872,shift,r-.926,6.047,w-2.016,0x686a66,F.grate)
  b.box(edge(193)+r*.5,191.43,shift,r+.18,3.325,w+.32,cap,F.steel)
  b.box(edge(193)+r*.5,192.89,shift,r+.361,.343,w+.49,warm,F.led)
 }
 // Atrium side glazing is clipped to the splayed legs.
 for(const sign of [1,-1]){
  const edge=sign*(w*.5-4.863)
  for(let j=0;j<16;j++){
   const y0=j*4.97,y1=y0+4.97
   const x=west+depth
   const u=x+.34+base*Math.pow(Math.max(0,1-y0/84.8),1.427)
   const v=x+.34+base*Math.pow(Math.max(0,1-y1/84.8),1.427)
   b.quad([x,y0,edge],[u,y0,edge],[v,y1,edge],[x,y1,edge],0x314450,F.glass,[0,y0,5,y1],[0,0,sign])
   b.box((u+x)*.5,y0,edge,u-x,.21,.487,cap,F.silver)
  }
 }
 b.box(-1.84,130.92,0,1.264,123.3,w-4.81,0x5a6268,F.silver)
}
function hotel(q:Studio){
 const {b,w,sign}=q
 q.place(903.544,0,363.324,.607,()=>mbsTower(q,0))
 q.place(961.33,0,264.04,.442,()=>mbsTower(q,1))
 q.place(1000.3,0,171.47,.271,()=>mbsTower(q,2))
 for(const [x,z,angle,length,height] of [[933.64,315.39,.525,71.4,24.5],[984.691,213.163,.352,56.4,18.14]]){
  q.place(x,0,z,angle,()=>{
   b.box(0,height*.5,0,27.05,height,length,0x3f5566,F.glass)
   for(let j=0;j<length;j+=3.23)b.box(-13.68,height*.5,j-length*.5,.32,height+.23,.191,pearl,F.silver)
   b.box(0,height+.291,0,28.696,.849,length+1.142,0xcbd1c6,F.silver)
   b.panel(-13.869,height-1.055,0,length,.191,-pi*.5,warm,F.led)
   b.box(-17.733,6.39,0,9.22,.829,length-9.6,iron,F.silver)
  })
 }
 const n=spans,top=roofH,pt=roofVertex,frame=roofFrame
 for(let i=0;i<n;i++){
  const u=i/n,v=(i+1)/n
  const deckA=pt(u,-1,top),deckB=pt(u,1,top),deckC=pt(v,1,top),deckD=pt(v,-1,top)
  const pool=i>=poolStart&&i<poolEnd
  const va=(t:number,u:number,y=0)=>pt(t,u,top+y,true)
  if(pool){
   const outer=va(u,poolA,-.042),next=va(v,poolA,-.042)
   b.quad(changeY(deckA,-.892),outer,next,changeY(deckD,-.892),0x419594,F.aqua,undefined,up)
   b.quad(va(u,poolB),deckB,deckC,va(v,poolB),0xc5aa89,F.deck,undefined,up)
   for(const a of [poolA-.031,poolB+.128]){
    const outer=a<poolA
    b.beam(va(u,a,outer?-.091:-.037),va(v,a,outer?-.091:-.037),outer?.065:.266,0xb09b7e,F.stone,.071)
    b.beam(va(u,a,outer?-.16:-.104),va(v,a,outer?-.16:-.104),outer?.059:.271,outer?0x458fa4:0x5de5ff,F.strip,.078)
   }
  }else b.quad(deckA,deckB,deckC,deckD,0xbba988,F.deck,undefined,up)
  for(const side of [-1,1]){
   const crossSection=(s:number)=>[
    pt(s,side,top-(side<0&&pool?.89:.04)),pt(s,1.007*side,top-1.182),pt(s,.973*side,top-2.46),
    pt(s,.867*side,top-5.49+2.63*(1-smooth(0,.18,s))),
    pt(s,.62*side,top-10.42+6.39*(1-smooth(0,.181,s))),
    pt(s,0,top-14.41+10.07*(1-smooth(0,.183,s)))
   ]
   const A=crossSection(u),D=crossSection(v)
   for(let j=0;j<A.length-1;j++){
    const n=unit(cross(sub(D[j],A[j]),sub(A[j+1],A[j])))
    const col=[slate,pearl,0xd4cdb3,0x8e8576,0xac9b84][j]
    b.quad(A[j],D[j],D[j+1],A[j+1],col,F.silver,[0,0,1,1],scale(n,side))
    if(j===0||j===2)b.beam(A[j],D[j],.247,j===0?0xffe8bb:0xffb366,F.led)
   }
   if(side>0||!pool&&(i<12||i>13)){
    b.beam(pt(u,side*.959,top+1.184),pt(v,side*.959,top+1.184),.086,pearl,F.silver)
    b.beam(pt(u,side*.959,top+.03),pt(u,side*.959,top+1.184),.066,bronze,F.silver)
   }
   if(side>0||!pool)b.beam(pt(u,side*.90,top-.24),pt(v,side*.90,top-.24),.557,pearl,F.silver,.645)
  }
 }
 b.quad(pt(1,-1,top),pt(1,1,top),pt(1,.612,top-9),pt(1,-.612,top-9),0x84786e,F.steel,undefined,frame(1).n)
 b.beam(pt(1,-.956,top+1.205),pt(1,.956,top+1.205),.12,pearl,F.silver)
 for(const {x,z,yaw} of serviceKiosks)q.place(x,top,z,yaw,()=>{
  b.box(0,2.747,0,8.795,5.524,18.35,0x3b5362,F.glass)
  b.box(0,5.557,0,10.489,.408,20.88,0xd8c6a4,F.silver)
  b.box(0,5.057,0,8.96,.196,18.66,warm,F.led)
  b.box(0,.243,0,8.951,.486,18.489,slate,F.stone)
 })
 w.name(sign,'MARINA  BAY  SANDS',956.4,198.86,228.1,39.4,2.983,-1.207,warm)
}
const silver=0xb4b8b5
function pavilion(q:Studio){
 const {b,w,sign,g}=q,t=q.tower(2298319)
 if(t){
  ceiling(b,t,14.84,0x909493,F.silver)
  edges(t,(x,z,c,s,len)=>{
   const n:V=[s,0,-c],u=x+c*len,v=z+s*len
   g.quad([x,-1.89,z],[u,-1.89,v],[u,14.81,v],[x,14.81,z],0x5b655f,126,[0,-1.9,len,14.81],n)
   const ang=Math.atan2(s,c)
   for(const y of [4.82,10.48,14.34])b.box((x+u)*.5,y,(z+v)*.5,len+.34,.598,1.45,y===14.34?cap:slate,F.silver,ang)
   b.box((x+u)*.5,14.43,(z+v)*.5,len,.125,1.57,warm,F.led,ang)
   if(len>=2.3)for(let i=0;i<len;i+=4.67)b.cyl(x+c*i,7.41,z+s*i,.228,15.2,pearl,F.silver,5)
  })
 }
 const curve=smoothChain([[607,15.24,465],[675,15.21,411],[750,15.25,323],[811,15.28,219],[853,15.22,111],[874,15.23,18]])
 const count=101
 const profile=(u:number,a:number)=>{
  const pt=curve(u),axis=unit(sub(curve(u+.001),curve(u-.001)))
  const v:V=[-axis[2],0,axis[0]]
  return plus(changeY(pt,1.04+21.79*sin(a)),v,19.77+25.16*cos(a))
 }
 const end=pi*.954
 for(let i=0;i<count;i++){
  const u=i/count,v=(i+1)/count
  for(let j=0;j<8;j++){
   const a=j/8*end,c=(j+1)/8*end
   const A=profile(u,a),B=profile(v,a),D=profile(u,c)
   const n=unit(cross(sub(B,A),sub(D,A)))
   b.quad(A,B,profile(v,c),D,0x566669,F.glass,undefined,n)
   b.beam(A,D,i%3===0?.427:.187,0xbec4c2,F.silver)
   if(j===0||j===6||j===7)b.beam(A,B,.212,j===7?warm:pearl,j===7?F.led:F.silver)
  }
 }
 for(const [x,z,angle,sz,width] of [[715.81,409,.66,165,42],[814.69,251,.45,122,39],[868.26,132,.23,87,22]]){
  q.place(x,0,z,angle,()=>{
   b.box(0,17.18,0,width,7.39,sz,0x676e6c,F.silver)
   for(let j=0;j<sz;j+=6.36){
    const y=25.6+8.343*sin(j/sz*pi)
    b.box(0,22.497,j-sz*.5,width+1,y-20,6.48,0xbac2b8,F.silver)
    b.box(0,y*.5+12.96,j-sz*.5,width+1.3,.267,1.14,0x3d4a4b,F.silver)
   }
  })
 }
 // The glazed pavilion on the water.
 q.place(620.026,0,295.482,0,()=>{
  b.cyl(0,1.36,0,16.893,5.743,0x899092,F.stone,42)
  b.cyl(0,4.294,0,17.373,.41,pearl,F.silver,42)
  b.oval(0,4.953,0,16.69,16.176,16.647,0x375366,F.darkGlass,42,18)
  for(let i=0;i<11;i++){
   const t=i/11*pi*.49
   pipe(b,s=>arc([0,4.75+16.37*sin(t),0],16.831*cos(t),TAU*s),45,.122,0xb8cfcb,F.silver,4)
  }
  b.cyl(0,20.871,0,3.872,.586,0xe9ebe4,F.steel,20)
  b.cyl(0,4.963,0,16.89,.232,warm,F.led,42)
 })
 w.name(sign,'MARINA  BAY  SANDS',762,11.767,247,52.12,3.09,-1.059)
}
export function sands(m:Monuments){
 m.omit([116800998,116801004,172307472,172307471,2298319,821764692])
 m.omit([1056849313,1056849314,1056849315])
 m.omitIn(t=>t.id>=827847245&&t.id<=827847307&&t.x>500&&t.x<960&&t.z>0)
 m.site(949,254,4090,hotel)
 m.site(949,254,835,belvedere)
 m.site(949,254,388,skyDetail)
 m.site(797,142,2381,pavilion)
}
