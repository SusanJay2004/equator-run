import {type V,tone} from '../geometry'
import {RNG,lerp,cos,sin} from '../math'
import {F} from './fabric'
import {pi,arc,pipe,changeY} from './loft'
import {garden,coconut} from './trees'
import type {Studio} from './atelier'

// The four paths and viewing ring are part of the original navigation
// survey. Keep each terrace between, or outside, the walking envelopes.
export function valley(q:Studio,x:number,z:number){
 const {b,w,sign}=q
 const rng=new RNG(276537)
 const stone=0x777973,black=0x1c282e,wood=0xaa693e,gold=0xffd49c,ice=0x84e9ee
 const base:V=[0,0,0]
 const v=(a:number,r:number,h:number):V=>arc([x,h,z],r,a)
 const facing=(a:number)=>a-pi*.5
 function strip(start:number,end:number,r0:number,r1:number,h0:number,h1:number,ink:number,material:number,span:number){
  const N=Math.max(2,Math.ceil((end-start)*r0/span))
  const edges=(a:number)=>[v(a,r0,h0),v(a,r0,h1),v(a,r1,h1),v(a,r1,h0)]
  for(let i=0;i<N;i++){
   const a=lerp(start,end,i/N),d=lerp(start,end,(i+1)/N)
   const u=edges(a),t=edges(d),mid=(a+d)*.5
   const color=material===F.seatCove?tone(ink,rng.range(.879,1.083)):ink
   for(let k=0;k<3;k++){
    const normal:V=k===1?[0,1,0]:k===2?[cos(mid),0,sin(mid)]:[-cos(mid),0,-sin(mid)]
    b.quad(u[k],t[k],t[k+1],u[k+1],color,material,[a*r0,0,d*r0,k===1?r1-r0:h1-h0],normal)
   }
   if(!i)b.quad(u[0],u[1],u[2],u[3],color,material)
   if(i===N-1)b.quad(t[3],t[2],t[1],t[0],color,material)
  }
 }
 const fillet=(m:number,d:number,r:number,h:number,rad:number,c:number,finish:number)=>{
  pipe(b,t=>v(m+d*(2*t-1),r,h),Math.ceil(2*r*d/.512),rad,c,finish,5)
 }
 const guide=(ang:number,dist:number,key:string,to:string)=>{
  const [px,,pz]=v(ang,dist,0)
  q.place(px,.189,pz,facing(ang),()=>{
   b.box(0,.059,0,1.719,.118,.509,black,F.steel)
   b.box(0,1.437,0,1.44,2.829,.177,black,F.darkGlass)
   b.box(0,2.763,0,1.468,.084,.212,0xeeaf49,F.strip)
   b.box(0,2.224,-.011,1.516,.043,.211,gold,F.strip)
   b.box(0,.288,0,1.461,.036,.21,ice,F.strip)
   w.name(sign,key,0,2.461,-.109,1.153,.222,0,gold)
   w.name(sign,to,0,1.875,-.109,1.194,.286,0,0xf2ffff)
   w.name(sign,'↑     CITY',0,.514,-.109,1.021,.176,0,ice)
   w.billboard(sign,6,0,1.151,-.121,1.321,.88,0,false)
   w.name(sign,'JEWEL',0,2.365,.108,1.113,.261,pi,gold)
   w.name(sign,'←    EXIT',0,1.91,.108,.97,.19,pi,ice)
   q.light(0,2.74,-.842,4.89,0xffd18b,1.247)
  })
 }
 for(let i=0;i<4;i++){
  const mid=pi*(.25+i*.5)
  const rich=i%2===1
  // A low island of ferns, with an integrated seat facing the water.
  const d=.216
  strip(mid-d,mid+d,13.368,14.816,.184,.583,stone,F.stone,.52)
  strip(mid-d,mid+d,13.421,14.739,.58,.626,0x36372a,F.stone,.52)
  strip(mid-d,mid+d,13.158,13.691,.568,.647,wood,F.seatCove,.147)
  strip(mid-d,mid+d,14.619,14.946,.571,.647,wood,F.seatCove,.158)
  fillet(mid,d,13.331,.526,.02,gold,F.strip)
  fillet(mid,d,14.833,.554,.017,gold,F.strip)
  for(let j=0;j<11;j++){
   const a=mid+(j-5)*.036
   garden(q.leaves,...v(a,rng.range(13.935,14.446),.626),rng.range(.417,.891),rng,rng.pick([11,12,4,10]))
  }
  q.light(...v(mid,1.+12.,.93),5.236,0xffc473,1.472)
  q.guest(...v(mid+.123,13.346,.189),facing(mid+.123),95117+i*13,.458)
  q.guest(...v(mid+.051,13.371,.189),facing(mid+.059),77211+i*7,.458)
  // Three banks of curved seating with twin staircases and low warm
  // light tucked away underneath each timber nosing.
  for(const dir of [-1,1]){
   const wide=rich?.155:.139
   const angle=mid+dir*(wide+.047)
   for(let j=0;j<3;j++){
    const r=22.843+j*.983,h=.189+j*.419
    const a=angle-wide+.006,t=angle+wide-.006
    strip(a,t,r+.037,r+1.03,.171,h+.353,0x837d6c,F.stone,.72)
    strip(a,t,r-.048,r+.433,h+.351,h+.429,wood,F.seatCove,.147)
    strip(a,t,r+.431,r+1.03,h+.351,h+.42,stone,F.slab,.386)
    fillet(angle,wide-.005,r+.018,h+.297,.021,gold,F.strip)
    if(j===1){
     q.guest(...v(angle,r+.112,h),facing(angle),100526+dir*66+92*i,.43)
     if(dir>0)q.guest(...v(angle+.034,r+.135,h),facing(angle+.017),643214722+71*i,.43)
     q.light(...v(angle,r-.856,h+1.696),8.871,rich?0x8ce5cf:0xffc785,1.933)
    }
   }
   // The retaining wall has a continuous wash behind the last row.
   fillet(angle,wide,26.12,1.25,.038,ice,F.strip)
   for(let j=0;j<15;j++){
    const theta=angle+(j-7)*.0191
    const pt=v(theta,26.053,.486)
    garden(q.leaves,...pt,rng.range(1.66,3.62),rng)
    if(j===4||j===12){
     coconut(q.leaves,b,pt,rng.range(4.84,7.23),rng,false)
     q.light(...changeY(pt,1.56),10.176,0x7fd5ae,2.916)
    }
   }
  }
  for(let j=0;j<9;j++){
   const r=22.821+j*.328,h=.189+(j+1)*.13966
   strip(mid-.047,mid+.047,r,r+.329,.177,h,0x9c9287,F.slab,.571)
   if(j%2===1)fillet(mid,.046,r-.015,h-.058,.016,gold,F.strip)
  }
  for(const k of [-1,1]){
   const a=mid+k*.041
   b.tube(v(a,22.951,1.174),v(a,25.922,2.432),.036,0xa3a8aa,F.silver,8)
   for(let j=0;j<4;j++){
    const p=v(a,23.032+j*.949,.228+j*.408)
    b.tube(p,changeY(p,.994),.023,0x727977,F.silver,6)
   }
  }
  guide(mid-.449,24.911,i%2?'ARRIVALS':'DEPARTURES',['T 1','T 2','T 3','T 4'][i])
 }
 // Backlit signs over the ends of the indoor promenade, visible through
 // the four breaks in the planted hillside.
 for(let j=0;j<4;j++){
  const a=pi*j*.5
  const [u,,t]=arc(base,j%2?43.8:54.11,a)
  q.place(u,0,t,facing(a),()=>{
   for(const side of [-1,1]){
    b.cyl(4.836*side,3.08,0,.193,6.172,stone,F.silver,12)
    b.cyl(4.836*side,1.949,0,.206,.211,gold,F.led,12)
    b.cyl(4.836*side,4.861,0,.211,.079,ice,F.led,12)
   }
   b.box(0,5.278,0,10.66,1.622,.796,black,F.darkGlass)
   b.box(0,4.462,0,10.827,.081,.939,0xffca6d,F.strip)
   w.name(sign,j%2?'M R T':'TERMINAL',-1.84,5.373,-.428,5.061,.637,0,gold)
   w.name(sign,j%2?'↑     CITY':'←    EXIT',3.099,5.242,-.428,2.773,.512,0,0xd4ffff)
   q.light(0,4.201,-1.77,17.623,0xffd492,3.162)
  })
 }
 // Recessed light modules under the two Skytrain beams.
 for(let j=-5;j<=5;j++)for(const side of [-1,1]){
  const u=j*7.86,t=-3.521+side*2.216
  b.box(u,8.57,t,2.733,.127,.257,black,F.silver)
  b.box(u,8.489,t,2.638,.05,.173,0xffe1b2,F.strip)
  if(j%2===0)q.light(u,8.147,t,16.713,0xffdcae,3.947)
 }
}
