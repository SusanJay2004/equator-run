import {interiors} from './interiors'
import * as T from 'three'
import {Batch,V} from '../geometry'
import {cos,sin,smooth,clamp,TAU} from '../math'
import {Monuments,Studio} from './atelier'
import {F} from './fabric'
import {L} from './optics'

const centreX=2481.2,centreZ=-2037.9,axis=.861
const steel=0x514e50,chrome=0xa3b3ba,pearl=0xe4e3dd,seat=0xcc3929,coal=0x282734
const white=0xfff9ed,cold=0xb0f8ff,red=0xff3026,navy=0x17313c
const radius=207.24,level=-124.71,outer=154.83
const halfWidth=58.47,halfLength=76.58
const roofHeight=(r2:number)=>level+Math.sqrt(radius*radius-r2)
const fieldY=.127

export function nationalStadium(m:Monuments){
 m.omit(interiors.stadium)
 m.omitIn(t=>t.part&&Math.hypot(t.x-centreX,t.z-centreZ)<117&&t.base>9,true)
 // The roof mechanism owns its own clock so a distant mesh hand-off
 // can never change the aperture mid-motion or leave a rain occluder.
 m.site(centreX,centreZ,6835,retract)
 const roof=(q:Studio,low:boolean)=>q.place(centreX,0,centreZ,axis,()=>{
  dome(q,low)
  podium(q,low)
 })
 m.site(centreX,centreZ,6835,q=>roof(q,false),'stadium-canopy',{swapAt:1192,draw:q=>roof(q,true)})
 m.site(centreX,centreZ,1978,q=>q.place(centreX,0,centreZ,axis,()=>{
  surrounds(q)
  bowl(q)
  field(q)
 }),'stadium-bowl')
}

// The two leaves move about the centre of curvature of the dome.
// Rotating on the local Z axis lets them clear the stationary shell
// along a concentric arc without shearing at either end of their travel.
function retract(q:Studio){
 const group=q.chunk.add(new T.Group(),L.solid)
 group.position.set(centreX,level,centreZ)
 group.rotation.y=-axis
 const parts:T.Mesh[]=[]
 for(const side of [-1,1]){
  const b=new Batch()
  const point=(u:number,v:number,h=0):V=>{
   const x=u*(halfWidth+.263)*side,z=v*(halfLength+.269)
   return [x,roofHeight(x*x+z*z)-level+1.283+h,z]
  }
  for(let i=0;i<12;i++)for(let j=0;j<30;j++){
   const u=i/12,v=j/15-1,c=(i+1)/12,w=(j+1)/15-1
   const a=point(u,v),g=point(c,v),d=point(u,w),k=point(c,w)
   const plate=side<0?[a,d,k,g]:[a,g,k,d]
   const normal=plate.map(([x,y,z])=>[x/radius,y/radius,z/radius] as V)
   b.quad(plate[0],plate[1],plate[2],plate[3],pearl,F.crown,[u,v,c,w],normal)
   if(i%2===0)b.beam(a,d,.196,steel,F.silver)
   if(i===0||i===11)b.beam(i===0?a:g,i===0?d:k,.487,cold,F.led)
   if(j%3===0)b.beam(a,g,.171,steel,F.steel)
   if(j===0||j===29)b.beam(j===0?a:d,j===0?g:k,.763,pearl,F.silver)
   if((i===0||i===11)&&j%3===0)b.beam(point(u,v,-1.227),point(u,w,-1.227),.677,chrome,F.steel)
  }
  const o=b.mesh(q.f.standard,true)
  group.add(o)
  parts.push(o)
  q.chunk.cleanup(()=>o.geometry.dispose())
 }
 // The rain mask is rasterised from the actual moving shell. The
 // windscreen also needs an instantaneous ray test at the camera.
 const under=(x:number,y:number,z:number)=>{
  const a=x-centreX,d=z-centreZ
  const u=Math.abs(cos(axis)*a+sin(axis)*d),v=-sin(axis)*a+cos(axis)*d
  if(u>halfWidth+.437||Math.abs(v)>halfLength+.323||y>roofHeight(u*u+v*v)+1.283)return false
  const leading=sin(parts[0].rotation.z)*(Math.sqrt(radius*radius-v*v)+1.283)
  return u+.04>=leading
 }
 q.d.covers.add(under)
 q.chunk.cleanup(()=>q.d.covers.delete(under))
 let prev=q.d.time,open=q.city.rain>.184?0:1
 q.tick.push(t=>{
  const d=clamp(t-prev,0,.17)
  prev=t
  open=clamp(open+(q.city.rain>.184?-1:1)*d/8.153)
  for(let j=0;j<2;j++)parts[j].rotation.z=(j?-.343:.343)*smooth(0,1,open)
 })
}

// Straight running rails at the rectangular oculus blend into the
// circular perimeter. Leave a city-facing opening above the lower bowl.
function dome({b,sign}:Studio,low=false){
 const edge=low?16:28,count=edge*4,depth=low?9:17
 const border=(i:number)=>{
  const section=Math.floor(i/edge)%4,t=i%edge/edge*2-1
  const x=halfWidth*[1,-t,-1,t][section],z=halfLength*[t,1,-t,-1][section]
  const r=Math.hypot(x,z),dx=x/r,dz=z/r
  const extent=outer-34.657*smooth(.746,.967,dz)
  return (j:number,dy=0):V=>{
   const h=r+(extent-r)*j/depth
   return [dx*h,roofHeight(h*h)+dy,dz*h]
  }
 }
 const normal=([x,y,z]:V):V=>[x/radius,(y-level)/radius,z/radius]
 for(let i=0;i<count;i++){
  const left=border(i),right=border(i+1)
  for(let j=0;j<depth;j++){
   const a=left(j),c=right(j),g=right(j+1),d=left(j+1)
   b.quad(a,c,g,d,pearl,F.crown,[i,j,i+1,j+1],[normal(a),normal(c),normal(g),normal(d)])
   if(!low)sign.beam(a,c,j%3===0?.163:.116,chrome,F.silver)
   if(!low&&i%2===0){
    sign.beam(a,d,.114,chrome,F.silver)
    sign.beam(left(j,-2.876),left(j+1,-2.876),.207,steel,F.silver)
    sign.beam(left(j,-.144),left(j+1,-2.87),.147,chrome,F.steel)
    if(j%3===0)sign.beam(left(j,-.126),left(j,-2.876),.117,steel,F.steel)
   }
   if(!low&&j%3===0)sign.beam(left(j,-2.857),right(j,-2.857),.214,chrome,F.steel)
   if(j===depth-1){
    b.quad(d,g,right(j+1,-3.48),left(j+1,-3.48),steel,F.silver)
    b.beam(left(j+1,-.4),right(j+1,-.4),.493,red,F.led)
    b.beam(left(j+1,-2.6),right(j+1,-2.6),.194,cold,F.led)
    if(d[1]<15&&i%2===0){
     b.beam([d[0]*.933,1.224,d[2]*.933],d,1.36,chrome,F.steel)
    }
   }
   if(j===0){
    b.quad(c,a,left(j,-4.76),right(j,-4.76),coal,F.steel)
    b.beam(left(0,-3.816),right(0,-3.816),.677,cold,F.led)
    b.beam(left(0,.581),right(0,.581),.639,steel,F.silver)
   }
  }
 }
}
const ring=(i:number,y:number,rx:number,rz=rx):V=>[sin(i*TAU/96)*rx,y,cos(i*TAU/96)*rz]
function podium(q:Studio,low=false){
 const {b,sign}=q
 for(let i=0;i<96;i++){
  const pt=(y:number,r:number)=>ring(i,y,r)
  const next=(y:number,r:number)=>ring(i+1,y,r)
  const gap=i%12===0||i%12===11
  const edge=pt(0,147),top=pt(10.221,147.419)
  if(low){
   if(!gap)b.quad(edge,next(0,147),next(10.221,147.419),top,navy,F.darkGlass)
   b.quad(top,next(10.221,147.419),next(12.633,151.391),pt(12.633,151.391),steel,F.perforated)
   b.beam(pt(10.327,148.339),next(10.327,148.339),.457,red,F.led)
   continue
  }
  if(!gap){
   b.quad(edge,next(0,147),next(10.221,147.419),top,navy,F.darkGlass)
   const [x,,z]=pt(.5,147)
   b.beam(edge,top,.28,chrome,F.steel)
   for(let j=1;j<4;j++){
    const p=ring(i+j/4,0,147),g=ring(i+j/4,10.21,147.423)
    sign.beam(p,g,j%2===0?.127:.082,j%2===0?pearl:steel,F.steel)
   }
   for(const y of [1.122,3.78,5.041,8.236])b.beam(pt(y,147.436),next(y,147.436),y===5.041?.176:.098,y===3.78?white:chrome,y===3.78?F.strip:F.steel)
   if(i%3===0)q.light(x*1.02,4,z*1.02,7.33,white,.673)
  }
  b.quad(top,next(10.221,147.419),next(12.633,151.391),pt(12.633,151.391),steel,F.perforated)
  b.beam(pt(10.327,148.339),next(10.327,148.339),.34,red,F.led)
  b.beam(pt(9.684,147.54),next(9.684,147.54),.18,cold,F.led)
  b.beam(pt(12.519,150.121),pt(8.757,143.363),.565,chrome,F.silver)
  if(i%12===0){
   const a=i*TAU/96
   q.place(sin(a)*149,0,cos(a)*149,Math.PI-a,()=>{
    b.box(0,7.538,-.203,24,3.212,1.341,coal,F.silver)
    b.box(0,5.801,.216,29.684,.37,4.137,steel,F.steel)
    b.box(0,5.713,-1.827,29.756,.179,.171,red,F.led)
    q.w.name(sign,'NATIONAL STADIUM',0,7.634,-.964,20.3,1.833,0,white)
    for(const side of [-1,1]){
     b.box(side*9.183,2.839,.133,.674,5.644,.77,steel,F.stone)
     b.box(side*9.183,2.998,-.299,.157,5.205,.183,cold,F.strip)
     b.box(side*5.743,1.037,1.5,.938,2.094,1.832,red,F.paint)
     b.box(side*5.743,1.324,.55,.681,1.013,.101,navy,F.glass)
    }
    q.light(0,5.148,.647,12.6,white,1.321)
   })
  }
  if(i%6===3){
   const a=pt(0,134.766)
   b.cyl(...ring(i,7.19,136.957),.583,14.381,chrome,F.silver,8,.773)
   b.beam(a,pt(21.72,130.087),.657,pearl,F.stone)
  }
 }
}

function bowl(q:Studio){
 const {b,sign}=q
 const tiers=[[50.41,70.75,1.212,78.39,90.176,12.678],[81.269,92.068,14.983,101.64,107.64,24.736],[103.569,109.81,27.377,118.665,119.7,37.223]]
 for(let i=0;i<96;i++){
  for(const [j,[rx,rz,y,u,v,h]] of tiers.entries()){
   if(j>0&&(i<8||i>=88))continue
   if(i%12===0||i%12===11)continue
   const a=ring(i,y,rx,rz),d=ring(i+1,y,rx,rz),g=ring(i,h,u,v),e=ring(i+1,h,u,v)
   const n:V=[-sin((i+.5)*TAU/96)*.637,.77,-cos((i+.5)*TAU/96)*.637]
   const l=Math.round(Math.hypot(e[0]-g[0],e[2]-g[2])/.57)
   const rows=[33,24,20][j]
   // One broad ramp is used for walking and distant shadow silhouettes.
   // The treads and rows are batched separately from the collision mesh.
   b.quad(a,d,e,g,steel,F.stone)
   for(let k=0;k<rows;k++){
    const f=k/rows,t=(k+1)/rows
    const y0=y+(h-y)*f+.012,y1=y+(h-y)*t+.019
    const pos=(p:number,z:number,y:number)=>ring(p,y,rx+(u-rx)*z,rz+(v-rz)*z)
    const l0=pos(i,f,y0),r0=pos(i+1,f,y0),l1=pos(i,f,y1),r1=pos(i+1,f,y1)
    const l2=pos(i,t,y1),r2=pos(i+1,t,y1)
    const stair=i%4===2
    if(stair){
     sign.quad(l0,r0,r1,l1,chrome,F.stone,undefined,n)
     sign.quad(l1,r1,r2,l2,pearl,F.stone,undefined,[0,1,0])
    }else{
     sign.quad(l0,r0,r1,l1,seat,F.bleachers,[0,k,l,k+.856],n)
     sign.quad(l1,r1,r2,l2,seat,F.bleachers,[0,k+.876,l,k+.34],[0,1,0])
    }
   }
   const lip=ring(i,y-(j?2.01:1.381),rx,rz),rib=ring(i+1,y-(j?2.01:1.381),rx,rz)
   b.quad(lip,rib,d,a,navy,F.silver)
   sign.beam(a,d,.183,j===1?red:white,F.strip)
   // Clad the back wall all the way to the concrete concourse.
   if(j===0){
    const pa=ring(i,0,u-6,v-6),pb=ring(i+1,0,u-6,v-6)
    b.quad(pa,pb,e,g,navy,F.flute)
    const u0=ring(i,.186,u-5.811,v-5.811),u1=ring(i+1,.186,u-5.811,v-5.811)
    sign.beam(u0,u1,.143,red,F.led)
    sign.beam(ring(i,4.682,u-3.51,v-3.51),ring(i+1,4.682,u-3.51,v-3.51),.17,white,F.strip)
    if(i%3===1){
     const light=ring(i,4.74,u-1.616,v-1.616)
     q.light(...light,8.38,white,.697)
    }
   }else b.quad(g,e,ring(i+1,y-2.472,u-6,v-6),ring(i,y-2.472,u-6,v-6),steel,F.stone)
   if(j>0){
    const u0=ring(i,y-1.018,rx-.042,rz-.042),u1=ring(i+1,y-1.018,rx-.042,rz-.042)
    const colour=j===1?0x7edaff:0xef2228
    sign.beam(u0,u1,.523,colour,F.led)
   }
   if(i%12===1||i%12===10){
    const k=i%12===1?i:i+1
    const r0=ring(k,y,rx,rz),r1=ring(k,h,u,v)
    b.quad(r0,r1,ring(k,0,u-6,v-6),ring(k,0,rx,rz),steel,F.perforated)
    sign.beam(r0,r1,.357,pearl,F.silver)
    sign.beam(ring(k,y+.918,rx,rz),ring(k,h+.918,u,v),.091,white,F.strip)
   }
  }
  if(i%12===1){
   const a=ring(i-1,8.477,90.733)
   b.cyl(...a,.47,16.44,chrome,F.silver,7,.28)
   q.light(...ring(i,6.119,58,78),17.429,white,.962)
  }
  if(i%6===0){
   const angle=i*TAU/96
   const c=ring(i,34.377,104.931)
   q.place(...c,-angle,()=>{
    b.box(0,0,0,14.353,1.003,.722,steel,F.steel)
    b.panel(0,.06,-.414,13.33,.734,0,cold,F.bulb)
    for(const s of [-1,1])b.box(s*6.353,-3.341,.139,.183,6.429,.217,steel,F.silver)
   })
  }
 }
}

// An actual 105 m × 68 m pitch, with markings in the same metric space
// as the highway network. Keep the grass clear of tree generation.
function field(q:Studio){
 const {b,sign}=q,y=fieldY+.018
 b.tile(0,fieldY,0,83,120,0x529052,F.pitch)
 const line=(x:number,z:number,w:number,d:number)=>sign.tile(x,y,z,w,d,pearl,F.stone)
 for(const side of [-1,1]){
  line(34*side,0,.132,105)
  line(0,52.5*side,68,.132)
  for(const [width,length] of [[40.32,16.5],[18.32,5.5]]){
   for(const dir of [-1,1])line(dir*width*.5,side*(52.5-length*.5),.121,length)
   line(0,side*(52.5-length),width,.122)
  }
  b.cyl(0,y,side*41.5,.19,.018,pearl,F.stone,10)
  const pos=(j:number):V=>[9.15*sin(j*.9273),y,side*(41.5-9.15*cos(j*.9273))]
  for(let i=-12;i<12;i++)sign.beam(pos(i/12),pos((i+1)/12),.112,pearl,F.stone)
  q.place(0,fieldY,side*52.5,side>0?0:Math.PI,()=>{
   for(const s of [-1,1]){
    b.cyl(s*3.66,1.22,0,.059,2.46,white,F.paint,8)
    sign.beam([s*3.66,2.44,0],[s*3.66,2.44,1.144],.064,white,F.paint)
    sign.beam([s*3.66,2.44,1.144],[s*3.66,0,2.11],.064,pearl,F.paint)
   }
   b.box(0,2.44,0,7.341,.126,.126,white,F.paint)
   for(let i=-24;i<=24;i++){
    const x=3.66*i/24
    sign.beam([x,2.44,1.144],[x,0,2.106],.017,pearl,F.stone)
   }
   for(let j=0;j<16;j++){
    const y=j/16*2.44,z=2.106-y*.394
    sign.beam([-3.66,y,z],[3.66,y,z],.015,pearl,F.stone)
   }
  })
 }
 line(0,0,68,.127)
 b.cyl(0,y,0,.181,.018,white,F.stone,12)
 for(let j=0;j<72;j++)sign.beam(ring(j*96/72,y,9.15),ring((j+1)*96/72,y,9.15),.119,pearl,F.stone,.017)
}

function surrounds(q:Studio){
 const {b,sign}=q
 for(let i=0;i<96;i++){
  const local=(j:number,r:number,height:number)=>ring(j,height,r,r)
  const r0=local(i,154,.084),r1=local(i+1,154,.084)
  b.tri([0,.084,0],r0,r1,0x8b8986,F.stone,[0,1,0])
  b.quad(r0,r1,local(i+1,161,.031),local(i,161,.031),0x8b8986,F.stone,undefined,[0,1,0])
  if(i%12===0||i%12===11)continue
  const pt=(j:number,y:number)=>ring(j,y,46.37,66.51)
  b.quad(pt(i,.159),pt(i+1,.159),pt(i+1,1.313),pt(i,1.313),navy,F.steel)
  const mid=(i+.5)*TAU/96
  const x=sin(mid)*46.37,z=cos(mid)*66.51
  const ang=-Math.atan2(66.51*sin(mid),46.37*cos(mid))
  q.place(x,.751,z,ang,()=>{
   const w=(3.011+1.25*sin(mid)**2)
   if(i%3===1){
    b.panel(0,0,-.096,w,.854,0,red,F.led)
    q.w.name(sign,'SG   2070',0,0,-.125,2.707,.638,0,white)
   }else q.w.name(sign,i%2?'SINGAPORE':'EQUATOR',0,0,-.132,w-.246,.643,0,i%2?white:cold)
  })
 }
 for(const side of [-1,1]){
  q.place(0,34.3,97.383*side,side>0?0:Math.PI,()=>{
   const h=roofHeight(97.383**2)-34.3
   for(const dir of [-1,1]){
    b.box(dir*11.833,(h+5)*.5,1,.616,h-6,.546,steel,F.silver)
    b.box(dir*14.374,0,0,.241,13.135,1.244,red,F.led)
   }
   b.box(0,0,0,28.59,13.051,1.057,coal,F.silver)
   b.panel(0,0,-.572,27.94,12.388,0,0x091b27,F.perforated)
   q.w.name(sign,'NATIONAL STADIUM',0,3.941,-.667,20.443,2.338,0,white)
   q.w.name(sign,'SG   2070',0,-1.373,-.691,18.47,5.442,0,cold)
   b.box(0,-5.121,-.692,26.888,.249,.041,red,F.led)
  })
 }
}
