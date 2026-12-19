import {Batch,S,Ink} from './geometry'
import {at,cos,floor,sin,RNG} from './math'
import {Building,Block} from './world'
import {LightingMap} from './roads'
import {markUV} from './marks'
import {exhibits} from './harbor'

const colors=[0xd5573a,0x23a382,0xa23831,0xebdfc6,0xda9135,0x327bb2,0x097491,0xd76723]
const yellow=0xffb131,metal=0x495761,white=0xf4e5cb,dark=0x1c2633,iron=0xa4aeba,orange=0xff631e
function decal(b:Batch,id:number,x:number,y:number,z:number,w:number,h:number,yaw:number,color:Ink=white){
 b.panel(x,y,z,w,h,yaw,color,S.print,markUV(id))
}
export function cargo(b:Batch,m:Batch,near:Batch,p:Building,r:RNG){
 const top=floor(p.h/2.9)
 for(let i=0;i<top;i++){
  for(let j=-2;j<=2;j++){
   const x=p.x+j*2.92,y=1.618+i*2.92
   const color=r.pick(colors),id=r.int(8),ink=color===colors[3]||color===colors[4]?0x243345:white
   b.box(x,y,p.z,2.87,2.86,12.5,color,S.cargo,0,false)
   if(j===-2||j===2){
    const q=j*.5
    decal(m,id,x+q*1.446,y+.1,p.z+1.33*q,7.28,1.62,q*Math.PI/2,ink)
    decal(m,id+8,x+q*1.447,y+.81,p.z-4.96*q,1.83,.46,q*Math.PI/2,ink)
    decal(m,20,x+q*1.449,y-.9,p.z-4.96*q,1.35,.327,q*Math.PI/2)
    for(const side of [-1,1]){
     m.box(x+q*1.44,y,p.z+6.13*side,.085,2.86,.174,metal)
     m.box(x+q*1.46,y+1.329*side,p.z,.064,.08,12.42,metal)
    }
   }
   for(const side of [-1,1]){
    const z=p.z+6.268*side,a=side===1?Math.PI:0
    decal(m,id+8,x+.69*side,y+1.08,z,1.19,.352,a,ink)
    if(i>1)continue
    decal(near,21,x+.67*side,y+.15,z+.013*side,.89,.296,a)
    decal(near,id,x-.72*side,y+.326,z+.014*side,1.115,.362,a,ink)
    decal(near,23,x-.68*side,y-1.061,z+.013*side,.53,.18,a)
    if(r.chance(.45))decal(near,20,x+.69*side,y-.97,z+.013*side,.915,.311,a)
    for(const k of [-1,1]){
     for(const o of [.168,1.194]){
      near.box(x+k*o,y,z+.032*side,.052,2.79,.067,iron,S.chrome)
      if(i===0)for(const h of [-1.16,-.516,.973]){
       near.box(x+k*o,y+h,z+.059*side,.112,.129,.094,metal)
      }
     }
     near.box(x+k*.393,y-.59,z+.127*side,.486,.066,.057,iron,S.chrome)
     near.box(x,y+k*1.363,z+.055*side,2.84,.1,.157,metal)
    }
   }
  }
 }
}
function floodlight(b:Batch,sc:LightingMap,x:number,z:number,side:number){
 const c=side>0?0xffae71:0x80c1fd
 b.cyl(x,9.11,z,.209,17.88,metal,0,8,.105)
 b.cyl(x,.76,z,.42,1.42,yellow,0,8)
 b.box(x,17.53,z,4.415,2.116,.38,dark)
 b.box(x,16.48,z,4.64,.15,1.483,metal)
 for(const i of [-1,0,1])for(const j of [-1,1]){
  b.box(x+i*1.417,17.53+j*.483,z+.23*side,1.277,.842,.112,c,S.lamp)
  b.box(x+i*1.417,17.53+j*.483,z-.225*side,1.277,.842,.074,metal,S.grate)
 }
 b.cyl(x,18.89,z,.143,.366,0xff182d,S.red,6)
 sc.glow(at(x,z+side*12),36,c,.89)
}
function forklift(b:Batch){
 b.box(0,.58,0,1.863,.478,3.44,dark)
 b.box(0,1.023,.862,1.863,.69,1.867,orange)
 b.box(0,1.488,1.36,1.673,.42,.69,orange)
 b.box(0,1.05,-.4,1.13,.671,1.067,metal)
 b.box(0,1.501,-.197,.64,.148,.678,dark)
 b.box(0,1.719,.071,.65,.433,.095,dark)
 b.box(0,2.83,-.08,1.73,.14,2.12,orange)
 b.cyl(.37,3.06,.583,.09,.267,yellow,S.lamp,7)
 b.box(0,3.31,-1.382,1.68,.23,.149,metal)
 b.box(0,1.356,-1.588,1.856,.34,.14,dark)
 b.box(0,.615,-1.641,1.85,.146,.147,metal)
 for(const k of [-1,1]){
  for(const i of [-1,1]){
   b.box(.783*k,1.912,i*.924,.125,1.846,.123,dark)
   b.tube([k*.71,.706,1.023*i],[k*1.04,.706,1.023*i],.522,0x242126,S.rubber,12)
   b.tube([k*1.045,.706,1.023*i],[k*1.065,.706,1.023*i],.337,metal,0,12)
   b.tube([k*1.07,.706,1.023*i],[k*1.097,.706,1.023*i],.194,yellow,0,8)
  }
  b.box(.704*k,1.869,-1.484,.201,3.21,.234,metal)
  b.box(.458*k,.927,-1.71,.165,1.11,.13,iron)
  b.box(.458*k,.396,-2.711,.169,.085,2.09,iron)
  b.box(k*.642,1.35,1.793,.239,.12,.05,0xeb3320,S.rear)
 }
 decal(b,20,0,1.088,1.814,.882,.279,Math.PI)
}
export function logistics(b:Batch,m:Batch,sc:LightingMap,block:Block){
 const {x,z}=block
 for(const s of [-1,1])for(const k of [-1,1])floodlight(b,sc,x+s*73,z+k*62,-k)
 for(let i=-2;i<=2;i++){
  for(const k of [-1,1]){
   m.tile(x+i*24+8.22*k,.195,z,.135,117,yellow,S.mark)
   m.tile(x,.194,z+i*25+7.28*k,116,.124,yellow,S.mark)
  }
 }
 for(const k of [-1,1]){
  for(let i=-10;i<=10;i++)m.tile(x+k*63,.199,z+i*6,.142,3.4,white,S.mark)
  const u=x+k*70.5
  for(const i of [-1,1]){
   const v=z+12.5+i*21
   b.box(u,5,v,.706,9.94,.739,yellow)
   b.box(u,.9,v,1.31,1.636,1.3,metal)
   b.beam([u,6.38,v],[u,9.855,v-4.623*i],.48,yellow)
   b.box(u,2.85,v,1.12,2.13,1.136,dark)
   for(let j=-1;j<=1;j++)b.box(u,2.85+j*.63,v,1.138,.264,1.148,orange,S.strip)
   b.box(u,10.93,v,.18,.644,.184,0xff4329,S.lamp)
  }
  b.box(u,9.857,z+12.5,.983,1.124,43.676,yellow)
  for(const side of [-1,1]){
   b.box(u+.532*side,9.86,z+12.5,.192,2.955,11.83,dark)
   decal(b,k===1&&z>500?19:22,u+.639*side,9.86,z+12.5,11.63,2.745,side*Math.PI/2)
   for(const n of [-1,1]){
    b.box(u+.546*side,9.343,z+12.5+n*12.5,.119,.153,8.4,0xffc985,S.lamp)
    sc.glow(at(u+.61*side,z+12.5+n*12.5),22,0xffb35c,.63)
   }
  }
 }
 for(const [i,a] of (z>500?exhibits:[]).entries()){
  // Put the signposts on a stack, leaving the aisle clear for the chase camera.
  const side=i===2?-1:1,toward=i===0?1:-1
  const dx=a.x-side*4.46,dz=a.z-toward*10.84,h=[5.24,7.53,8.65][i]
  b.box(dx,h*.5,dz,.268,h,.574,metal)
  b.box(dx,h,dz,.484,2.071,7.66,dark)
  decal(b,i+16,dx+.253*side,h,dz,7.52,1.961,side*Math.PI/2)
  b.box(dx,h-1.116,dz,.568,.139,6.74,white,S.lamp)
  const sx=a.x-side*10,sz=a.z-toward*5.956
  b.box(sx,h*.5,sz,.568,h,.229,metal)
  b.box(sx,h,sz,7.666,2.071,.381,dark)
  decal(b,i+16,sx,h,sz+.206*toward,7.52,1.961,toward===1?Math.PI:0)
  b.box(sx,h-1.116,sz,6.74,.139,.429,white,S.lamp)
  sc.glow(a,22,i===0?0xffb375:i===1?0x54ceef:0x83aaff,.655)
 }
 for(const k of [-1,1])for(const i of [-1,1]){
  const u=x+k*68,v=z+i*46
  m.place(u,0,v,Math.PI*(i+k)*.45+.33,()=>forklift(m))
  sc.glow(at(u,v),9,0xff631d,.47)
 }
 for(let i=-2;i<3;i++){
  sc.glow(at(x+i*24,z-18),26,i%2?0x58a1ff:0xfbbf68,.429)
  sc.glow(at(x+i*24,z+28),26,i%2?0xfaa360:0x8afaea,.388)
 }
}
