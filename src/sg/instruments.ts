import {Batch,type V} from '../geometry'
import {cos,sin,TAU} from '../math'
import type {Studio} from './atelier'
import {views,chime} from './outlook'
import {lathe,pi,pipe} from './loft'
import {F} from './fabric'
import {L} from './optics'

const alum=0xbac0c3,blue=0x1a3343,brass=0xbe7a36,bronze=0x8d5522,ice=0x69efe0,white=0xffead5
export function instruments(q:Studio,id:number){
 const {b,w,sign}=q
 for(const {deck,loc,glass:a,index} of views){
  if(deck!==id)continue
  q.place(loc.x,a.y-1.685,loc.z,a.yaw,()=>{
   lathe(b,[0,0,0],[[-.047,.241],[.087,.232],[.112,.224,brass,F.brass],[.159,.175],[.266,.099],[1.09,.067],[1.112,.144],[1.281,.128]],16,blue,F.steel)
   b.cyl(0,.959,0,.079,.089,ice,F.strip,16)
   b.cyl(0,1.269,0,.075,.174,brass,F.silver,12)
   for(const s of [-1,1]){
    const x=.11*s
    b.beam([0,1.292,0],[s*.24,1.349,0],.064,alum,F.steel,.081)
    b.cyl(.213*s,1.433,0,.04,.221,alum,F.silver,10)
    b.tube([s*.161,1.542,0],[s*.269,1.542,0],.106,brass,F.brass,18)
    b.tube([s*.243,1.542,0],[s*.278,1.542,0],.07,ice,F.strip,16)
    const tube=(s:number,t:number,r:number,r2:number,c:number,m:number)=>{
     const p=(d:number):V=>[x,1.535+d*sin(a.pitch),-d*cos(a.pitch)]
     b.tube(p(s),p(t),r,c,m,18,r2)
    }
    tube(-.298,-.081,.062,.091,blue,F.rubber)
    tube(-.307,-.278,.066,.067,alum,F.silver)
    tube(-.312,-.307,.045,.045,0x3475a8,F.glass)
    tube(-.094,.207,.093,.125,alum,F.steel)
    tube(.116,.168,.125,.138,brass,F.brass)
    tube(.16,.234,.132,.129,blue,F.silver)
    tube(.232,.237,.117,.117,0x1f537a,F.glass)
    b.box(.124*s,1.188,.096,.079,.193,.062,blue,F.rubber)
   }
   b.box(0,1.089,.152,.219,.148,.083,blue,F.fascia)
   w.name(sign,String(index+1),0,1.089,.196,.092,.101,pi,white)
  })
 }
 if(id!==0)return
 const t=chime
 q.place(t.x,t.y,t.z,t.yaw,()=>{
  for(const k of [-1,1]){
   b.cyl(k*1.176,2.118,0,.094,2.119,0x873332,F.wood,14,.074)
   for(const h of [1.239,1.346,2.643,3.108])b.cyl(k*1.176,h,0,.108,.087,brass,F.brass,12)
   b.beam([k*1.163,2.662,0],[k*.57,3.079,0],.098,bronze,F.brass,.084)
   b.box(0,3.016,k*.102,3.015,.174,.102,0x983823,F.wood)
   b.box(0,2.971,k*.162,2.942,.023,.041,0xffcf85,F.strip)
  }
  for(let j=0;j<7;j++){
   const z=(j-3)*.161
   pipe(b,t=>[3.442*(t-.5),3.234+.479*Math.pow(2*t-1,4)-Math.abs(z)*.52,z],14,.097,0x235e5a,F.steel,8)
  }
  b.cyl(0,3.071,0,.123,.32,brass,F.brass,12)
  b.cyl(0,2.939,0,.25,.056,bronze,F.brass,16)
  const r=new Batch()
  lathe(r,[0,0,0],[[-1.31,.622],[-1.219,.61],[-1.187,.514],[-.969,.48],[-.48,.428],[-.29,.369],[-.182,.221],[-.134,.092],[0,.061]],36,0xa9642f,F.brass)
  lathe(r,[0,0,0],[[-.121,.04],[-.391,.31],[-.996,.414],[-1.269,.489],[-1.31,.622]],36,0x4b3626,F.steel)
  for(const [h,radius] of [[-1.24,.615],[-1.177,.532],[-.99,.49],[-.924,.485],[-.476,.438],[-.306,.38]]){
   r.cyl(0,h,0,radius,.036,0xf5b559,F.brass,36,radius,false)
  }
  for(let j=0;j<16;j++)r.place(0,0,0,j*TAU/16,()=>{
   r.box(0,-.691,.456,.047,.117,.037,0xf1bd61,F.brass)
   r.box(0,-.738,.458,.111,.024,.037,0xffc45d,F.strip)
  })
  r.cyl(0,-.723,0,.021,1.437,bronze,F.brass,8)
  r.cyl(0,-1.388,0,.079,.154,brass,F.brass,12,.096)
  const g=r.mesh(q.f.standard,true)
  g.position.set(...b.pos([0,2.949,0]))
  q.chunk.add(g,L.solid,()=>g.geometry.dispose())
  q.tick.push(time=>{
   const t=Math.max(0,time-q.city.bellAt)
   g.rotation.set(.434*sin(t*5.69)*Math.exp(-.629*t),-chime.yaw,.089*sin(t*5.32)*Math.exp(-.64*t),'YXZ')
  })
  q.light(0,2.39,.958,3.837,0xffad64,.729)
 })
}
