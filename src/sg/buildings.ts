import * as T from 'three'
import {signed,edges,reliefModel} from './perimeter'
export {signed,edges,reliefModel}
import {arcadePlan,recess,duplicatePodium,hasFront} from './shopPlan'
import {stationElevation} from './hillStreet'
import {isExchange,louvers} from './robinsonPlan'
import {exchangeFrame,galleryWindows} from './robinson'
import {massingStyle,cladding,streetWall} from './architecture'
import {houseKind} from './district'
import {scheme,spireWall,skySign} from './spires'
import type {Lettering} from './wordmarks'
import {furnishRoof} from './rooftops'
import {closest} from './roadbed'
import {Batch,V,tone} from '../geometry'
import {cos,sin,RNG} from '../math'
import {Atlas,Tower,Shape,cellId,cellSide,inShape} from './atlas'
import {F,Fabric} from './fabric'
import {Streams,Sector} from './stream'
import {L} from './optics'
import {arcadeCore} from './arcadeCore'
import {shell,type Shell} from './sight'

// Replaced with individually modelled structures. Physics and navigation
// still see the ground-level footprints unless a specific pass-through exists.

const colour:number[][]=[
 [0xbca687,0xababa5,0x8fa1a6,0xccb788,0xa38466,0xdbd2c5],
 [0xe8d1ad,0xc6e0d3,0xd79f7f,0xffe0b1,0x9bc7ca,0xf5c1ac,0xd2bfd2,0xc6c7a2],
 [0xd9d5c7,0xd1b498,0xebe5d7,0xe8d8bd,0xf4ebd6,0xb2bfcd,0xb2c6c3],
 [0x829197,0x485461,0xc6c7c0,0x687480,0x4e5252,0x82989b,0x3f5264,0x647d94,0x919699,0x8c765d,0x566b88],
 [0x8f9a9a,0xd6dbd1,0xdddcd1,0xc4c9c9,0x9a998b,0x677e8a,0x9b724e],
 [0xcbcec5,0xe2c799,0x95897c,0xe3e2d9,0xa27d62,0xa2b0af],
 [0x6c6967,0x41505d,0xb2ae97,0x9fa9af,0x8b7260,0xbbc8c2],
 [0xe8dcbc,0xc6c4b2,0xebc383,0xdbc4aa],
]
export const rims=[0xe4faff,0x70dcff,0x2fe9fa,0xa9f4ff,0x5bb7ff,0xffb369,0xffd7a4,0xc8e4ff,0xf14f31,0xff6078,0x74ffd0]
function loop(p:Float32Array){
 const a:T.Vector2[]=[]
 for(let i=0;i<p.length;i+=2)a.push(new T.Vector2(p[i],p[i+1]))
 return a
}
export function ceiling(b:Batch,t:Shape,y:number,c:number,f=128,down=false){
 const shell=loop(t.points),holes=(t.holes||[]).map(loop)
 const tris=T.ShapeUtils.triangulateShape(shell,holes)
 const all=shell.concat(...holes),pts:V[]=all.map(p=>[p.x,y,p.y])
 for(const [a,d,e] of tris)b.tri(pts[a],pts[d],pts[e],c,f,down?[0,-1,0]:[0,1,0])
}

const roofMat=[0x928f83,0x96988c,0x788584,0x8c938e,0x758080,0x827267,0xc3c7c1,0x6d6b69]
const zinc=[0x829293,0x5a686c,0xc2c6ba,0xccd4cf]
function tower(a:Atlas,b:Batch,o:Batch,t:Tower,blockers:Shell[]){
 const {x,z,h,base,seed,form}=t
 const r=new RNG(seed),style=massingStyle(t),{paint:c,kind:step}=cladding(t,style,r.pick(colour[form]))
 const y=a.height.y(x,z),top=y+h
 const roof=r.pick(roofMat),high=form===3&&h>56
 const old=form===1,home=form===2
 const accent=r.pick(rims)
 let low=base+y
 if(!base){
  for(let i=0;i<t.points.length;i+=2)low=Math.min(low,a.height.y(t.points[i],t.points[i+1]))
  low-=2.34
 }
 const span=t.h-base
 const ring=(high||home&&h>28)&&!isExchange(t.id)
 const fin=seed%4,clad=r.pick(zinc)
 // Use the same solid contour as the wall, or an inner contour for
 // a covered arcade that has a closed tower directly above it.
 const crown=scheme(t)
 if(!t.base&&!t.arcade&&!t.part&&h>5.1&&!crown?.bow)blockers.push(shell(t.points,low,top-(crown?.slope||0)))
 if(t.arcade===1){
  const core=arcadeCore(a,t,low,y)
  if(core)blockers.push(core)
 }
 if(crown)edges(t,spireWall(b,o,t,crown,y,low))
 else edges(t,(x,z,cx,sz,w,inner,ofs)=>{
  const x1=x+cx*w,z1=z+sz*w
  const n:V=[sz,0,-cx]
  const u=w<5?ofs:0
  // Inset supplementary volumes slightly where independent surveys share
  // a wall. Geometry, lintels and the depth pass obey the same setback.
  const display=arcadePlan(a,t,x,z,cx,sz,w,inner,ofs)
  const shift=!display&&t.part&&!t.arcade?.0053*(1+(t.seed%7)*.32):0
  const dx=shift*(t.x-x),dz=shift*(t.z-z),dx1=shift*(t.x-x1),dz1=shift*(t.z-z1)
  const bottom=display?display.y+display.height:low
  if(display&&!display.shared){
   recess(o,b,display,low)
   if(t.id===louvers)galleryWindows(b,o,display)
  }
  b.quad([x+dx,bottom,z+dz],[x1+dx1,bottom,z1+dz1],[x1+dx1,top,z1+dz1],[x+dx,top,z+dz],c,step,[u,bottom-y-base,u+w,span],n)
  if(inner)return
  if(ring&&span>5){
   const edge=(height:number,v:number,protrude:number,col:number,code:number)=>{
    const ox=n[0]*protrude,oz=n[2]*protrude
    o.quad([x+ox,height,z+oz],[x1+ox,height,z1+oz],[x1+ox,height+v,z1+oz],[x+ox,height+v,z+oz],col,code,undefined,n)
   }
   edge(top-1.62,1.65,.067,clad,F.silver)
   if(high){
    edge(top-2.122,.43,.122,accent,F.led)
    if(fin===1||fin===2){
     const mod=fin===2?33.93:22.62
     for(let j=mod;j<span-4;j+=mod)edge(y+base+j-1.,1.04,.118,clad,F.wall)
    }
   }
  }
 })
 if(!crown)ceiling(b,t,top,old?0xae6d51:roof)
 if(base>1.2){
  ceiling(b,t,low,0x545557,128,true)
  if((!t.part&&!t.arcade&&base<39&&h>base+8.7)||t.arcade===3&&!houseKind(t)){
   let last:V=[Infinity,0,Infinity]
   edges(t,(u,v,c,s,w,inner)=>{
    if(w<1.41||inner)return
    if(stationElevation(t.id,u+c*w*.5,v+s*w*.5))return
    const divisions=Math.max(1,Math.round(w/10.73))
    for(let i=0;i<divisions;i++){
     const q=(i+.198)*w/divisions
     const px=u+c*q-s*1.286,pz=v+s*q+c*1.286
     if(Math.hypot(px-last[0],pz-last[2])<5.18||!inShape(px,pz,t))continue
     if(a.cell(px,pz).streets.some(s=>s.kind<=5&&closest(s,px,pz).dist<s.width*.5+1.12))continue
     let ground=a.height.y(px,pz)-.34
     const floor=ground
     for(const t2 of a.cell(px,pz).towers){
      if(t2===t||t2.base>base||!inShape(px,pz,t2))continue
      ground=Math.max(ground,a.height.y(t2.x,t2.z)+t2.h)
     }
     const span=low-ground
     if(span<.947)continue
     last=[px,0,pz]
     const radius=Math.min(.996,.448+.029*span)
     o.cyl(px,ground+span*.5,pz,radius,span,0x7d7a74,F.silver,8,radius*.787,false)
     o.cyl(px,low-.618,pz,radius*.89,1.282,clad,F.silver,8,radius*1.672,false)
     o.cyl(px,low-1.176,pz,radius*.984,.123,0xffd589,F.led,8)
     if(ground===floor){
      o.cyl(px,ground+1.1,pz,radius*1.368,2.14,0x585b58,F.stone,8,radius*1.072)
      o.cyl(px,ground+2.245,pz,radius*1.1,.146,accent,F.led,8)
     }
    }
    const yaw=Math.atan2(s,c),half=w*.5
    o.box(u+half*c,low-.21,v+half*s,w+.16,.538,1.164,clad,F.silver,yaw)
    o.panel(u+half*c+.603*s,low-.239,v+half*s-.603*c,w,.074,yaw,0xffe7bd,F.led)
   })
  }
 }

}
function closeUp(a:Atlas,b:Batch,g:Batch,t:Tower,detailed:boolean){
 if(t.arcade===1||houseKind(t)||!detailed&&scheme(t))return
 if(isExchange(t.id)){
  if(detailed)return
  const h=a.height.y(t.x,t.z)+t.base
  edges(t,(x,z,c,s,w,inner)=>{
   if(inner)return
   const yaw=Math.atan2(s,c)
   b.place(x+c*w*.5,h,z+s*w*.5,yaw,()=>exchangeFrame(b,t,w,yaw))
  })
  return
 }
 const {seed,x,z,form,h}=t
 const style=massingStyle(t)
 const r=new RNG(seed),clad=r.pick(colour[form]),y=a.height.y(x,z),base=t.base+y
 const accent=r.pick(rims)
 const high=h>=47,silk=form===3||form===6
 const large=t.right-t.left>24&&t.bottom-t.top>24
 const finish=r.pick([0xc8ccc7,0x69645d,0x807467,0x5d656b,0xb0a694])
 const rib=r.pick([0x9ba5a9,0x555f65,0x4b514f,0xc4c6bd])
 const heritage=form===1
 const gap=r.range(3.4,6.37)
 const kind=seed%7
 const v=h-t.base
 if(v<2.74||t.base>68)return
 edges(t,(ox,oz,c,s,w,inner,ofs)=>{
  if(w<2.51||inner)return
  const ang=Math.atan2(s,c),localW=w+.04
  const corner=(ox+c*w*.5),side=(oz+s*w*.5)
  // The measured shutters, cornices and covered entrance replace the
  // procedural office bracing across this elevation only.
  if(stationElevation(t.id,corner,side))return
  // The Odeon frontage and roof have their own marquee and stage.
  if(t.id===44348658&&(corner-5574.4)*.534+(side+2028.8)*.845> -2.2)return
  // The bay below already has a canopy at its own local grade. Start
  // projecting upper floors above the *uphill* end of a long wall.
  if(detailed&&silk&&hasFront(a,t,ofs))return
  if(!detailed&&style!=='plain'){
   let sill=base
   if(!t.base&&(silk||form===2)){
    const pieces=Math.min(39,Math.ceil(w/6.27))
    for(let j=0;j<=pieces;j++){
     const u=w*j/pieces
     sill=Math.max(sill,a.height.y(ox+c*u+s,oz+s*u-c))
    }
   }
   const height=base+v-sill
   b.place(corner,sill,side,ang,()=>g.place(corner,sill,side,ang,()=>streetWall(b,g,t,style,w,height)))
   return
  }
  const top=base+v
  b.place(corner,0,side,ang,()=>{
   if(!detailed){
    if(form===2&&v>8.56&&w>5.62){
     const group=seed%4
     const deep=group===1?.66:1.276
     const col=group%2?0x39434a:0x637276
     const trim=tone(clad,.912)
     // Concrete slab, set-in non-reflective shade, then a continuous
     // balustrade. Ground and first-storey walkways are kept clear.
     const left=-w*.49
     const divisions=Math.max(1,Math.round(w/(group===3?10.8:14.33)))
     const span=.98*w/divisions
     for(let i=0;i<divisions;i++){
      const x=left+i*span
      if(span>6.2){
       b.box(x,base+v*.5+1.65,-deep*.321,.497,v-3.3,deep*.823,trim,F.wall,0,false)
       if(group===1||group===2)b.box(x+.68,base+v*.5+1.65,-deep*.432,.982,v-3.4,deep*.97,col,F.grate,0,false)
      }
     }
     for(let y=3.176*2;y<v-.6;y+=3.176*(group===0?2:1)){
      const h=base+y
      const x=group===3?sin(y*.498)*.313:0
      b.box(x,h-.16,-deep*.445,w-.271,.344,deep,trim,F.slab,0,false)
      if(group===1)continue
      b.panel(x,h+.377,-deep*.951,w-.296,.795,0,group===3?0x638b8d:col,F.darkGlass)
      if(y<v-1&&group>=2)b.box(x,h+.845,-deep*.935,w-.183,.164,.169,rib,F.silver,0,false)
     }
     b.box(0,top-.23,-.414,w+.141,.535,1.094,trim,F.slab,0,false)
     return
    }
    if(w<=4.4||!large||!high)return
    const strips=kind===1||kind===6
    if(silk&&v>14){
     if(kind<4||kind===6){
      const n=Math.min(22,Math.ceil(w/(strips?gap:gap*1.5)))
      for(let i=0;i<n;i++){
       const u=w*(i/n-.5)
       b.box(u,base+v*.5+.63,-.2,.287+kind*.052,v-1.26,.54,rib,F.silver,0,false)
       if((kind===3||kind===0)&&i%4===0)b.panel(u,base+v*.5+.38,-.493,.157,v-2,0,accent,F.led)
      }
     }
     if(kind>2){
      const levels=kind===3?22.62:30.16
      for(let i=levels;i<v-2;i+=levels){
       b.box(0,base+i-.44,-.354,localW,.824,1.12,finish,F.silver,0,false)
       if(kind===4)b.panel(0,base+i-.702,-.936,w,.13,0,accent,F.led)
      }
     }
     b.box(0,top-.38,-.3,localW,.83,.913,finish,F.silver,0,false)
    }
    return
   }
   if(t.base||w<3.18||v<4.75||arcadePlan(a,t,ox,oz,c,s,w,inner,ofs))return
   const Y=a.height.y(corner,side)
   if(silk||form===5||heritage){
    const col=heritage?tone(clad,.88):0x34383a
    const out=silk?1.427:.741
    const h=Y+(heritage?3.17:3.56)
    b.box(0,h,-out*.5,localW,.23,out+.07,col,heritage?F.stone:F.dark)
    b.box(0,h+.237,-.21,localW,.51,.448,heritage?clad:finish,F.silver)
    b.panel(0,h-.012,-out-.051,w,.063,0,heritage?0xffd093:accent,F.led)
    const count=Math.max(1,Math.round(w/(heritage?3.63:7.56)))
    for(let i=0;i<count;i++){
     const x=w*(i/count-.5)
     b.box(x,Y+1.124,-.14,.348,5.32,.369,heritage?0xecd3b1:rib,heritage?F.stone:F.silver)
     if(!heritage&&w>5.1&&i%2===0)b.tile(x+1,h-.123,-out*.647,1.46,.059,0xffe3ac,F.bulb)
    }
    if(heritage){
     b.box(0,top-.22,-.19,localW,.26,.54,0xf6d7b1,F.stone)
     b.box(0,top-.43,-.25,localW,.077,.43,0xefe3d2,F.stone)
    }
   }
  })
 })
}
function forBuildings(a:Atlas,tile:Sector,fn:(t:Tower)=>void){
 const w=cellSide
 for(let z=tile.z;z<tile.z+tile.side;z+=w)for(let x=tile.x;x<tile.x+tile.side;x+=w){
  const id=cellId(x,z)
  const area=a.cells.get(id)
  if(!area)continue
  for(const t of area.towers)if(id===cellId(t.x,t.z)&&!reliefModel.has(t.id)&&!duplicatePodium(a,t))fn(t)
 }
}
export function buildings(stream:Streams,f:Fabric,a:Atlas,words?:Lettering,leaves?:T.ShaderMaterial){
 // Each full shell belongs to exactly one band. Extra fins, balconies and
 // entrances stream independently, never leaving a hole in the skyline.
 const shell=(n:number,range:number[],bottom:number,top:number)=>{
  stream.layer(n*cellSide,range,(set,tile)=>{
   const b=new Batch(),o=new Batch()
   const blocks:Shell[]=[]
   forBuildings(a,tile,t=>{
    if(t.h<bottom||t.h>=top)return
    tower(a,b,o,t,blocks)
    if(words&&t.h>137)skySign(o,t,words,a.height.y(t.x,t.z))
   })
   if(blocks.length)set.blockers(blocks)
   set.static(b,f.walls,L.solid)
   set.district(o,f.standard,L.solid)
  },1,'tower'+n)
 }
 shell(3,[1710,2650,3540,4580],79,Infinity)
 shell(2,[863,1400,1970,2640],24,79)
 shell(1,[499,746,1040,1310],0,24)
 stream.layer(cellSide,[298,517,783,1143],(set,tile)=>{
  const b=new Batch()
  forBuildings(a,tile,t=>!isExchange(t.id)&&t.id!==103626737&&t.id!==44348658&&!scheme(t)&&furnishRoof(b,t,a.height.y(t.x,t.z)+t.h,rims[t.seed%rims.length]))
  set.district(b,f.standard,L.solid)
 },1.31,'roofs')
 for(const close of [false,true]){
  stream.layer(cellSide,close?[71,118,186,247]:[136,293,453,691],(set,tile)=>{
   const o=new Batch(),g=new Batch()
   forBuildings(a,tile,t=>closeUp(a,o,g,t,close))
   if(leaves&&g.count)set.static(g,leaves,L.garden,2)
   set.district(o,f.standard,close?L.small:L.solid)
  },close?1.41:1.29,close?'shop':'lobby')
 }
}
