import type {V} from '../geometry'
import {RNG,clamp} from '../math'
import type {Monuments,Studio} from './atelier'
import {F} from './fabric'
import {garden,spray} from './trees'

const satin=0xd0b68d, ink=0x1c2b34, pearl=0xd4d5c9, amber=0xffda97
const spine=190355, gallery=190356, bend=190312

// Retain the surveyed deck, rails and deck profiles. The new roof follows
// the three connected walks across the junction. D is a single signed
// distance along them, with zero on the east wall of the main crossing.
function roof(q:Studio){
 const {b,r,a}=q
 const east=a.streets[gallery],main=a.streets[spine],returning=a.streets[bend]
 const high=r.length(main),turn=r.grade(main).path[1]
 const length=r.length(returning)
 const at=(d:number)=>d<0?r.at(east,r.length(east)+d):
  d<=high?r.at(main,d):r.at(returning,length-(d-high))
 const roofLine=(d:number)=>8.982+.471*Math.cos((d-9)*.137)+.217*Math.cos((d-5)*.36)
 const rand=new RNG(4901)
 const node=(d:number)=>{
  // A small fillet keeps the band continuous on the inside of each turn.
  let x=0,z=0,dx=0,dz=0
  for(const k of [-1,-.66,-.33,0,.33,.66,1]){
   const s=at(d+k*1.93),sign=d+k*1.93>high?-1:1
   x+=s.x/7;z+=s.z/7;dx+=s.dx*sign;dz+=s.dz*sign
  }
  const len=Math.hypot(dx,dz)
  const y=roofLine(d)
  return (side:number,h:number):V=>[x-side*dz/len,y+h,z+side*dx/len]
 }
 const start=-3.47,end=high+length-2.24
 const steps=57
 let m=node(start)
 for(let i=1;i<=steps;i++){
  const d=start+(end-start)*i/steps,n=node(d)
  const run=(x:number,h:number,w:number,t:number,c:number,material:number)=>b.beam(m(x,h),n(x,h),w,c,material,t)
  run(0,.08,2.926,.174,ink,F.silver)
  run(0,.186,2.607,.061,0x385572,F.solar)
  run(0,-.073,1.663,.167,0x8a6146,F.wood)
  for(const sign of [-1,1]){
   run(sign*1.374,.064,.467,.276,pearl,F.silver)
   run(sign*1.607,.067,.056,.167,ink,F.steel)
   run(sign*1.64,.038,.029,.059,amber,F.led)
   run(sign*.837,-.096,.076,.05,0xffe4c0,F.bulb)
  }
  b.beam(n(-1.29,.22),n(1.29,.22),.057,satin,F.silver,.043)
  m=n
 }
 // Tapered ribs split into open V's, leaving both landings clear.
 const rib=(d:number)=>{
  const p=at(d),k=node(d)
  const ux=d>high?-p.dx:p.dx,uz=d>high?-p.dz:p.dz
  for(const s of [-1,1]){
   const foot=(h:number,x:number):V=>[p.x-s*x*uz,p.y+h,p.z+s*x*ux]
   b.tube(foot(-.316,1.071),foot(1.425,1.11),.161,ink,F.silver,7,.14)
   b.tube(foot(1.364,1.11),foot(1.419,1.11),.146,amber,F.led,8)
   for(const a of [-1,1]){
    const e=node(clamp(d+.954*a,start,end))
    b.tube(foot(1.414,1.11),e(s*1.397,-.011),.103,satin,F.brass,7,.082)
    b.tube(foot(1.425,1.11),e(s*1.385,-.035),.053,pearl,F.silver,6,.043)
   }
  }
  b.beam(k(-1.377,-.128),k(1.377,-.128),.114,satin,F.brass,.126)
 }
 for(const d of [-2.56,1.912,6.417,10.908,15.394,19.97,24.666,27.82,high+2.31,high+6.925,high+11.514,end-1.044])rib(d)
 const edging=(d:number,e:number)=>{
  const start=at(d),end=at(e)
  const dir=Math.atan2(end.x-start.x,start.z-end.z)
  const n=Math.ceil((e-d)/1.297)
  q.place(start.x,0,start.z,dir,()=>{
   for(let i=0;i<n;i++){
    const u=(e-d)*i/n,v=(e-d)*(i+1)/n
    const y=at(d+u).y,h=at(d+v).y
    for(const s of [-1,1]){
     const arm=(x:number,j:number,w:number,t:number,c:number,f:number)=>b.beam([s*x,y+j,-u],[s*x,h+j,-v],w,c,f,t)
     arm(1.061,-.141,.182,.608,ink,F.silver)
     arm(1.162,-.334,.056,.082,amber,F.led)
     arm(1.316,.189,.464,.466,0x353b3c,F.silver)
     arm(1.548,.33,.095,.17,satin,F.brass)
     for(let a=0;a<3;a++){
      const t=(a+.48)/3,z=-u-(v-u)*t,top=y+t*(h-y)+.347
      garden(q.leaves,s*1.332,top,z,.281+.387*rand.next(),rand)
      if(rand.chance(.613))spray(q.leaves,[s*1.537,top+.047,z],s<0?Math.PI:0,.598,-.17-rand.next()*.361,.092,10,0xbecf9e,rand.chance(.5))
     }
    }
   }
  })
 }
 edging(-3.366,0)
 edging(0,turn)
 edging(turn+.354,high-1.213)
 edging(high+1.04,end)
 // Backlit letters and an inset brass pinstripe on both approaches.
 const mid=at(11.448)
 q.place(mid.x,.173,mid.z,mid.yaw,()=>{
  for(const s of [-1,1]){
   for(const k of [-1,1])b.box(s*1.483,9.022,k*4.172,.458,.157,.118,satin,F.steel)
   b.box(s*1.724,8.997,0,.264,1.061,9.887,ink,F.fascia)
   b.box(s*1.794,8.48,0,.126,.059,9.924,satin,F.brass)
   b.box(s*1.849,9.46,0,.064,.043,9.861,amber,F.led)
   q.w.name(q.sign,'M C C A L L U M',s*1.871,8.965,0,7.271,.972,s*Math.PI*.5,0xffe8bd)
  }
 })
 for(const d of [1.156,9.535,16.7,26.012,high+10.28]){
  const p=at(d)
  q.light(p.x,roofLine(d)-.331,p.z,4.331,0xffdba8,1.992)
 }
}

// Wrap the existing supports with champagne fins. All three centres
// coincide with the standard viaduct cuts, outside the drivable lanes.
function piers(q:Studio){
 const {b}=q
 for(const [x,z,h,yaw] of [[-338.36,789.52,5.588,-1.00748],[-366,776.6,5.587,-1.68145],[-378.557,793.444,5.59,.5738]]){
  q.place(x,0,z,yaw,()=>{
   b.cyl(0,2.276,0,1.102,5.011,ink,F.silver,16,1.321)
   b.cyl(0,.219,0,1.182,.507,0x657175,F.silver,16)
   b.box(0,h-.934,0,2.593,1.056,2.538,ink,F.steel)
   b.box(0,h-1.379,0,2.621,.068,2.593,amber,F.strip)
   for(let j=0;j<24;j++){
    b.place(0,0,0,j*Math.PI/12,()=>{
     b.beam([0,.427,-1.119],[0,h-1.436,-1.334],.079,satin,F.brass,.136)
     b.beam([0,h-1.439,-1.334],[0,h-.472,-1.743],.079,satin,F.brass,.136)
     if(!(j%6))b.beam([0,1.042,-1.217],[0,h-1.544,-1.415],.042,amber,F.led)
    })
   }
  })
 }
}

// Two different surveyed polygons bound the setback. Offset each mitre
// continuously so that the soffit follows the clipped street corner too.
function loggia(q:Studio){
 const {b}=q,rand=new RNG(7462)
 const canopy=q.tower(1567018847),plinth=q.tower(1567018849)
 if(!canopy||!plinth)return
 for(const t of [canopy,plinth]){
  const ceiling=t===canopy
  const p=t.points,n=p.length/2,datum=q.a.height.y(t.x,t.z)+(ceiling?t.base:t.h)
  const pts=Array.from({length:n},(_,i)=>{
   const a=(i+n-1)%n*2,c=(i+1)%n*2,x=p[2*i],z=p[2*i+1]
   const da=Math.hypot(x-p[a],z-p[a+1]),dc=Math.hypot(p[c]-x,p[c+1]-z)
   const u=(x-p[a])/da,v=(z-p[a+1])/da,r=(p[c]-x)/dc,s=(p[c+1]-z)/dc
   const k=1/(1+u*r+v*s)
   return (d:number,h:number):V=>[x+(v+s)*k*d,datum+h,z-(u+r)*k*d]
  })
  for(let i=0;i<n;i++){
   const from=pts[i],to=pts[(i+1)%n]
   const seam=(d:number,h:number,w:number,v:number,ink:number,s:number)=>b.beam(from(d,h),to(d,h),w,ink,s,v)
   const [x,,z]=from(0,0),[u,,v]=to(0,0)
   const width=Math.hypot(u-x,v-z),yaw=Math.atan2(v-z,u-x)
   if(ceiling){
    seam(.176,-.276,.656,.896,ink,F.fascia)
    seam(.475,-.132,.123,.323,satin,F.silver)
    seam(.556,-.126,.049,.093,0xffddaa,F.bulb)
    seam(.393,-.663,.207,.083,satin,F.brass)
    seam(-.065,-.723,.137,.062,amber,F.led)
    for(const j of [0,1,2,3])seam(-.846-j*.626,-.157,.617,.445,0x976c52,F.wood)
    seam(-3.045,-.345,.113,.132,0xffe4b7,F.led)
    seam(-3.322,-.2,.303,.498,ink,F.silver)
    const count=Math.max(1,Math.round(width/1.807))
    for(let j=0;j<count;j++){
     const f=(j+.5)/count
     const a=from(-.232,-.433),c=to(-.232,-.433),d=from(-3.442,-.433),e=to(-3.442,-.433)
     b.beam([a[0]+(c[0]-a[0])*f,a[1],a[2]+(c[2]-a[2])*f],[d[0]+(e[0]-d[0])*f,d[1],d[2]+(e[2]-d[2])*f],.117,satin,F.brass,.128)
    }
    continue
   }
   seam(.163,.139,.873,.779,ink,F.silver)
   seam(.559,.31,.117,.128,satin,F.brass)
   seam(.609,.081,.043,.072,0x91eeed,F.led)
   seam(.381,1.114,.081,.071,pearl,F.silver)
   q.place(x,datum,z,yaw,()=>{
    const gaps=Math.max(1,Math.round(width/3.5))
    for(let k=0;k<gaps;k++){
     const f=k*width/gaps
     b.cyl(f,.725,-.38,.055,.867,ink,F.silver,6)
     if((k&1)===0){
      const h=f+.61
      for(const s of [-1,1]){
       b.tube([h,.173,1.114],[h+s*1.608,6.899,.588],.183,pearl,F.silver,9,.134)
       b.tube([h,.173,.942],[h+s*1.608,6.409,.404],.038,amber,F.strip,5)
      }
     }
    }
    for(let j=.51;j<width;j+=.675){
     const spread=.57+rand.next()*.55
     garden(q.leaves,j,.438,-.063,spread,rand)
     if(Math.cos(j*1.03)>.36)spray(q.leaves,[j,.621,-.645],-1.571,1.285,-rand.range(.579,1.342),.286,rand.pick([7,8,10]),0xd2d5ac,rand.chance(.5))
    }
    for(let j=3.51;j<width-2.17;j+=6.027){
     b.cyl(j,.34,1.436,.736,.69,0x3f3b3d,F.steel,10,.862)
     b.cyl(j,.684,1.436,.87,.092,satin,F.brass,10)
     b.cyl(j,1.65,1.436,.13,2.114,0x655a4b,F.bark,7,.083)
     for(let k=0;k<7;k++){
      const s=k*2.4,h=rand.range(2.307,3.397),a=j+.82*Math.cos(s),d=1.436+.82*Math.sin(s)
      b.tube([j,1.59,1.436],[a,h,d],.059,0x59514c,F.bark,5,.019,false)
      garden(q.leaves,a,h-.4,d,rand.range(1.484,2.569),rand,rand.pick([6,7,9]))
     }
     q.light(j,1.11,.395,4.655,0xffd3a3,.764)
    }
   })
  }
 }
}

export function mcCallum(m:Monuments){
 m.site(-356,787,484,q=>{roof(q);piers(q);loggia(q)},'mccallum')
}
