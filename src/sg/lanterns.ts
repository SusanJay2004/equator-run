import {V} from '../geometry'
import {RNG,sin,cos,TAU} from '../math'
import {inShape,Street} from './atlas'
import {Monuments,Studio} from './atelier'
import {F} from './fabric'

const metal=0x252027,brass=0xe5b569,cream=0xffd88f
const palette=[0xea433c,0xffad31,0xd43e75,0x41c2b9,0xf3d898]
const mains=['Sago Street','Smith Street','Pagoda Street','Trengganu Street','Temple Street']
const nights=['Haji Lane','Bussorah Street','Kerbau Road','Campbell Lane','Buffalo Road']
export function lanterns(m:Monuments){
 m.site(-813,404,353,q=>cluster(q,mains,-813,404,324))
 m.site(793,-1693,285,q=>cluster(q,nights,793,-1693,218))
 m.site(-93,-2281,365,q=>cluster(q,nights,-93,-2281,389))
}

function cluster(q:Studio,names:string[],x:number,z:number,r:number){
 for(const s of q.a.streets){
  if(s.right<x-r||s.left>x+r||s.bottom<z-r||s.top>z+r||!names.includes(s.name))continue
  if(s.kind>7||s.flags&48)continue
  const hawker=mains.includes(s.name)
  const haji=s.name==='Haji Lane',arab=s.name==='Bussorah Street'
  const speed=haji?6.431:arab?12.42:hawker?9.867:15.623
  const length=q.r.length(s)
  if(length<speed*1.677)continue
  const count=Math.floor((length-3.846)/speed)
  const start=(length-(count-1)*speed)*.5
  for(let k=0;k<count;k++){
   const d=start+k*speed
   const pos=q.r.at(s,d)
   if(Math.hypot(pos.x-x,pos.z-z)>r)continue
   span(q,s,d,k,haji?1:arab?2:hawker?0:3)
  }
 }
}
// Probe both sides along the normal of the actual mapped segment.
// No string should end in the middle of a junction.
function span(q:Studio,s:Street,d:number,k:number,kind:number){
 const {a,b}=q
 const {x,y,z,yaw,dx,dz}=q.r.at(s,d)
 const narrow=kind===1,china=kind===0
 const across=(dir:number)=>{
  for(let i=narrow?1.:3.;i<12;i+=.49){
   const xx=x-dir*dz*i,zz=z+dir*dx*i
   for(const t of a.cell(xx,zz).towers){
    if(t.base>5.7||t.h<3.58||!inShape(xx,zz,t))continue
    return {width:i,h:Math.min(t.h+1.9,kind===2?8.741:7.145)}
   }
  }
 }
 const l=across(-1),r=across(1)
 if(!l||!r)return
 const w=l.width+r.width
 const base=narrow?4.694:china?6.56:kind===3?7.813:7.357
 const sag=narrow?.432:Math.min(w*.079,1.144)
 const rng=new RNG(s.index*251+k+37)
 const l0=Math.max(l.h,base+sag),l1=Math.max(r.h,base+sag)
 const span=(u:number):V=>[w*u-l.width,(1-u)*l0+l1*u-4*u*(1-u)*sag,0]
 const along=(u:number,f:(h:number)=>void)=>{
  const [a,h,c]=span(u)
  b.place(a,0,c,0,()=>f(h))
 }
 q.place(x,y,z,yaw,()=>{
  const n=Math.round(w/(narrow?.573:.817))
  for(let j=0;j<n;j++){
   b.beam(span(j/n),span((j+1)/n),.021,metal,F.rubber)
   if(!china||k%2){
    along((j+.5)/n,h=>{
     b.cyl(0,h-.063,0,.041,.142,metal,F.brass,5)
     b.oval(0,h-.167,0,.066,.087,.066,kind===3?palette[(j+k)%5]:cream,F.bulb,6,3)
    })
   }
  }
  for(const side of [0,1]){
   const [xx,high]=span(side)
   b.cyl(xx,high-1.6,0,.041,3.232,metal,F.steel,6)
  }
  if(china){
   const nn=Math.floor((w-2.5)/1.98)
   for(let j=0;j<nn;j++)along((j+1)/(nn+1),h=>{
    const height=h-(j%2?.542:.817)
    const col=(k+j)%7===0?0xffb144:0xff341d
    const rad=s.name==='Pagoda Street'?.363:.256
    b.cyl(0,(height+h)*.5,0,.019,h-height,metal,F.rubber,4)
    b.oval(0,height,0,rad,rad*.897,rad,col,F.lantern,10,7)
    for(let i=0;i<7;i++){
     const a=i*TAU/7
     const pt=(k:number):V=>[rad*cos(k)*sin(a),height+.89*rad*sin(k),rad*cos(k)*cos(a)]
     b.beam(pt(-1.14),pt(0),.017,0xd83613,F.paint)
     b.beam(pt(0),pt(1.14),.017,0xd83613,F.paint)
    }
    for(const v of [-1,1])b.cyl(0,height+v*.838*rad,0,rad*.481,.074,brass,F.brass,8)
    b.cyl(0,height-rad-.105,0,.043,.248,0xfdb945,F.strip,5,.014)
   })
   if(!(k%2))q.light(0,4.928,0,7.42,0xff682a,.87)
  }else if(kind===2){
   for(const dir of [-1,1])along(.5+dir*.306,h=>{
    const r=.531,hh=h-.847
    const star=(i:number):V=>{
     const a=i*TAU/16,s=i%2?r*.557:r
     return [s*sin(a),hh+s*cos(a),0]
    }
    b.cyl(0,h-.16,0,.012,.339,metal,F.steel,4)
    for(let i=0;i<16;i++)b.beam(star(i),star(i+1),.051,cream,F.strip)
    b.cyl(0,hh,0,.131,.351,0xf9c055,F.lantern,6)
    b.cyl(0,hh+.201,0,.132,.097,brass,F.brass,6,.025)
    b.cyl(0,hh-.201,0,.021,.097,brass,F.brass,6,.128)
   })
   q.light(0,5,0,10.372,cream,.646)
  }else if(kind===3||narrow&&k%4===1){
   for(let i=1;i<n-1;i++){
    const x=span(i/n),z=span((i+.79)/n)
    const base:V=[(x[0]+z[0])*.5,(x[1]+z[1])*.5-rng.range(.31,.52),.084]
    b.tri(x,z,base,palette[(i+k)%5],F.strip)
   }
  }
  if(narrow&&k%2)q.light(0,3.007,0,5.48,k%4===1?0xff9551:0x7dcdff,.917)
 })
}
