import {Batch,V,UV,tone} from '../geometry'
import {lerp} from '../math'
import {G,label} from './bodies'
import {daylight} from './coach'
import {sculpt,pi} from './loft'
import {Lettering} from './wordmarks'
import type {Envelope} from './vehicleSize'

type Plane=(t:number,v:number)=>V
type Side=(k:number,s:number,y:number,delta?:number)=>V
const blue=0x143062,cyan=0x58d8fb,graphite=0x18222c
function tex(b:Batch,w:Lettering,title:string,p:Plane,rev:boolean,c=daylight,n=12){
 const uv=w.map.get(title)
 if(!uv)return
 const coords:UV=rev?[uv[2],uv[1],uv[0],uv[3]]:uv
 sculpt(b,p,n,4,c,G.letters,rev,coords)
}

export function service(b:Batch,w:Lettering,k:number,x:number,z:number,side:Side,d:Envelope,lod:number){
 const near=lod===0,patrol=d.model===6,h=patrol?.286:.25
 const mask=(t:number,v:number,height=0)=>{
  const u=lerp(x,z,t),line=.299+.108*t*t
  return side(k,u,line+v*h,.013+height)
 }
 const run=(a:number,r:number,from:number,to:number,c:number,layer=.003)=>{
  sculpt(b,(u,v)=>mask(lerp(from,to,u),a+v*r,layer),near?20:9,1,c,G.matte,k>0)
 }
 sculpt(b,(u,v)=>mask(u,v),near?26:13,near?7:4,patrol?blue:0x173048,G.matte,k>0)
 run(.921,.08,0,1,patrol?0x3fc2fe:0x79fce1)
 run(.02,.051,0,1,0xe3f0f6)
 if(lod>1)return
 if(patrol){
  for(let j=0;j<4;j++){
   const art=(u:number,v:number)=>mask(.618+.079*j+.055*u+.054*v,v*.756+.09,.009)
   sculpt(b,art,4,3,j%2?0x1b5484:0x2c86be,G.matte,k>0)
  }
  tex(b,w,'POLICE',(u,v)=>mask(lerp(.052,.449,u),.171+v*.66,.012),k>0)
  tex(b,w,'7070',(u,v)=>mask(lerp(.694,.875,u),.25+v*.43,.016),k>0,0xdbeefa)
  if(near){
   for(const t of [.489,.524]){
    sculpt(b,(u,v)=>mask(t+u*.017+.054*v,v*.756+.09,.008),2,2,0xe4f2fb,G.matte,k>0)
   }
  }
 }else{
  tex(b,w,'TAXI',(u,v)=>mask(lerp(.09,.384,u),.122+v*.706,.011),k>0)
  if(near){
   for(let j=0;j<13;j++)for(let v=0;v<2;v++)if((j+v)%2===0){
    sculpt(b,(a,c)=>mask(.526+(j+a)*.034,.159+.283*(c+v),.009),1,1,0x8ae7df,G.matte,k>0)
   }
  }
 }
}

export function lightbar(b:Batch,w:Lettering,d:Envelope,lod:number){
 const y=d.height+.092,near=lod===0
 const floor=y-.063
 if(d.model===5){
  b.box(0,floor,.04,.591,.042,.248,graphite,G.dark)
  b.box(0,y,.04,.532,.144,.203,0x153130,G.glass)
  for(const k of [-1,1]){
   b.box(k*.27,y,.04,.032,.113,.186,0x19cb84,G.lamp)
   if(lod<2){
    label(b,w,'TAXI',0,y,.04+k*.106,.396,.126,k>0?pi:0,0x88ffd2)
    b.box(0,y+.074,.04,.513,.007,.181,0x20574f,G.dark)
   }
  }
  return
 }
 b.box(0,floor+.018,.046,1.036,.024,.23,graphite,G.dark)
 b.box(0,y,.046,.913,.069,.191,0x0b1122,G.dark)
 b.box(0,y+.039,.046,1.031,.012,.232,0x485062,G.silver)
 b.box(0,y,.046,.191,.072,.222,0x313b44,G.dark)
 for(const k of [-1,1]){
  const ink=k===1?0x0865ff:0xff0c1e,tag=k===1?G.blue:G.red
  b.box(k*.411,floor-.01,.046,.079,.081,.163,0x151820,G.dark)
  b.box(k*.486,y,.046,.075,.058,.219,ink,tag)
  for(const e of [-1,1]){
   const n=near?7:lod===1?3:1
   for(let j=0;j<n;j++){
    const x=k*(.092+.366*(j+.5)/n)
    b.box(x,y,.046+e*.103,.36/n*(near?.81:.974),.058,.028,ink,tag)
    if(near)b.box(x,y+.013,.046+e*.12,.355/n*.731,.011,.005,tone(ink,1.179),tag)
   }
   if(near){
    b.box(k*.052,y,.046+e*.113,.063,.044,.015,0x0a1622,G.glass)
    b.oval(k*.052,y,.046+e*.123,.012,.012,.005,cyan,G.lamp,6,3)
   }
  }
 }
}
