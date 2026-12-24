import {interiors} from './interiors'
import * as T from 'three'
import {V,Batch,add,sub,cross,unit,between,scale,tone} from '../geometry'
import {TAU,cos,sin,RNG,clamp,smooth,lerp} from '../math'
import {Studio,Monuments} from './atelier'
import {F} from './fabric'
import {L} from './optics'
import {arc,pipe,lathe,bezier,sculpt,xyz,up,pi,changeY} from './loft'
import {garden,spray} from './trees'
import {terracePalm} from './sands'
import {Fountains} from './fountains'
import {streetFunctions,streetVertex} from './helios'

const shell=0xeee9dc,aluminium=0x9aa9ad,graphite=0x454e58,glass=0x33657c,brass=0xa8763e,bronze=0x986642
const cool=0xa7f3ff,candle=0xffcd8e,navy=0x233d53
export const jewelCentre={x:15323,z:-8207},vortexCentre={x:15326,z:-8196}
// The opening really is off-axis. The train runs through the long side of
// the torus without entering the waterfall.
const X=15323,Z=-8207,az=.40153
const vx=3*cos(az)+11*sin(az),vz=-3*sin(az)+11*cos(az)
const height=40.05
const waterProgram=streetFunctions+`
void main(){
 clipMirror();
 float t=clockTime;
 vec2 uv=coord;
 float descent=1.-uv.y;
 vec2 roll=vec2(uv.x*265.,sqrt(descent+.014)*18.66-t*7.37);
 float a=fb(roll*vec2(.967,.44)),b=fb(roll*vec2(.373,.281)),d=fb(roll*vec2(.27,.64)+3.5*t);
 float q=.2*a+.67*b+.298*d;
 float flow=.375+.596*q;
 float light=.269+.581*q+.339*abs(dot(normalize(cameraPosition-worldPoint),worldNormal));
 float night=1.-day;
 vec3 pigmentDay=vec3(.306,.607,.696)+q*vec3(.284,.303,.358);
 vec3 violet=.592+.41*cos(vec3(1.9,3.6,5.97)+t*.6+descent*3.);
 vec3 shade=mix(pigmentDay,violet,.82*night)*light*(.88+.41*q);
 shade+=mix(vec3(.692,.811,1.),vec3(1.),day)*smoothstep(.76,1.021,q)*.7;
 gl_FragColor=vec4(shade,.29+.272*flow);
}
`
const waterVertex=streetVertex
function vortex(q:Studio){
 const {b}=q
 const curtain=new Batch()
 const material=new T.ShaderMaterial({uniforms:q.d.u,vertexShader:waterVertex,fragmentShader:waterProgram,transparent:true,depthWrite:false,side:T.DoubleSide})
 const jets=new Fountains(),rng=jets.rng
 const offset=(ang:number,y:number,r:number)=>arc([vx,y,vz],r,ang)
 curtain.place(X,0,Z,az,()=>{
  for(let i=0;i<2;i++){
   const shape=(u:number,v:number)=>{
    const t=TAU*u+.136*v
    const r=3.654+.331*i+5.526*v**13.536+.711*(1.-v)**5+.177*sin(44.*t+7.121*v)+.148*sin(65.*t+3.*v)
    return offset(t,.532+v*39.56,r)
   }
   sculpt(curtain,shape,94,27,0xa1dae7,F.aqua,true)
  }
 })
 const falls=q.chunk.static(curtain,material,L.halo,41)
 q.chunk.cleanup(()=>material.dispose())
 if(falls)falls.renderOrder=41
 q.place(X,0,Z,az,()=>{
  b.cyl(vx,.263,vz,9.759,.319,0x193342,F.darkGlass,64)
  b.cyl(vx,.456,vz,9.113,.1,0x008e95,F.aqua,64)
  lathe(b,[vx,.427,vz],[[0,9.01],[.21,9.635],[.4,9.524],[.416,8.976],[.156,8.756]],64,0x475564,F.silver)
  pipe(b,t=>offset(TAU*t,.892,9.473),67,.057,cool,F.illumine,6)
  pipe(b,t=>offset(TAU*t,1.371,9.491),66,.042,aluminium,F.silver,6)
  for(let i=0;i<36;i++){
   const a=i*TAU/36
   b.cyl(...offset(a,.893,9.491),.041,1.03,aluminium,F.silver,6)
   b.oval(...offset(a,.547,6.981),.282,.063,.289,i%3===1?0x3c89ff:0xc37aff,F.illumine,6,3)
   if(i%6===0)q.light(...offset(a,2.194,7.984),12.91,0x52cfff,2.36)
  }
  for(let j=0;j<4716;j++){
   const a=rng.next()*TAU
   if(j%4===0){
    const start=b.pos(offset(a,height,9.653+rng.range(-.26,.231)))
    const dest=b.pos(offset(a+.36,.361,4.01+rng.range(-.27,.666)))
    // Curved descent is integrated by the common spray shader.
    jets.add(start,dest,37.843,2.962,rng.range(34.4,91.341))
   }else{
    const start=b.pos(offset(a,.547,rng.range(3.721,4.821)))
    const end=b.pos(offset(a+.144,.452,rng.range(5,8.581)))
    jets.add(start,end,rng.range(.531,5.961),rng.range(.93,1.832),rng.range(42,112))
   }
  }
  const floor=(u:number,v:number)=>{
   const angle=TAU*u
   return arc([vx*(1.-v),.189,vz*(1.-v)],7.+95.*v,angle,7.+68.*v)
  }
  sculpt(b,floor,68,3,0x998d7d,F.slab,true)
  for(const r of [11.213,12.861,13.126,14.112,17.65,19.662]){
   pipe(b,t=>offset(t*TAU,.184,r),61,.038,brass,F.silver,4)
  }
 })
 jets.finish(q)
}

// 96 radial ribs taper toward the asymmetric opening. Staggered triangular
// panels meet on the same nodes as the structural lattice.
function canopy(q:Studio){
 const {b,g,sign,w}=q
 const rng=new RNG(24746)
 const Nu=92,Nv=28
 const offset=(u:number,v:number):V=>{
  const a=u*TAU
  const edge=arc([0,0,0],106.49,a,77.944)
  const lip=arc([vx,0,vz],9.654,a)
  const r=Math.sin(pi*.5*v)
  const p=between(lip,edge,r)
  p[1]=12.126+27.984*cos(pi*.5*v)+12.511*sin(pi*v)**.716
  return p
 }
 q.place(X,0,Z,az,()=>{
  const d=(u:number,v:number,h=0)=>changeY(offset((u+v%2*.5)/Nu,v/Nv),h)
  const room=new Batch()
  const panels=new T.ShaderMaterial({
   vertexShader:streetVertex,
   fragmentShader:streetFunctions+`
    void main(){
     vec3 ray=normalize(worldPoint-cameraPosition);
     vec3 n=normalize(worldNormal);
     float edge=abs(dot(n,ray));
     vec3 col=highSky(normalize(reflect(ray,n)),1.3);
     col=mix(col,vec3(.022,.115,.148),.267);
     float opacity=.449+.247*(1.-edge);
     if(!gl_FrontFacing){
      col=mix(vec3(.731,.854,.866)*highSky(ray,1.),vec3(.042,.119,.171),.25);
      opacity=.386+.33*(1.-edge);
     }
     gl_FragColor=vec4(col*pigment,opacity);
    }
   `,side:T.DoubleSide,uniforms:q.d.u,transparent:true,depthWrite:false})
  room.place(X,0,Z,az,()=>{
   for(let i=0;i<Nu;i++){
    for(let j=0;j<Nv;j++){
     const u=d(i,j),v=d(i+1,j),r=d(i+1,j+1),s=d(i,j+1)
     const c=tone(0xbadcdf,rng.range(.85,1.122))
     // Inner and outer sides are oriented consistently for transmission.
     room.tri(u,v,s,c,F.glass)
     room.tri(s,v,r,c,F.glass)
     b.beam(u,v,j<4?.074:.123,j%3===0?shell:aluminium,F.silver)
     b.beam(u,s,.104,i%4===0?shell:aluminium,F.silver)
     const end=j%2===0?s:r
     b.beam(j%2===0?v:u,end,.076,aluminium,F.silver)
    }
    if(i%6===0){
     const p=d(i,Nv-5)
     const h=changeY(p,-6.312)
     b.tube([h[0],-.15,h[2]],h,.261,graphite,F.silver,9,.163)
     for(const v of [-1,1])b.tube(h,d(i+v,Nv-5),.11,shell,F.silver,7)
    }
   }
  })
  q.chunk.static(room,panels,L.cover,35)
  q.chunk.cleanup(()=>panels.dispose())
  for(const t of [0,1]){
   pipe(b,u=>offset(u,t),96,.267,shell,F.silver,7)
   pipe(b,u=>changeY(offset(u,t),-.319),96,.082,cool,F.strip,5)
  }
  // Open portals along the four approach axes interrupt the glazed wall.
  for(let i=0;i<96;i++){
   const u=i/96,v=(i+1)/96
   const P=offset(u,1),Q=offset(v,1)
   const cut=Math.min(i%24,23-i%24)<2
   b.cyl(...changeY(P,-6.24),.126,12.411,aluminium,F.silver,7)
   const a=changeY(P,cut?-5.662:-12.275),d=changeY(Q,cut?-5.662:-12.275)
   const n=unit([P[0],0,P[2]])
   b.quad(a,d,Q,P,0x328194,F.glass,undefined,n)
   b.beam(changeY(P,-5.687),changeY(Q,-5.687),.176,shell,F.silver,.193)
   if(cut)b.beam(changeY(P,-5.924),changeY(Q,-5.924),.394,candle,F.led,.134)
   if(i%6===0&&!cut)q.light(...changeY(P,-6.77),14,0xfddd97,1.43)
  }
  for(const s of [-1,1]){
   b.box(0,7.82,78.213*s,18.457,4.271,.994,navy,F.darkGlass)
   b.box(0,5.522,81.228*s,25.127,.335,8.73,shell,F.silver)
   w.name(sign,'JEWEL',0,8.521,s*78.772,10.382,2.029,s>0?pi:0,0xe6fdff)
   w.name(sign,'CHANGI  AIRPORT',0,6.554,s*78.771,10.281,.815,s>0?pi:0,0xffdc8e)
  }
 })
}
function terraces(q:Studio){
 const {b,g}=q
 const rng=new RNG(8142)
 q.place(X,0,Z,az,()=>{
  // Cross-shaped slots remain open from outside to the basin. Four
  // ellipses of foliage screen the stacked shopping galleries.
  for(let k=0;k<5;k++){
   const y=k*4.034+.15,inner=28.361+5.546*k
   const point=(a:number,r:number,h:number)=>arc([vx*.61,h,vz*.471],r*1.18,a,r)
   for(let i=0;i<64;i++){
    const a=i*TAU/64,d=(i+1)*TAU/64
    if(i%16<2||i%16>=14)continue
    const p=point(a,inner,y),r=point(d,inner,y),u=point(a,inner,y+3.925),v=point(d,inner,y+3.925)
    if(Math.abs((p[2]+r[2])*.5+3.46)<7.19&&y<16.5)continue
    b.quad(p,r,v,u,k===0?0x5e6259:0x345443,F.stone,undefined,unit([0-p[0],0,-p[2]]))
    const C=point(d,inner+5.856,y+3.925),D=point(a,inner+5.856,y+3.925)
    const bottom=(p:V)=>changeY(p,-p[1]-.134)
    b.quad(bottom(D),bottom(C),C,D,0x686961,F.stone)
    b.quad(bottom(u),u,D,bottom(D),0x787061,F.stone)
    b.quad(bottom(v),v,C,bottom(C),0x787061,F.stone)
    if(k)b.quad(bottom(u),bottom(v),r,p,0x285139,F.stone)
    b.quad(u,v,point(d,inner+5.856,y+3.925),point(a,inner+5.856,y+3.925),0x4f6639,F.leaf,undefined,up)
    b.beam(u,v,.248,0xc3c1ad,F.slab,.395)
    b.beam(changeY(u,-.239),changeY(v,-.239),.315,k%2?cool:candle,F.strip,.093)
    const n=point(a,inner+2.114,y+3.96)
    for(let j=0;j<3;j++){
     const f=point(a+j*TAU/194,inner+1.591,y+3.91)
     garden(q.leaves,...f,rng.range(1.231,2.964),rng)
    }
    if(rng.chance(.66))terracePalm(q,n,rng.range(4.112,9.297),rng)
    for(let j=0;j<5;j++){
     const f=point(a+TAU*j/326,inner+.241,y+3.826)
     spray(q.leaves,f,a+pi,1.446,-rng.range(1.328,3.748),1.21,rng.pick([5,11,12,13]),0x97c580,j%2===0,true)
    }
    if(i%9===0&&k%2===0)q.light(...point(a,inner-1.972,y+2.711),12.27,k===0?0xffb964:0x5acdc5,2.144)
   }
  }
  for(let i=0;i<56;i++){
   const angle=i*TAU/56,far=(i+1)*TAU/56
   if(i%14===0||i%14===13||Math.abs(62.491*sin(angle)+3.46)<7.5)continue
   const p=arc([0,-1,0],88.161,angle,62.491),d=arc([0,-1,0],88.161,far,62.491)
   const n=unit([-p[0],0,-p[2]])
   g.quad(p,d,changeY(d,24.51),changeY(p,24.51),0x947458,123,[0,0,8.886,24.51],n)
   for(let k=1;k<=5;k++){
    b.beam(changeY(p,4.823*k),changeY(d,4.823*k),1.462,brass,F.silver,.381)
    b.beam(changeY(p,4.823*k+.281),changeY(d,4.823*k+.281),1.481,candle,F.strip,.111)
   }
  }
 })
}

function skytrain(q:Studio){
 // Follow both surveyed tracks, including the bends and their approach
 // viaducts. A single shuttle turns round at the terminal platforms.
 const rails=q.a.streets.filter(s=>s.kind===9&&s.left<15427&&s.right>15237&&s.top< -8150&&s.bottom> -8251)
 const west=rails.find(s=>s.left<15100&&s.right<15239)
 const east=rails.find(s=>s.left>15347&&s.left<15350&&s.right>15471)
 const a=rails.find(s=>s.left>15237&&s.right>15424&&s.points.length===4)
 const b=rails.find(s=>s.left>15237&&s.right>15424&&s.points.length===8)
 if(!west||!east||!a||!b)return
 const {r}=q
 const first=r.length(west),last=r.length(east)
 const sample=(s:number,back:boolean)=>{
  const d=r.length(back?b:a)
  return s<first?r.at(west,s):s>first+d?r.at(east,s-d-first):back?r.at(b,s-first):{...r.at(a,d-s+first),yaw:r.at(a,d-s+first).yaw+pi}
 }
 {
  const coach=new Batch()
  coach.box(0,.529,0,2.631,1.058,10.955,shell,F.silver)
  coach.box(0,1.921,0,2.617,1.836,10.991,glass,F.darkGlass)
  coach.box(0,2.851,0,2.458,.124,10.868,shell,F.silver)
  coach.box(0,1.128,0,2.688,.093,10.927,cool,F.led)
  for(const s of [-1,1]){
   coach.oval(0,1.54,s*5.368,1.309,1.303,.827,navy,F.glass,11,9)
   for(let i=-4;i<=4;i++)coach.box(1.313*s,1.949,i*1.163,.039,1.528,.074,shell,F.silver)
   coach.box(s*.719,1.217,-6.029,.496,.122,.164,0xccffff,F.led)
   q.w.name(coach,s>0?'T 2':'T 3',s*1.334,.647,.617,2.106,.712,s*pi/2,navy)
  }
  const train=new T.InstancedMesh(coach.geometry(true),q.f.standard,3)
  const tmp=new T.Object3D()
  q.chunk.add(train,L.solid,()=>{train.geometry.dispose();train.dispose()})
  train.frustumCulled=false
  q.tick.push(t=>{
   const clock=(t+39.5)%168,back=clock>84
   const length=first+last+r.length(back?b:a)
   const progress=clamp(((back?168-clock:clock)-3)/78)
   const s=21+(length-42)*(progress-Math.sin(progress*TAU)*.047)
   for(let i=0;i<3;i++){
    const v=s+12.411*(i-1)
    const p=sample(v,back),u=sample(v-4,back),w=sample(v+4,back)
    tmp.position.set(p.x,p.y+.135,p.z)
    tmp.rotation.set(0,-Math.atan2(w.x-u.x,u.z-w.z)+(back?pi:0),0)
    tmp.updateMatrix();train.setMatrixAt(i,tmp.matrix)
   }
   train.instanceMatrix.needsUpdate=true
  })
 }
}
function control(q:Studio){
 const {b}=q
 q.place(15284,0,-8091,.407,()=>{
  b.cyl(0,28.119,0,4.34,59.658,0xb28c74,F.stone,32,3.541)
  for(let i=0;i<24;i++){
   const t=i*TAU/24
   b.tube(arc([0,-.724,0],4.381,t),arc([0,57.491,0],3.61,t),.178,shell,F.stone,5,.114,false)
  }
  lathe(b,xyz(),[[51.13,3.727],[56.84,10.662],[57.81,11.724],[58.836,11.728],[59.04,10.927,navy,F.glass],[63.101,12.908],[64.12,12.812],[65.411,11.917,glass,F.darkGlass],[68.824,13.782],[69.302,13.51],[69.916,8.983],[74.38,8.031],[75.711,5.426],[76.246,.017]],48,shell,F.silver)
  for(const [k,r] of [[58.31,11.791],[63.35,12.949],[69.037,13.831],[73.62,8.27]])pipe(b,t=>arc([0,k,0],r,t*TAU),45,.116,k>65?candle:cool,F.led,6)
  b.cyl(0,76.986,0,.518,2.76,0x485969,F.steel,9)
  b.cyl(0,78.362,0,.262,.454,0xff2900,F.led,11)
  b.box(0,4.434,0,18.526,10.414,16.377,glass,F.darkGlass)
  b.box(0,9.693,0,20.661,.343,18.251,shell,F.silver)
  q.w.name(q.sign,'CHANGI  AIRPORT',0,7.917,8.283,15.51,1.696,pi,candle)
 })
}
export function changi(m:Monuments){
 m.omit(interiors.changi)
 m.omitIn(t=>Math.hypot(t.x-15284,t.z+8091)<7)
 m.site(15284,-8091,2481,control)
 m.site(X,Z,1972,canopy)
 m.site(X,Z,668,q=>{terraces(q);vortex(q);skytrain(q)})
}
