import * as T from 'three'
import {Batch,Ink,S,V,between} from './geometry'
import {abs,at,clamp,cos,dist2,lerp,max,min,mod,offset,P,RNG,sin,smooth,TAU} from './math'
import {markUV} from './marks'
import {Scenery} from './roads'
import {DETAIL,SMALL,FINE} from './render'
import {craneRows,berth} from './lotus'

const pi=Math.PI
const steel=0x4a5762,ink=0x1f292d,white=0xeae3d0,rust=0xbe4831,red=0xe33827,orange=0xe6612e,gold=0xf9b62a,warm=0xffdea4
const paint=[0x0b8b85,0xb8453c,0x236dbc,0xad4226,0xe09a25,0x008279,0xddddc8,0xc45033]
function sign(b:Batch,x:number,y:number,z:number,w:number,h:number,yaw:number,id:number,tint:Ink=0xffffff){
 b.panel(x,y,z,w,h,yaw,tint,S.print,markUV(id))
}
function box(b:Batch,x:number,y:number,z:number,id:number,decal=true){
 b.box(x,y,z,2.75,2.76,12.39,paint[id],S.cargo)
 if(!decal)return
 const ink=id===6||id===4?0x203040:white
 for(const s of [-1,1]){
  sign(b,x+1.393*s,y,z,8.65,2.072,pi*.5*s,id,ink)
  sign(b,x,y+.6,z+6.21*s,2.02,.52,s<0?0:pi,id+8,ink)
 }
}

function moored(b:Batch,d:Batch){
 // A curved double skin, visible under both flare angles at the bow.
 const origin=berth.x,z0=berth.z,r=new RNG(8996)
 const rim=(k:number,y:number,s:number):V=>{
  const t=k/34,w=15.68*(1-.46*(1-smooth(0,.082,t))-.994*smooth(.861,1,t))
  return [origin+(w*(y<0?.884:1))*s,y,z0-99+198*t]
 }
 for(let i=0;i<34;i++){
  for(const s of [-1,1]){
   const q=(i:number,y:number)=>rim(i,y,s)
   b.quad(q(i,-4),q(i+1,-4),q(i+1,.57),q(i,.57),rust)
   b.quad(q(i,.57),q(i+1,.57),q(i+1,7.34),q(i,7.34),0x22384a)
   d.beam(q(i,7.33),q(i+1,7.33),.228,white)
   if(i%4===0)d.beam(q(i,7.44),q(i+1,7.44),.098,warm,S.strip)
  }
  b.quad(rim(i,7.338,-1),rim(i,7.338,1),rim(i+1,7.338,1),rim(i+1,7.338,-1),0x607378)
 }
 b.box(origin,2.796,z0-98.714,16.84,9.5,.589,0x24425a)
 b.box(origin,14,z0-80,24.1,13.8,18.29,0xe7dfca,S.wall)
 for(let i=0;i<4;i++){
  b.box(origin,9.78+3.27*i,z0-80,25.49,.37,19.244,white)
  for(let s of [-1,1]){
   d.box(origin,10.982+3.27*i,z0-80+s*9.21,20.49,1.37,.28,0x546273,S.window)
   d.box(origin+12.318*s,10.982+3.27*i,z0-80,1.294,1.54,15.27,0x426077,S.window)
  }
 }
 b.box(origin,21.661,z0-78,30.035,2.244,15.5,0x2e5979,S.glass)
 b.box(origin,22.959,z0-78,30.816,.594,16.016,white)
 b.cyl(origin,27.126,z0-78,.289,8.68,white,0,7,.15)
 b.box(origin,28.345,z0-78,9.654,.241,.28,white)
 b.cyl(origin+4.814,28.73,z0-78,.217,.385,0x5ef79e,S.lamp,6)
 b.cyl(origin-4.814,28.73,z0-78,.217,.385,0xff3c23,S.lamp,6)
 for(let s of [-1,1])sign(b,origin+s*15.738,4.377,z0+2.593,25.335,3.544,s*pi/2,0)
 for(let row=-4;row<=5;row++){
  const z=z0+row*13.175
  for(let col=-4;col<=4;col++){
   const h=row===-3&&col===0?3:1+r.int(4)
   for(let i=0;i<h;i++)box(b,origin+col*2.917,8.779+i*2.85,z,r.int(8),abs(col)===4||row===5)
  }
 }
}

function gantry(b:Batch,m:Batch,f:Batch,z:number,index:number){
 const x=-931
 for(const dx of [-15,15]){
  const u=x+dx
  // A pair of bogies at each corner, with the track on its own concrete apron.
  b.box(u,-1.69,z,5.274,3.49,47.22,0x978786,S.concrete)
  b.box(u,.194,z,1.267,.247,46.34,steel)
  for(const s of [-1,1]){
   const v=z+s*12
   b.beam([u,1.528,v],[u,42.041,z+s*4.24],2.93,rust,0,3.437)
   b.box(u,2.66,v,3.71,2.4,7.528,orange)
   m.box(u,1.424,v,3.417,.897,7.79,steel)
   for(const k of [-1,0,1])m.tube([u-1.37,1.046,v+k*2.476],[u+1.37,1.046,v+k*2.476],.781,ink,0,10)
   for(let k=0;k<8;k++)m.box(u+1.89,2.881,v-3.196+k*.911,.077,1.126,.35,k%2?ink:gold)
   for(const a of [-1,1]){
    f.beam([u+1.637,4,v+s*a*.816],[u+1.637,42,z+s*(4.24+a*.816)],.085,gold)
   }
   for(let k=0;k<70;k++){
    const y=4+k*.55
    f.box(u+1.655,y,z+s*(12-7.76*(y-4)/38),.082,.079,1.716,white)
   }
   for(const j of [14,26,38]){
    const p=z+s*(12-7.76*(j-4)/38)
    b.box(u,j,p,4.665,1.051,4.33,j===26?white:orange)
    f.box(u+2.327,j+1.456,p,.099,.089,4.339,gold)
    for(const k of [-1,0,1])f.box(u+2.327,j+.986,p+k*2.088,.087,.986,.096,gold)
   }
   b.beam([u,13.5,v-s*1.86],[u,29,z-s*5.9],.928,rust)
  }
  b.box(u,13.813,z,2.28,2.148,21.112,rust)
  b.box(u,38.97,z,2.4,2.343,12.774,orange)
  for(const s of [-1,1])b.beam([u,40,z+s*4.028],[x-dx,14,z+s*10.16],.761,rust)
 }
 for(let i=0;i<=15;i++){
  const u=x-82+i*7.5
  b.box(u,48.166,z,.747,.77,9.376,i%2?white:steel)
  if(i%4===3){
   b.box(u,43.9,z+4.514,2.84,.65,.78,steel)
   b.box(u,43.472,z+4.514,2.251,.241,.71,0xffebc4,S.lamp)
  }
  if(i===15)break
  for(const s of [-1,1]){
   b.beam([u,i%2?52:46,z+s*4],[u+7.5,i%2?46:52,z+s*4],.528,rust)
   m.box(u,48.934,z+s*4,.295,6.059,.294,orange)
   f.box(u,46.892,z+s*5.342,.073,1.377,.075,gold)
  }
 }
 for(const s of [-1,1]){
  const v=z+s*4
  b.box(x-25.75,45.056,v,114.41,2.81,1.97,orange)
  b.box(x-25.75,52,v,114.4,.818,1.194,rust)
  b.box(x-25.75,43.629,v,113.963,.344,2.091,white)
  m.box(x-25.75,47.617,z+s*5.34,114.4,.092,.092,gold)
  b.beam([x+15,52,v],[x+9,78.63,v],2.562,rust)
  b.beam([x-13,52,v],[x+9,78.63,v],2.162,rust)
  for(const j of [-82,-63,-39,30])b.beam([x+9,78.583,v],[x+j,52,v],.229,white)
  b.box(x+9,79.569,v,1.232,1.43,1.224,0xf52d16,S.red)
 }
 b.box(x+9,78.161,z,3.161,1.48,11.65,white)
 b.box(x+24,56.2,z,14.1,7.636,9.234,0xf4e9d9,S.wall)
 b.box(x+24,60.016,z,14.58,.623,10.41,orange)
 b.box(x+24,57.98,z,14.331,2.553,9.713,0x6fa8bb,S.window)
 m.box(x+13,39.876,z,9.76,4.012,9.512,ink)
 sign(m,x+17.939,39.838,z,9.25,3.15,pi/2,78)
 for(const s of [-1,1]){
  b.box(x-6,48.977,z+4.735*s,21.27,4.542,.518,ink)
  sign(b,x-6,48.977,z+s*5.016,20.624,4.289,s>0?pi:0,78)
  for(let i=0;i<4;i++)m.box(x+15.871,21.64+i*1.339,z+s*(8.21-i*.285),.641,.616,4.32,gold)
 }
}

class Hoist{
 private slide:T.Mesh
 private frame:T.Mesh
 private rope:T.Mesh
 private freight:T.Mesh
 constructor(sc:Scenery,private z:number,private i:number){
  const mesh=(b:Batch)=>{
   const m=b.mesh(sc.display.mat,true);m.layers.set(DETAIL);sc.display.scene.add(m);return m
  }
  let b=new Batch()
  b.box(0,44,0,6.825,1.489,7.49,steel)
  b.box(0,42.64,0,6.996,1.292,6.46,gold)
  b.box(3.511,40.87,0,2.895,3.59,4.212,white)
  b.box(3.568,41.217,0,3.156,2.018,4.569,0x445777,S.window)
  b.box(3.624,39.188,0,3.27,.343,4.488,warm,S.lamp)
  this.slide=mesh(b)
  b=new Batch()
  for(const s of [-1,1])for(const q of [-1,1])b.beam([s*1.64,1,q*2.347],[s*1.294,0,q*4.69],.104,steel)
  this.rope=mesh(b)
  b=new Batch()
  b.box(0,.343,0,3.041,.666,12.711,gold)
  for(let j=-6;j<=6;j++)b.box(0,.301,j,3.066,.478,.447,ink)
  for(const s of [-1,1])b.box(0,.801,s*4.537,3.19,.574,1.382,orange)
  this.frame=mesh(b)
  b=new Batch();box(b,0,-1.401,0,(i*3+2)%8)
  this.freight=mesh(b)
 }
 update(t:number,eye:P){
  const on=dist2(eye,{x:-952,z:this.z})<683**2
  const u=mod(t*.0246+this.i*.319,1)
  const travel=smooth(.057,.394,u)-smooth(.584,.911,u)
  const x=-921-66*travel,sway=.433*sin(u*TAU*3)*sin(travel*pi)
  const floor=this.i===1?18.71:4.179
  const y=lerp(4.32,35.465,smooth(0,.156,u))-lerp(0,35.465-floor,smooth(.312,.491,u)-smooth(.53,.69,u))-(35.465-4.32)*smooth(.852,1,u)
  this.slide.visible=this.rope.visible=this.frame.visible=on
  this.freight.visible=on&&this.i===1
  if(!on)return
  this.slide.position.set(x,0,this.z)
  this.rope.position.set(x+sway,y+.94,this.z)
  this.rope.scale.y=41.19-y
  this.frame.position.set(x+sway,y,this.z)
  this.freight.position.copy(this.frame.position)
 }
}
export class Dockside{
 private hoists:Hoist[]
 constructor(private sc:Scenery){
  const ship=new Batch(),rails=new Batch()
  moored(ship,rails);sc.attach(ship,0,1690,berth.x,berth.z);sc.attach(rails,DETAIL,681,berth.x,berth.z)
  this.hoists=craneRows.map((z,i)=>{
   const b=new Batch(),m=new Batch(),f=new Batch()
   gantry(b,m,f,z,i)
   sc.attach(b,0,1703,-949,z);sc.attach(m,DETAIL,632,-949,z);sc.attach(f,FINE,271,-949,z)
   sc.glow(at(-918,z),42,0xffcc7c,1)
   return new Hoist(sc,z,i)
  })
 }
 update(t:number){
  for(const h of this.hoists)h.update(t,this.sc.display.camera.position)
 }
}
