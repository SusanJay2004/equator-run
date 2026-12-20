import {Batch,Ink,S,V} from './geometry'
import {abs,at,cos,lerp,max,min,RNG,sin,TAU} from './math'
import {DETAIL,FINE,GROUND} from './render'
import type {Scenery} from './roads'
import {stationX as x} from './star'
import {cabins,spans,hanger,floorAt,ropeWidth} from './cable'
import {wordmarkUV} from './wayfinding'
import {clubUV} from './marks'
import {shrub,type Greenery} from './greenery'

const navy=0x192e35,coral=0xfd6336,ivory=0xffecd4,sea=0x00a299,silver=0x788b90
const black=0x162628,dark=0x323c38,yellow=0xffbe46,aqua=0x77ffdc,white=0xfff0c4
const half=Math.PI*.5
function pylons(b:Batch,d:Batch,id:number){
 for(const p of spans[id].slice(1,-1)){
  const top=p.y+hanger
  b.place(x,p.base,p.z,0,()=>{
   const h=top-p.base
   b.cyl(0,-3.79,0,3.67,9.43,0x5d6461,S.granite,12,2.82)
   b.cyl(0,1.16,0,2.91,.72,ivory,S.wall,12,2.81)
   b.cyl(0,h*.5-.426,0,1.777,h-.638,0x829b99,S.railSteel,12,.84)
   for(let j=0;j<4;j++){
    const k=j*.25
    b.cyl(0,2.22+(h-5)*k,0,1.822-k*.87,1.03,j%2?ivory:coral,S.enamel,12)
    b.cyl(0,2.81+(h-5)*k,0,1.822-k*.87,.139,aqua,S.strip,12)
   }
   for(const s of [-1,1]){
    b.beam([0,h-7.5,0],[4.26*s,h+.62,0],.419,ivory,S.railSteel)
    b.beam([0,h-7.5,.223],[4.26*s,h+.62,.223],.072,aqua,S.strip)
    b.box(ropeWidth*s,h+.8,0,.217,.48,4.82,navy)
   }
   b.box(0,h+.77,0,11.87,.69,.836,coral,S.enamel)
   b.box(0,h+1.158,0,12,.087,.91,yellow,S.lamp)
   b.cyl(0,h+2.44,0,.083,2.57,silver,S.railSteel,6)
   b.cyl(0,h+3.73,0,.19,.381,0xff3727,S.neon,6)
  })
  d.place(x,top,p.z,0,()=>{
   const grade=(floorAt(id,(p.z+3-spans[id][0].z)/(spans[id][4].z-spans[id][0].z)).y-floorAt(id,(p.z-3-spans[id][0].z)/(spans[id][4].z-spans[id][0].z)).y)/6
   for(const s of [-1,1])for(let j=-3;j<=3;j++){
    const z=j*.612
    d.tube([s*ropeWidth-.16,.255+z*grade,z],[s*ropeWidth+.16,.255+z*grade,z],.29,black,S.rubber,9)
    d.beam([s*ropeWidth,.78,z],[s*ropeWidth,.242+z*grade,z],.087,silver)
   }
   for(let s=-1;s<=1;s+=2){
    d.box(0,1.27,s*1.11,9,.09,.14,ivory)
    d.box(0,2.13,s*1.11,9,.06,.07,ivory)
    for(let i=-4;i<=4;i++)d.box(i,1.71,s*1.11,.074,1.01,.061,silver)
   }
   d.box(0,1.173,0,8.51,.14,2.33,silver,S.grate)
  })
 }
 for(const s of [-1,1]){
  const anchor=(j:number):V=>{
   const q=floorAt(id,j/144)
   return [x+ropeWidth*s,q.y+hanger,q.z]
  }
  for(let j=0;j<144;j++){
   const a=anchor(j),q=anchor(j+1)
   b.beam(a,q,.095,navy,S.railSteel)
   if(!(j%4)){
    b.cyl(a[0],a[1]+.098,a[2],.107,.123,s<0?coral:aqua,S.strip,6)
   }
  }
 }
}
function terminal(sc:Scenery,garden:Greenery,i:number){
 const s=cabins[i],b=new Batch(),d=new Batch(),f=new Batch(),beds=new Batch(),c=new Batch()
 const l=i===1?12.7:7.7,k=i===1?sea:i===0?coral:0xe19d38
 const r=new RNG(18812+i)
 const platform=(m:Batch,draw:()=>void)=>m.place(x,s.y,s.z,0,draw)
 platform(b,()=>{
  b.box(0,-.195,0,33.64,.451,l*2,0xdac8a3,S.terrazzo)
  for(const turn of i===1?[-7,7]:[i===0?1:-1]){
   b.box(0,.137,turn,12.46,.177,3.93,0x32424a,S.workfloor)
   for(const dir of [-1,1]){
    b.box(0,4.32,turn+dir*.31,13.71,.25,.191,silver)
    b.box(0,3.83,turn+dir*.21,13.61,.128,.157,dark)
    b.box(0,.273,turn+dir*1.39,12.31,.105,.091,black)
   }
   for(let n=-6;n<=6;n++)b.box(n,4.09,turn,.137,.58,.56,navy)
  }
  for(const face of [-1,1]){
   const a=face*9.93
   for(const side of [-1,1]){
    const z=(l-1.12)*side
    b.box(a,2.81,z,.586,5.58,.7,navy)
    b.cyl(a,.48,z,.553,.839,k,S.enamel,12,.46)
    b.beam([a,3.22,z],[a+face*6.04,6.43,z],.282,k,S.railSteel)
    b.beam([a,3.22,z],[a-face*2.736,5.92,z],.169,ivory,S.wall)
   }
   // Cantilevered wings turn up along the outer edge. The centre is
   // entirely open above both cables, with two exposed transfer rails.
   const line=(u:number,z:number):V=>[face*(7.109+10.41*u),5.93+.55*u+1.36*u*u*u,z]
   for(let j=0;j<10;j++){
    const t=j/10,u=(j+1)/10
    b.quad(line(t,-l),line(u,-l),line(u,l),line(t,l),k,S.enamel)
    for(const side of [-1,1])b.beam(line(t,side*l),line(u,side*l),.355,ivory,S.matte,.54)
   }
   b.box(face*17.53,7.68,0,.317,.442,l*2,k,S.enamel)
   b.box(face*17.73,7.86,0,.092,.128,l*2+.33,white,S.lamp)
   b.box(a,5.893,0,.312,.479,l*2+.05,ivory)
   b.box(face*7.18,5.91,0,.24,.438,l*2+.07,ivory)
   const z=l-2.32
   b.box(face*11.73,1.329,z,2.61,2.53,1.29,navy,S.service)
   b.box(face*11.73,2.625,z,2.751,.211,1.374,k,S.enamel)
   b.box(face*11.73,.917,z-.7,2.05,.15,.22,ivory)
   for(const side of [-1,1])b.box(face*6.531,2,side*(l-1),.137,3.98,.246,navy,S.railSteel)
   for(const side of [-1,1]){
    b.box(face*12,5.28,side*(l+.04),8.91,1.97,.217,navy)
    b.box(face*12,6.298,side*(l+.04),8.933,.111,.314,k,S.strip)
   }
  }
 })
 platform(d,()=>{
  d.tile(0,.088,0,32.21,1.012,0xffb745,S.tactile)
  for(const face of [-1,1]){
   const a=face*9.93,side=face<0?0:Math.PI
   const name=(n:number,u:number,y:number,z:number,w:number,h:number,angle:number)=>{
    d.box(u,y,z,w+.187,h+.17,.18,navy,S.enamel,angle)
    d.panel(u+.105*sin(angle),y,z-.105*cos(angle),w,h,angle,ivory,S.lit,wordmarkUV(n))
   }
   for(const wing of [-12,12])name(110+i,wing,5.299,face*(l+.162),8.05,1.74,side)
   name(109,face*15.76,5.25,0,8.8,2.14,face*half)
   for(const j of [-3.5,3.5])d.box(face*15.76,6.21,j,.061,2.3,.083,black)
   d.panel(face*11.73,1.724,l-2.98,2.44,1.35,0,ivory,S.signLight,clubUV(6))
   for(let j=-l+.48;j<l;j+=.71){
    d.beam([face*7.19,5.782,j],[face*14.2,6.514,j],.14,0xb17644,S.teak)
    d.beam([face*14.2,6.514,j],[face*17.53,7.433,j],.14,0xa1643f,S.teak)
   }
   d.box(face*12.93,6.261,0,.116,.083,l*2,0xffedad,S.lamp)
   d.tile(face*7.68,.095,0,.677,l*2,yellow,S.tactile)
   d.tile(face*6.94,.087,0,.224,l*2,k,S.strip)
   for(const t of [-1,1])for(let n=0;n<4;n++){
    const zz=(l-1.122)*t
    d.box(a,2.71+n*.173,zz,.613,.088,.729,n%2?k:ivory,S.strip)
   }
   for(const t of [-1,1]){
    const z=(l-1.67)*t
    d.box(face*15.61,.455,z,2.2,.85,2.69,ivory,S.flute)
    d.tile(face*15.61,.907,z,2,2.456,0x3b3022,S.matte)
   }
  }
 })
 platform(f,()=>{
  for(const dir of [-1,1]){
   for(let j=-l+1.5;j<l-1.2;j+=3.11){
    f.cyl(dir*10.87,5.979,j,.345,.172,dark,S.railSteel,9)
    f.cyl(dir*10.87,5.882,j,.271,.039,white,S.lamp,9)
   }
   for(let j=0;j<2;j++){
    const u=dir*(11.064+j*1.19)
    f.box(u,1.164,l-3.096,.516,.206,.129,black)
    f.box(u,1.178,l-3.173,.312,.079,.034,aqua,S.strip)
   }
   // Ticket validators on the boarding side.
   for(const side of [-1,1]){
    const u=dir*8.66,z=side*2.146
    f.cyl(u,.562,z,.15,1.096,silver,S.railSteel,8)
    f.box(u,1.053,z,.542,.49,.41,black,S.enamel)
    f.box(u,1.269,z,.561,.069,.421,aqua,S.lamp)
   }
  }
 })
 for(const face of [-1,1]){
  sc.glow(at(x+face*10,s.z),15,0xffd49b,.847)
  sc.shade(at(x+face*11,s.z),16,l*3.4,.466)
  for(const t of [-1,1])for(let n=0;n<7;n++)shrub(beds,x+face*15.61+r.range(-.76,.76),s.z+(l-1.67)*t+r.range(-1,1),r,4+n%4,1.52,s.y+.847)
 }
 sc.attach(b,0,1160,x,s.z)
 sc.attach(d,DETAIL,518,x,s.z)
 sc.attach(f,FINE,171,x,s.z)
 garden.plantBlock(c,new Batch(),beds,x,s.z)
}
export function skyRibbon(sc:Scenery,green:Greenery){
 for(let i=0;i<3;i++){
  terminal(sc,green,i)
  if(i===2)break
  const b=new Batch(),d=new Batch()
  pylons(b,d,i)
  const z=spans[i][2].z
  sc.attach(b,0,1550,x,z)
  sc.attach(d,DETAIL,460,x,z)
 }
}
