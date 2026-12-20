import {Batch,S,tone,V} from './geometry'
import {abs,at,clamp,cos,dist,dist2,heading,hypot,lerp,max,min,offset,P,RNG,sin,TAU} from './math'
import {housePad,shacks,islets,lights,steps,tread,porch} from './isleLots'
import {starLand,stationX,beachLine,south} from './star'
import {bulb,commit,fit,gardenSeat,makeStrip} from './starMarket'
import {pennant,umbrella} from './shorefront'
import {clubUV} from './marks'
import {wordmarkUV} from './wayfinding'
import {palm} from './architecture'
import type {StreetBuilder} from './roads'
import {DETAIL,SMALL,FINE,GROUND} from './render'
import {shrub} from './greenery'

const white=0xfff3d4,stone=0xd2b993,black=0x12242a,slate=0x39474b,timber=0x5e3822
const red=0xe6361b,board=0x9e6939,sea=0x28e2ed,grass=0x3c7137,leaf=0x6c914e,orange=0xff762c,light=0xffd991
const lagoon=0x0d6260,blue=0x28577f,rose=0xcc588d,yellow=0xffba3a
const halo=0xc8fcf5
const pi=Math.PI
type Strip=ReturnType<typeof makeStrip>
function hipRoof(f:Strip,w:number,d:number,y:number,h:number,c:number){
 const {b,m}=f
 const u=w*.5,v=d*.5,r=u*.619
 b.box(0,y-.11,0,w,.293,d,tone(c,.537))
 for(const s of [-1,1]){
  b.quad([-u,y,v*s],[u,y,v*s],[r,y+h,0],[-r,y+h,0],c,S.tileRoof,[0,0,w,v])
  b.tri([u*s,y,v],[u*s,y,-v],[r*s,y+h,0],tone(c,.859))
  b.box(0,y,v*s,w+.126,.261,.179,c)
  b.box(s*u,y,0,.174,.261,d,c)
  for(const t of [-1,1])m.beam([u*s,y,v*t],[r*s,y+h,0],.188,tone(c,1.322))
 }
 b.box(0,y+h,0,w*.622,.239,.313,tone(c,.716))
}
function lodge(sc:StreetBuilder,i:number,blocks:number[]){
 const [x,z,w,d,h]=blocks,p=at(x,z),f=makeStrip(),{b,m,d:trim,c}=f
 const r=new RNG(9531+i*435)
 const modern=i>=16&&i<24,villa=i>=8&&i<13
 const accent=modern?lagoon:villa?r.pick([0x75352a,0x0d663d,0x1c4354,0x504869]):r.pick([0x294840,0x26282c,0x473835])
 const roof=modern?0x938071:villa?0xbd4d36:r.pick([0x884538,0x393837,0x50453d])
 const pad=housePad(x,z,w,d),floors=h>13?3:h>8?2:1,wall=h-(modern?.84:2.284)
 const level=wall/floors
 const plaster=r.pick([white,0xf8e4ca,0xe8d9ba,0xfff2de,0xffdea3])
 const under=pad>.773
 b.box(x,(pad-1.07)*.5,z,w,pad+1.07,d,under?0x7e7567:0x9b9a8d,under?S.brick:S.granite)
 b.box(x,pad-.045,z,w+.274,.203,d+.272,stone,S.sandstone)
 b.box(x,pad+wall*.5,z,w-.682,wall,d-1.349,plaster,S.wall)
 if(!modern)fit(f,x,z,0,()=>hipRoof(f,w+1.159,d+1.213,pad+wall-.067,h-wall,roof))
 else{
  b.box(x,pad+h-.786,z,w+1.75,.732,d+1.681,white)
  m.box(x,pad+h-.347,z,w-1.229,.331,d-1.447,grass,S.vine)
  for(let j=-2;j<=2;j++)m.oval(x+j*w/7,pad+h-.021,z-3,2.838,.823,2.69,r.pick([grass,leaf,0x8a9742]),S.vine,6,4)
  for(const s of [-1,1])m.box(x,pad+h-.518,z+s*(d*.5+.845),w+1.68,.107,.068,light,S.strip)
 }
 for(const dir of [0,1,2,3]){
  const yaw=dir*pi*.5,len=dir%2?d:w
  const radius=(dir%2?w-.682:d-1.349)*.5
  const end=offset(p,yaw,radius)
  const n=len<24?3:5
  const pitch=(len-1.966)/n
  fit(f,end.x,end.z,yaw,()=>{
   for(const s of [-1,1]){
    b.box(s*(len*.5-.683),wall*.5,-.124,.484,wall,.369,accent)
    trim.box(s*(len*.5-.683),wall*.497,-.329,.127,wall-.459,.072,white)
   }
   for(let k=0;k<floors;k++){
    const foot=k*level
    b.box(0,foot+.226,-.163,len-.552,.391,.44,accent)
    m.box(0,foot+.516,-.17,len-.751,.17,.477,white)
    for(let j=0;j<n;j++){
     const cx=(j+.5-n*.5)*pitch
     if(j===(n>>1)&&!k&&dir%2===0){
      b.box(cx,level*.442,-.108,2.756,level*.883,.509,accent)
      m.box(cx,level*.416,-.331,2.036,level*.814,.133,timber,S.shutter)
      trim.box(cx,level*.419,-.433,.094,level*.806,.131,white)
      for(const s of [-1,1]){
       m.panel(cx+.518*s,level*.516,-.408,.769,level*.39,0,0x526863,S.glass)
       m.box(cx+s*1.657,2.112,-.242,.237,.666,.362,light,S.strip)
      }
      m.box(cx,level*.903,-.513,3.291,.214,1.611,accent)
      continue
     }
     const y=foot+level*.536
     const width=pitch*(modern?.903:.519)
     const hh=min(2.538,level*.621)
     b.box(cx,y,-.073,width+.242,hh+.269,.246,accent)
     if(modern&&((j+i)%3===2))m.window(cx,y,-.207,width,hh,0,r.pick([8,10,0,16]))
     else b.panel(cx,y,-.207,width,hh,0,modern?0x577680:0xfff8de,modern?S.glass:S.casement)
     m.box(cx,y-.599*hh,-.182,width+.527,.176,.557,white)
     if(!modern){
      for(const s of [-1,1])m.box(cx+(width*.5+.346)*s,y,-.184,.492,hh,.172,accent,S.shutter,s*.39)
      m.box(cx,y+hh*.548,-.142,width+.484,.245,.307,accent)
     }
     if(k===0||!modern&&dir%2!==0)continue
     b.box(cx,foot+.11,-.599,pitch-.136,.197,1.285,white)
     b.box(cx,foot+.751,-1.172,pitch-.052,.761,.124,modern?blue:accent,modern?S.window:S.pierced)
     m.box(cx,foot+1.159,-1.172,pitch,.09,.174,white)
     if(r.chance(.371))trim.box(cx-.46,foot+.94,-1.269,width*.862,.497,.469,grass,S.vine)
    }
   }
   m.box(0,wall-.604,-.17,len-.416,.194,.424,white)
   m.box(0,wall-.367,-.23,len-.386,.156,.713,accent)
   if(dir%2===0){
    const stair=steps[i*2+(dir===0?0:1)]
    const {n,length,foot}=stair,drop=pad-foot
    const low=drop+1.331
    const gap=.6745
    m.box(0,-low*.5,-gap-porch*.5,3.492,low,porch,stone,S.sandstone)
    for(let j=0;j<n;j++){
     const rise=(j+1)*drop/n,run=gap+porch+(j+.5)*tread
     m.box(0,-(low+rise)*.5,-run,3.451,low-rise,tread+.002,stone,S.sandstone)
     trim.box(0,-rise+.031,-run,3.491,.066,tread+.026,0xe4cea7)
    }
    if(n>3)for(const s of [-1,1]){
     const x=1.647*s
     m.beam([x,1.068,-gap],[x,1.068,-gap-porch],.079,timber)
     m.beam([x,1.068,-gap-porch],[x,1.068-drop,-gap-length],.084,timber)
     const bars=Math.ceil(n/4)
     for(let j=-1;j<=bars;j++){
      const u=max(0,j/bars),z=-gap-(j<0?0:porch+u*tread*n)
      m.box(x,.41-u*drop,z,.089,1.316,.094,accent)
      if(j===bars)m.oval(x,1.17-drop,z,.166,.197,.166,light,S.strip,7,4)
     }
     for(const y of [.357,.631,.883])trim.beam([x,y,-gap-porch],[x,y-drop,-gap-length],.031,white)
    }
   }
   if(under)for(const k of [-2,-1,1,2]){
    const u=k*len*.183
    m.box(u,-pad*.491,-.563,.666,pad*.99,.512,stone)
    if(pad>2.75){
     const strip=dir%2===0||abs(k)===2
     m.box(u,-.473,-.873,len*.16,.606,.726,accent,S.brick)
     m.box(u,-.413,-1.032,len*.161,.754,.637,grass,S.vine)
     trim.oval(u,-.139,-1.051,len*.087,.313,.442,strip?rose:leaf,S.vine,8,5)
    }
   }
  },pad)
  sc.glow(end,15,light,.464)
 }
 sc.shade(p,w*1.631,d*1.75,.631)
 commit(sc,f,p)
}
function arcade(sc:StreetBuilder,i:number,shop:number[]){
 const [x,z,w,d,h,sign]=shop
 const a=makeStrip(),{b,m,d:e,c}=a
 const color=[blue,0xcc4125,red,0x6981b4,lagoon,orange,0x425150,lagoon][sign-116]||0x395456
 const trim=[0xffb83e,0x61ded2,0xbde3b8,0xffda8b,0xf8edc0,0xfee385,0xf8352a,0xffcf65][sign-116]
 const food=[23,22,2,17,21,0,23,2][sign-116]
 const rescue=sign===123,cafe=sign===117||sign===121||sign===120||sign===119
 const tall=h>8
 const roofHeight=h-(tall?2.772:1.721)
 fit(a,x,z,0,()=>{
  b.box(0,roofHeight*.494,0,w,roofHeight+1,d,0xe8e0ca,S.shutter)
  hipRoof(a,w+1.38,d+1.047,roofHeight+.373,h-roofHeight-.137,i%2?0x91462f:0x395356)
  for(const s of [-1,1]){
   b.box(s*w*.5,.653,0,.341,1.213,d,trim,S.tiles)
   b.box(s*w*.5,4.224,0,.378,.941,d,color,S.enamel)
   m.panel(s*(w*.5+.018),2.434,0,d*.758,2.163,pi*s*.5,0xffffff,S.mural,[i%2*.5+.028,.562,i%2*.5+.469,.963])
  }
 })
 for(const s of [-1,1]){
  const yaw=s>0?pi:0,edge=offset({x,z},yaw,d*.5)
  fit(a,edge.x,edge.z,yaw,()=>{
   b.box(0,2.392,-.163,w+.117,4.669,.327,color,S.wall)
   b.box(0,.509,-.298,w,.743,.143,trim,S.shutter)
   b.box(0,3.275,-.417,w+.284,.142,.427,white)
   b.box(0,4.636,-.468,w+1.019,.318,1.031,stone)
   const n=w>21?5:3,len=(w-1.123)/n
   for(let j=0;j<n;j++){
    const u=(j+.5)*len-(w-1.123)/2
    if(j===(n>>1)){
     for(const k of [-1,1]){
      m.box(k*.729,1.685,-.468,1.448,2.933,.271,timber)
      m.panel(k*.729,1.994,-.627,1.228,1.914,0,0x2b5253,S.glass)
      m.box(k*.143,1.624,-.693,.062,.637,.067,white)
      m.box(k*(len*.5-1.097),1.862,-.391,.131,2.681,.062,light,S.strip)
     }
    }else{
     b.window(u,2.01,-.346,len-.334,2.23,0,food)
     m.box(u,2.026,-.377,.065,2.263,.111,trim)
     m.box(u,1.087,-.559,len-.256,.117,.417,white)
     e.box(u,2.622,-.376,len-.278,.062,.077,color)
     if(cafe)for(let j=-4;j<=4;j++){
      const tint=[0xd23124,0xfab951,lagoon,white,0x337653][(j+7)%5]
      c.cyl(u+.416*j,1.26,-.556,.074,.269,tint,S.enamel,6,.092)
      c.cyl(u+.416*j,1.393,-.556,.092,.061,white,0,6)
     }
    }
    if(tall)m.panel(u,5.801,-.021,len-.669,1.832,0,0xfff4db,S.casement)
    if(j%2===1)m.panel(u,4.021,-.364,len-.531,.887,0,0xffffff,S.porcelain)
   }
   for(let i=0;i<=n;i++){
    const u=(i-n*.5)*len
    b.box(u,2.431,-.458,.236,4.608,.284,white)
    dSide(m,u,color)
   }
   const r=w*.469
   b.quad([-r,4.241,-.728],[r,4.241,-.728],[r,3.579,-3.184],[-r,3.579,-3.184],color,S.canopy,[0,0,r*2,2.56])
   m.panel(0,3.405,-3.184,r*2,.361,0,color,S.canopy,[0,0,r*2,.362])
   m.box(0,3.499,-3.062,r*2,.076,.086,light,S.lamp)
   for(let j=-3;j<=3;j++)m.beam([r*j/3,3.029,-.571],[r*j/3,3.593,-3.107],.061,color)
   const wsign=clamp(w*.572,8,13.45)
   b.box(0,4.985,-3.074,wsign+.431,2.862,.441,color)
   b.panel(0,4.985,-3.322,wsign,2.461,0,0xffffff,S.lit,wordmarkUV(sign))
   m.box(0,6.42,-3.111,wsign+.491,.084,.473,trim,S.strip)
   for(const k of [-1,1]){
    m.box(k*(wsign*.5+.225),4.994,-3.263,.114,2.933,.277,trim)
    b.beam([k*wsign*.36,5.116,.04],[k*wsign*.36,5.416,-3.073],.17,black)
    if(cafe){
     m.box(k*r*.64,2.979,-2.891,.035,1.166,.031,timber)
     bulb(m,e,k*r*.64,2.719,-2.891,trim,1.428)
    }else{
     b.cyl(k*r*.776,5.961,-.596,.064,2.877,timber,0,7)
     m.place(k*r*.776,6.968,-.596,0,()=>pennant(m,2.259,.946,rescue?red:color,rescue?yellow:trim))
    }
   }
  })
  const boardwalk=offset(edge,yaw,3.37)
  if(starLand(boardwalk.x,boardwalk.z)>.092&&z<1768||s===-1&&z>1700){
   b.box(boardwalk.x,.073,boardwalk.z,w+.96,.174,7.182,0x96633e,S.teak)
  }
  sc.glow(boardwalk,22,0xffbd77,.719)
 }
 sc.shade({x,z},w*1.64,d*1.71,.59)
 commit(sc,a,{x,z})
}
function dSide(b:Batch,x:number,accent:number){
 b.box(x,.74,-.463,.38,1.15,.44,accent,S.mosaic)
 b.box(x,.216,-.486,.422,.217,.463,stone)
 b.box(x,3.075,-.556,.261,.451,.204,light,S.strip)
}
export function coastalVillage(sc:StreetBuilder){
 for(const [i,h] of islets.entries())lodge(sc,i,h)
 for(const [i,q] of shacks.entries())arcade(sc,i,q)
}
