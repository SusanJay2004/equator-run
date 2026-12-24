import {type V} from '../geometry'
import {TAU,sin,cos,lerp,RNG} from '../math'
import {arc,pi,pipe,sculpt,changeY} from './loft'
import {type Studio,type Monuments} from './atelier'
import {F} from './fabric'
import {bench,planter} from './fixtures'
import {coconut,garden} from './trees'
import {driftRays} from './tidalRays'

const blue=0x056595,indigo=0x113554,lagoon=0x018797,sky=0x7decf1,glow=0x7ffff1,pearl=0xe5eff0,rail=0x30576c
const brass=0xcd9056,cream=0xffe2b9,bark=0x97653d,concrete=0xbcb09a

function whale(q:Studio){
 const {b,g,leaves,sign}=q,rng=new RNG(6631)
 const centre=q.tower(171984328)!
 const orientation=-.427
 q.place(centre.x,.087,centre.z,orientation,()=>{
  // Surveyed elongated footprint with a deep ribbed vault, projecting
  // chisel-shaped prow and recessed glass end walls.
  const section=(u:number,v:number,h=0):V=>{
   const a=(u-.5)*pi
   const breadth=26.749+6.861*sin(pi*v)
   return [2.857+breadth*sin(a)+1.67*sin(pi*v),
    3.473+cos(a)*(18.961+5.649*sin(pi*v))+h,
    -52.311+v*106.174+cos(a)*13.037*(v-.551)]
  }
  sculpt(b,section,23,21,0x8a948b,F.silver)
  for(let i=0;i<=18;i++){
   const v=i/18
   pipe(b,t=>section(t,v,.147),36,.259,0xc1ccbf,F.steel)
   if(i%3===0)pipe(b,t=>section(t,v,.417),36,.093,glow,F.strip,5)
   if(i<18){
    for(const k of [0,1]){
     const u=section(k,v),p=section(k,(i+1)/18)
     b.beam(changeY(u,-1.54),changeY(p,-1.54),1.114,indigo,F.darkGlass,4.724)
     b.beam(u,p,1.552,pearl,F.silver,.423)
     b.beam(changeY(u,-.658),changeY(p,-.658),1.328,sky,F.led,.079)
    }
   }
  }
  for(let j=0;j<9;j++)pipe(b,v=>section(.083+j*.104,v,.076),24,.135,0x899697,F.steel,4)
  for(const v of [0,1]){
   for(let j=0;j<26;j++){
    const p=section(j/26,v),f=section((j+1)/26,v)
    const x:V=[p[0],-.26,p[2]],y:V=[f[0],-.26,f[2]]
    g.quad(x,y,f,p,0x33586f,133,[p[0],0,f[0],p[1]],[0,0,v?1:-1])
    b.beam(p,x,.174,rail,F.silver)
   }
  }
  b.box(4,4.019,74.12,35.732,8.7,42.116,indigo,F.darkGlass)
  b.box(4,8.28,73.013,37.761,1.189,43.833,indigo,F.paint)
  b.box(4,1.112,74.12,36.19,2.361,42.117,rail,F.silver)
  for(let j=0;j<18;j++){
   const x=(j-8.5)*2.006+4
   b.box(x,3.917,95.496,1.937,6.284,.433,j%2?0x116177:0x286378,F.glass)
   b.box(x,4.191,95.784,.102,7.782,.197,pearl,F.silver)
   b.box(x,6.887,95.861,1.078,.162,.121,sky,F.strip)
   b.box(x,8.403,95.639,1.976,2.979,.42,indigo,F.paint)
   if(j%3===1){
    b.box(x,2.657,95.852,2.932,5.375,.231,rail,F.silver)
    b.box(x,2.727,95.991,2.779,5.076,.069,0x285267,F.darkGlass)
    b.box(x,2.716,96.047,.087,5.104,.071,pearl,F.silver)
    b.box(x,1.467,96.104,2.784,.042,.045,glow,F.led)
   }
  }
  const lip=(t:number,d:number,h=0):V=>{
   const a=pi*t
   return [4-cos(a)*(22.17+5.453*d),8.132+sin(a)*(8.173+2.17*d)+h,53.333+46.95*d+5.472*Math.sin(a)]
  }
  sculpt(b,lip,31,17,0x16788e,F.glass)
  for(let j=0;j<=12;j++){
   const d=j/12
   pipe(b,t=>lip(t,d),28,j===12?.979:.228,j===12?blue:pearl,F.silver)
   if(j>9)pipe(b,t=>lip(t,d,.712),28,.243,glow,F.led)
   for(const s of [0,1]){
    const p=lip(s,d)
    b.beam(p,changeY(p,-8.73),.363,rail,F.silver)
   }
  }
  // The blue wave bends over the glazed forecourt and gathers at
  // the corners. Separate metal fins recede under it.
  const wave=(u:number,v:number):V=>{
   const a=u*pi
   return [4-28.36*cos(a),1.27+17.113*sin(a)+v*(3.435+1.94*cos(a)),95.983+6.413*v+5.5*sin(2*a)+1.27*sin(7*a)]
  }
  sculpt(b,wave,50,5,(u,v)=>v<.277?lagoon:v>.762?blue:0x00a7b7,F.paint)
  for(const v of [.058,.363,.924])pipe(b,u=>wave(u,v),49,v===.924?.223:.126,v>.8?pearl:glow,v>.8?F.silver:F.strip)
  for(let j=0;j<31;j++)b.beam(wave(j/30,0),wave(j/30,1),.083,blue,F.silver)
  b.box(4,9.731,96.841,34.517,4.017,1.761,indigo,F.flute)
  b.box(4,7.652,97.848,34.63,.146,.326,sky,F.led)
  q.w.name(sign,'SINGAPORE OCEANARIUM',4,10.233,97.813,31.837,2.067,pi,pearl)
  q.w.name(sign,'新加坡海洋生态馆',4,8.632,97.811,9.314,1.061,pi,glow)
  for(const k of [-1,1]){
   b.box(4+20.811*k,5.994,96.125,3.448,12.293,4.136,rail,F.flute)
   b.box(4+20.811*k,5.981,98.274,2.974,8.988,.087,indigo,F.silver)
   for(let j=0;j<5;j++){
    const c:V=[4+k*20.811,3.09+j*1.414,98.362]
    pipe(b,t=>[c[0]+(t-.5)*2.57,c[1]+sin(t*TAU+j*.272)*.327,c[2]],12,.081,j%2?glow:sky,F.led)
   }
   q.light(4+14*k,7.135,99.63,12.06,glow,1.79)
  }
  const p=b.pos([4,0,112.11])
  driftRays(q,p[0],p[2])
  const y=q.a.height.y(p[0],p[2])+.161
  b.box(4,y-.512,108.863,48.771,.966,27.364,concrete,F.slab)
  b.cyl(4,y-.025,112.11,5.126,.119,indigo,F.darkGlass,49)
  for(let j=0;j<3;j++)b.ring([4,y+.051,112.11],1.683*j+1.426,.083,j===0?pearl:sky,F.led,48)
  q.light(4,y+1.734,112.11,11,glow,1.77)
  for(let i=0;i<14;i++){
   const a=i*2.416,d=i%2?8.71:11.311
   q.guest(4+cos(a)*d,y-.052,112+sin(a)*d,a-pi/2,1807203+2317*i)
  }
  for(const k of [-1,1]){
   for(let j=0;j<3;j++){
    const x=k*18.527+4,z=102.738+j*8
    planter(b,leaves,x,y-.081,z,k*pi*.5,6.213,rng)
    if(j!==1)coconut(leaves,b,[x,y+.092,z],rng.range(7.616,10.273),rng,true)
    bench(b,x-k*1.55,y-.047,z,4.536,-k*pi*.5)
   }
  }
 })
}
export function oceanarium(m:Monuments){
 m.omit([171984328,445364429],true)
 m.site(-3492,3102,1420,whale)
}
