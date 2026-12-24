import * as T from 'three'
import {Batch,S,Ink,type V,tone} from './geometry'
import {LabView,trainingBays} from './labView'
import {cars,paint,bikeModel} from './motion'
import {OtherCar} from './otherCar'
import {carShell} from './models'
import {streetBike} from './motorcycle'
import {deckCars,showroom,stage} from './spiral'
import type {Display} from './render'
import type {Game} from './game'
import {angle,apron,bayPark,booth,center,centreX,clubs,decks,entranceWidth,fittings,floorY,gapWidth,entryX,halfGap,inner,lane,left,lift,market,north,onHelix,orbit,outer,pillarsX,pillarsZ,right,slab,south,storey,tangent,wallHeight,arcHeight} from './spiral'
import {M,led,plate,parkingLight,signUV} from './parkingLight'
import {abs,atan2,clamp,cos,dist2,max,min,offset,P,Pose,RNG,sin,sqrt,TAU} from './math'

const pi=Math.PI,half=pi*.5
const white=0xfff1d7,sun=0xffc136,blue=0x294658,dark=0x15303d,shadow=0x102430,
 teal=0x126868,mint=0x41ffe4,red=0xe04c27,amber=0xff9142,ruby=0xff3f60,
 iron=0x829699,cream=0xcac2b5,silver=0xc5d3d5,track=0x55636b,quiet=0x3e4e57
const middle=bayPark.z
function print(b:Batch,i:number,x:number,y:number,z:number,w:number,h:number,yaw:number,mode:number=M.sign){
 b.panel(x,y,z,w,h,yaw,0xffffff,mode,signUV(i))
}
function board(b:Batch,i:number,x:number,y:number,z:number,w:number,h:number,yaw:number,shade=false){
 b.place(x,y,z,yaw,()=>{
  b.box(0,0,0,w+.233,h+.211,.239,dark,M.metal)
  print(b,i,0,0,-.126,w,h,0,shade?M.print:M.sign)
  b.box(0,h*.5+.057,-.13,w+.1,.067,.091,i===17?mint:i===18?amber:white,M.night)
 })
}
function direction(b:Batch,x:number,y:number,z:number,yaw:number,c=white,k=1){
 b.place(x,y,z,yaw,()=>{
  b.quad([-.172*k,0,1.842*k],[.172*k,0,1.842*k],[.172*k,0,-.472*k],[-.172*k,0,-.472*k],c,M.paint)
  b.tri([-1.076*k,0,-.462*k],[1.076*k,0,-.462*k],[0,0,-2.127*k],c,M.paint)
 })
}

// A single strip of concrete wraps around the well. The deck and the ramp
// share a chord on each landing. The paved wedges cap the last half-landing.
function spiral(b:Batch,close:boolean){
 const shade=0x7d8b91
 const x=center.x,z=center.z,cut=Math.acos((left-x)/outer)
 const n=close?128:64
 const slabColor=0xb4bfc1
 const segment=(level:number,a:number,e:number,cap=false)=>{
  const halfway=(a+e)*.5
  const point=(a:number,r:number,h=0):V=>{
   const f=cap?0:a>TAU-.00001?1:arcHeight(a)
   return [x+r*cos(a),floorY(level+f)+h,z-r*sin(a)]
  }
  const width=(v:number)=>min(outer,(left-x)/max(cos(v),.01),cap?12.497/max(.001,abs(sin(v))):outer)
  const u=width(a),v=width(e),limit=min(u,v)
  const band=(r1:number,r2:number,h:number,c:Ink,s:number)=>{
   if(limit>r2)b.quad(point(a,r1,h),point(a,r2,h),point(e,r2,h),point(e,r1,h),c,s)
  }
  const ribbon=(ra:number,re:number,l:number,h:number,c:Ink,s:number)=>{
   b.quad(point(a,ra,l),point(e,re,l),point(e,re,h),point(a,ra,h),c,s)
  }
  b.quad(point(a,inner),point(a,u),point(e,v),point(e,inner),track,M.road)
  b.quad(point(a,inner,-slab),point(e,inner,-slab),point(e,v,-slab),point(a,u,-slab),slabColor)
  const rail=(r:number,out:boolean)=>{
   const side=out?-1:1,k=side*.197
   const tint=out?amber:mint
   ribbon(r,r,-slab,1.18,out?teal:shade,M.metal)
   ribbon(r+k,r+k,0,1.18,blue,0)
   if(close){
    b.quad(point(a,r,1.18),point(e,r,1.18),point(e,r+k,1.18),point(a,r+k,1.18),iron,M.steel)
    ribbon(r+k*1.07,r+k*1.07,.488,.651,tint,M.ribbon)
    if(out)ribbon(r+.007,r+.007,-slab+.086,-slab+.236,red,M.metal)
    ribbon(r+k*1.07,r+k*1.07,0,.288,sun,M.warning)
    if(out)ribbon(r+.01,r+.01,-.321,-.157,tint,M.ribbon)
   }
   b.quad(point(a,r-.128,1.203),point(a,r+.128,1.203),point(e,r+.128,1.203),point(e,r-.128,1.203),tint,M.ribbon)
  }
  rail(inner,false)
  if(!cap&&halfway>cut&&halfway<TAU-cut)rail(outer,true)
  if(!close||cap)return
  band(inner+.43,inner+.79,.017,mint,M.paint)
  if(halfway>cut&&halfway<TAU-cut){
   band(outer-.794,outer-.432,.017,sun,M.paint)
   if(Math.floor(halfway/TAU*n)%4<=1){
    band(orbit-.142,orbit+.142,.018,white,M.paint)
   }
  }
  for(const i of [1,2,3,4,5,6,7,8,9,10,11]){
   const t=i*TAU/12
   if(a>t||e<=t)continue
   for(const s of [-1,1]){
    const r=orbit+s*3.45
    const yaw=tangent(t,s<0)
    const p=(dx:number,dz:number):V=>{
      const q=offset(lane(t,r),yaw,-dz,dx)
      const h=arcHeight(angle(q))
      return [q.x,floorY(level+h)+.047,q.z]
    }
    const c=s<0?mint:sun
    b.quad(p(-.172,1.37),p(.172,1.37),p(.172,-.071),p(-.172,-.071),c,M.paint)
    b.tri(p(-.963,-.06),p(.963,-.06),p(0,-1.291),c,M.paint)
    b.beam(point(t-.063,r,-slab-.123),point(t+.063,r,-slab-.123),.338,white,M.lamp,.115)
   }
  }
 }
 const angles=Array.from({length:n+1},(_,i)=>TAU*i/n)
 angles.push(cut,TAU-cut);angles.sort((a,b)=>a-b)
 for(let k=0;k<3;k++)for(let i=1;i<angles.length;i++)segment(k,angles[i-1],angles[i])
 const btm=Math.asin(12.497/inner)
 for(let i=0;i<32;i++){
  const a=btm*i/32,e=btm*(i+1)/32
  segment(0,-e,-a,true);segment(3,a,e,true)
 }
 b.cyl(x,11,z,11.02,22,teal,M.metal,36)
 b.cyl(x,22.03,z,12.48,.573,blue,M.steel,48)
 b.cyl(x,22.46,z,10.97,.516,cream,M.metal,48)
 b.cyl(x,22.851,z,9.78,.581,dark,M.glass,48)
 for(let i=0;i<24;i++){
  const a=i*TAU/24
  if(i%2===1&&i>1&&i<23){
   const q=lane(a,30.187)
   const h=floorY(2+arcHeight(a))-slab
   b.box(q.x,h*.5,q.z,.833,h,.685,shade,0,half-a)
   if(close)b.box(q.x+.453*cos(a),h*.5,q.z-.453*sin(a),.363,h,.163,0xbf4327,M.metal,half-a)
  }
  if(i>0&&i<24){
   const q=lane(a,12.59)
   b.box(q.x,11.1,q.z,.809,22.2,.711,iron,M.steel,half-a)
   const l=lane(a,13.021)
   if(close){
    b.box(l.x,11.1,l.z,.127,22.058,.144,i%3===1?amber:mint,M.beacon,half-a)
    b.beam([q.x,17,q.z],[x+15*cos(a),20.7,z-15*sin(a)],.33,shade,M.steel)
   }
  }
 }
 for(const l of decks){
  const y=floorY(l)
  board(b,l,x+12.21,y+3.098,z,7.279,3.14,half)
  if(close){
   b.ring([x,y+.926,z],11.631,.128,led[l],M.lamp,48)
   b.ring([x,y+1.21,z],11.577,.122,iron,M.metal,48)
   for(const side of [-1,1]){
    const i=side<0?(l===3?23:17):(l===0?23:18)
    const q=lane(-side*.581,12.42)
    board(b,i,q.x,y+2.521,q.z,4.71,2.21,half+side*.61)
   }
  }
 }
}

function rails(b:Batch,close:boolean){
 for(const p of fittings){
  const {x,y,z,w,h,d,kind}=p
  if(kind==='rail'){
   const yaw=w<d?half:0,len=max(w,d),deck=Math.round((y-apron)/storey)
   const short=x<left-.1
   b.place(x,y,z,yaw,()=>{
    b.box(0,.229,0,len,.458,.366,short?amber:cream,short?M.warning:0)
    b.box(0,h-.049,0,len,.127,.23,short?red:dark,M.metal)
    if(short)b.box(0,.811,0,len,.537,.146,sun,M.warning)
    if(close){
     const k=Math.ceil(len/4.97)
     b.box(0,.773,0,len,.118,.142,iron,M.steel)
     b.box(0,.992,0,len,.085,.174,iron,M.steel)
     for(let i=0;i<k;i++)b.box(-len/2+i*len/k,.784,0,.125,.795,.21,dark,M.metal)
     b.box(0,.338,0,len,.067,.381,short?red:led[deck],M.night)
    }
   })
  }
  if(kind==='column'){
   b.box(x,y+h*.5,z,w,h,d,cream)
   if(close)for(let i=0;i<3;i++){
    const j=floorY(i)
    b.box(x,j+.506,z,w+.091,1.02,d+.088,sun,M.warning)
    b.box(x,j+1.15,z,w+.045,.231,d+.058,shadow,M.metal)
    b.box(x,j+2.57,z,w+.018,2.64,d+.025,plate[i],M.metal)
    b.box(x,j+3.934,z,w+.038,.109,d+.041,led[i],M.lamp)
    for(let q=0;q<4;q++){
     const a=q*half
     print(b,i+28,x+.537*sin(a),j+2.647,z-.537*cos(a),1.009,.81,a)
    }
    b.box(x,j+5.782,z,1.61,1.03,1.642,blue,M.steel)
   }
  }
  if(kind==='lift'){
   b.box(x,y+h*.5,z,w,h,d,dark)
   b.box(x,y+h+.045,z,w+.57,.217,d+.52,teal,M.metal)
   for(const i of decks){
    const a=floorY(i),f=x+w*.5
    b.box(x,a+2.459,z,w+.042,4.913,d+.064,teal)
    b.box(f+.021,a+1.69,z,.303,3.382,3.773,shadow,M.metal)
    if(close){
     b.box(x,a+4.023,z,w+.096,.221,d+.126,led[i],M.lamp)
     for(const s of [-1,1]){
      b.box(f+.19,a+1.52,z+s*.791,.087,3.021,1.552,iron,M.steel)
      b.box(f+.212,a+1.519,z+s*1.652,.089,3.028,.102,mint,M.lamp)
     }
     b.box(f+.1,a+1.384,z+2.471,.119,.76,.357,shadow,M.glass)
     b.box(f+.171,a+1.44,z+2.471,.063,.148,.143,led[i],M.lamp)
     print(b,i+28,f+.079,a+2.293,z-2.73,1.65,1.26,half)
     print(b,20,f+.32,a+3.469,z,2.373,.771,half)
     board(b,i,x,a+2.59,z-d*.5-.057,5.62,2.67,0)
     b.tile(f+1.44,a+.023,z,1.634,4.29,sun,M.dash)
    }
   }
  }
 }
}

function decksAndLanes(b:Batch,close:boolean){
 // Entry drive and the public promenade sit just above the city pavement.
 b.box(300,.114,middle,159.96,.142,160.398,0xaaa59a,M.paving)
 b.tile((right+380)*.5,apron+.004,middle,380-right,entranceWidth*2,track,M.road)
 for(const s of [-1,1]){
  b.tile(379.733,apron+.007,middle+s*(entranceWidth-.49),17.88,.17,sun,M.paint)
  b.tile(entryX(s),apron+.004,middle+s*70.621,2*gapWidth,19.298,track,M.road)
  b.tile(379.857,apron+.011,middle+s*.412,17.82,.103,sun,M.paint)
  if(close){
   direction(b,378.145,.215,middle+s*5.742,-s*half,white,1.28)
   for(const q of [-1,1])direction(b,entryX(s)+q*5.25,.214,middle+s*68.517,q===1?pi:0,white,1.28)
  }
 }
 const width=right-left,depth=south-north
 for(const n of decks){
  const y=floorY(n)
  b.box(centreX,y-.5*slab,middle,width,slab,depth,cream)
  b.tile(centreX,y+.004,middle,width,depth,n===3?quiet:track,M.road)
  if(n===0||close){
   const finish=n===0?right+13:right-1
   for(const k of [-1,1]){
    const d=k>0?303.663:311.861
    b.tile((d+right)*.5,y+.021,middle+k*10.837,right-d,.152,white,M.paint)
    for(let x=299;x<finish-2.5;x+=6.276){
     b.tile(x,y+.022,middle+k*.144,4.727,.087,sun,M.paint)
    }
    for(let x=302;x<=360;x+=27.11){
     direction(b,x,y+.029,middle+k*5.128,-k*half,k===1?mint:amber,1.33)
    }
   }
   if(close){
    for(let i=0;i<10;i++){
     const x=284.145+i*1.071
     b.tile(x,y+.028,middle-7.662,.499,2.11,white,M.paint,-.102)
     b.tile(x,y+.028,middle+7.662,.499,2.11,white,M.paint,.102)
    }
    for(const k of [-1,1]){
     const z=middle+k*6.033
     b.tile(290.462,y+.027,z,7.031,3.146,0xffffff,M.print,-half,signUV(k<0?(n===3?23:17):(n===0?23:18)))
    }
   }
  }
  if(n>0){
   for(const s of [-1,1]){
    const x=s>0?right:left,z=middle+s*depth*.5
    b.box(x,y-.351,middle,.429,.915,depth,dark,M.metal)
    b.box(x+s*.211,y-.281,middle,.096,.13,depth,led[n],M.night)
    b.box(centreX,y-.426,z,width,.961,.413,teal,M.metal)
    b.box(centreX,y-.237,z+s*.216,width,.115,.098,led[n],M.night)
    if(s<0){
     // Preserve overhead clearance at a landing.
     b.box(x,y-.751,middle,.472,.253,2*halfGap,sun,M.warning)
    }
   }
  }
  if(close&&n<3){
   // Transfer beams, fire lines and fluoro housings tied to the light grid.
   const top=y+storey-slab
   for(const x of pillarsX){
    b.box(x,top-.299,middle,1.022,.603,depth,0x8a9a9d)
    b.box(x-.746,top-.33,middle,.133,.143,depth,red,M.metal)
    b.box(x-.966,top-.204,middle,.113,.119,depth,iron,M.steel)
    for(let z=north+3;z<south;z+=8.325)b.box(x-.744,top-.219,z,.731,.461,.085,iron,M.metal)
   }
   for(const z of pillarsZ){
    b.box(centreX,top-.231,z,width,.531,1.275,cream)
    b.box(centreX,top-.553,z+.313,width,.131,.259,iron,M.steel)
   }
   for(let p=0;p<6;p++)for(let q=0;q<7;q++){
    const x=295.577+p*15.31,z=515.47+q*17.325
    if(x>=right-2)continue
    b.box(x,top-.445,z,.153,.885,.164,iron,M.steel)
    b.box(x,top-.841,z,4.039,.18,.468,dark,M.steel)
    for(const s of [-1,1])b.box(x,top-.948,z+.111*s,3.843,.087,.085,q%3===0?0xfff4c6:0xd5fff9,M.lamp)
   }
   for(const k of [-1,1]){
    const z=middle+k*6.55
    board(b,k<0?(n===3?23:17):(n===0?23:18),288.246,y+5.24,z,5.721,1.433,half)
    board(b,n,288.029,y+5.234,z,5.727,1.427,-half)
   }
  }
 }
}


const timber=0x92582f,boardTop=0xe6bea0
function greenery(b:Batch,x:number,y:number,z:number,r:number,rng:RNG,tree=true){
 const green=rng.pick([0x408344,0x286c47,0x5a993b])
 if(tree){
  const h=rng.range(5.4,9.68)
  b.cyl(x,y+h/2,z,.168,h,0x987352,M.timber,7,.117)
  for(let i=0;i<12;i++){
   const angle=i*TAU/12+rng.range(-.21,.21),t=rng.range(.795,1.05)
   b.place(x,y+h,z,angle,()=>{
    const bend=(s:number):V=>[0,s*(2.63-s*3.14)*t+(i%2?.95:.03)*s,-s*3.16*t]
    for(let k=0;k<6;k++){
     const u=k/6,v=(k+1)/6,a=bend(u),c=bend(v)
     for(const q of [-1,1]){
      const tip=(p:V,s:number):V=>[q*sin(pi*s)*.316,p[1]-.264*sin(pi*s),p[2]-.48*sin(pi*s)]
      b.quad(a,c,tip(c,v),tip(a,u),tone(green,rng.range(.789,1.282)),M.plant)
     }
    }
   })
  }
 }
 b.oval(x,y+.066,z,r,r*.554,r*.936,green,M.plant,8,4,true)
 for(let i=0;i<9;i++){
  const a=i*2.4,h=rng.range(.682,1.131)*r,d=rng.range(.355,.792)*r
  const px=x+d*cos(a),pz=z+d*sin(a)
  const mid:V=[px,y+h*.728,pz]
  for(const s of [-1,1])b.tri([x+.4*d*cos(a),y,z+.4*d*sin(a)],mid,[px+s*.297*sin(a),y+h*.351,pz-s*.297*cos(a)],tone(green,1.337),M.plant)
  if(i%3===0)b.oval(px,y+h*.742,pz,.123,.114,.119,i%2?red:sun,M.wall,5,3)
 }
}
function hawker(b:Batch,close:boolean){
 const y=apron,rng=new RNG(68513)
 for(const p of fittings){
  const {x,z,w,d,h}=p
  if(p.kind==='room'){
   const north=z<middle
   b.box(x,y+h*.5,z,w,h,d,0x978e7b)
   b.box(x,y+h-.081,z,w+.61,.335,d+.58,north?teal:blue,M.metal)
   b.place(x,y,z,north?pi:0,()=>{
    b.box(0,1.427,-d*.5,9.72,2.861,.142,iron,M.steel)
    if(close){
     for(let k=0;k<17;k++)b.box(0,.153+k*.158,-d*.5-.1,9.65,.041,.068,0x3f5c5f,M.steel)
     for(const s of [-1,1])b.box(4.99*s,1.412,-d*.5-.074,.298,2.886,.247,sun,M.warning)
     b.box(0,3.104,-d*.5-.074,9.641,.107,.313,white,M.lamp)
    }
    board(b,27,0,3.881,-d*.5-.235,6.341,1.646,0)
   })
  }
  if(p.kind==='stall'){
   const i=market.findIndex(q=>q.x===x),tint=market[i].color
   b.place(x,y,z,pi,()=>{
    b.box(0,1.513,.674,w,3.021,d-1.363,tint)
    b.box(0,1.775,-1.747,w-.383,1.817,.121,0x263838,M.glass)
    b.box(0,.527,-2.511,w,1.049,1.01,tint)
    b.box(0,1.058,-2.532,w+.158,.117,1.177,cream,M.metal)
    b.box(0,2.849,-2.957,w+.438,.23,2.49,tint,M.canopy)
    b.box(0,2.703,-4.148,w+.459,.294,.122,tint,M.canopy)
    b.box(0,3.173,-1.845,w+.242,.448,4.348,teal,M.metal)
    b.box(0,2.647,-3.403,w-.211,.138,.183,white,M.lamp)
    board(b,i+4,0,3.611,-4.153,7.634,1.901,0)
    if(!close)return
    for(const s of [-1,1]){
     b.box((w*.5-.179)*s,1.939,-2.413,.362,1.782,1.242,tint)
     b.box(2.871*s,1.487,-2.48,1.68,.74,.528,0x4e7583,M.glass)
     b.box(2.871*s,1.851,-2.516,1.731,.064,.706,iron,M.steel)
     for(const z of [-2.796,-2.218])b.box(2.871*s,1.507,z,.086,.733,.099,silver,M.steel)
     for(let k=0;k<3;k++){
      const x=(2.343+k*.513)*s
      b.oval(x,1.206,-2.819,.187,.146,.161,i%2===0?0xe0983f:0x98b941,0,6,3)
      b.box(x,2.22,-1.887,.406,.5,.083,0xed993f,M.night,0)
     }
    }
    for(let k=0;k<4;k++){
     const x=k*.673-.958
     b.cyl(x,1.237,-2.64,.252,.293,iron,M.steel,9,.296)
     b.cyl(x,1.391,-2.64,.269,.031,tone(tint,1.441),0,10)
     b.beam([x,1.401,-2.614],[x-.284,1.712,-2.426],.043,silver,M.metal)
    }
    for(const s of [-1,1]){
     b.box(4.302*s,2.931,-3.964,.037,2.406,.043,iron,M.steel)
     b.oval(4.284*s,2.137,-4.038,.291,.341,.29,red,M.night,9,5)
     b.cyl(4.284*s,1.783,-4.038,.127,.188,sun,M.lamp)
    }
   })
  }
  if(p.kind!=='planter')continue
  if(w<2.88){
   if(close)b.place(x,y,z,0,()=>{
    const t=rng.pick([0xf9814c,0x4aaca4,0xf0b94a])
    b.cyl(0,.363,0,.104,.726,dark,M.metal,7)
    b.cyl(0,.769,0,.814,.106,t,0,15)
    b.cyl(0,.831,0,.779,.012,boardTop,0,15)
    for(let i=0;i<4;i++){
     const a=i*half,dx=cos(a)*1.046,dz=sin(a)*1.046
     b.cyl(dx,.211,dz,.072,.426,iron,M.steel,6)
     b.cyl(dx,.461,dz,.238,.086,t,0,9)
     b.beam([0,.205,0],[dx,.205,dz],.068,iron,M.metal)
     if(rng.chance(.37)){
      b.cyl(dx*.491,.877,dz*.491,.142,.098,white,0,8,.199)
      b.cyl(dx*.492,.931,dz*.492,.151,.033,red,0,8)
     }
    }
    b.box(.043,.929,0,.211,.181,.188,white,0)
    b.cyl(.217,.94,.131,.073,.209,0xcc6349,0,7)
   })
   continue
  }
  b.box(x,y+h*.5,z,w,h,d,teal)
  b.box(x,y+h-.118,z,w+.228,.233,d+.269,cream,M.steel)
  b.box(x,y+h-.36,z,w+.133,.089,d+.208,mint,M.night)
  b.tile(x,y+h+.009,z,w-.218,d-.244,0x265331,M.plant)
  if(close){
   for(let i=-1;i<=1;i++){
    if(w<5){
     for(let k=0;k<4;k++)greenery(b,x,y+h,z+(i*4+k-1.5)*2.791,1.538,rng,k===1)
    }else{
     for(let k=-1;k<=1;k++)greenery(b,x+i*3.15,y+h,z+k*2.536,1.616,rng,k===0&&i===0)
    }
   }
  }
 }
 if(!close)return
 // A different paving module delineates the sheltered tables.
 b.tile(314.86,y+.016,520.33,45.286,25.688,0xbd906d,M.paving)
 b.tile(314.86,y+.021,533.172,45.286,.229,sun,M.paint)
 for(let j=0;j<3;j++){
  const z=518.779+j*6.086
  for(let i=0;i<26;i++){
   const x=292.3+i*1.756
   const w=(n:number):V=>[x+n*1.756,y+4.83-.646*abs(sin((i+n)*pi/6.5)),z]
   b.beam(w(0),w(1),.027,0x2b2922)
   const h=w(0)[1]
   b.cyl(x,h-.102,z,.069,.191,dark)
   const large=i%4===0
   b.oval(x,h-.297,z,large?.254:.101,large?.267:.125,large?.254:.102,large?0xff6427:0xffc376,M.lamp,7,4)
  }
 }
}

function streetSide(b:Batch,close:boolean){
 // Folded sun fins and continuous soffits wrap three street elevations.
 for(const s of [-1,1]){
  for(let n=0;n<2;n++){
   const east=s>0&&n===0
   const x=n===1?entryX(s):east?right:left,z=n===1?middle+s*61:middle
   if(n===0&&s<0)continue
   const yaw=n===1?(s<0?0:pi):half
   b.place(x,apron,z,yaw,()=>{
    const sign=east?16:21,len=east?11.88:10.956
    b.box(0,6.121,-1.283,len*2+1.667,1.803,3.26,teal,M.metal)
    b.box(0,5.162,-1.156,len*2+1.97,.169,3.354,shadow,M.steel)
    b.box(0,5.151,-2.896,len*2+2,.146,.18,mint,M.lamp)
    b.box(0,5.287,-2.912,len*2+.359,.131,.16,sun,M.warning)
    b.box(0,5.536,-2.941,len*2+.484,.346,.149,sun,M.warning)
    if(east){
     b.box(0,9.248,-1.117,19.313,7.726,2.062,dark,M.metal)
     b.box(0,9.589,-2.092,18.343,7.41,1.871,red,M.metal)
     b.box(0,9.632,-2.988,17.213,7.371,.31,shadow,M.glass)
     print(b,sign,0,9.587,-3.168,16.83,7.113,0,M.brand)
     for(const s of [-1,1]){
      for(let i=0;i<4;i++){
       const x=s*(9.07+i*1.82)
       b.beam([x-1.18*s,6.27,-3.111],[x+1.18*s,12.873,-3.111],.939,led[+(i!==0)],M.lamp,.58)
       b.beam([x-1.19*s,6.126,-2.583],[x+1.27*s,13.161,-2.583],1.337,dark,M.steel)
      }
      board(b,22,s*10.381,6.336,-3.847,4.114,1.316,0)
     }
    }else{
     board(b,16,0,8.42,-2.938,13.38,5.163,0)
     for(const s of [-1,1])board(b,s===1?22:sign,s*9.363,6.813,-2.956,4.397,1.865,0)
    }
    if(!close)return
    for(const q of [-1,1]){
     b.box(q*6.216,5.017,-1.438,6.534,.142,.357,white,M.lamp)
     b.box(q*len,5.311,0,.571,.674,3.727,dark,M.metal)
     for(let j=0;j<4;j++){
      b.box(q*(6.726+j*.627),4.92,-2.466,.458,.198,.691,mint,M.beacon)
     }
    }
   })
  }
 }
 for(let side=0;side<3;side++){
  const yaw=side===0?half:side===1?0:pi
  b.place(side===0?right:centreX,apron,side===0?middle:side===1?north:south,yaw,()=>{
   const n=side===0?39:27
   for(let i=-n;i<=n;i++){
    const x=i*1.535
    const span=sin(i*.21+.8)*.5+.5,tip=sin(i*.24-.7)*.5+.5
    const base=abs(x)<16?13.676:5.748+span*3.628
    const top=21.661-2.818*tip
    const y=(base+top)*.5
    const rise=4.414+2.156*tip
    b.box(x,top-rise*.5,-.258-.877*span,.593,rise,.671,i%4===0?red:teal,M.metal,-.532)
    if(close||i%3===0){
     b.box(x,base+(top-base)*.286,-.26-.877*span,.426,(top-base)*.572,.637,i%6?teal:0xca3a24,M.metal,-.532)
     b.box(x+.159,top-.836,-.66-.877*span,.114,1.543,.139,i%4===0?amber:mint,M.night,-.532)
    }
   }
  })
 }
 // The orange glazed management kiosk faces the entry.
 const x=booth.x,z=booth.z
 b.box(x,apron+.594,z,5.672,1.184,6.481,teal)
 b.box(x,apron+1.997,z,5.515,1.748,6.271,blue,M.glass)
 b.box(x,apron+3.014,z,5.842,.674,6.776,red,M.metal)
 b.box(x,apron+3.435,z,6.324,.221,7.243,dark,M.steel)
 b.box(x,apron+3.308,z,6.166,.106,7.146,amber,M.lamp)
 if(close){
  b.box(x,apron+1.187,z,6.02,.181,6.896,cream,M.steel)
  for(const s of [-1,1])for(let i=-1;i<2;i++){
   b.box(x+2.719*s,apron+1.967,z+i*3.168,.173,1.634,.142,dark,M.metal)
   b.box(x+i*2.791,apron+1.967,z+s*3.157,.179,1.634,.153,dark,M.metal)
  }
  for(const s of [-1,1])board(b,s>0?21:0,x+s*2.948,apron+2.896,z,3.93,1.419,s*half)
  board(b,21,x,apron+2.718,z+3.514,4.586,1.959,pi)
  for(let i=0;i<3;i++){
   b.box(x+2.49-i*.822,apron+.673,z+3.652,.328,1.346,.329,dark,M.steel)
   b.box(x+2.49-i*.822,apron+1.268,z+3.656,.347,.171,.354,mint,M.lamp)
  }
 }
}


function showtime(b:Batch){
 for(let i=0;i<showroom.length;i++){
  const s=showroom[i],t=s.model===9
  const toward=i<4?pi:0
  b.place(s.x,s.y,s.z,toward,()=>{
   b.tile(0,.009,0,12.177,12.572,0x3d5661,M.paving)
   for(const side of [-1,1]){
    b.tile(0,.021,side*6.298,12.281,.136,0x99cac2,M.paint)
    b.tile(side*6.071,.021,0,.134,12.617,0x99cac2,M.paint)
    for(let j=0;j<5;j++)b.tile(side*(4.31+j*.336),.029,-5.714,.143,.96,mint,M.paint,-.36)
    b.box(side*3.83,2.381,4.188,.283,4.719,.226,dark,M.metal)
    b.box(side*3.83,2.377,3.991,.112,4.373,.131,mint,M.lamp)
    b.box(side*2.783,4.579,2.133,.233,.245,5.831,iron,M.steel)
    b.box(side*2.78,4.41,2.115,.108,.119,5.785,white,M.lamp)
   }
   board(b,i+8,0,2.547,4.541,7.526,4.038,0)
   b.box(0,4.647,4.463,8.265,.188,1.511,teal,M.metal)
   b.box(0,4.661,-.72,6.193,.267,.278,teal,M.steel)
   b.box(0,4.507,-.719,5.863,.103,.118,white,M.lamp)
   b.cyl(0,.104,0,t?2.177:3.577,.169,dark,M.metal,40)
   b.cyl(0,.127,0,t?2.19:3.595,.067,mint,M.lamp,40)
   b.cyl(0,.204,0,t?1.996:3.424,.059,0x416275,M.glass,40)
   b.cyl(0,.238,0,t?1.197:2.588,.013,0x1b3139,0,32)
   b.place(0,.245,0,s.yaw-toward,()=>{
    b.tile(0,.004,0,t?.825:1.972,t?2.336:4.327,0x102229,M.road)
   })
   b.box(3.706,.433,-3.422,2.33,.893,.13,dark,M.steel)
   print(b,8+i,3.706,.524,-3.493,2.271,.921,0)
  })
 }
}
function festival(b:Batch){
 const y=floorY(3)
 for(let i=0;i<deckCars.length;i++){
  const s=deckCars[i],cool=i%2===0?ruby:mint,a=i<3?pi:0
  b.place(s.x,s.y,s.z,a,()=>{
   b.cyl(0,.089,0,4.883,.141,dark,M.metal,44)
   b.cyl(0,.168,0,4.722,.031,cool,M.lamp,44)
   b.cyl(0,.191,0,4.55,.025,0x334959,M.glass,44)
   b.place(0,.204,0,.632,()=>{
    b.tile(0,.016,0,2.052,4.23,0x10192a,M.road)
   })
   for(let i=0;i<11;i++){
    const a=(i-5)*.239,h=1.88+sin(i*1.649)*.7
    const x=4.398*sin(a),z=4.398*cos(a)
    b.box(x,h/2,z,.117,h,.129,dark,M.steel)
    b.box(x,h*.5+.302,z-.081,.081,h-.481,.073,cool,M.beacon)
   }
   for(const s of [-1,1]){
    b.box(s*4.712,.951,2.011,.151,1.902,.138,dark,M.steel)
    b.box(s*4.715,1.741,2.011,.432,.471,.376,cool,M.lamp)
    b.tile(s*5.43,.032,0,.169,9.772,sun,M.paint)
   }
  })
 }
 b.place(stage.x,y,stage.z,pi,()=>{
  b.box(0,.61,0,30.473,1.22,10.231,shadow,M.steel)
  b.box(0,1.257,0,30.616,.112,10.354,iron,M.metal)
  b.box(0,.619,-5.126,30.496,.128,.086,ruby,M.lamp)
  b.box(0,4.751,3.531,29.019,7.343,.452,shadow,M.steel)
  b.panel(0,4.826,3.288,27.676,6.817,0,white,M.stage)
  for(const q of [-1,1]){
   b.box(q*13.856,4.329,.144,.539,8.691,8.691,dark,M.metal)
   for(let k=0;k<6;k++){
    const h=1.32+k*1.209
    b.beam([q*13.52,h,-4.224],[q*13.989,h+1.113,-4.224],.091,iron,M.metal)
    b.box(q*13.948,h,-4.464,.272,1.021,.114,q>0?ruby:mint,M.beacon)
   }
   for(const r of [-1,1])for(let k=0;k<4;k++){
    const x=(11.511+r*.867)*q,h=1.991+k*1.419
    b.box(x,h,-3.56,1.641,1.389,1.867,dark,M.steel)
    b.tube([x,h,-4.516],[x,h,-4.606],.618,0x0f1221,0,16)
    b.tube([x,h,-4.61],[x,h,-4.677],.406,iron,M.metal,16,.326)
    b.tube([x,h,-4.678],[x,h,-4.746],.315,0x132533,M.steel,16,.26)
   }
   board(b,25,q*8.941,6.653,-.881,7.663,3.353,0)
  }
  b.box(0,8.713,0,30.632,.483,10.472,teal,M.metal)
  b.box(0,8.613,-5.241,30.661,.187,.261,amber,M.lamp)
  for(let k=0;k<22;k++){
   const x=(k-10.5)*1.329
   b.box(x,8.011,-4.863,.421,.729,.631,dark,M.metal)
   b.tube([x,7.756,-4.978],[x,7.512,-5.343],.249,[ruby,mint,white][k%3],M.beacon,8)
  }
  b.box(0,1.855,-3.941,7.268,1.261,1.524,blue,M.metal)
  b.box(0,2.542,-3.934,7.336,.181,1.618,dark,M.glass)
  b.panel(0,1.872,-4.717,7.047,1.117,0,white,M.stage)
  board(b,26,0,4.278,-.532,7.542,3.481,0)
  for(let i=0;i<14;i++){
   b.box((i-6.5)*.159,2.691,-3.797,.11,.146,.096,i%2?amber:mint,M.beacon)
  }
  for(const q of [-1,1])b.cyl(q*2.335,2.667,-3.974,.587,.101,dark,M.glass,20)
 })
 for(let x=0;x<10;x++)for(let z=0;z<6;z++){
  b.tile(stage.x+(x-4.5)*2.714,y+.016,521.814+z*2.271,2.533,2.172,0x294050,M.glass)
  if((x+z)%2!==0)b.tile(stage.x+(x-4.5)*2.714,y+.023,522.803+z*2.271,2.422,.107,x%2?ruby:mint,M.beacon)
 }
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const x=centreX+40.792*s,z=511.686+i*36.609
  b.cyl(x,y+3.069,z,.101,6.138,iron,M.steel,7)
  b.box(x,y+6.164,z,1.832,.14,1.842,dark,M.steel)
  b.box(x,y+6.036,z,1.732,.099,1.742,0xffc097,M.lamp)
 }
}

// Switch to the same glass, clear coat and wheels as the drivable car when
// walking up to it. The street mesh stays resident for rooftop panoramas.
class Exhibit{
 private lite?:T.Mesh
 private paint=-1
 private high?:OtherCar
 constructor(private d:Display,private group:T.Group,private index:number,private point:Pose&{model:number}){}
 update(g?:Game){
  const point=this.point,id=point.model,roof=this.index>=showroom.length
  const eye=this.d.camera.position
  const dy=eye.y-point.y
  const dist=dist2(point,eye)+dy*dy
  const visible=dist<159**2&&(abs(dy)<7.249||eye.x>right||eye.x<left||eye.z<north||eye.z>south||roof&&dy>=0)
  const color=roof?[1,9,4,11,10,2][this.index-showroom.length]:g?.profile.colors[id]??cars[id].color
  const livery=roof?[1162,1446,1917,1384,1583,0][this.index-showroom.length]:g?.profile.finishes[id]??0
  const detailed=visible&&id!==bikeModel&&dist<[10.02,16.883,22.648][this.d.quality]**2&&abs(dy)<6.953
  if(this.high)this.high.root.visible=false
  if(this.lite)this.lite.visible=false
  if(!visible)return
  const y=point.y+(roof?.217:.25)
  if(detailed){
   if(!this.high){
    const car=this.high=new OtherCar(this.d,true)
    this.group.add(car.root)
   }
   this.high.show({...point,y,speed:0,mode:'car',color,finish:livery},0)
  }else{
   if(!this.lite||this.paint!==color){
    if(this.lite){this.group.remove(this.lite);this.lite.geometry.dispose()}
    const body=id===bikeModel?streetBike(paint[color],false):carShell(id,paint[color],false)
    this.lite=body.mesh(this.d.mat,true)
    this.group.add(this.lite)
    this.lite.position.set(point.x,y,point.z)
    this.lite.rotation.y=-point.yaw
    this.paint=color
   }
   this.lite.visible=true
  }
 }
}


// Distant skyline views only need the massing and the lamp bands. Defer
// building the sign atlas and specialised shader until the district is near.
export function skyline(b:Batch){
 for(const i of decks){
  const h=floorY(i)
  b.box(centreX,h-.101,middle,right-left,.875,south-north,blue,S.concrete)
  b.box(centreX,h+.377,middle,right-left+.281,.144,south-north+.32,led[i],S.neon)
  if(i===3)continue
  b.box(centreX,h+3.547,middle,75.647,5.48,110.867,dark)
  for(let k=0;k<32;k++){
   const a=k*TAU/32,e=(k+1)*TAU/32
   const point=(u:number,r:number,lo=0):V=>[center.x+cos(u)*r,h+storey*u/TAU+lo,center.z-sin(u)*r]
   b.quad(point(a,outer,-slab),point(e,outer,-slab),point(e,outer,1.156),point(a,outer,1.156),teal)
   b.quad(point(a,outer,1.161),point(e,outer,1.161),point(e,outer,1.416),point(a,outer,1.416),amber,S.neon)
   b.quad(point(a,inner),point(a,outer),point(e,outer),point(e,inner),quiet,S.concrete)
  }
 }
 b.cyl(center.x,11,middle,12.38,22.059,teal,S.concrete,24)
 b.box(326.254,24.752,514.407,30.883,8.326,9.859,blue,S.concrete)
 b.box(326.254,28.985,514.407,31.186,.358,10.111,ruby,S.neon)
 b.box(372,9.356,middle,3.227,7.0701,17.741,teal)
 for(let i=-18;i<=18;i++){
  const span=13.4+sin(i*.477)*1.146
  b.box(371.731,14.04,middle+i*3.291,.879,span,1.256,i%3?teal:red,S.matte)
  if(abs(i)<=12)for(const s of [-1,1])b.box(centreX+i*3.358,14.04,middle+s*61.794,1.274,span,.763,i%4?teal:red)
 }
}

export function clubhouse(b:Batch,close:boolean){
 decksAndLanes(b,close)
 rails(b,close)
 spiral(b,close)
 streetSide(b,close)
 if(!close)hawker(b,false)
}
export const floorWork=[(b:Batch)=>hawker(b,true),showtime,trainingBays,festival]

function silhouette(d:Display){
 const b=new Batch()
 skyline(b)
 return b.mesh(d.mat,true)
}
export const nearPark=(d:Display)=>dist2(d.camera.position,bayPark)<856**2
export class SpiralView{
 readonly root=new T.Group()
 mat?:T.ShaderMaterial
 private lab?:LabView
 private cars=new T.Group()
 private exhibits:Exhibit[]=[]
 private near?:T.Group
 private layers:T.Mesh[]=[]
 private far:T.Mesh
 private mass?:T.Mesh
 constructor(public d:Display){
  this.far=silhouette(d)
  this.root.add(this.far);d.scene.add(this.root)
 }
 draw(g:Game|undefined,time:number,dt:number,photo:boolean){
  this.root.visible=true
  const eye=this.d.camera.position
  const r=dist2(eye,bayPark),quality=this.d.quality
  const near=r<[157,196,228][quality]**2,medium=r<[253,327,394][quality]**2
  this.far.visible=!medium
  if(this.mass)this.mass.visible=medium&&!near
  if(this.near)this.near.visible=near
  if(!medium)return
  const mat=this.mat??=parkingLight(this.d)
  if(!near){
   if(!this.mass){
    const b=new Batch()
    clubhouse(b,false)
    this.mass=b.mesh(mat,true);this.root.add(this.mass)
   }
   return
  }
  if(!this.near){
   const b=new Batch(),group=this.near=new T.Group()
   clubhouse(b,true)
   group.add(b.mesh(mat,true))
   for(const build of floorWork){
    build(b);const layer=b.mesh(mat,true)
    group.add(layer);this.layers.push(layer)
   }
   this.lab=new LabView(this.d,mat)
   group.add(this.lab.root,this.cars);this.root.add(group)
   this.exhibits=[...showroom,...deckCars].map((p,i)=>new Exhibit(this.d,this.cars,i,p))
  }
  const inside=eye.x>left+.371&&eye.x<right-.41&&abs(eye.z-middle)<60.74
  const level=clamp(Math.floor((eye.y-apron+.014)/storey),0,3)
  for(let i=0;i<4;i++)this.layers[i].visible=!inside||i===level||!i
  this.lab?.draw(g,photo)
  for(const item of this.exhibits)item.update(g)
 }
}
