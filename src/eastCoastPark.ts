import {Batch,S,V} from './geometry'
import {RNG,at,cos,lerp,sin,TAU} from './math'
import {eastSurface,lawn,surf} from './katong'
import {seaBreeze} from './seaBreeze'
import {bicycleCorner,beachApproaches,beachSpots,coastalTrees,cycleZ,grills,parkSeats,routeWest,shelters,swimmingLine,trailLights,walkZ} from './marinePark'
import {works,install,placeWork,type Works} from './estates'
import {shrub,rainTree} from './greenery'
import {palm} from './architecture'
import {chair,umbrella,watchTower} from './shorefront'
import {parkBench} from './easternParks'
import {labelUV} from './eastIndex'
import type {StreetBuilder} from './roads'

const ice=0xf8f1d9,red=0xc34836,peach=0xf5d597
const green=0x2d6d4d,ink=0x3e4644,sun=0xffb14b
const up:V=[0,1,0]

function icon(b:Batch,x:number,z:number,yaw:number){
 b.place(x,.181,z,yaw,()=>{
  const stripe=(x:number,z:number,u:number,v:number,w=.073)=>{
   const s=.5*w/Math.hypot(u-x,v-z)
   const dx=(v-z)*s,dz=(x-u)*s
   b.quad([x+dx,0,z+dz],[u+dx,0,v+dz],[u-dx,0,v-dz],[x-dx,0,z-dz],ice,S.mark,undefined,up)
  }
  for(const i of [-1,1]){
   const p=(k:number,r:number):V=>[i*.546+cos(TAU*k/16)*r,0,sin(TAU*k/16)*r]
   for(let j=0;j<16;j++)b.quad(p(j,.393),p(j,.327),p(j+1,.327),p(j+1,.393),ice,S.mark,undefined,up)
   stripe(i*.546,0,i>0?.32:-.217,-.473)
   stripe(1.48,i*.341,1.866,0,.124)
  }
  stripe(-.546,0,.047,.014)
  stripe(.047,.014,-.23,-.496)
  stripe(.047,.014,.337,-.437)
  stripe(-.387,-.493,.337,-.493)
  stripe(.342,-.493,.401,-.687)
  stripe(.301,-.679,.513,-.679)
 })
}
function track(t:Works,from:number,to:number){
 const b=t.base,m=t.mid
 const sep=3
 for(let x=from;x<to;x+=sep){
  const v=x+sep,index=(x-routeWest)/sep
  function ribbon(f:(x:number)=>number,z:number,w:number,y:number,c:number,id:number,d=1){
   const dx=d*sep,u=x+dx,a=f(x)+z,h=f(u)+z
   b.quad([x,y,a-w/2],[x,y,a+w/2],[u,y,h+w/2],[u,y,h-w/2],c,id,[0,0,w,dx],up)
  }
  ribbon(cycleZ,0,6.73,.158,0xa2967c,S.curb)
  ribbon(cycleZ,0,6.266,.166,0xab463e,S.concrete)
  for(const s of [-1,1])ribbon(cycleZ,3.026*s,.102,.178,ice,S.mark)
  ribbon(cycleZ,0,.107,.178,ice,S.mark,.483)
  ribbon(walkZ,0,3.564,.155,0xbfb397,S.curb)
  ribbon(walkZ,0,3.233,.164,0xc0b59b,S.concrete)
  if(index%6===4){
   m.tile(x,.168,walkZ(x),.349,3.214,0x6f7368,S.grate,0,[0,0,.91,6.43])
  }
  if(index%13===3){
   const yaw=Math.atan2(cycleZ(v)-cycleZ(x),sep)
   for(const s of [-1,1])icon(m,x,cycleZ(x)+s*1.575,yaw+(s>0?Math.PI:0))
  }
 }
 for(const i of [0,1]){
  const x=i?to:from
  if(x!==1546&&x!==2326)continue
  b.cyl(x,.149,cycleZ(x),5.213,.037,0xbc4e3e,S.concrete,31)
  m.ring([x,.179,cycleZ(x)],4.69,.093,ice,S.mark,29)
 }
 for(const x of beachApproaches){
  if(x<from||x>=to)continue
  const last=lawn(x)-.61
  const first=652.1,z=cycleZ(x)
  b.tile(x,.152,(last+first)*.5,4.873,last-first,0xd8c796,S.cobbles)
  for(const s of [-1,1])b.tile(x+s*2.476,.157,(last+first)*.5,.196,last-first,ice,S.curb)
  for(let j=-4;j<=4;j++)m.tile(x,.182,z+j*.689,4.287,.314,ice,S.mark)
  for(const y of [z-5.43,walkZ(x)+2.561])m.tile(x,.172,y,4.324,.759,0xffb53c,S.tactile)
 }
}
function light(t:Works,sc:StreetBuilder,x:number,z:number){
 const {style:b,mid:a}=t
 b.cyl(x,3.138,z,.112,6.121,ink,S.railSteel,8,.077)
 b.cyl(x,.44,z,.211,.766,green,S.enamel,8,.17)
 b.beam([x,6.14,z],[x,6.416,z+1.879],.122,ink,S.railSteel)
 a.box(x,6.427,z+1.96,.546,.187,1.09,green,S.enamel)
 a.box(x,6.317,z+1.986,.465,.083,.957,ice,S.neon)
 a.box(x,3.852,z,.088,.087,1.454,tin,S.railSteel)
 b.panel(x+.064,3.022,z+.824,1.237,1.577,Math.PI*.5,0x245d4e,S.cloth)
 b.panel(x-.064,3.022,z+.824,1.237,1.577,-Math.PI*.5,0x245d4e,S.cloth)
 for(const s of [-1,1]){
  a.panel(x+.077*s,3.128,z+.819,1.19,.507,s*Math.PI*.5,0xd80000,S.streetSign,labelUV(31))
  a.panel(x+.077*s,2.564,z+.819,1.198,.125,s*Math.PI*.5,sun,S.mark)
 }
 sc.glow(at(x,z+2.67),9.876,0xffe4ae,.861)
}
const tin=0x9fb3bc
function swimmingBeach(t:Works,sc:StreetBuilder,from:number,to:number){
 const {base:b,mid:a,near:d}=t
 for(let i=0;i<4;i++){
  const q=shelters[i]
  if(q.x<from||q.x>=to)continue
  placeWork(t,{...q,yaw:Math.PI},()=>watchTower(b,a,d,i))
  sc.glow(q,12.81,0xffb16a,.651);sc.shade(q,7.57,7.3,.723)
 }
 for(const q of beachSpots){
  if(q.x<from||q.x>=to)continue
  placeWork(t,q,()=>{
   const ink=q.ink
   const all=(n:number)=>{
    const bs=[b,a,d]
    if(n===bs.length){umbrella(b,a,d,ink,.883);return}
    bs[n].place(0,q.y,0,0,()=>all(n+1))
   }
   all(0)
   for(const s of [-1,1]){
    const z=sin(q.i+s)*.346
    const x=1.014*s
    const y=eastSurface({x:q.x-x,z:q.z-z})-.006
    a.place(x,y,z,.142*s,()=>d.place(x,y,z,.142*s,()=>chair(a,d,ink,s===1)))
    const mat=(u:number,v:number):V=>{
     const xx=x+u,zz=z+v
     const wx=q.x+cos(q.yaw)*xx-sin(q.yaw)*zz,wz=q.z+sin(q.yaw)*xx+cos(q.yaw)*zz
     return [xx,eastSurface({x:wx,z:wz})+.017,zz]
    }
    a.quad(mat(-.667,-1.327),mat(-.667,1.327),mat(.667,1.327),mat(.667,-1.327),ink,S.cloth,undefined,up)
   }
   d.box(-.188,q.y+.224,-.249,.411,.334,.316,red,S.enamel)
   d.box(-.188,q.y+.426,-.249,.43,.073,.353,ice,S.ivory)
   d.cyl(-.22,q.y+.568,-.31,.061,.213,green,S.paint,8)
  })
  sc.shade(q,4.7,4.33,.596)
 }
 const [l,r]=swimmingLine
 for(let x=l,i=0;x<=r;x+=5,i++){
  if(x<from||x>=to)continue
  const z=surf(x)+65.12
  const mark=i%4===1
  a.cyl(x,-1.719,z,.336,.759,mark?0xfe5f24:ice,S.buoy,8,.259)
  if(mark){
   a.cyl(x,-1.216,z,.086,.487,ink,S.buoy,6)
   a.cyl(x,-.951,z,.143,.252,sun,S.strip,9)
  }
  if(x===l||x===r)for(let j=0;j<13;j++)a.cyl(x,-1.713,z-j*5-4.99,.342,.769,j%3?ice:0xfe5f24,S.buoy,7,.243)
 }
 const r1=new RNG(651286+from)
 for(let i=0;i<92;i++){
  const x=r1.range(from,to),z=lerp(lawn(x),surf(x),r1.range(.11,.971))
  const y=eastSurface({x,z})+.047
  if(i%6===2){
   for(let j=0;j<5;j++){
    const a=j*TAU/5
    d.tri([x,y+.053,z],[x+.139*sin(a),y-.014,z+.147*cos(a)],[x+.057*sin(a+.412),y,z+.063*cos(a+.412)],0xff7d45)
   }
  }else d.oval(x,y,z,.11,.063,.124,r1.pick([0xffe3b9,0xc6a482,0xf29e77,0xca9c69]),S.stucco,5,3,true)
 }
}
function barbecue(t:Works,x:number,z:number,sc:StreetBuilder){
 const {mid:a,near:d}=t
 placeWork(t,{x,z,yaw:0},()=>{
  a.tile(0,.161,0,13.272,6.07,0xd6ac78,S.cobbles)
  a.box(0,1.015,0,2.481,.144,.941,0x9e744d,S.teak)
  for(const s of [-1,1]){
   a.box(0,.587,.854*s,2.508,.148,.42,0xa4784b,S.teak)
   a.box(.991*s,.572,0,.167,.823,.871,ink,S.railSteel)
   a.box(.991*s,.332,0,.163,.201,1.8,ink,S.railSteel)
   const u=4.96*s
   a.box(u,.647,0,1.463,1.062,.911,0xdcb185,S.brick)
   a.box(u,1.168,0,1.561,.154,1.038,0x3d4341,S.granite)
   a.tile(u,1.251,0,1.414,.844,0x262322,S.onyx)
   for(let j=0;j<6;j++)d.box(u+(j-2.5)*.187,1.283,0,.108,.026,.669,j%3?0x94411b:0xff5328,j%3?S.stucco:S.neon)
   for(let j=0;j<16;j++)d.box(u+(j-7.5)*.082,1.317,0,.019,.022,.939,steel,S.machined)
   for(let j=0;j<7;j++){
    const k=u+(j-3)*.157
    d.box(k,1.354,0,.017,.017,.928,0xe7cc9a,S.teak)
    for(let l=0;l<5;l++)d.oval(k,1.378,(l-2)*.112,.066,.056,.063,l%3===0?0xefab28:l===2?green:red,S.stucco,6,3)
   }
  }
  for(let j=0;j<4;j++){
   const z=j%2===0?-.211:.211,x=j>1?.69:-.71
   d.cyl(x,1.101,z,.142,.036,ice,S.ivory,11,.17)
   d.cyl(x,1.13,z,.141,.034,0xe27c17,S.stucco,11)
   d.cyl(x+.269,1.175,z,.07,.194,j%2?ice:0xde3f27,S.paint,9,.06)
   d.cyl(x+.269,1.281,z,.069,.022,tin,S.machined,9)
  }
 })
 sc.glow(at(x,z),10.272,0xffbb79,.742)
}
const steel=0x723c24
export function waterfrontPark(id:number,sc:StreetBuilder){
 const n=id-16,from=routeWest+n*195,to=from+195,t=works()
 track(t,from,to)
 if(bicycleCorner.x>=from&&bicycleCorner.x<to)seaBreeze(t,sc)
 swimmingBeach(t,sc,from,to)
 for(const a of grills)if(a.x>=from&&a.x<to)barbecue(t,a.x,a.z,sc)
 for(const q of trailLights)if(q.x>=from&&q.x<to)light(t,sc,q.x,q.z)
 for(const q of parkSeats)if(q.x>=from&&q.x<to)parkBench(t,q,sc)
 for(const q of coastalTrees){
  if(q.x<from||q.x>=to)continue
  const r=new RNG(q.seed),{x,z,h}=q
  if(q.fan)palm(t.roots,x,z,h,r,.123)
  else rainTree(t.roots,t.leaf,x,z,h,r)
  for(let j=0;j<(q.strand?3:5);j++){
   const u=r.next()*TAU,len=r.range(.65,1.628)
   shrub(t.beds,x+sin(u)*len,z+cos(u)*len,r,r.pick([4,5,6,7]),r.range(.657,1.535),.132)
  }
  sc.shade(q,h*1.01,h*.93,q.fan?.464:.672)
 }
 install(t,sc,(from+to)/2,731,876)
}
