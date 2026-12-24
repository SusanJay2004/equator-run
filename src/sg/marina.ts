import {garland,exhibition} from './venues/exhibition'
import {interiors} from './interiors'
import * as T from 'three'
import {Batch,V,unit,add,cross,sub,between,scale,tone} from '../geometry'
import {RNG,clamp,lerp,sin,cos,smooth,TAU} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {L} from './optics'
import {arc,up,pipe,smoothChain,xyz,lathe,pi,changeY,plus,sculpt} from './loft'
import {garden,spray} from './trees'
import {ceiling,edges} from './buildings'
import {terracePalm} from './sands'
const shell=0xe7e6db,alum=0xa2b2b5,steel=0x555b60,warm=0xffdc94,beam=0xc6f7ff,azure=0x57cfff
function flyer(q:Studio){
 const {b}=q
 const x=1237.88,y=90,z=-377.021,r=72.954,dir=-.6628
 q.place(x,y,z,dir,()=>{
  for(const s of [-1,1]){
   const hub:V=[0,0,10.29*s]
   for(const f of [-1,1]){
    const foot:V=[9.58*f,-80.1,s*23.295]
    b.tube(hub,foot,1.182,0xf4eee2,F.silver,12,2.638)
    b.tube([1.161*f,1,s*9.84],[10.85*f,-81.3,s*24.26],.187,azure,F.led,6)
    b.cyl(...foot,3.727,9.66,steel,F.stone)
    b.tube([0,-.531,s*11.03],[f*33.771,-76.625,s*46.74],.123,shell,F.steel,6)
   }
   b.tube([0,0,s*1.1],[0,0,s*11.495],4.27,alum,F.silver,18,2.476)
   b.tube([0,0,s*11.49],[0,0,s*11.75],2.271,azure,F.led,16)
  }
  b.box(0,-81.8,0,57.05,10.162,29.744,0x386178,F.glass)
  b.box(0,-76.56,0,56.974,.479,31.287,shell,F.silver)
  q.w.name(q.sign,'SINGAPORE  FLYER',0,-81.156,-14.935,44.37,3.485,0,beam)
  q.w.name(q.sign,'SINGAPORE  FLYER',0,-81.156,14.935,44.37,3.485,pi,beam)
 })
 const arm=new Batch(),cabin=new Batch()
 const P=(a:number,s:number,l:number=r-4.73):V=>[cos(a)*l,sin(a)*l,s]
 arm.cyl(0,0,0,3.763,7.52,alum,F.silver,13)
 for(const d of [-2.436,2.436]){
  for(const R of [r-4.832,r-2.263]){
   pipe(arm,t=>P(t*TAU,d,R),112,.264,shell,F.silver,6)
  }
  pipe(arm,t=>P(t*TAU,d*1.067,r-2.272),112,.194,d<0?0xff617e:azure,F.led,5)
  for(let i=0;i<112;i++){
   const k=i*TAU/112,v=(i+1)*TAU/112
   arm.tube(P(k,d,r-(i%2===1?2.25:4.85)),P(v,d,r-(i%2===1?4.85:2.25)),.126,alum,F.silver,4,.126,false)
   if(i%2===0){
    arm.tube(P(k,d,r-4.82),P(k,-d,r-4.82),.188,shell,F.silver,5,.188,false)
    arm.tube([0,0,d*2.714],P(k,d),i%4===0?.122:.076,0xbcc7d4,F.stone,4,.091,false)
   }
   if(i%4===0)arm.tube(P(k,d,r-5.01),P(k,d,r-.066),.242,shell,F.silver,5)
  }
 }
 cabin.tube([-2.731,0,0],[2.731,0,0],1.903,0x365d76,F.darkGlass,14)
 cabin.box(0,-1.529,0,6.419,.63,2.92,0xf3e3cc,F.silver)
 for(const v of [-1,1]){
  cabin.oval(2.752*v,0,0,.929,1.936,1.93,0x386177,F.darkGlass,10,6)
  cabin.box(0,-.982,v*1.714,5.65,.135,.081,v===1?0xffccb4:beam,F.led)
  for(const m of [.771,2.653])pipe(cabin,t=>[m*v,cos(t*TAU)*1.924,sin(t*TAU)*1.924],12,.111,shell,F.silver,5)
 }
 const blades=q.chunk.static(arm,q.f.standard,L.solid)!
 blades.position.set(x,y,z);blades.rotation.y=-dir;blades.matrixAutoUpdate=true
 const cabins=new T.InstancedMesh(cabin.geometry(true),q.f.standard,28)
 q.chunk.add(cabins,L.solid,()=>{cabins.dispose();cabins.geometry.dispose()})
 const view=new T.Object3D()
 q.tick.push(time=>{
  const a=time*TAU/(30*60)
  blades.rotation.set(0,-dir,a,'YXZ')
  for(let i=0;i<28;i++){
   const p=P(a+i*TAU/28,0,r)
   view.position.set(x+cos(dir)*p[0],y+p[1],z+sin(dir)*p[0])
   view.rotation.set(0,-dir,0);view.updateMatrix()
   cabins.setMatrixAt(i,view.matrix)
  }
  cabins.instanceMatrix.needsUpdate=true
  if(!cabins.boundingSphere)cabins.computeBoundingSphere()
 })
}
function lotus(q:Studio){
 const {b,sign,w}=q
 q.place(804.61,0,-15.33,0,()=>{
  b.cyl(0,.839,0,43.692,4.686,0xb8bcb6,F.slab,56)
  b.cyl(0,3.332,0,41.45,.314,0x168b92,F.aqua,56)
  b.cyl(0,5.833,0,7.6,8.6,0x465b61,F.silver,26,9.816)
  for(let j=0;j<20;j++){
   const a=j*TAU/20
   b.tube(arc([0,3,0],9.537,a),arc([0,9.514,0],16.66,a+.094),.293,0x545554,F.steel,7)
   b.cyl(...arc([0,3.61,0],20.811,a),.152,.157,beam,F.strip,10)
  }
  const heights=[22.36,24.1,16.33,26.3,21.71,18.46,22.68,42.47,54.66,38.188]
  const spans=[28,36,37,32,29,30,36,28,34,31]
  for(let i=0;i<10;i++){
   const h=heights[i],dir=TAU*i/10-.3301,span=spans[i]
   const stem=(t:number,u:number,inside=0):V=>{
    const k=2*u-1
    const rad=lerp(5.3,span,Math.pow(t,.75))+Math.cos(k*pi*.5)*t*2.436
    const a=dir+k*lerp(.365,.213,t*t)
    const y=7.18+(h-7.18)*t**2.077+t*.86*k+t*2.962*(k*k)+inside
    return arc([0,y,0],rad,a)
   }
   sculpt(b,(u,t)=>stem(t,u),9,10,0xf7f3e8,F.stone,true)
   sculpt(b,(u,t)=>stem(t,u,1.29+1.382*t),7,9,0xd5deda,F.silver)
   for(const side of [0,1]){
    sculpt(b,(t,v)=>stem(t,side,v*(1.29+1.382*t)),10,1,0xe7ebe7,F.slab,side===0)
    pipe(b,t=>stem(t,side,1.29+1.382*t),12,.157,0xffedce,F.led,5)
   }
   sculpt(b,(u,v)=>stem(1,u,.14+v*2.463),9,1,0x384e5e,F.glass,true)
   pipe(b,t=>stem(1,t,.031),9,.186,0xe4d7c7,F.silver,5)
   pipe(b,t=>stem(1,t,2.663),9,.197,0xb4e8ff,F.led,5)
  }
  lathe(b,xyz(),[[8.9,5.2],[10.3,10.1],[11.6,10.8],[12,5.31],[8.9,5.2]],32,0xd8d8cd,F.silver)
  b.box(0,3.612,-35.239,49.39,.62,5.231,0x999f9e,F.stone)
  b.box(9.45,5.327,33.791,17.564,1.988,.328,0x343d46,F.steel,-.258)
  for(const k of [-1,1])b.cyl(9.45+k*6.34,3.944,33.791-k*1.672,.151,1.244,0x916646,F.brass,9)
  w.name(sign,'ARTSCIENCE MUSEUM',9.505,5.331,33.984,16.143,1.343,pi-.258,0xf3d6a6)
 })
}
function theatre(q:Studio){
 const {b}=q
 for(const [x,z,yaw,w,d] of [[354.19,-373.1,-.365,49.643,30.244],[394.18,-465.487,1.193,54.887,33.318]]){
  q.place(x,0,z,yaw,()=>{
   const tip=(u:number,v:number,s=0):V=>{
    const angle=TAU*u,h=v*pi*.5
    return [(w+s)*cos(angle)*cos(h),9.156+(28.229+s)*sin(h),(d+s)*sin(angle)*cos(h)]
   }
   b.cyl(0,5.313,0,27,10.686,0x445061,F.glass,38)
   sculpt(b,(u,v)=>tip(u,v),42,12,0x3a494c,F.darkGlass,true)
   const n=60
   for(let j=0;j<12;j++)for(let k=0;k<n;k++){
    const u=(k+(j%2)*.5)/n,v=j/12
    const a=tip(u,v,.163),d=tip(u+1/n,v,.163),c=tip(u+.5/n,v+1/12,.172)
    const r=tip(u+.5/n,v+.025,1.16+v*.28)
    const f=unit([cos(TAU*u)*cos(v*pi*.5),sin(v*pi*.5)+.74,sin(TAU*u)*cos(v*pi*.5)])
    b.tri(a,c,r,0xc8b99b,F.silver,f)
    b.tri(d,r,c,0x968971,F.silver,f)
    b.tri(a,r,d,0xe1d5bb,F.silver,f)
   }
   pipe(b,t=>tip(t,.044,.87),49,.164,warm,F.led,6)
  })
 }
}
// The river mouth is crossed by multiple parallel OSM ways for the same
// structures (sidewalks, ramps and carriageways). Share the bents. Never
// generate an independent row of columns under every pedestrian way.
function bayBents(q:Studio){
 const {a,r,b}=q
 const roads=a.streets.filter(s=>s.left<1125&&s.right>959&&s.top<91&&s.bottom>-300&&(s.flags&16)&&s.kind<4)
 const sample=(x:number,z:number)=>{
  let best=15,at
  for(const s of roads){
   const f=r.section(s,x,z)
   if(f.dist<best){at=f;best=f.dist}
  }
  return at
 }
 for(const bay of [true,false]){
  const rows=bay?[-270,-208,-124,-57,3]:[-269,-214,-119,-46,15]
  for(const z of rows)for(const x of bay?[984,995]:[1054,1070]){
   const u=sample(x,z)
   if(!u)continue
   const top=u.height-1.178,h=top+3.9
   if(h<3.98)continue
   const span=bay?10.76:16.216
   q.place(u.x,0,u.z,u.yaw,()=>{
    b.box(0,-1.53,0,5.64,2.31,4.84,0x514d49,F.stone)
    b.box(0,top-1.21-h*.5,0,3.12,h,2.66,0x928d86,F.stone)
    b.box(0,top-.48,0,span,.974,2.69,0xb5b5af,F.stone)
    for(const s of [-1,1]){
     b.beam([s*.47,top-Math.min(4.1,h*.56),0],[s*span*.371,top-.743,0],1.445,0xb8b2a9,F.stone,2.5)
     b.box(0,top-.722,1.352*s,span-.165,.095,.039,0x90effe,F.led)
     b.box(s*1.569,(top-3.72)*.5,0,.041,Math.max(.04,top-3.7),.71,0xafa7a0,F.stone)
    }
    b.box(0,-.374,0,5.71,.163,4.96,0x3f4b56,F.paint)
    b.box(0,-.29,0,4.79,.056,4.12,0xffb358,F.led)
   })
  }
 }
}
function helix(q:Studio){
 const {b}=q
 bayBents(q)
 const rows=q.a.streets.filter(s=>s.kind===6&&s.name==='The Helix'&&s.flags&16&&s.points.at(-1)!-s.points[1]>7)
 rows.sort((a,b)=>a.points[1]-b.points[1])
 let chain=0
 for(const s of rows){
  const length=q.r.length(s),parts=Math.max(4,Math.ceil(length/1.672))
  const point=(t:number,angle:number,radius:number):V=>{
   const u=q.r.at(s,length*t),d=radius*cos(angle)
   return [u.x-d*u.dz,u.y+2.725+radius*sin(angle),u.z+d*u.dx]
  }
  for(let n=0;n<6;n++){
   const start=n*TAU/6,sign=n%2?1:-1
   const path=(t:number)=>point(t,start+sign*(chain+length*t)*.1376,sign>0?3.918:3.477)
   pipe(b,path,parts,sign>0?.166:.119,sign>0?shell:0x79bdf4,sign>0?F.silver:F.led,5)
  }
  for(let j=Math.ceil(chain/6.38)*6.38;j<chain+length;j+=6.38){
   const f=(j-chain)/length
   pipe(b,t=>point(f,t*TAU,3.674),21,.091,alum,F.silver,4)
   for(let k=0;k<4;k++){
    const u=point(f,k*TAU/4+.13,3.52),v=point(f,k*TAU/4+.13,3.944)
    b.beam(u,v,.129,steel,F.steel)
   }
  }
  // Tinted overhead baffles occupy only the upper chord, leaving the
  // full height of the open-air walk clear.
  for(let j=0;j<parts;j++){
   if((chain+length*j/parts)%9.6>6.08)continue
   const a=j/parts,d=(j+.902)/parts
   for(let k=0;k<4;k++){
    const f=.844+k*.361,h=f+.345
    const p=point(a,f,3.308),e=point(d,f,3.308)
    b.quad(p,e,point(d,h,3.308),point(a,h,3.308),0xacccd9,F.perforated)
    b.beam(p,e,.035,alum,F.silver)
   }
  }
  chain+=length
 }
 // Coordinates follow the four surveyed short branches to the lookouts.
 const pods=[[941.8,-255.4],[951.8,-192],[948,-128],[930,-68]] as const
 for(const [k,[x,z]] of pods.entries()){
  const seg=rows.filter(s=>s.top<z&&s.bottom>=z)[0]
  if(!seg)continue
  const u=q.r.section(seg,x,z),y=q.r.floor(x,z)
  b.cyl(u.x,(u.height-4.1)*.5,u.z,1.217,u.height+2.66,alum,F.steel,13,1.529)
  for(const side of [-1,1]){
   b.beam([u.x,u.height-4.59,u.z],[u.x+side*2.26,u.height-.5,u.z],.653,steel,F.steel)
  }
  b.beam([u.x,u.height-4,u.z],[x,y-.35,z],.421,alum,F.silver)
  b.cyl(x,y-.195,z,4.624,.413,0x878584,F.steel,24)
  b.cyl(x,y-.431,z,4.589,.079,0x65c2ff,F.led,24)
  const yaw=Math.atan2(u.z-z,u.x-x)
  const rim=(t:number,h:number):V=>[x+4.539*cos(yaw+.493+t*(TAU-.986)),y+h,z+4.539*sin(yaw+.493+t*(TAU-.986))]
  pipe(b,t=>rim(t,1.118),23,.063,azure,F.led,4)
  pipe(b,t=>rim(t,.51),23,.04,alum,F.silver,4)
  for(let j=0;j<=14;j++)b.beam(rim(j/14,.041),rim(j/14,1.11),.057,shell,F.silver)
  const a=rim(.51,.36)
  q.guest(lerp(x,a[0],.72),y+.04,lerp(z,a[2],.72),-1.51,35943+k)
  q.light(x,y+.73,z,7.43,azure,1.055)
 }
}
export function marina(m:Monuments){
 m.omit(interiors.marina)
 m.omitIn(t=>t.part&&Math.hypot(t.x-1238,t.z+377)<87&&t.h>83,true)
 m.omitIn(t=>t.id>=827855854&&t.id<=827855930&&t.x>750&&t.x<855,true)
 m.omit([256163011,256163012])
 m.site(1238,-377,3760,flyer)
 m.site(804,-15,2151,lotus)
 m.site(804,-15,693,garland)
 m.site(804,-15,246,exhibition)
 m.site(379,-421,1724,theatre)
 m.site(943,-152,1587,helix)
}
