import {amber,amY,terraceY,roofNorth,roofSouth,terraceZ,roofBeds,gardens,ends,
 tierY,tierZ,tierCount,plinth,tierPitch,doorGap,doorway,shopU,faces,unitSpan} from './amberPlan'
import {amSign,amBay,board} from './amberInk'
import {vitrine} from './amberStores'
import {Batch,S,type V} from './geometry'
import {DETAIL,FINE} from './layers'
import {RNG,cos,sin} from './math'
import {shrub} from './plantKit'
import type {StreetBuilder} from './roads'

const concrete=0xd7bea0,sand=0xe5cba1,bleach=0xf3e3c9,deep=0x5d3d34,wire=0x435053,teal=0x386666
const ochre=0xe7a641,cream=0xffefd6,black=0x1c2830,red=0xc74020,ink=0x321d20,neon=0xffad46
const coral=0xf37837,chrome=0x95a6aa,gilt=0xe5b25c
const colors=[0xe77132,0xc5542f,0xc96735,0xd4a038,0xe99424,0xedaa4f,0xb43f28,0x6d8872]
const linen=[0x3f647a,0xa22619,0xfadfd6,0xf2c083,0xffad52,0x4f8978]
const half=Math.PI*.5
function emblem(b:Batch,x:number,y:number,z:number,a:number,size:number){
 b.place(x,y,z,a,()=>{
  b.tube([0,0,-.17],[0,0,.039],size,ink,S.pebble,30)
  for(let i=0;i<4;i++){
   const w=(1.27-.254*i)*size
   b.box((.635-.5*w/size)*size,(i-1.5)*size*.317,-.247,w,.221*size,.241,neon,S.neon)
  }
  b.ring([0,0,-.223],size*.917,.145,ochre,S.bronze,36,true)
 })
}
function balcony(b:Batch,m:Batch,g:Batch,i:number,k:number,r:RNG){
 const s=109.3/18,x=(i+.5)*s-54.65,y=tierY(k),z=tierZ(k)
 const hue=r.pick(colors)
 if(i%3===0||r.chance(.87)){
  b.box(x,y+.634,z-.228,s-.11,.864,.361,r.chance(.612)?concrete:hue,S.pebble)
  m.box(x,y+.565,z-.033,s-.279,.493,.065,hue,S.enamel)
 }else for(let q=0;q<3;q++)m.box(x,y+.328+q*.337,z-.122,s-.141,.095,.134,black)
 m.box(x,y+1.16,z-.244,s-.12,.122,.513,cream,S.pebble)
 const wall=x-s*.5
 m.box(wall,y+.891,z-1.911,.159,1.595,3.653,concrete,S.pebble)
 m.box(wall,y+2.412,z-3.344,.223,2.094,1.474,concrete,S.pebble)
 // Frames are independent of the procedural window pattern at long range.
 m.panel(x,y+1.763,z-3.577,s-.286,2.936,Math.PI,(r.int(8)<<16)+(r.int(255)<<8),S.parlour)
 for(const v of [-1,0,1])m.box(x+v*1.432,y+1.784,z-3.493,.093,3.106,.1,black)
 m.box(x,y+2.646,z-3.492,s-.24,.064,.098,black)
 m.box(x,y+3.239,z-3.478,s-.15,.287,.928,bleach,S.pebble)
 if(r.chance(.51))m.box(x,y+3.071,z-3.138,2.691,.058,.086,0xffc77c,S.lamp)
 if(r.chance(.32)){
  for(const sign of ends)m.box(x+sign*2.685,y+2.115,z-1.107,.065,2.327,.081,wire)
  const c=r.chance(.73)?hue:teal
  for(let j=0;j<4;j++)m.box(x,y+3.252-j*.093,z-3.013+j*.604,s-.646,.131,.63,c,S.enamel)
  m.box(x,y+2.769,z-1.107,s-.665,.359,.113,c,S.canopy)
 }else if(r.chance(.39)){
  m.beam([wall+.12,y+2.558,z-1.317],[wall+s-.108,y+2.558,z-1.317],.051,chrome,S.railSteel)
  for(let j=0;j<3;j++){
   const height=r.range(.801,1.383)
   m.box(wall+.857+j*1.118,y+2.553-height*.5,z-1.34,.854,height,.04,r.pick(linen),S.cloth)
  }
 }else if(r.chance(.42)){
  m.box(x-1.204,y+1.438,z-2.711,1.391,1.186,.876,bleach,S.enamel)
  m.box(x-1.204,y+1.438,z-2.256,1.161,.934,.055,wire,S.grate)
 }
 if(r.chance(.79)){
  const pos=x+r.range(-1.539,1.539)
  m.box(pos,y+1.253,z-.614,1.682,.377,.692,deep,S.pebble)
  for(let j=0;j<2;j++)shrub(g,pos+j*.849-.42,z-.616,r,4+r.int(4),r.range(.717,1.671),y+1.287)
 }
}
function stepped(b:Batch,m:Batch,g:Batch){
 const r=new RNG(113377)
 for(let k=0;k<tierCount;k++){
  const z=tierZ(k),y=tierY(k)
  b.box(0,y+1.72,z-12.416,109.644,3.552,17.571,k%3===1?0xd2b895:0xdbcaac,S.condo)
  b.box(0,y-.051,z-10.671,110.973,.441,21.567,bleach,S.pebble)
  b.box(0,y-.161,z+.134,110.848,.165,.136,deep,S.pebble)
  b.box(0,y+.825,z-21.354,110.092,1.108,.423,sand,S.pebble)
  b.box(0,y+1.41,z-21.52,110.394,.12,.164,wire)
  b.box(0,y-.349,z-21.348,110.437,.37,.42,k%3===0?red:ochre,S.pebble)
  for(let j=0;j<18;j++)balcony(b,m,g,j,k,r)
  for(const s of ends){
   b.box(s*54.783,y+.843,z-2.23,.384,1.771,4.283,concrete,S.pebble)
   b.box(s*54.85,y+1.862,z-12.536,.496,3.537,17.391,sand,S.pebble)
   m.box(s*55.112,y+2.193,z-14.017,.115,1.096,11.67,wire,S.grate)
  }
 }
 // Raking beams are continuous from plinth to penthouse on both returns.
 for(const s of ends){
  for(const dx of [54.76,55.797]){
   const x=dx*s
   b.beam([x,plinth+.412,tierZ(0)+.741],[x,tierY(tierCount)+.13,tierZ(tierCount)+.741],1.13,concrete,S.pebble,1.811)
   m.beam([x+s*.528,plinth+1.198,tierZ(0)+1.041],[x+s*.528,tierY(tierCount)+.916,tierZ(tierCount)+1.041],.163,cream,S.enamel,.39)
  }
  b.beam([s*54.88,plinth,13.516],[s*54.88,terraceY-1.693,-33.625],1.49,concrete,S.pebble,1.736)
  b.box(s*60.63,(terraceY+plinth+3.913)*.5,terraceZ,9.386,terraceY-plinth+6.708,16.961,sand,S.pebble)
 }
}

function pylon(b:Batch,m:Batch,s:number){
 const x=60.631*s,y=terraceY,h=y-plinth
 const top=y+5.333,outer=s*65.342
 b.box(x,top-.246,terraceZ,9.955,.613,17.669,cream,S.pebble)
 b.box(outer,(y+plinth)*.5,terraceZ,.213,h,2.658,deep,S.pebble)
 for(const dir of ends){
  b.box(outer,(y+plinth)*.5,terraceZ+dir*5.023,.664,h+1.559,.918,bleach,S.pebble)
  b.box(outer+s*.325,(y+plinth)*.5,terraceZ+dir*5.021,.11,h,.177,neon,S.lamp)
  const v=terraceZ+dir*8.548
  b.box(x,(plinth+y)*.5,v,4.204,h-.174,.277,black,S.glass)
  b.box(x+s*3.121,(plinth+y)*.5,v,.554,h+.072,.652,deep,S.pebble)
  for(let i=0;i<13;i++)m.box(x,y-i*tierPitch,v+.134*dir,5.041,.344,.315,concrete,S.pebble)
 }
 b.box(outer+s*.149,y-1.647,terraceZ,.659,10.817,9.296,concrete,S.pebble)
 emblem(b,outer+s*.527,y-.75,terraceZ,s*half,3.622)
 b.label(outer+s*.54,y-5.203,terraceZ,6.021,1.442,s*half,board+1)
 b.box(x,y-.617,terraceZ+8.652,8.147,10.566,.591,concrete,S.pebble)
 emblem(b,x,y,terraceZ+8.992,Math.PI,3.011)
 b.label(x,y-4.014,terraceZ+8.978,6.941,1.579,Math.PI,board+39)
 // A scissor stair is visible against the inboard face of each service core.
 for(let k=0;k<12;k++){
  const level=plinth+k*tierPitch
  const a=x+s*2.851*(k%2?-1:1),v=terraceZ-9.861
  b.box(a,level-.042,v,3.516,.331,3.25,bleach,S.pebble)
  const p=(j:number,d:number):V=>[a+(x-a)*j*2,level+j*tierPitch+d,v-1.162]
  b.beam(p(0,-.082),p(1,-.082),2.012,concrete,S.pebble,.324)
  m.beam(p(0,.439),p(1,.439),.148,k%3===0?red:ochre,S.enamel,.813)
  m.beam(p(0,1.152),p(1,1.152),.087,wire,S.railSteel)
  for(let j=0;j<=8;j++){
   const [u,y,z]=p(j/8,.611)
   m.box(u,y,z,.055,1.165,.068,wire)
   if(j!==8)m.box(u,y-.615,z+.664,.695,.287,1.429,concrete,S.pebble)
  }
  m.box(a,level+1.782,terraceZ-8.855,1.094,.061,.122,cream,S.lamp)
 }
}
function rear(b:Batch,m:Batch){
 b.box(0,plinth+5.074,-11.17,107.212,11.11,16.031,0x557679,S.office)
 b.box(0,plinth+2.043,-1.145,109.19,5.001,9.261,deep,S.pebble)
 b.box(0,plinth+10.514,-10.625,110.56,.441,19.961,concrete,S.pebble)
 for(let i=-4;i<=4;i++){
  const x=i*12.496
  b.box(x,plinth+7.035,-19.363,1.832,14.142,2.042,sand,S.pebble)
  b.beam([x,plinth+2.64,-19.13],[x,tierY(9)-.175,tierZ(9)-20.582],1.298,concrete,S.pebble,1.737)
  b.beam([x,plinth+12.94,-17.119],[x,tierY(7)-.095,tierZ(7)-20.859],1.084,sand,S.pebble,1.325)
  b.beam([x,plinth+10.23,-5.106],[x,tierY(10)+.083,tierZ(10)-13.321],1.182,concrete,S.pebble,1.183)
  for(let k=0;k<5;k++)m.box(x-4,plinth+13.241,-3.571-k*2.431,2.328,.821,1.494,wire,S.grate)
 }
 for(const s of ends){
  b.beam([51.53*s,plinth+1.241,-28.116],[51.53*s,plinth+27.138,-12.847],2.071,bleach,S.pebble,1.776)
  b.beam([34.81*s,plinth-.531,-31.176],[34.81*s,tierY(9),-21.887],1.767,sand,S.pebble,2.033)
  b.box(28*s,plinth+1.048,-28.9,14.729,2.153,6.891,teal,S.grate)
 }
 for(let k=0;k<3;k++)b.box(0,plinth+k*3.512,-19.83,109.612,.631,1.446,sand,S.pebble)
 b.box(0,plinth+3.463,-21.081,30.631,6.674,1.11,ink,S.pebble)
 b.label(0,plinth+3.461,-21.65,30.076,6.203,0,board)
}


function roof(b:Batch,m:Batch,f:Batch,g:Batch){
 const z=terraceZ,y=terraceY,r=new RNG(51261)
 b.box(0,y-.606,z,113.556,1.187,roofSouth-roofNorth+1.133,bleach,S.pebble)
 m.tile(0,y,z,112,roofSouth-roofNorth,0xd6b478,S.teak)
 m.tile(0,y+.013,z,109,4.601,0xd1d1c0,S.terrazzo)
 for(const s of ends){
  const v=s>0?roofSouth:roofNorth
  b.box(0,y+.137,v,112,.268,.422,sand,S.pebble)
  b.box(0,y+1.201,v,112,.11,.154,gilt,S.bronze)
  m.box(0,y+1.107,v,111.9,.045,.126,cream,S.lamp)
  m.box(0,y+.689,v,112,.037,.072,chrome,S.railSteel)
  for(let i=-31;i<=31;i++)m.box(i*1.786,y+.661,v,.091,1.015,.109,chrome,S.railSteel)
  b.box(55.774*s,y+1.207,z,1.211,2.411,roofSouth-roofNorth,concrete,S.pebble)
  b.box(55.268*s,y+1.907,z,.597,4.614,7.827,ink,S.enamel)
  for(const sign of ends){
   m.box(54.836*s,y+1.589,z+sign*.834,.307,3.174,1.639,chrome,S.railSteel)
   m.box(54.917*s,y+1.824,z+sign*2.184,.282,3.648,.101,neon,S.neon)
  }
  m.label(54.891*s,y+3.694,z,3.551,.708,-s*half,board+11)
  m.box(53.896*s,y+4.27,z,4.217,.275,8.021,deep,S.pebble)
  for(const side of ends)m.box(53.98*s,y+4.106,z+side*3.183,3.771,.112,.107,cream,S.lamp)
  m.box(0,y+.047,z+2.361*s,108.938,.078,.113,gilt,S.bronze)
 }
 for(const {u,v,w,d} of roofBeds){
  m.box(u,y+.343,v,w,.686,d,0xb67d55,S.teak)
  m.box(u,y+.691,v,w+.079,.133,d+.072,cream,S.pebble)
  m.tile(u,y+.765,v,w-.29,d-.26,0x483727,S.grass)
  for(let i=-3;i<=3;i++)shrub(g,u+i*.728,v,r,4+r.int(4),r.range(.826,1.421),y+.693)
  for(const s of ends){
   const x=u+s*(w*.5-.118)
   m.box(x,y+.97,v,.126,1.931,.174,ink,S.enamel)
   m.box(x,y+1.729,v,.159,.359,.228,0xffd293,S.lamp)
  }
  if(Math.abs(u)<30)continue
  const x=u-1.54
  m.cyl(x,y+2.026,v,.147,3.833,deep,S.teak,7,.091)
  for(let i=0;i<7;i++)shrub(g,x+.475*sin(i*2.118),v+.376*cos(i*2.118),r,4,1.485,y+2.484+.43*sin(i*3.511))
 }
 for(const s of ends){
  for(let j=0;j<2;j++){
   const x=s*(33.45+11.15*j)
   for(const side of ends){
    m.box(x,y+1.873,z+5.505*side,.219,3.729,.207,deep,S.teak)
    m.box(x,y+3.887,z+3.478*side,12.157,.216,.259,deep,S.teak)
    m.box(x,y+3.747,z+3.478*side,9.641,.057,.163,0xffddb0,S.lamp)
   }
   m.box(x,y+3.658,z,.184,.283,12.487,deep,S.teak)
   for(let i=-6;i<=6;i++)f.box(x+i*.833,y+4.016,z,.206,.201,11.862,concrete,S.pebble)
  }
 }
 // The centre stays clear for the player and for the panoramic camera.
 for(let i=0;i<3;i++)m.ring([0,y+.026,z],2.937+.193*i,.063,ochre,S.bronze,48)
 for(let i=0;i<4;i++)f.tile(0,y+.039,z-1.35+i*.726,3.411-.655*i,.396,gilt,S.bronze)
}


function podiumWing(b:Batch,m:Batch,f:Batch,s:number){
 const direct=s===1?Math.PI:0
 // Recessed upper office lights and a thick concrete sill run behind the
 // fins. The street canopy breaks above the central through-passage.
 for(const side of ends){
  const len=65-doorway,u=side*(65+doorway)*.5
  b.box(u,10.131,s*35.088,len,19.972,.441,concrete,S.pebble)
  for(let k=1;k<3;k++){
   const y=amY(k)
   b.box(u,y+2.83,s*35.31,len-.184,5.589,.438,0x7292a3,S.glass)
   b.box(u,y+1.278,s*35.791,len+.143,1.443,.861,k===1?coral:sand,S.pebble)
   b.box(u,y+1.972,s*36.105,len+.218,.186,.654,bleach,S.pebble)
   b.box(u,y+5.386,s*35.864,len+.234,.719,1.524,concrete,S.pebble)
   m.box(u,y+5.114,s*36.201,len-.715,.097,.862,0xfbb66f,S.lamp)
   for(let i=-8;i<=8;i++){
    const x=u+i*len/16.668
    b.box(x,y+3.528,s*35.939,.229,3.02,1.145,bleach,S.pebble)
    if(i%3===0)m.box(x+.54,y+3.497,s*35.935,.136,2.964,.964,concrete,S.pebble)
    m.box(x,y+1.257,s*36.244,2.611,.571,.092,k===1?red:0x997e68,S.grate)
   }
  }
  b.box(u,5.315,s*37.563,len+.191,.479,6.324,bleach,S.pebble)
  b.box(u,5.839,s*40.489,len+.367,.977,.727,deep,S.pebble)
  b.box(u,5.875,s*40.897,len-.119,.53,.178,s===1?coral:teal,S.enamel)
  m.box(u,5.147,s*40.706,len-.331,.121,.327,0xffc682,S.lamp)
 }
 for(const i of faces){
  const u=shopU(i),n=amBay(0,s,i)
  vitrine(m,u,1.992,35.327*s,unitSpan-.503,3.103,direct,n)
  m.box(u,4.184,s*35.431,unitSpan-.134,1.324,.379,ink,S.pebble)
  m.label(u,4.18,s*35.637,unitSpan-.396,1.294,direct,amSign+n)
  for(const t of ends){
   m.box(u+t*(unitSpan*.5-.094),2.643,s*35.439,.195,5.171,.491,bleach,S.pebble)
   m.box(u+t*1.206,1.934,s*35.428,.117,3.271,.19,chrome,S.railSteel)
   f.box(u+t*.182,1.484,s*35.598,.048,.557,.043,gilt,S.bronze)
  }
  m.box(u,2.969,s*35.429,2.381,.079,.141,deep,S.pebble)
  m.box(u,.321,s*35.612,unitSpan-.021,.332,.581,deep,S.pebble)
  m.box(u,5.051,s*37.86,6.126,.106,.262,cream,S.lamp)
  for(const dir of ends)f.box(u,5.003,s*37.86+.092*dir,6.046,.08,.039,cream,S.neon)
 }
 // Projecting entry portals with their own marquee, beacons and blade signs.
 const lobby=s===1?board:board+2
 const hue=s===1?coral:teal
 for(const t of ends){
  b.box(t*6.021,13.231,s*35.467,3.092,13.21,1.289,hue,S.pebble)
  b.box(t*5.572,12.678,s*36.201,2.249,10.137,.598,0x5b7687,S.glass)
 }
 // These louvres leave the view through the upper gallery open in the centre.
 for(const t of ends){
  b.box(t*8.189,10.056,s*38.289,1.566,19.433,6.378,sand,S.pebble)
  b.box(t*7.729,10.708,s*41.411,.496,18.911,.827,deep,S.pebble)
  b.box(t*7.714,10.84,s*41.869,.106,17.53,.103,neon,S.lamp)
  b.box(t*9.278,8.991,s*38.849,.75,17.617,4.862,red,S.pebble)
  for(let i=0;i<7;i++)m.box(t*(6.643-i*.42),12.981,s*36.921,.148,11.361,1.128,cream,S.pebble)
  b.beam([7.62*t,5.144,s*38.592],[7.62*t,7.981,s*44.152],.447,bleach,S.pebble,.568)
 }
 b.box(0,7.88,s*39.274,18.783,.619,10.872,bleach,S.pebble)
 b.box(0,8.371,s*44.17,19.122,1.066,1.015,hue,S.enamel)
 b.box(0,7.678,s*44.527,18.863,.107,.283,neon,S.neon)
 for(let i=-2;i<=2;i++)m.box(0,7.515,s*(39.297+i*1.752),14.028,.161,.221,0xffd28d,S.lamp)
 b.box(0,13.215,s*40.229,14.742,4.663,.63,ink,S.pebble)
 b.label(0,13.21,s*40.561,14.401,4.262,direct,lobby)
 b.box(0,5.961,s*36.07,13.969,1.918,.543,hue,S.pebble)
 b.label(0,5.848,s*36.363,6.884,1.626,direct,s===1?board+4:board+3)
 for(const side of ends)b.box(side*4.947,13.96,s*39.513,.156,11.209,.427,wire,S.railSteel)
 for(const side of ends){
  const x=side*50.039
  b.box(x,12.691,s*37.111,14.237,4.652,1.785,concrete,S.pebble)
  b.label(x,12.747,s*38.023,13.696,4.011,direct,s===1?board+(side===1?10:8):board+(side===1?20:22))
 }
}

function crossStreet(b:Batch,m:Batch,s:number){
 const a=s*half
 for(const side of ends){
  const z=side*(35+doorGap)*.5
  b.box(65.312*s,10.113,z,.624,19.936,35-doorGap,concrete,S.pebble)
  b.box(65.748*s,10.583,z,.422,15.396,26.707,deep,S.pebble)
  for(let j=0;j<8;j++){
   const v=z+(j-3.5)*3.252
   b.box(66.039*s,10.56,v,1.214,16.942,1.691,bleach,S.pebble)
   m.box(s*66.354,10.539,v+.945,.114,16.49,.133,neon,S.lamp)
  }
  b.box(66.685*s,6.051,z,.543,1.536,28.635,sand,S.pebble)
  b.box(66.657*s,10.614,z,.531,1.644,28.618,sand,S.pebble)
  b.box(66.657*s,15.069,z,.531,1.636,28.618,sand,S.pebble)
  m.box(66.643*s,2.018,z,.646,1.62,28.616,red,S.pebble)
 }
 b.box(66.161*s,5.747,0,5.032,.823,16.936,deep,S.pebble)
 b.box(68.446*s,6.837,0,.723,2.063,16.621,teal,S.pebble)
 b.label(68.831*s,6.861,0,8.976,1.894,a,board+(s===1?5:6))
 b.box(67.909*s,5.235,0,.777,.108,15.936,cream,S.neon)
 b.box(65.61*s,17.146,0,.661,4.181,13.838,ink,S.pebble)
 b.label(65.962*s,17.158,0,13.18,3.45,a,board)
}
export function buildTerraces(sc:Pick<StreetBuilder,'attach'>){
 const b=new Batch(),m=new Batch(),f=new Batch(),g=new Batch()
 const local=(a:Batch,draw:()=>void)=>a.place(amber.x,0,amber.z,0,draw)
 local(b,()=>local(m,()=>local(f,()=>local(g,()=>{
  b.box(0,19.712,0,133.982,1.143,72.651,concrete,S.pebble)
  b.box(0,19.281,0,134.242,.252,72.97,red,S.pebble)
  stepped(b,m,g)
  for(const s of ends){
   pylon(b,m,s)
   podiumWing(b,m,f,s)
   crossStreet(b,m,s)
  }
  rear(b,m);roof(b,m,f,g)
 }))))
 sc.attach(b,0,1580,amber.x,amber.z)
 sc.attach(m,DETAIL,448,amber.x,amber.z)
 sc.attach(f,FINE,158,amber.x,amber.z)
 sc.attach(g,DETAIL,321,amber.x,amber.z,'leaf')
}
