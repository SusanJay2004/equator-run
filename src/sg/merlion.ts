import {V,add,sub,scale,unit,between,Batch,tone} from '../geometry'
import {TAU,cos,sin,clamp,lerp,RNG} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {Fountains} from './fountains'
import {pi,pipe,arc,lathe,stroke,sculpt,up,bezier,changeY} from './loft'
import {drinks} from './drinks'
import {bench,bollard,planter} from './fixtures'
import {edges,ceiling} from './buildings'
import {bounds} from './atlas'
import {garden} from './trees'

const marble=0xece7da,pearl=0xfffbee,ash=0xc7c8bd,shell=0xd9dbd5,gun=0x283135,bronze=0x89694b,aqua=0x55e5f3,cream=0xffca79
/** The 2070 waterfront's sculptural fountain. Its fish scales and locks
 * follow the curvature of the body as overlapping pieces of white ceramic. */
function fountain(q:Studio){
 const {b}=q
 q.place(278.61,.124,-86.644,pi/2+.109,()=>{
  const ink=0x455a69
  b.cyl(0,-.965,0,3.147,2.028,0x787369,F.stone,40,3.06)
  b.cyl(0,.101,0,2.978,.159,0x635e53,F.stone,45)
  b.cyl(0,.173,0,2.849,.277,0xa49681,F.stone,45)
  b.cyl(0,.334,0,2.633,.082,0x3edadc,F.aqua,45)
  lathe(b,[0,.309,0],[[0,1.922],[.214,2.08],[.33,2.12],[.49,1.437],[.63,.379]],42,0x50818c,F.silver,0,TAU,1.16)
  for(let i=0;i<24;i++){
   const a=TAU*i/24
   const crest=(u:number,v:number):V=>{
    const h=.51+.61*v+.201*sin(u*pi+.23*i)*v,r=1.822-.617*v
    return arc([0,h,0],r+.115*sin(pi*v),a+u*.301+v*.378,1.182*r)
   }
   sculpt(b,crest,4,5,i%3===0?0x70d0d4:0x5699a2,F.paint,true)
   pipe(b,t=>crest(t,1),6,.063,pearl,F.silver,6)
  }
  const base=(v:number)=>{
   const y=.834+4.607*v
   const w=.713+.446*v+.162*cos(7.27*v)-.145*sin(3.49*v)
   const d=.818+.237*v+.297*cos(7.27*v)-.092*sin(3.49*v)
   const z=.372-.559*sin(4.07*v+.42)
   return {w,y,z,d}
  }
  const body=(u:number,v:number,ext=0):V=>{
   const {w,y,d,z}=base(v)
   return arc([0,y,z],w+ext,u*TAU,d+ext)
  }
  sculpt(b,body,48,31,0xb5b8b3,F.paint,true)
  // Each shingle has a rounded lip and a dark seam under the next row.
  for(let i=0;i<12;i++){
   const n=i<7?9:12
   for(let j=0;j<n;j++){
    const scute=(u:number,v:number):V=>{
     const v0=clamp((i+v*1.112-.339*sin(pi*u))/12)
     const u0=(j+u+(i%2)*.5)/n
     return body(u0,v0,.017+.082*(1.-v)*sin(pi*u))
    }
    sculpt(b,scute,6,3,i%3?0xe3e4dc:0xf6efe1,F.paint,true)
    pipe(b,t=>scute(t,.055),8,.024,pearl,F.silver,4)
   }
  }
  for(let i=-2;i<=2;i++){
   const t=i*.18
   const line=bezier([t,8.024,.078],[t*2,8.162,1.831],[t*1.98,6.414,2.27],[t*1.43,4.406,1.607])
   pipe(b,line,18,u=>.027+.221*sin(pi*u)**.721,i%2?shell:marble,F.paint,8)
  }
  const curl=(t:number):V=>[0,.86+1.43*t+.23*sin(t*TAU),.74+1.92*t-.125*sin(t*5.2)]
  for(const s of [-1,1]){
   const fin=(u:number,t:number):V=>{
    const c=curl(t)
    return [s*(.097+u*(.369+t*.568)),c[1]+.83*u*t*t-.36*sin(pi*u)*t,c[2]-.65*u*t+.126*sin(pi*u)]
   }
   sculpt(b,fin,9,14,marble,F.paint,s===-1)
   for(let k=0;k<7;k++)pipe(b,t=>fin(k/6,t),14,t=>.086-.052*t,k%2===1?shell:pearl,F.silver,5)
  }
  // Head, muzzle and upturned chin. The mouth points toward open water.
  b.oval(0,6.585,.21,1.289,1.72,1.343,shell,F.paint,29,19)
  b.oval(0,6.521,-.406,1.005,1.294,1.12,marble,F.paint,27,17)
  b.oval(0,5.747,-1.119,.557,.431,.658,gun,F.dark,16,11)
  b.oval(0,5.369,-1.238,.607,.286,.642,marble,F.paint,20,10)
  b.oval(0,5.558,-1.41,.483,.155,.454,ash,F.paint,16,8)
  b.oval(0,6.85,-1.312,.396,.586,.219,marble,F.paint,14,10)
  b.oval(0,6.533,-1.701,.421,.227,.274,ash,F.paint,22,13)
  for(const s of [-1,1]){
   b.oval(.897*s,7.799,.107,.407,.555,.415,shell,F.paint,13,11)
   b.oval(.912*s,7.85,-.18,.241,.333,.206,ash,F.paint,12,8)
   b.oval(.752*s,6.42,-.979,.423,.493,.64,shell,F.paint,19,11)
   b.oval(.32*s,6.126,-1.47,.427,.337,.516,pearl,F.paint,19,12)
   b.oval(.203*s,6.456,-1.921,.107,.059,.064,ink,F.steel,8,7)
   b.oval(.532*s,6.963,-1.347,.227,.163,.121,0x849394,F.steel,15,9)
   b.oval(.523*s,6.976,-1.404,.176,.115,.082,marble,F.paint,13,9)
   b.oval(.489*s,6.98,-1.474,.075,.085,.035,0x2e6f7a,F.darkGlass,10,9)
   b.oval(.476*s,6.997,-1.5,.026,.028,.027,aqua,F.strip,9,6)
   const brow=bezier([s*.118,6.998,-1.572],[s*.421,7.42,-1.499],[s*.791,7.344,-1.341],[s*1.021,7.301,-.746])
   pipe(b,brow,14,t=>.108+.088*sin(pi*t),pearl,F.paint,8,true)
   const lip=bezier([s*.047,5.979,-1.963],[s*.583,5.846,-1.977],[s*.857,6.07,-1.63],[s*.779,6.245,-1.326])
   pipe(b,lip,15,t=>.074+.053*sin(pi*t),ash,F.paint,7,true)
   b.tube([.427*s,5.992,-1.783],[.464*s,5.625,-1.824],.095,pearl,F.paint,8,.027)
   for(let j=0;j<4;j++){
    const d=j*.086
    stroke(b,[[s*.581,6.223-d,-1.909],[s*.779,6.303-d,-1.602],[s*1.084,6.259-d,-1.089],[s*1.112,6.076-d,-.764]],.036,pearl,F.silver,5)
   }
   // Fan-shaped mane, swept into the lower neck.
   for(let j=0;j<12;j++){
    const t=j/11
    const a=TAU*(.045+.263*t)
    const origin:V=[s*(.046+1.034*sin(a)),8.06-1.833*t-.195*t*t,-.731-.416*t]
    const p:V=[s*(.298+1.569*sin(a)),8.803-2.91*t,.101+.266*t]
    const u:V=[s*(.043+1.57*sin(a)),8.467-4.39*t,2.266-.526*t]
    const end:V=[s*(.031+.887*sin(a)),7.321-3.373*t,1.941-.986*t]
    const path=bezier(origin,p,u,end)
    const thick=(v:number)=>.034+.248*sin(pi*Math.pow(v,.866))**.829
    pipe(b,path,18,thick,j%3?marble:shell,F.paint,10,true)
    const ridge=(v:number)=>{
     const point=path(v)
     const out=thick(v)*.942
     return add(point,[s*out*sin(a),out*cos(a)*cos(v*1.528),out*sin(v*1.6)*cos(a*.538)])
    }
    pipe(b,ridge,16,v=>.047-.024*v,pearl,F.silver,5,true)
   }
   for(let i=0;i<6;i++){
    const t=i/5
    const hair=bezier([s*(.158+t*.48),5.398,-1.51+t*.607],[s*(.473+t*.64),5.217,-1.415+t*.839],[s*(.582+t*.972),4.198,-.711+t*.91],[s*(.267+t*.476),3.993-t*.362,-.48+t*.473])
    pipe(b,hair,14,v=>.036+.17*sin(pi*v),i%2?shell:marble,F.paint,8)
   }
  }
  for(let j=-2;j<=2;j++){
   const k=j*.154
   const crest=bezier([k,7.374,-1.31],[k*1.81,8.396,-1.198],[k*1.82,8.742,1.12],[k*1.65,7.742,1.708])
   pipe(b,crest,18,v=>.115+.14*sin(pi*v),j%2?pearl:marble,F.paint,9)
  }
  q.light(-2.36,3.04,-3.247,9.94,0xffc07c,1.155)
  q.light(2.252,3.63,-2.47,10.1,0xbef6ff,1.271)
  q.light(.475,2.66,3.6,9.62,0x66cbff,1.067)
 })
}
function plumes(q:Studio){
 const jets=new Fountains()
 q.place(278.61,.124,-86.644,pi/2+.109,()=>{
  jets.jet(q.b,[0,5.739,-1.661],[0,-1.468,-16.59],.143,9.918,1442)
 })
 jets.finish(q)
}

// The curved platform follows the mapped bend in the path at the water's
// edge. Re-use its outline for dry-land tests in the collision layer.
function polygon(...flat:number[]){
 const points=new Float32Array(flat)
 return {points,holes:null,...bounds(points)}
}
export const pierRims=[
 polygon(228,-87.92,235.79,-96.1,269,-106.9,276.9,-109.76,299.02,-119.31,314.33,-103.92,305.52,-95.43,294.08,-106.54,279.536,-99.863,285.39,-68,281.22,-61.55,262.4,-56.51,229.74,-61.12),
 polygon(232.84,-68.25,285.188,-68.73,293.522,-63.965,277.714,-39.01,237,60.24,189,72.38)
]
function deck(q:Studio){
 const {b,sign,leaves}=q
 const rng=new RNG(344)
 drinks(q)
 function rail(x:number,z:number,u:number,v:number,solid=true){
  const l=Math.hypot(u-x,v-z),n=Math.max(1,Math.round(l/1.885))
  b.beam([x,.143,z],[u,.143,v],.257,0x8e928e,F.stone,.124)
  if(!solid)return
  for(let j=0;j<=n;j++){
   const k=j/n,px=lerp(x,u,k),pz=lerp(z,v,k)
   b.cyl(px,.729,pz,.051,1.162,0x909a9e,F.silver,7)
   b.cyl(px,.232,pz,.095,.117,0x666560,F.steel,9)
  }
  for(const off of [.501,.861,1.022,1.314]){
   b.tube([x,off,z],[u,off,v],off>1?.051:.018,off>1.18?0xa4a8a1:0x656c70,F.silver,8)
  }
  b.beam([x,1.219,z],[u,1.219,v],.02,0x8cf0ff,F.strip,.044)
 }
 for(const [k,o] of pierRims.entries()){
  const level=.119-k*.01
  ceiling(b,o,level,k?0x9c9390:0xbeb5ac,F.slab)
  edges(o,(x,z,c,s,l)=>{
   const p:V=[x,level-.282,z],d:V=[x+c*l,level-.282,z+s*l]
   b.beam(p,d,.072,0x85857d,F.stone,.555)
   if(x>264)for(let j=0;j<l;j+=5.23)b.cyl(x+c*j,-1.471,z+s*j,.42,2.016,0x665a52,F.stone,12)
  })
 }
 rail(236.5,-95.93,266.456,-105.98)
 rail(272.8,-108.05,298.84,-119.17)
 rail(298.84,-119.17,314.16,-103.93)
 rail(314.16,-103.93,305.54,-95.63)
 rail(305.54,-95.63,294.15,-106.69)
 rail(294.15,-106.69,279.322,-99.824)
 rail(279.32,-99.84,281.24,-89.916,false)
 rail(282.11,-83.507,285.32,-68.27,false)
 rail(285.32,-68.27,293.336,-63.92)
 rail(293.336,-63.92,277.69,-39)
 rail(277.69,-39,236.91,60.22)
 for(let i=0;i<7;i++){
  b.box(282.43+.501*i,-.231-i*.204,-83.891,.564,.482,32.3,i%2?0xb7bcb8:0x8b918e,F.stone,-.174)
 }
 // Rail-side seating, bronze wayfinding, hedges and the cub's small pool.
 for(let i=0;i<4;i++){
  const x=237.347+i*8.236,z=-93.601-i*2.713
  bench(b,x,.124,z,3.184,-.307+pi)
  planter(b,leaves,x+3.216,.124,z-1.07,-.309,2.96,rng,true)
 }
 for(const [x,z] of [[277,-105],[300,-115],[290,-108],[310,-104],[265,-83],[277,-78]]){
  bollard(b,x,.116,z)
  q.light(x,1.23,z,6.413,cream,.841)
 }
 q.place(257.283,.125,-74.432,-.329,()=>{
  b.box(0,.536,0,12.835,1.068,.665,0x363333,F.stone)
  b.box(0,1.1,0,12.971,.124,.766,bronze,F.silver)
  q.w.name(sign,'MERLION  PARK',0,.644,-.349,10.24,.692,0,cream)
  planter(b,leaves,0,.019,1.684,0,13.258,rng)
 })
 q.place(256,.128,-88,.021,()=>{
  b.cyl(0,.268,0,2.088,.542,ash,F.stone,34)
  b.cyl(0,.563,0,1.846,.096,0x286574,F.aqua,32)
  b.cyl(0,1.028,0,.321,.94,shell,F.paint,14,.283)
  b.oval(0,1.715,0,.411,.537,.456,marble,F.paint,13,9)
  for(const side of [-1,1]){
   b.oval(.169*side,1.778,-.413,.061,.054,.062,0x517692,F.silver)
   b.oval(.298*side,2.064,-.071,.147,.198,.177,pearl,F.paint)
   b.oval(.088*side,1.614,-.354,.142,.151,.189,marble,F.paint)
   for(let i=0;i<6;i++){
    const h=1.931-.082*i
    stroke(b,[[.252*side,h,-.263],[.445*side,h+.051,.212],[.237*side,h-.309,.496]],.074,pearl,F.paint,5,6)
   }
  }
  q.light(0,1.355,-1.438,5.8,0x89e4ff,.921)
 })
 q.place(278.9,0,-56,.321,()=>{
  b.box(0,1.58,0,3.612,3.256,12.488,0x405366,F.glass)
  b.box(0,3.324,0,5.607,.345,14.229,0x82614a,F.silver)
  b.box(0,3.518,0,5.245,.094,14.024,cream,F.led)
  b.box(0,3.943,0,4.18,.827,13.63,gun,F.fascia)
  for(let j=-3;j<=3;j++){
   b.box(-1.913,1.642,1.95*j,.155,3.125,.114,bronze,F.silver)
   garden(leaves,0,4.221,1.666*j,1.156,rng)
  }
  q.w.name(sign,'鱼尾咖啡',-2.121,3.954,0,4.175,.767,-pi/2,0xffd385)
  q.w.billboard(sign,7,-1.872,1.714,4.574,1.767,2.508,-pi/2,false)
 })
}

function fullerton(q:Studio){
 const site=q.tower(46595395)
 if(!site)return
 const {b}=q
 const stone=0xd7c8af,dusk=0xbeb2a0,brim=0xf5e2c5
 const y=q.a.height.y(site.x,site.z)
 ceiling(b,site,25.128+y,0x74695e,F.stone)
 edges(site,(x,z,c,s,w,i,chain)=>{
  q.place(x,y,z,Math.atan2(s,c),()=>{
   b.box(w*.5,11.67,.129,w,26.9,.31,stone,F.stone,0,false)
   for(const h of [1.119,5.86,21.194,22.414,24.67]){
    const lip=h<5?.179:h>23?.42:.287
    b.box(w*.5,h,-.207,w+.263,lip*2,.58+lip,dusk,F.stone)
    b.box(w*.5,h+lip,-.528,w+.266,.094,.14,brim,F.stone)
    if(h===21.194)b.box(w*.5,h-lip,-.476,w+.21,.105,.108,cream,F.strip)
   }
   if(w<3.46)return
   const m=Math.max(1,Math.round(w/4.923))
   for(let j=0;j<m;j++){
    const center=(j+.5)*w/m,dx=w/m
    for(const off of [3.151,8.232,12.647,17.476]){
     const high=off<5?3.551:off<15?2.97:3.562,span=dx*.55
     b.box(center,off,-.112,span+.356,high+.32,.158,dusk,F.stone)
     b.box(center,off,-.207,span,high,.056,0x45545c,F.darkGlass)
     b.box(center,off+high*.169,-.284,span,.101,.081,brim,F.silver)
     b.box(center,off,-.282,.089,high,.078,brim,F.silver)
     b.box(center,off-high*.5,-.256,span+.374,.162,.616,brim,F.stone)
    }
    b.box(center,23.489,-.153,dx*.462,.968,.156,gun,F.darkGlass)
    const u=j*dx
    b.cyl(u,13.592,-.749,.557,13.664,stone,F.stone,9,.487)
    b.box(u,6.529,-.752,1.486,.564,1.291,brim,F.stone)
    b.box(u,19.947,-.733,1.631,.926,1.383,brim,F.stone)
    b.cyl(u,19.321,-.712,.72,.44,dusk,F.stone)
    b.cyl(u,6.977,-.728,.663,.292,dusk,F.stone)
    b.box(u,3.1,-.282,1.166,5.921,.958,dusk,F.stone)
    b.box(u,19.991,-1.476,.569,.525,.186,0xe8c6a1,F.silver)
    if(j%2===0)q.light(u+.65,7.371,-2.68,13,0xffcf7f,1.355)
   }
  })
 })
 b.box(119,y+26.13,-23,34.941,3.247,74.538,0x4b5352,F.glass)
 b.box(119,y+27.94,-23,39.097,.488,78.37,dusk,F.stone)
 b.box(140.448,y+3.938,10.71,6.811,.513,22.786,0x816953,F.silver)
 b.box(140.448,y+4.437,10.71,6.811,.486,22.786,brim,F.stone)
 for(const z of [.774,5.62,15.8,20.61]){
  b.cyl(143.222,y+1.929,z,.147,3.852,bronze,F.silver,9)
 }
 q.w.name(q.sign,'FULLERTON',140.892,y+21.873,.724,17.738,1.14,1.623,cream)
}
export function merlion(m:Monuments){
 m.omit([1223168029,46595395])
 m.site(279,-87,897,fountain,'merlion-fountain')
 // The translucent stream uses the live scene's clock and material.
 m.site(279,-87,897,plumes)
 m.site(274,-75,937,deck,'merlion-deck')
 m.site(119,-23,1670,fullerton,'merlion-fullerton')
}
