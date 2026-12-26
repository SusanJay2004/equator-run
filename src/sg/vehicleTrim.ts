import {Batch,V,add,between} from '../geometry'
import {lerp,sin,cos,TAU} from '../math'
import {pipe,pi,sculpt} from './loft'
import {black,alloy,chalk,carbon,offset} from './coach'
import {G} from './bodies'
import type {Envelope} from './vehicleSize'
import {Lettering} from './wordmarks'

type Face=(u:number,v:number,extra?:number)=>V
type Loft=(u:number,v:number)=>V
const mould=0x171b23,brushed=0xa6abb1,slate=0x474758
export function valance(b:Batch,d:Envelope,lod:number,face:Face){
 const id=d.model,near=lod===0,medium=lod<2,sport=id===17,heritage=id===4
 const step=id===1||id===16||id===7
 const bed=(u:number,v:number):V=>{
  const x=.947*(2*u-1)
  const upper=(step?.281:sport?.376:.171)+(sport?-.111:.043)*Math.abs(x)**2
  return face(x,lerp(.026,upper,v),.028+.018*v)
 }
 sculpt(b,bed,near?32:medium?17:8,medium?3:1,heritage?0x53505b:mould,G.dark)
 if(!medium)return
 pipe(b,t=>bed(t,.913),near?27:13,sport?.009:.014,step?slate:heritage?alloy:carbon,step||heritage?G.silver:G.dark,5)
 for(const k of [-1,1]){
  if(step){
   const skid=(u:number,v:number)=>face(k*(.584-.079*v)*u,.051+v*.173,.065)
   sculpt(b,skid,10,2,0x777f8a,G.silver,k<0)
   if(near)for(let j=0;j<4;j++)pipe(b,t=>offset(skid((j+.5)/4,t),0,0,.006),3,.007,mould,G.dark,4)
  }
  if(heritage||sport){
   for(const t of heritage?[.726]:[.564,.733]){
    const end=face(t*k,sport?.141:.154,sport?.054:.072)
    const reach=add(end,[0,0,.039])
    b.tube(add(end,[0,0,-.132]),reach,.076,brushed,G.silver,near?17:8,.066)
    b.tube(reach,add(reach,[0,0,.002]),.055,black,G.rubber,near?14:7,.055)
    if(near){
     b.tube(add(reach,[0,0,.003]),add(reach,[0,0,.006]),.043,0x08070b,G.dark,14)
     pipe(b,u=>add(reach,[.063*cos(TAU*u),.063*sin(TAU*u),.001]),16,.0046,0xa4a0a7,G.silver,4)
    }
   }
  }
  if(sport)for(const x of [.11,.251,.378,.86]){
   const p=face(k*x,.173,.025)
   b.box(...p,.019,.164,.114,black,G.dark,-k*.086)
  }
  if(near&&!heritage){
   pipe(b,u=>face(k*(.638+.227*u),step?.258:.197,.049),5,.012,0x8f0a0f,G.matte,5)
  }
 }
 if(!step&&!sport&&!heritage){
  pipe(b,u=>face((u-.5)*1.625,.181,.041),near?25:11,.0074,brushed,G.silver,4)
 }
}

export function wing(b:Batch,d:Envelope,lod:number,deck:Loft){
 const fast=d.model===17,near=lod===0
 if(!fast&&d.model!==6&&d.model!==2)return
 const base=(t:number)=>deck(.5+(t-.5)*(fast?.935:.858),.207)
 const foil=(u:number,v:number):V=>{
  const edge=Math.pow(Math.abs(u*2-1),3)
  const high=(fast?.171:.044)+.021*edge
  return add(base(u),[0,high-.056*v+.027*(v-.41)**2+.017*edge,(fast?.104:.048)-(fast?.223:.112)*v-.058*edge])
 }
 sculpt(b,foil,near?26:9,near?5:2,carbon,G.dark,true)
 if(lod===2){b.beam(foil(.333,0),foil(.667,0),.015,0xb2090d,G.brake);return}
 const lower=(u:number,v:number)=>add(foil(u,v),[0,-.021,0])
 sculpt(b,lower,near?19:9,3,black,G.dark)
 for(const k of [0,1]){
  sculpt(b,(t,v)=>between(foil(t,k),lower(t,k),v),near?21:9,1,k?mould:0x222936,G.dark)
  const t=k?.782:.218
  const seat=add(base(t),[0,-.021,0])
  b.beam(seat,foil(t,.419),.044,carbon,G.dark,.076)
  if(fast){
   const edge=(u:number,v:number)=>add(foil(k,u),[k?.002:-.002,(v-.5)*(.081+.056*sin(pi*u)),.019-u*.035])
   sculpt(b,edge,8,2,0x1b2330,G.dark)
   if(near)pipe(b,t=>edge(t,1),9,.005,alloy,G.silver,4)
  }
 }
 pipe(b,u=>add(foil(.333+.334*u,0),[0,-.01,.003]),12,.006,0xb2090d,G.brake,4)
}

export function hatch(b:Batch,d:Envelope,lod:number,wind:Loft,roof:Loft){
 const van=d.model===7,near=lod===0
 if(!van&&d.model!==1&&d.model!==16&&d.model!==15)return
 const cap=(u:number,v:number):V=>{
  const p=roof(u,.967)
  return add(p,[0,.016-.028*v,.028+v*(van?.154:.196)])
 }
 const n=near?19:8
 sculpt(b,cap,n,2,van?chalk:mould,van?G.paint:G.dark,true)
 sculpt(b,(u,v)=>add(cap(u,1),[0,-v*.047,0]),n,1,mould,G.dark)
 if(lod===2)b.beam(cap(.297,1),cap(.703,1),.021,0xab1010,G.brake)
 if(lod<2){
  pipe(b,t=>add(cap(.297+.406*t,1),[0,-.019,.006]),8,.011,0xab1010,G.brake,4)
  if(van){
   pipe(b,t=>add(wind(.5,t),[0,0,.003]),10,.006,black,G.dark,5)
   for(const k of [-1,1]){
    const box=(t:number,v:number)=>add(wind(.5+k*(.034+.426*t),.146+.676*v),[0,0,.009])
    for(const e of [0,1]){
     pipe(b,t=>box(e,t),7,.0063,slate,G.dark,4)
     pipe(b,t=>box(t,e),7,.0063,slate,G.dark,4)
     const p=box(1,.074+.743*e)
     b.box(...p,.069,.111,.039,0x4d525e,G.silver)
    }
   }
   b.box(...add(wind(.429,.092),[0,0,.021]),.166,.064,.042,mould,G.dark)
  }else if(near){
   pipe(b,u=>add(wind(.492+.308*u,.096+.039*u),[0,0,.021]),8,.013,black,G.dark,5)
   pipe(b,u=>add(wind(.575+.368*u,.093+.067*u),[0,0,.026]),10,.008,black,G.dark,4)
  }
 }
}

export function freight(b:Batch,w:Lettering,window:Loft,k:number,near:boolean){
 const panel=(u:number,v:number)=>offset(window(.403+.546*u,.068+.829*v),k*.009)
 for(const j of [0,1]){
  pipe(b,t=>panel(j,t),8,.007,slate,G.dark,4)
  pipe(b,t=>panel(t,j),11,.007,slate,G.dark,4)
 }
 pipe(b,t=>offset(panel(t,.231),k*.009),13,.036,brushed,G.silver,5)
 pipe(b,t=>offset(panel(t,.231),k*.036),13,.017,mould,G.dark,5)
 if(!near)return
 for(let i=0;i<3;i++){
  const a=.571+.071*i,y=.468
  sculpt(b,(u,v)=>add(panel(a+.054*u+.091*v,y+.268*v),[k*.014,0,0]),3,2,i===2?0xfb7930:0x162538,G.matte,k>0)
 }
 const uv=w.map.get('AIR   LINK')
 if(uv)sculpt(b,(u,v)=>add(panel(.061+.478*u,.438+.268*v),[k*.018,0,0]),11,3,0xf2fcff,G.letters,k>0,k<0?uv:[uv[2],uv[1],uv[0],uv[3]])
}
