import {interiors} from './interiors'
import {V,Batch,add,unit,sub,scale,tone,between} from '../geometry'
import {TAU,sin,cos,lerp,smooth,RNG} from '../math'
import {Monuments,Studio} from './atelier'
import {pipe,sculpt,arc,xyz,pi,changeY,lathe} from './loft'
import {F} from './fabric'
import {terracePalm} from './sands'
import {garden} from './trees'
import {palawanBridge} from './roadbed'
import {bench} from './fixtures'
const cedar=0x805137,sun=0xf4cd77,foam=0xf5ebdb,teal=0x278381,jade=0x3b625e

export function parasol(q:Studio,x:number,z:number,angle:number,c:number){
 const {a,b}=q
 q.place(x,a.height.y(x,z),z,angle,()=>{
  b.cyl(0,1.146,0,.042,2.553,cedar,F.wood,7)
  for(let i=0;i<10;i++){
   const t=i*TAU/10,v=(i+1)*TAU/10
   const point=(u:number,d:number):V=>{
    const k=t+(v-t)*u,r=1.533*d
    return arc([0,2.491-.41*d**.78-.158*d*sin(u*pi),0],r,k)
   }
   sculpt(b,point,4,3,i%2?c:foam,F.cloth)
   b.beam(point(0,0),point(0,1),.034,cedar,F.wood)
  }
  b.cyl(0,2.511,0,.065,.124,0x5d392e,F.wood,7)
  b.cyl(0,.459,-.322,.38,.063,cedar,F.wood,11)
  for(const side of [-1,1]){
   const p=1.313*side
   b.place(p,0,-.448,-.114*side,()=>{
    for(const s of [-1,1]){
     const u=.401*s
     b.beam([u,.031,-.55],[u,.783,.757],.052,cedar,F.wood)
     b.beam([u,.019,.436],[u,.42,-.784],.052,cedar,F.wood)
    }
    b.beam([0,.248,-1.122],[0,.276,.05],.834,foam,F.cloth,.063)
    b.beam([0,.276,.05],[0,.839,.879],.834,c,F.cloth,.063)
    b.beam([0,.716,.66],[0,.867,.877],.674,foam,F.cloth,.087)
   })
  }
 })
}
function bridge(q:Studio){
 const {b,a}=q
 const path=a.streets.filter(palawanBridge)
 for(const street of path){
  const d=q.r.length(street),n=Math.ceil(d/.412)
  const pt=(u:number,l:number,h=0):V=>{
   const p=q.r.at(street,d*u,l)
   return [p.x,p.y+h,p.z]
  }
  for(let j=0;j<n;j++)b.beam(pt((j+.5)/n,-1.063,.049),pt((j+.5)/n,1.063,.049),.389,0x99724d,F.wood,.099)
  for(const s of [-1,1]){
   pipe(b,t=>pt(t,s*1.061,1.158),n>>1,.064,cedar,F.wood,6)
   if(d<35)continue
   const rope=(t:number)=>pt(t,s*1.021,1.399+5.176*(1-sin(pi*t)))
   pipe(b,rope,52,.049,sun,F.silver,7)
   for(let i=0;i<=25;i++){
    b.tube(pt(i/25,s*1.026,.083),rope(i/25),.025,0x6c5645,F.wood,4)
   }
   for(const u of [0,1]){
    b.cyl(...pt(u,s*1.024,1.514),.202,11.227,cedar,F.wood,8)
    b.cyl(...pt(u,s*1.024,7.032),.255,.321,sun,F.bulb,9)
    b.beam(pt(u,0,6.589),pt(u,s*1.408,6.589),.225,cedar,F.wood)
   }
  }
 }
 const rng=new RNG(8712)
 for(const [x,z,h] of [[-3417,4198,12.7],[-3402,4208,15.6]]){
  q.place(x,.001,z,-.8,()=>{
   for(const side of [-1,1])for(const d of [-1,1]){
    b.cyl(d*3.094,h*.5-1,side*3.094,.214,h+4.6,0x67412f,F.wood,8)
    b.beam([side*3.11,0,d*3.11],[side*3.11,h,-d*3.11],.114,cedar,F.wood)
   }
   for(let level=0;level<4;level++){
    const y=(level+1)*h/4
    b.box(0,y,0,7.262,.358,7.262,cedar,F.wood)
    for(let j=0;j<4;j++){
     b.place(0,y,0,pi*j/2,()=>{
      b.box(0,1.187,-3.448,6.91,.097,.096,0x784d2f,F.wood)
      for(let k=0;k<7;k++)b.box(k-3,.669,-3.448,.045,1.12,.045,cedar,F.wood)
      for(let k=0;k<5;k++)b.box(-2.727+k,(-1+k*.25)*h*.25,-2.181,1.101,.178,1.52,0xb28a59,F.wood)
     })
    }
   }
   b.cyl(0,h+3.511,0,6.123,2.09,0x684038,F.wood,8,.461)
   b.cyl(0,h+2.427,0,6.215,.112,sun,F.strip,8)
   q.light(0,h+1.986,0,11.2,sun,1.287)
  })
 }
 b.beam([-3417,9.564,4198],[-3402,11.726,4208],2.11,cedar,F.wood,.264)
 for(let i=0;i<19;i++){
  const p=arc([-3409,0,4202],rng.range(11.322,15.233),rng.next()*TAU)
  if(Math.hypot(p[0]+3404,p[2]-4218)<8.5)continue
  if(!a.water(p[0],p[2])&&!a.distanceToStreet(p[0],p[2],2.373,s=>s.kind===7).road)terracePalm(q,p,rng.range(6.36,10.98),rng)
 }
}
function beach(q:Studio){
 bridge(q)
 const {a,b,sign,w}=q
 const rng=new RNG(6013)
 for(const [ax,az,dir] of [[-3328,4141,.752],[-3281,4181,.421],[-3234,4193,.187],[-3142,4246,.756],[-3512,3995,-.054],[-3446,3997,.281],[-3632,4017,-.283],[-3557,4006,.127]]){
  for(let j=-2;j<=2;j++){
   const x=ax+j*6.47*cos(dir),z=az+j*6.47*sin(dir)
   if(a.distanceToStreet(x,z,5.2,palawanBridge).road||a.water(x,z)||!a.cell(x,z).areas.some(t=>t.kind===4&&t.left<=x&&t.right>=x&&t.top<=z&&t.bottom>=z))continue
   parasol(q,x,z,pi+dir+rng.range(-.093,.093),rng.pick([0xe2532d,0xf98f27,0x138d99,0x4094b5,0xe3ac5c]))
   if(j===1||j===-2){
    const u=x+sin(dir)*7.222,v=z-cos(dir)*7.222
    terracePalm(q,[u,a.height.y(u,v),v],rng.range(6.671,11.229),rng)
   }
  }
 }
 const sx=-3317,sz=4137
 q.place(sx,a.height.y(sx,sz),sz,pi+.701,()=>{
  b.box(0,.818,0,14.461,2.013,.832,0x365b58,F.wood)
  b.box(0,1.919,0,14.781,.123,.904,sun,F.strip)
  w.name(sign,'SENTOSA',0,1.179,-.434,11.3,1.216,0,0xffdfba)
  w.name(sign,'PALAWAN  BEACH',0,.417,-.435,8.913,.382,0,0xdcf1fb)
  for(const k of [-1,1]){
   bench(b,k*10.842,0,0,4.136,0)
   q.light(k*4.216,2.342,-2,8.198,sun,1.442)
  }
 })
}
export function palawan(m:Monuments){
 m.omit(interiors.palawan)
 m.site(-3331,4154,964,beach,'palawan-shore')
}
