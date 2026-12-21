import {DETAIL,FINE} from './render'
import {Batch,S,type V} from './geometry'
import {at,cos,lerp,sin,TAU} from './math'
import {riverMark,basin,bridgeY,bridges,deckSpan,jettyY,boatPoles,pierHalf,pierZ,deskSpot,quayTop,reed} from './riverPlan'
import type {StreetBuilder} from './roads'

const steel=0x15393d,pine=0x166663,milk=0xffeed0,stone=0xc3b198,iron=0x34505b,slate=0x29313b
const wood=0x835138,oak=0xb7734f,clay=0xe5ac74,teak=0x663a2c,red=0xd63629
const green=0x30afa3,gold=0xdf9e41,shell=0xe9d6ad,lamp=0xffbf72,sky=0x68ebe4

function abutment(b:Batch,m:Batch,x:number,y:number,z:number,tall:boolean){
 const stoneTint=tall?milk:stone
 b.box(x,-.38,z,1.317,3.273,1.491,stoneTint,S.stucco)
 b.box(x,y+.262,z,1.041,.728,1.099,stoneTint,S.stucco)
 m.box(x,y+.448,z,1.223,.194,1.316,tall?clay:milk,S.stucco)
 m.box(x,y+.859,z,1.114,.685,1.131,stoneTint,S.stucco)
 m.box(x,y+1.247,z,1.267,.145,1.386,steel,S.enamel)
 m.cyl(x,y+1.437,z,.373,.264,tall?iron:red,S.railSteel,8,.17)
 m.cyl(x,y+1.95,z,.078,.855,steel,S.railSteel)
 m.cyl(x,y+2.419,z,.198,.187,steel,0,8,.318)
 m.cyl(x,y+2.734,z,.26,.47,tall?lamp:0xffdab2,S.lamp,8,.299)
 m.cyl(x,y+3.101,z,.401,.245,steel,S.enamel,8,.088)
 m.cyl(x,y+3.278,z,.05,.181,gold,S.gilt,6)
 for(const s of [-1,1])m.box(x,y+.89,z+s*.572,.376,.387,.045,gold,S.gilt)
}

function crossing(sc:StreetBuilder,i:number){
 const q=bridges[i],a=new Batch(),b=new Batch(),c=new Batch()
 const z=q.z,w=q.wide,x=reed.x,r=deckSpan,R=q.color
 const n=48,beamColor=i?milk:R
 const point=(j:number,h:number,d:number):V=>{
  const u=x-r+2*r*j/n
  return [u,bridgeY(i,u)+h,z+d]
 }
 for(let j=0;j<n;j++){
  const p=point(j,-.141,0),v=point(j+1,-.141,0)
  a.beam(p,v,w*2.034,i?0xcca57a:0xbda98e,S.stucco,.28)
  const u=x-r+2*r*j/n
  for(let t=0;t<4;t++){
   const j0=j+t*.25,j1=j0+.233
   c.quad(point(j0,.013,w-.145),point(j1,.013,w-.145),point(j1,.013,-w+.145),point(j0,.013,-w+.145),
    (j+t)%3===1?oak:wood,S.teak,[0,0,1,2*w])
  }
  for(const s of [-1,1]){
   const d=w*s
   const rail=(layer:Batch,h:number,y:number,l:number,ink:number,width:number,thick=width,mat:number=S.enamel)=>
    layer.beam(point(j,h,l),point(j+1,y,l),width,ink,mat,thick)
   rail(a,-.27,-.27,d,beamColor,.271,.621)
   rail(a,.071,.071,d*.941,milk,.351,.149,S.stucco)
   rail(b,-.526,-.526,d+s*.136,i?sky:lamp,.045,.073,S.strip)
   rail(b,1.186,1.186,d*.973,steel,.159,.109)
   rail(b,1.246,1.246,d*.973,gold,.121,.019,S.gilt)
   rail(b,.305,.305,d*.968,beamColor,.137,.176)
   const ink=i?pine:0xe24533
   rail(b,.411,1.129,d*.966,ink,.063,.082)
   rail(c,1.129,.411,d*.972,ink,.058,.073)
   if(j%2===0){
    const [px,py,pz]=point(j,.652,d*.969)
    b.box(px,py,pz,.147,1.263,.156,beamColor,S.enamel)
    c.box(px,py+.377,pz,.173,.109,.182,gold,S.gilt)
    c.box(px,py+.642,pz,.189,.122,.189,steel,S.railSteel)
    b.box(px,py-.941,z+d+s*.131,.191,.69,.146,beamColor,S.enamel)
   }
  }
  if(j%7===0||j===24)sc.glow(at(u,z),7.68,i?0xb3e7d7:0xffb16a,.363)
 }
 for(const s of [-1,1]){
  const d=w*s
  for(const dir of [-1,1]){
   const u=x+(r-1.4)*dir
   abutment(a,b,u,bridgeY(i,u),z+d,!!i)
   sc.glow(at(u,z+d),9.51,0xffc975,.704)
  }
  b.box(x,bridgeY(i,x)-.481,z+d+s*.228,3.341,.767,.162,i?pine:teak,S.enamel)
  b.label(x,bridgeY(i,x)-.478,z+d+s*.318,3.248,.677,s>0?TAU*.5:0,riverMark+34+i)
  if(i){
   // Pair of cast-iron tied arches with brass hanger fittings.
   const rib=(k:number,y:number,off=0):V=>{
    const f=TAU*.5*k/40
    return [x-20.5*cos(f),1.527+7.423*sin(f)+y,z+d+s*off]
   }
   for(let j=0;j<40;j++){
    a.beam(rib(j,0),rib(j+1,0),.39,milk,S.stucco,.556)
    b.beam(rib(j,0,.211),rib(j+1,0,.211),.092,pine,S.enamel,.158)
    b.beam(rib(j,-.259,-.196),rib(j+1,-.259,-.196),.047,sky,S.strip,.052)
    const p=rib(j,-.17)
    if(j%2||j<3||j>37)continue
    const y=bridgeY(i,p[0])+1.234
    b.tube([p[0],y,p[2]],p,.049,steel,S.railSteel,6)
    c.cyl(p[0],y+.197,p[2],.087,.372,gold,S.gilt,8)
    b.box(p[0],p[1]+.168,p[2],.098,.641,.445,pine,S.enamel)
   }
   b.box(x,8.891,z+d-s*.24,.157,.157,.964,pine)
  }else{
   // A low lattice girder, with a round brass cap at each crossing.
   for(let j=1;j<48;j+=2){
    const [u,y,v]=point(j,.762,d*.964)
    c.tube([u,y,v-.097],[u,y,v+.097],.121,gold,S.gilt,8)
   }
   for(let j=2;j<48;j+=11){
    const [u,y,v]=point(j,1.427,d*.964)
    if(j===2||j===46)continue
    b.cyl(u,y,v,.082,.81,steel)
    c.oval(u,y+.611,v,.225,.248,.225,lamp,S.lamp,8,4)
    sc.glow(at(u,v),6.534,0xffbe74,.417)
   }
  }
 }
 sc.attach(a,0,894,x,z)
 sc.attach(b,DETAIL,305,x,z)
 sc.attach(c,FINE,112,x,z)
}

function gate(b:Batch,m:Batch,x:number,z:number,side:number){
 for(let i=-8;i<=8;i++){
  const u=x+i*1.968
  b.box(u,-.897,z,1.946,1.974,.327,wood,S.teak)
  m.box(u,-1.106,z+side*.198,.126,1.722,.193,blackwood)
 }
 for(const y of [-1.561,-.321])m.box(x,y,z+side*.243,33.15,.132,.184,iron,S.railSteel)
 for(const s of [-1,1]){
  const u=x+s*11.69
  b.box(u,-.829,z,.853,4.373,.834,stone,S.stucco)
  m.box(u,1.414,z,1.011,.185,1.023,steel,S.enamel)
  m.cyl(u,1.674,z,.218,.387,lamp,S.lamp)
  m.box(u,1.907,z,.584,.084,.573,iron)
  m.tube([u,-1.073,z+side*.428],[u,-1.073,z+side*1.491],.315,iron,S.railSteel)
 }
}
const blackwood=0x3c2b21
function rails(b:Batch,m:Batch,x1:number,z1:number,x2:number,z2:number){
 const n=Math.ceil(Math.hypot(x2-x1,z2-z1)/3.156)
 for(let i=0;i<=n;i++){
  const x=lerp(x1,x2,i/n),z=lerp(z1,z2,i/n)
  b.cyl(x,.811,z,.069,1.242,iron,S.railSteel,7)
  m.cyl(x,.376,z,.107,.32,steel,S.enamel,7)
  m.cyl(x,1.295,z,.094,.06,gold,S.gilt,7)
  if(i%3===0)m.cyl(x,1.359,z,.084,.076,lamp,S.strip,7)
 }
 for(const y of [.426,.809,1.337])b.beam([x1,y,z1],[x2,y,z2],y>1?.123:.054,y>1?teak:steel,y>1?S.teak:S.railSteel)
}
function jetty(b:Batch,m:Batch,f:Batch,sc:StreetBuilder){
 const z=pierZ,w=pierHalf
 const x0=-110.42,x1=-102.836,n=26
 for(let i=0;i<n;i++){
  const x=lerp(x0,x1,i/n),u=lerp(x0,x1,(i+1)/n)
  const a=jettyY(x),c=jettyY(u)
  b.beam([x,a-.105,z],[u,c-.105,z],w*2,i%3?oak:wood,S.teak,.206)
  m.box(u,c,z,.019,.022,w*2,teak)
  for(const s of [-1,1]){
   const d=z+s*(w-.061)
   m.beam([x,a+1.083,d],[u,c+1.083,d],.072,iron,S.railSteel)
   f.beam([x,a+.427,d],[u,c+.427,d],.048,steel,S.railSteel)
   if(i%4===0){
    m.cyl(x,a+.514,d,.058,1.162,iron,S.enamel)
    m.cyl(x,a+1.172,d,.079,.135,lamp,S.lamp)
   }
  }
 }
 m.box(x1+.03,-.861,z,.171,.277,2*w+.24,teak,S.teak)
 for(const s of [-1,1]){
  b.box(-108.21,-.893,z+s*(w+.023),4.416,2.199,.119,stone,S.stucco)
  for(let j=0;j<3;j++){
   const x=x1-j*1.38,z1=z+s*(w-.094)
   b.cyl(x,-1.292,z1,.135,3.232,teak,S.teak)
   m.cyl(x,.346,z1,.147,.183,gold,S.railSteel)
  }
  m.box(x1,.025,z+s*3.025,.107,.141,1.661,iron)
  for(const d of [2.651,3.796])m.cyl(x1,-.348,z+s*d,.067,.74,iron)
 }
 for(const k of [-3.298,-1.236,1.236,3.298]){
  f.place(x1+.275,-1.198,z+k,TAU*.25,()=>{
   f.ring([0,0,0],.359,.116,slate,S.rubber,16,true)
   f.tube([0,.319,0],[0,.435,-.12],.035,iron)
  })
 }
 const {x,z:v}=deskSpot
 // A hollow ticket kiosk, with three counter faces and a rear service door.
 for(const s of [-1,1]){
  b.box(x+s*.941,.719,v,.225,1.056,3.19,pine,S.enamel)
  b.box(x+s*.917,1.263,v,.493,.129,3.457,wood,S.teak)
  b.box(x,.719,v+s*1.466,1.882,1.056,.267,pine,S.enamel)
  b.box(x,1.263,v+s*1.378,1.784,.129,.444,wood,S.teak)
 }
 m.box(x,2.327,v-1.574,2.117,1.788,.106,milk,S.stucco)
 for(const s of [-1,1])for(const k of [-1,1])m.box(x+s*.943,2.182,v+k*1.421,.132,1.874,.132,steel)
 m.box(x,3.078,v,2.809,.283,3.882,green,S.enamel)
 m.box(x,2.929,v,2.828,.074,3.898,0xffecbe,S.lamp)
 m.box(x,3.253,v,2.413,.113,3.587,pine,S.enamel)
 for(const s of [-1,1]){
  m.box(x+s*1.098,2.652,v,.196,.59,3.289,pine,S.enamel)
  m.label(x+s*1.205,2.652,v,3.191,.523,s*TAU*.25,riverMark+28)
  m.box(x,2.732,v+s*1.602,2.34,.465,.136,steel,S.enamel)
  m.label(x,2.732,v+s*1.679,2.267,.386,s>0?TAU*.5:0,riverMark+36)
 }
 f.label(x-1.101,.817,v,2.61,.564,-TAU*.25,riverMark+33,false)
 f.poster(x+.147,2.11,v-1.511,1.023,.829,TAU*.5,2)
 m.box(x-1.061,.808,v,.057,.673,2.867,0xedd4a6,S.enamel)
 f.box(x-.497,1.611,v+1.224,.769,.534,.178,slate)
 f.box(x-.497,1.619,v+1.33,.684,.434,.043,sky,S.strip)
 f.box(x-.55,1.352,v+1.201,.694,.043,.455,iron)
 sc.glow(at(x,v),8.713,0xffdf99,.703)
}

function riversideLamp(m:Batch,f:Batch,x:number,z:number,s:number){
 m.cyl(x,.473,z,.189,.564,iron,S.enamel,8,.144)
 m.cyl(x,1.037,z,.123,.682,pine,S.enamel,8,.092)
 m.cyl(x,2.844,z,.077,3.522,iron,S.enamel,8,.059)
 m.cyl(x,4.574,z,.134,.315,gold,S.railSteel,8,.109)
 m.cyl(x,4.981,z,.256,.499,milk,S.lamp,6,.333)
 m.cyl(x,5.381,z,.477,.313,pine,S.enamel,6,.071)
 m.cyl(x,5.602,z,.047,.181,gold,S.gilt,6)
 for(let i=0;i<6;i++){
  const a=i*TAU/6,u=cos(a),v=sin(a)
  f.tube([x+.254*u,4.762,z+.254*v],[x+.332*u,5.224,z+.332*v],.025,pine,S.railSteel,5)
 }
 m.tube([x,4.198,z],[x+s*1.579,4.198,z],.061,iron,S.enamel,7)
 f.tube([x,3.652,z],[x+s*.614,4.213,z],.045,iron,S.enamel,6)
 f.tube([x+s*1.456,4.204,z],[x+s*1.456,3.908,z],.037,iron,S.enamel,6)
 const v=x+s*1.456
 m.oval(v,3.568,z,.282,.381,.282,s===1?0xff5832:0xffd079,S.lamp,9,5)
 m.cyl(v,3.186,z,.146,.089,gold,S.gilt)
 f.cyl(v,3.014,z,.048,.25,red,S.strip,6)
}

export function embankment(sc:StreetBuilder,b:Batch,m:Batch,f:Batch,g:Batch){
 const {west,east,north,south}=basin,y=quayTop
 const slab=(x0:number,x1:number,z0:number,z1:number,c:number)=>{
  g.box((x0+x1)*.5,y-.142,(z0+z1)*.5,x1-x0,.284,z1-z0,c,S.cobbles,0,false)
 }
 const l=-164.957,r=-10.045
 slab(l,r,-279.959,north,0xbbab9b)
 slab(l,r,south,-120.043,0xbdae99)
 slab(east,r,north,south,0xccaf8c)
 slab(l,-110.419,north,south,0xbba58b)
 slab(-110.422,west,north,pierZ-pierHalf,0xc6b792)
 slab(-110.422,west,pierZ+pierHalf,south,0xc6b792)
 // Corner-to-corner ribbons of limestone, interrupted for the ramps.
 for(const s of [-1,1]){
  const x=reed.x+s*16.5
  for(const [start,end] of s===-1?[[north,pierZ-pierHalf],[pierZ+pierHalf,south]]:[[north,south]]){
   b.box(x,-1.054,(start+end)*.5,.266,2.521,end-start,stone,S.granite)
   b.box(x-s*.031,.127,(start+end)*.5,.568,.244,end-start,milk,S.stucco)
   g.tile(x+s*.941,y+.012,(start+end)*.5,.329,end-start,gold,S.tactile)
   for(let j=start;j<end-.085;j+=1.84)m.box(x,.254,j,.599,.032,.034,iron)
   for(let j=start+1;j<end;j+=4.06){
    b.box(x-s*.197,-1.039,j,.491,2.356,.323,blackwood,S.teak)
    m.box(x-s*.207,-.213,j,.513,.136,.34,amberStripe,S.strip)
   }
  }
  const topZ=reed.z+s*56.151
  gate(b,m,reed.x,topZ,-s)
  rails(m,f,west,topZ,east,topZ)
  for(const z of boatPoles){
   riversideLamp(m,f,x+s*.356,z,s)
   sc.glow(at(x+s*.856,z),10.718,s>0?0xffd99d:0xffa978,.628)
  }
  let z=north
  const gaps=s<0?[bridges[0],{z:pierZ,wide:pierHalf},bridges[1]]:bridges
  for(const gap of gaps){
   rails(m,f,x+s*.109,z,x+s*.109,gap.z-gap.wide)
   z=gap.z+gap.wide
  }
  rails(m,f,x+s*.109,z,x+s*.109,south)
  for(const q of [1.479,6.177,6.694]){
   const a=x+s*q
   for(const [u,v] of [[north+1.59,-226.84],[-219.275,-197.25],[-188.654,-168.73],[-159.62,south-1.54]])
    g.tile(a,y+.009,(u+v)/2,.096,v-u,q===1.479?teak:milk,S.stucco)
  }
 }
 for(let i=0;i<bridges.length;i++)crossing(sc,i)
 jetty(b,m,f,sc)
}
const amberStripe=0xec812e
