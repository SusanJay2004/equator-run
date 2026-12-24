import {Batch,S,V} from './geometry'
import {at,cos,sin,TAU} from './math'
import {courtsEast,courtShift} from './townPlan'
import {baseline,courtFloor,post,serviceLine,singles,tape} from './shuttle'
import {placeWork,type Works} from './estates'
import {letters} from './rivoliHall'
import type {StreetBuilder} from './roads'

const paint=0xf5f1da,pole=0x203c44,brass=0xeba24c,wire=0x304040
const ice=0xfbffda,cerulean=0x3173b6,orange=0xea6729,green=0xbada46
const decks=[
 [0xb96957,0x226d70,0x298985,0xdfe655],
 [0x30817d,0x6e4e45,0xa85240,0xffc253],
 [0x236c64,0x264b89,0x3564a1,0x7dd7cb]
]
const both=[-1,1]
const floor=courtFloor
export function station(t:Works,index:number){
 const {style:b,mid:m,near:n}=t
 const c=decks[index]
 b.tile(0,floor,0,post*2,baseline*2,c[1],S.mark)
 for(const j of both){
  b.tile(0,floor+.002,j*(baseline+serviceLine)*.5,singles*2,baseline-serviceLine,c[2],S.mark)
  for(const x of [singles,post])b.tile(j*(x-.02),floor+.005,0,.04,baseline*2,paint,S.mark)
  for(const z of [serviceLine,baseline-.76,baseline])b.tile(0,floor+.006,j*(z-.02),post*2,.04,paint,S.mark)
  b.tile(0,floor+.006,j*(baseline+serviceLine)*.5,.04,baseline-serviceLine,paint,S.mark)
  const x=j*(post+.041)
  b.cyl(x,floor+.789,0,.047,1.578,0x144a56,S.enamel,9)
  m.box(x,.269,0,.202,.137,.407,wire,S.rubber)
  m.cyl(x,floor+1.57,0,.056,.086,c[3],S.mark,8)
  m.box(x+j*.057,1.454,0,.122,.168,.064,brass,S.chrome)
  for(let k=0;k<3;k++)m.cyl(x,.483+k*.419,0,.049,.051,c[3],S.mark,8)
  // Soft perimeter screens are cut back to leave an aisle between courts.
  const back=j*9.044
  for(const h of [.634,1.196])m.box(0,h,back,7.746,.557,.108,h<1?c[2]:c[1],S.cloth)
  for(const k of [-2,-1,0,1,2])b.cyl(k*1.96,.927,back,.054,1.56,pole,S.enamel,7)
  m.box(0,1.482,back,7.913,.033,.139,paint,S.mark)
  m.box(0,.342,back,7.913,.051,.131,pole,S.mark)
  m.place(0,0,back,j===1?0:Math.PI,()=>{
   letters(m,['KAKI','PEONY','EAST'][index],0,1.035,-.064,.398,paint,false,false,1.21)
   for(const i of both){
    m.box(2.937*i,1.093,-.061,1.686,.069,.01,c[3],S.mark)
    m.box(2.647*i,.906,-.061,1.104,.067,.01,paint,S.mark)
   }
  })
 }
 // Solid top and lower tapes. The hanging mesh and impact wave are dynamic.
 const vertical=(x:number)=>floor+tape(x)
 const ribbon=(x:number,z:number,u:number,v:number,width:number,tint:number,out:Batch)=>{
  out.quad([x,z-width,0],[x,z,0],[u,v,0],[u,v-width,0],tint,S.cloth)
 }
 for(let k=0;k<18;k++){
  const x=(2*k/18-1)*post,u=(2*(k+1)/18-1)*post
  const y=vertical(x),h=vertical(u)
  ribbon(x,y,u,h,.067,ice,b)
  ribbon(x,y-.742,u,h-.742,.027,pole,b)
 }
}
function casualSeat(t:Works,j:number,s:number){
 const {mid:b,near:m}=t
 const x=4.881*j,z=3.852*s
 for(const h of [-1,1]){
  b.box(x,.364,z+1.12*h,.531,.407,.164,pole,S.enamel)
  b.box(x+j*.255,.774,z+1.12*h,.086,.626,.118,pole,S.enamel)
 }
 for(let k=0;k<4;k++)b.box(x+(k-1.5)*.154,.593,z,.138,.078,2.618,brass,S.teak)
 for(let k=0;k<3;k++)b.box(x+j*.266,.787+k*.13,z,.069,.119,2.634,brass,S.teak)
 if(j===s){
  m.cyl(x-.16*j,.797,z-.77,.076,.341,cerulean,S.enamel)
  m.cyl(x-.16*j,.977,z-.77,.038,.049,paint,S.matte)
  m.oval(x,.769,z+.478,.213,.151,.452,j<0?orange:cerulean,S.cloth)
  m.box(x,.763,z+.477,.367,.167,.701,pole,S.cloth)
  for(const k of both)m.oval(x,.789,z+.478+k*.138,.213,.147,.021,paint,S.cloth)
  m.ring([x,.911,z+.498],.161,.026,pole,S.rubber,9,true,0,Math.PI,.71)
 }else{
  m.cyl(x-.15*j,.823,z,.103,.405,0xe7ebcc,S.enamel)
  m.cyl(x-.15*j,.989,z,.11,.109,orange,S.silk)
 }
}
function ruling(t:Works){
 const {mid:m,near:n}=t
 for(const j of both){
  m.beam([-.197,.177,.566*j],[-.197,2.06,.257*j],.062,paint,S.enamel)
  m.beam([.276,.177,.566*j],[.217,2.06,.257*j],.062,paint,S.enamel)
  m.beam([-.197,.957,.404*j],[.233,.957,.404*j],.047,pole,S.railSteel)
  n.box(-.211,2.391,.242*j,.064,.786,.066,cerulean,S.paint)
  n.box(0,2.289,.283*j,.566,.096,.091,cerulean,S.paint)
 }
 for(let j=0;j<5;j++)m.box(.236,.401+j*.286,0,.187,.06,.985-j*.105,paint,S.enamel)
 m.box(0,2.049,0,.588,.145,.582,cerulean,S.paint)
 m.box(-.261,2.656,0,.082,.352,.553,cerulean,S.paint)
 n.box(.268,2.236,0,.134,.055,.478,pole,S.mark)
}
export function racketCourts(t:Works,id:number,sc:StreetBuilder){
 const i=courtsEast.findIndex(q=>q.id===id)
 const q=courtsEast[i],c=decks[i]
 const {base:b,style:s,mid:m,near:n}=t
 placeWork(t,q,()=>{
  b.box(0,.161,0,30.436,.041,19.316,c[0],S.concrete)
  for(const x of [-courtShift,0,courtShift]){
   const a={x:q.x+x,z:q.z,yaw:0,w:6.1,d:13.4}
   placeWork(t,{x,z:0,yaw:0},()=>station(t,i))
   sc.shade(a,2.7,.372,.23)
  }
  placeWork(t,{x:-4.861,z:0,yaw:0},()=>ruling(t))
  for(const j of both)for(const k of both){
   casualSeat(t,j,k)
   const x=14.579*j,z=7.866*k
   s.cyl(x,3.876,z,.164,7.491,pole,S.enamel,9,.082)
   s.cyl(x,.747,z,.208,1.26,0xe8dba1,S.concrete)
   m.box(x,7.364,z,1.646,.092,.084,steel,S.railSteel)
   for(const a of [-1,0,1]){
    m.box(x+a*.515,7.487,z,.491,.248,.299,pole,S.enamel)
    m.box(x+a*.515,7.368,z-.087*k,.426,.091,.3,ice,S.neon)
   }
   sc.glow(at(q.x+x-j*6.788,q.z+z-k*4.078),17.619,0xdcf9ff,.839)
  }
  for(const j of both){
   const x=j*4.858
   for(let k=-2;k<=2;k++)b.tile(x,floor-.003,k*3.751,.034,3.641,c[3],S.mark)
   for(const h of both){
    const z=h*7.865
    for(let k=0;k<12;k++){
     const p=(j:number,r:number):V=>[x+r*cos(TAU*j/12),floor,z+r*sin(TAU*j/12)]
     m.quad(p(k,.301),p(k,.366),p(k+1,.366),p(k+1,.301),paint,S.mark,undefined,[0,1,0])
    }
    n.tile(x,floor+.001,z,.092,.391,green,S.mark)
   }
  }
 })
}
const steel=0x737e7e
