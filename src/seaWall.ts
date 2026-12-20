import {Batch,S,V} from './geometry'
import {lerp,min,sin} from './math'
import {eastSpan,highFeet,lowFeet,eastX,limitX,sunrise} from './katong'
import {DETAIL,GROUND,SMALL} from './render'
import type {StreetBuilder} from './roads'

const sea=-1.73,slate=0x4e6471,white=0xf8efd6,amber=0xffa652,aqua=0x7bffdb
const up:V=[0,1,0]
export function eastWater(b:Batch,z0:number,z1:number,far:number){
 const ink=0x175074
 b.tile((eastX-far)*.5,sea,(z0+z1)*.5,eastX+far,z1-z0,ink,S.sea)
 b.tile((limitX+far)*.5,sea,(z0+z1)*.5,far-limitX,z1-z0,ink,S.sea)
 for(let j=1;j<sunrise.length;j++){
  const [x,,,south]=sunrise[j-1],[u,,,v]=sunrise[j]
  const a=min(x-eastX,limitX-x),c=min(u-eastX,limitX-u)
  const strip=(l:number,r:number,z:number,w:number,m?:number,n?:number)=>{
   b.quad([x,sea,l],[u,sea,r],[u,sea,w],[x,sea,z],ink,m===undefined?S.sea:S.shallows,[a,m||0,c,n||0],up)
  }
  strip(z0,z0,south,v)
  strip(south,v,south+149,v+149,0,149)
  strip(south+149,v+149,z1,z1)
 }
}

export function foreshore(sc:StreetBuilder){
 const f=new Batch(),wall=new Batch()
 for(let j=1;j<sunrise.length;j++){
  const [x,n,a,s]=sunrise[j-1],[u,m,b,t]=sunrise[j]
  const lane=(p:number,q:number,d:number,e:number,y:number,h:number,c:number,id:number)=>{
   f.quad([x,y,p],[u,y,q],[u,h,e],[x,h,d],c,id,[s-a,1,t-b,0],up)
  }
  // A full plate under the roads. Pavements stop at the kerb face.
  lane(n,m,a,b,-.055,-.055,0x91aa8b,S.grass)
  if(n< -328&&m< -328&&a>652&&b>652){
   lane(652,652,a,b,.14,.14,0x699c3f,S.grass)
   lane(n,m,-328,-328,.14,.14,0x659354,S.grass)
  }
  lane(a,b,s,t,.14,sea+.003,0xffddab,S.beach)
  wall.beam([x,-1.677,n],[u,-1.677,m],.692,0x778079,S.wall,3.428)
  wall.beam([x,.151,n],[u,.151,m],.81,0xc3beaf,S.concrete,.311)
  wall.beam([x,1,n],[u,1,m],.08,slate)
  if(j%3===2)wall.box(u,.571,m,.129,.974,.139,slate)
 }
 for(const [x,z,,t] of [sunrise[0],sunrise[sunrise.length-1]]){
  wall.box(x,-1.69,(z+t)*.5,1.521,3.21,t-z,slate,S.wall)
 }
 sc.attach(wall,0,1630,1945,158)
 sc.attach(f,GROUND,1830,1945,158)
 const apron=new Batch()
 for(let i=1;i<sunrise.length;i++){
  const [x,n,a]=sunrise[i-1],[u,m,b]=sunrise[i]
  if(x>=1544&&x<2330)continue
  function strip(v:number,w:number,d:number,e:number,c=0xbcb696){
   apron.quad([x,.14,v],[u,.14,w],[u,.14,e],[x,.14,d],c,S.concrete,[0,0,3,d-v],up)
  }
  if(x<1544){
   strip(Math.max(n,-328),Math.max(m,-328),-120,-120)
   strip(-100,-100,265,265)
   strip(285,285,min(652,a),min(652,b))
  }
  if(x>=2330)strip(Math.max(n,-328),Math.max(m,-328),min(652,a),min(652,b))
 }
 sc.attach(apron,GROUND,1603,1941,163)
}

// One gateway faces the dragon boats. The other is seen from the
// speedboat course: two clear reaches in front of the cable towers.
export function eastCrossing(sc:StreetBuilder,z:number){
 const north=z<0
 const steel=new Batch(),lamp=new Batch(),fine=new Batch()
 const h=(x:number)=>eastSpan((x-1020)/534,north)
 const pi=Math.PI,accent=north?0x6cf4fa:0xff9450
 const towers=north?highFeet:lowFeet
 const anchor=(x:number,k:number):V=>[x,h(x)-1.19,z+k]
 for(const x of towers){
  const base=h(x),y=base-2.51
  steel.box(x,-1.972,z,north?18.527:13.18,2,27.75,slate,S.wall)
  steel.box(x,-.86,z,north?17.76:12.19,1.51,26.66,0xb6afa2,S.concrete)
  steel.box(x,-.21,z,north?17.23:12.22,.47,26.143,0xedeac4,S.concrete)
  for(const s of [-1,1]){
   steel.beam([x,-1.29,z+5.8*s],[x,y+.571,z+8.87*s],3.056,0x929aa7,S.wall,4.72)
   steel.box(x,y+.581,z,6.1,1.29,22.473,0xe5daba,S.concrete)
   steel.box(x,.23,z+11.748*s,4.07,1.163,1.718,0x343444,S.enamel)
   for(let k=-3;k<=3;k++)fine.box(x+k*.53,.746,z+11.748*s,.32,.24,1.778,k%2?amber:0x363031,S.enamel)
   lamp.cyl(x,.897,z+11.748*s,.263,.443,0xffb632,S.neon)
   if(north){
    const point=(t:number):V=>[x+9.7*t*(x<1260?-1:1),lerp(base-2.354,63.67,t),
      z+s*(12.42+4.25*sin(pi*t)-10.46*t)]
    for(let j=0;j<23;j++){
     const a=point(j/23),b=point((j+1)/23)
     steel.beam(a,b,3.376,white,S.enamel,2.468)
     lamp.beam([a[0],a[1],a[2]+1.231*s],[b[0],b[1],b[2]+1.231*s],.195,accent,S.strip)
    }
    const q=point(1)
    steel.beam([q[0],q[1],z-3.57],[q[0],q[1],z+3.57],3.396,white,S.enamel,2.369)
    lamp.box(q[0],q[1]+1.286,z+s*2.544,.516,.523,.578,0xff3c32,S.neon)
    for(let k=0;k<13;k++)for(const a of [-1,1]){
     const end=k/12,sign=x<1260?1:-1
     const dx=(a===sign?23+142*end:11+56*end)*a
     const f=point(.426+.523*end)
     const u=x+dx,v=z+10.321*s
     steel.beam(f,[u,h(u)+.52,v],.152,0xe3e7df,S.enamel)
     lamp.beam([u,h(u)+.52,v],[lerp(u,f[0],.067),lerp(h(u)+.52,f[1],.067),lerp(v,f[2],.067)],.318,accent,S.enamel)
     lamp.box(u,h(u)+.28,v,.725,.8,.972,slate)
    }
   }
  }
 }
 for(let i=0;i<52;i++){
  const u=1030+i*514/52,v=u+514/52
  for(const s of [-1,1]){
   const a=anchor(u,s*9.84),b=anchor(v,s*9.84)
   steel.beam(a,b,.719,slate,S.enamel,.765)
   lamp.beam([u,a[1],a[2]+.396*s],[v,b[1],b[2]+.396*s],.095,accent,S.strip,.14)
   for(const k of [0,1])fine.beam(anchor(u,s*(k?5.67:8.616)),anchor(v,s*(k?5.67:8.616)),.47,0x716a67,S.wall,.822)
  }
  if(i%2===0)fine.beam(anchor(u,-9.93),anchor(u,9.93),.711,0xc1bfb8,S.wall,.783)
 }
 if(!north)for(const s of [-1,1]){
  const arc=(x:number,w:number,t:number):V=>{
   const u=x+t*w
   const lift=sin(pi*t)
   return [u,h(u)+.39+21*lift,z+s*(11.282+3.6*lift)]
  }
  for(const [x,w] of [[1096,148],[1244,167]]){
   for(let i=0;i<30;i++){
    const a=arc(x,w,i/30),b=arc(x,w,(i+1)/30)
    steel.beam(a,b,.926,0xec7644,S.enamel,2.15)
    lamp.beam([a[0],a[1]+.454,a[2]+.493*s],[b[0],b[1]+.454,b[2]+.493*s],.163,0xffca68,S.strip,.211)
    if(i&&i%2===0){
     const u=x+w*i/30
     steel.beam(a,[u,h(u)+.14,z+s*9.97],.188,white,S.enamel)
     if(i%6===0)lamp.box(u,h(u)+.48,z+s*10.161,.49,.654,.48,accent,S.strip)
    }
   }
  }
 }
 sc.attach(steel,0,2323,1291,z)
 sc.attach(lamp,SMALL,1777,1291,z)
 sc.attach(fine,DETAIL,834,1291,z)
}
