import {Batch,S,V,UV,Ink} from './geometry'
import {abs,at,cos,sin,TAU} from './math'
import {markUV} from './marks'
import {bays,gateCorners,galleryLine,guild,ringRadius} from './guild'
import {lampion} from './market'
import {Scenery} from './roads'
import {DETAIL,FINE,SHADE} from './render'

const clay=0xa63227,red=0xc4261b,maroon=0x671f1b,teal=0x137474,green=0x0b4d4c,gold=0xe8aa52,ivory=0xffe2b0,bronze=0x9c6b33
const granite=0xa8a196,pearl=0xe6d8ba,dark=0x281d1b,roof=0x4a5556,black=0x232123
const pi=Math.PI
// Atlas bounds in pixels. Inset the six independent ceramic appliqués to keep the gold leaf edges crisp.
const pieces=[
 [2,61,566,424],[569,2,1082,499],[1088,10,1527,459],
 [3,469,511,1021],[517,589,1159,874],[1200,467,1459,1022]
]
function carving(b:Batch,i:number,x:number,y:number,z:number,w:number,h:number,a=0,flip=false){
 const [l,t,r,d]=pieces[i]
 const uv:UV=[(flip?r:l)/1536,1-d/1024,(flip?l:r)/1536,1-t/1024]
 b.panel(x,y,z,w,h,a,0xffffff,S.porcelain,uv)
}
function plaque(b:Batch,id:number,x:number,y:number,z:number,w:number,h:number,a=0){
 b.box(x,y,z,w+.17,h+.17,.18,gold,0,a)
 b.panel(x+.108*sin(a),y,z-.108*cos(a),w,h,a,0xffffff,S.signLight,markUV(id))
}
function column(b:Batch,x:number,z:number,r:number,h:number){
 b.cyl(x,h*.5,z,r,h,red,0,12,r*.91)
 b.cyl(x,.531,z,r*1.464,.73,granite,S.sandstone,8,r*1.22)
 for(const y of [.92,1.18,h-.89,h-.474])b.cyl(x,y,z,r*1.134,.126,gold,S.neon,10)
 b.box(x,h-.08,z,3.9*r,.44,3.91*r,teal)
 b.box(x,h+.21,z,4.78*r,.16,4.47*r,bronze)
}
// Upturned ceramic hips are four matching ruled surfaces. Width and depth taper together
// at the hip so that each corner comes to a single point even on the narrow galleries.
function eaves(b:Batch,m:Batch,x:number,y:number,z:number,w:number,d:number,h:number,k:number,lift:number,tiles:Ink=roof){
 const count=w>30?20:12
 for(let edge=0;edge<4;edge++){
  const width=edge%2?d:w,depth=edge%2?w:d,ang=edge*pi/2
  const point=(u:number,t:number):V=>{
   const drift=1-(1-k)*t,dy=lift*Math.pow(abs(u),4.7)*(1-t)**2+h*t**1.67
   return [width*.5*u*drift,dy,-.5*depth*drift]
  }
  b.place(x,y,z,ang,()=>{
   for(let i=0;i<count;i++){
    const a=i/count*2-1,c=(i+1)/count*2-1
    for(let j=0;j<4;j++){
     const r=j/4,s=(j+1)/4
     const p=point(a,r),q=point(c,r),t=point(c,s),u=point(a,s)
     b.quad(p,q,t,u,tiles,S.tileRoof,[a*width*.5,r*h*1.44,c*width*.5,s*h*1.44])
     if(i===0)b.beam(p,u,.215,gold,S.neon)
     if(j===0){
      b.beam(p,q,.248,clay,0,.39)
      b.beam([p[0],p[1]+.184,p[2]],[q[0],q[1]+.184,q[2]],.111,gold,S.strip)
     }
    }
   }
   b.box(0,-.26,-depth*.36,width*.78,.87,.64,red)
   b.box(0,-.62,-depth*.36,width*.79,.119,.69,gold,S.neon)
  })
  m.place(x,y,z,ang,()=>{
   const n=Math.round(width/1.74)
   for(let i=0;i<=n;i++){
    const u=i/n*2-1,p=point(u,0)
    const c:V=[p[0]*.786,-.43,-depth*.36]
    m.beam([p[0],p[1]-.139,p[2]],c,.118,clay)
    m.box(c[0],-.47,c[2]-.21,.44,.48,1.072,teal)
    m.box(c[0],-.64,c[2]-.28,.128,.126,1.11,ivory,S.neon)
   }
   if(w>17)for(const s of [-1,1]){
    const u=point(.982*s,0)
    m.beam(u,[u[0]+s*.73,u[1]+.94,u[2]-.63],.178,gold,S.neon)
    const size=Math.min(4.3,w*.139)
    carving(m,0,s*(width*.5-size*.29),u[1]+size*.203,u[2]+.08,size,size*.637,0,s===-1)
   }
  })
 }
 b.box(x,y-.31,z,w*.766,.583,d*.76,maroon)
 b.box(x,y+h,z,w*k+.17,.25,d*k+.16,green)
}
function grandHall(b:Batch,m:Batch,f:Batch){
 const z=-44
 b.box(0,4.43,-60.14,51.2,8.84,.73,maroon)
 for(const k of [-1,1]){
  b.box(k*25.33,4.43,z,.83,8.83,32.59,clay)
  for(const x of bays)column(m,x,z+k*13.4,.456,7.69)
  b.box(0,7.93,z+k*13.4,51.67,.898,1.309,green)
  b.box(0,7.32,z+k*13.4,52,.2,1.367,gold,S.neon)
  m.box(0,7.042,z+k*13.4,51.2,.36,.765,red)
  for(let i=-3;i<=3;i++){
   if(i===0)continue
   const x=i*7.47
   carving(m,4,x,6.284,z+k*13.4,6.38,1.46)
   lampion(m,x,4.66,z+k*13.628,red,1.93)
   m.box(x,5.512,z+k*13.628,.052,1.133,.052,dark)
  }
  for(const i of [-2,-1,0,1,2]){
   const dx=k*24.86,a=k*pi/2
   m.box(dx,3.88,z+i*5.73,.14,5.723,4.98,green,S.shutter)
   m.box(dx-k*.132,3.86,z+i*5.73,.091,4.91,4.48,dark)
   carving(m,2,dx-k*.18,3.87,z+i*5.73,4.38,4.38,a)
   carving(m,2,k*25.78,4.344,z+i*5.73,4.27,4.27,a)
  }
 }
 const tiers=[[63,39,8.63,4.92,.728,2.07],[52.6,31.9,16.86,4.526,.69,1.92],[42.23,25.82,24.08,4,.63,1.7],[32.58,21.1,30.84,5.58,.326,1.43]]
 for(const [i,[w,d,y,r,k,lift]] of tiers.entries()){
  eaves(b,m,0,y,z,w,d,r,k,lift,0x355957)
  if(i<3){
   const hh=tiers[i+1][2]-y-r+.13
   b.box(0,y+r+hh*.5,z,w*k,hh,d*k,clay)
   for(let j=0;j<4;j++){
    const length=(j%2?d:w)*k,depth=(j%2?w:d)*k
    const n=Math.round(length/3.46)
    m.place(0,y+r,z,j*pi/2,()=>{
     for(let ii=0;ii<n;ii++){
      const dx=((ii+.5)/n-.5)*length
      m.box(dx,hh*.436,-depth*.5-.065,length/n-.34,hh*.66,.141,green)
      m.box(dx,hh*.438,-depth*.5-.152,length/n-.57,hh*.54,.057,ii%3===i?0xda8b43:0xa87543,S.neon)
      for(let l=-1;l<=1;l++)m.box(dx+l*.655,hh*.43,-depth*.5-.247,.12,hh*.65,.112,maroon)
      m.box(dx,hh*.566,-depth*.5-.243,length/n-.44,.083,.144,maroon)
     }
     m.box(0,.073,-depth*.5-.276,length+.433,.18,.77,gold,S.strip)
    })
   }
  }
 }
 b.box(0,36.63,z,12.74,.51,2.42,gold,S.neon)
 for(let i=-1;i<=1;i++){
  b.cyl(i*5.91,37.21,z,.56,.943,clay,0,8,.237)
  b.oval(i*5.91,37.93,z,.397,.397,.397,0xffaf37,S.strip,10,5)
 }
 carving(b,1,0,38.11,z,4.74,4.38)
 plaque(m,96,0,6.379,z+14.23,11.88,2.89,pi)
 for(const k of [-1,1]){
  carving(b,0,k*7.81,37.99,z,6.98,4.51,pi,k===1)
  m.box(k*9.85,4.16,-59.71,10.23,7.59,.388,green,S.shutter)
  carving(m,1,k*9.85,4.01,-59.489,5.44,5.338,pi,k===1)
  for(let i=0;i<3;i++)carving(m,3,k*(9.1+i*3.5),2.26,-58.2,2.17,2.31,pi)
  for(const x of [7.02,16.95,22.42]){
   m.box(k*x,4,-59.423,.5,8,.74,red)
   lampion(f,k*x,4.701,-58.6,red,1.83)
   f.cyl(k*x,6.49,-58.6,.031,3.54,black,0,6)
  }
 }
 // Drum stage, ceremonial gong, carved panels and a pair of flanking drums.
 m.box(0,.571,-53.2,14.5,.772,5.47,maroon,S.teak)
 m.box(0,.96,-53.2,14.93,.149,5.574,gold)
 m.tube([0,3.443,-54.122],[0,3.443,-53.806],2.148,bronze,0,32)
 m.tube([0,3.443,-53.803],[0,3.443,-53.714],1.959,gold,0,32)
 m.tube([0,3.443,-53.71],[0,3.443,-53.46],.67,bronze,0,24,.52)
 m.box(0,6.193,-54,7.74,.365,.416,teal)
 for(const k of [-1,1]){
  m.box(k*3.14,3.54,-54,.36,5.03,.311,clay)
  m.cyl(k*5.35,1.52,-52.62,.8,.93,dark,0,10,.62)
  m.cyl(k*5.35,2.28,-52.62,1.03,1.09,red,0,18,1.2)
  m.cyl(k*5.35,2.86,-52.62,1.21,.099,pearl,0,18)
  for(let i=0;i<18;i++){
   const a=i*TAU/18
   f.box(k*5.35+1.203*cos(a),2.733,-52.62+1.203*sin(a),.09,.09,.09,gold,S.neon)
  }
 }
}

function wing(b:Batch,m:Batch,f:Batch,k:number){
 const x=k*42.86
 for(const [z,len] of [[-33.57,60.91],[26.26,46.64]]){
  b.box(x,2.612,z,.82,5.169,len,pearl,S.wall)
  b.box(x,.726,z,1.03,1.32,len,0x797167,S.brick)
  b.box(x,5.38,z,1.78,.436,len,green)
  b.box(x,5.225,z,1.49,.216,len,clay)
  b.box(x,5.72,z,1.15,.286,len,roof)
 }
 for(let i=-6;i<=5;i++){
  if(!i)continue
  const z=i*8.58
  for(const s of [-1,1]){
   b.box(x+s*.433,3.174,z,.18,3.34,3.48,teal,S.shutter)
   carving(m,2,x+s*.54,3.22,z,3.24,3.24,s*pi*.5)
  }
 }
 // Two open moon gates connect the side streets to the courtyard.
 m.place(x,0,0,pi*.5,()=>{
  m.box(0,6.26,0,9.3,.48,1.48,red)
  m.box(0,6.668,0,9.74,.43,1.99,green)
  for(const s of [-1,1]){
   m.ring([0,2.124,s*.446],3.573,.309,maroon,0,35,true,-.61,pi+.61)
   m.ring([0,2.124,s*.476],3.348,.111,bronze,S.strip,35,true,-.628,pi+.628)
   plaque(m,102,0,6.04,s*.766,3.74,.89,s===1?pi:0)
   for(const t of [-1,1])lampion(m,t*4.34,5.074,s*1.018,red,1.41)
  }
 })
 eaves(b,m,k*35.45,6.29,0,9.43,65.56,1.97,.41,.891)
 for(const z of galleryLine){
  for(const p of [32.3,38.55])column(m,k*p,z,.252,5.77)
  m.box(k*35.45,5.485,z,6.69,.297,.366,teal)
  lampion(m,k*35.45,4.586,z,red,1.52)
 }
 for(const t of [-1,1]){
  const u=t>0?49:-64
  b.box(k*25.09,2.516,u,35.58,5.16,.829,pearl,S.wall)
  b.box(k*25.09,.779,u,35.58,1.18,1.03,0x797167,S.brick)
  b.box(k*25.09,5.422,u,35.58,.87,1.69,green)
  for(const a of [15.82,23.45,31.15,38.78]){
   for(const side of [-1,1]){
    m.box(k*a,3.082,u+.443*side,4.5,3.16,.183,maroon)
    m.box(k*a,3.082,u+.546*side,4.24,2.89,.041,teal,S.shutter)
    carving(m,4,k*a,3.082,u+.59*side,4.2,2.32)
   }
  }
  const tz=t*41.53
  b.box(k*35.5,5.235,tz,9.78,10.47,9.76,red,S.wall)
  eaves(b,m,k*35.5,6.89,tz,13.56,13.6,1.714,.697,1.233)
  eaves(b,m,k*35.5,11.36,tz,12.84,12.84,3.66,.097,1.58)
  b.cyl(k*35.5,15.184,tz,.388,1.643,gold,S.neon,8,.027)
  for(let i=0;i<4;i++)m.place(k*35.5,0,tz,i*pi/2,()=>{
   for(const v of [-1,0,1]){
    m.box(v*2.681,3.32,-4.953,2.462,4.62,.192,maroon,S.shutter)
    carving(m,2,v*2.681,3.436,-5.059,2.322,2.322)
    m.box(v*2.92,9.416,-4.955,2.31,1.628,.18,ivory,S.lamp)
    m.box(v*2.92,9.416,-5.104,.124,1.85,.238,clay)
   }
  })
 }
 for(const v of [-1,1]){
  const a=k*19.36,z=v*18
  m.cyl(a,.571,z,.739,.816,granite,S.sandstone,8,.67)
  m.cyl(a,2.282,z,.255,2.84,bronze,0,8,.164)
  m.box(a,3.996,z,.987,1.459,.984,0xffb658,S.lamp)
  for(const s of [-1,1]){
   for(const q of [-1,1])f.box(a+s*.5,3.991,z+q*.5,.09,1.56,.088,dark)
   m.box(a,3.991+.736*s,z,1.512,.15,1.517,green)
  }
  m.cyl(a,5.09,z,1.151,.665,teal,0,4,.198)
 }
}
export function buildGuild(sc:Scenery){
 const b=new Batch(),m=new Batch(),f=new Batch()
 b.place(guild.x,0,guild.z,0,()=>m.place(guild.x,0,guild.z,0,()=>f.place(guild.x,0,guild.z,0,()=>{
  grandHall(b,m,f)
  wing(b,m,f,1);wing(b,m,f,-1)
  b.tile(0,.202,-7.516,85.63,112.735,0xc4b59e,S.sandstone)
  b.tile(0,.21,-44,51.33,34,0xaa703e,S.teak)
  b.tile(0,.224,60.5,16.4,26,pearl,S.sandstone)
  for(const k of [-1,1])b.tile(k*49,.223,0,14,8.2,pearl,S.sandstone)
  // The sparring circle is an inlaid stone medallion, flush with the playable floor.
  m.cyl(0,.189,0,ringRadius+.55,.061,0x854039,0,64)
  m.cyl(0,.208,0,ringRadius,.069,0x363b44,0,64)
  for(const [r,t,hue] of [[.92,.053,bronze],[1.21,.051,bronze],[ringRadius-.19,.084,ivory],[ringRadius+.45,.063,gold]]){
   m.ring([0,.251,0],r,t,hue,0,64)
  }
  for(let i=0;i<24;i++){
   const a=i*TAU/24
   m.tile((ringRadius+.19)*cos(a),.263,(ringRadius+.19)*sin(a),.456,.233,i%3===0?ivory:bronze,0,a)
  }
  for(let i=0;i<8;i++)m.place(0,0,0,i*pi/4,()=>{
   for(let j=0;j<3;j++)for(const k of [-1,1]){
    const gap=((i>>j)&1)?.004:.124
    m.tile(k*(.358+gap),.255,-(3.646+j*.27),.718-gap,.101,bronze)
   }
  })
  eaves(b,m,0,8.34,49,25.86,11.74,3.637,.428,1.99)
  for(const k of [-1,1]){
   for(const s of [-1,1]){
    column(m,k*8.87,49+s*2.8,.481,7.82)
    column(m,k*3.84,49+s*2.8,.458,7.82)
    carving(m,4,k*6.353,6.17,49+s*2.864,3.99,1.94)
    lampion(m,k*6.353,4.59,49+s*2.865,red,1.87)
    carving(m,5,k*8.81,5.41,49+s*3.434,1.36,2.972)
   }
   m.box(0,7.388,49+k*2.836,20.86,1.201,.845,green)
   plaque(m,k===1?96:98,0,7.128,49+k*3.293,7.21,1.887,k===1?pi:0)
   carving(m,0,k*5.953,13.27,49,5.338,3.421,pi,k===1)
   for(const z of [-23,24,39]){
    const point=(i:number):V=>[k*(i/11*31.12),7.61-1.994*sin(i/11*pi),z]
    for(let i=0;i<=11;i++){
     const p=point(i)
     if(i>0)m.beam(point(i-1),p,.033,black)
     if(i||k>0)lampion(m,p[0],p[1]-.37,p[2],i%3?red:0xff9c35,1.44)
    }
   }
  }
  carving(m,1,0,13.04,49,3.06,3.17,pi)
  // Matching roof-ridge ornaments look down on the two night market gates.
  for(const z of gateCorners){
   for(const k of [-1,1]){
    carving(m,0,-85+6.71*k,12.32,z-guild.z,6.516,4.182,pi,k===1)
    carving(m,2,-85+7.535*k,8.075,z-guild.z+.64,1.97,1.97)
    carving(m,2,-85+7.535*k,8.075,z-guild.z-.64,1.97,1.97)
   }
   carving(m,1,-85,12.52,z-guild.z,4.36,4.16)
  }
 })))
 for(const k of [-1,1]){
  for(const x of [12,19,26])sc.glow(at(guild.x+x*k,guild.z-30.294),17,0xff792d,.77)
  for(const z of [-18,18])sc.glow(at(guild.x+k*19.36,guild.z+z),18,0xff9441,.799)
  for(const z of galleryLine)sc.glow(at(guild.x+k*35.45,guild.z+z),12,0xff6033,.579)
  sc.glow(at(guild.x+k*6.94,guild.z+49),17,0xff7637,.91)
  sc.glow(at(guild.x+k*9.91,guild.z-53),18,0xffac57,.72)
 }
 sc.glow(guild,22,0xffd594,.65)
 sc.shade(at(guild.x,guild.z-44),69,47,.76)
 sc.attach(b,0,1292,guild.x,guild.z)
 sc.attach(m,DETAIL,518,guild.x,guild.z)?.layers.enable(SHADE)
 sc.attach(f,FINE,188,guild.x,guild.z)
}
