import {L} from './optics'
import {Batch,type V} from '../geometry'
import {cos,sin,TAU} from '../math'
import {pumper,rescue,antique} from '../fleetYard'
import {type Studio,type Monuments} from './atelier'
import {pi} from './loft'
import {F} from './fabric'
import {interiors} from './interiors'
import {hillBase} from './hillStreet'

const rust=0xab4b35,red=0xc32627,oxblood=0x772329,stone=0xf4e7cd,light=0xfff1c9
const iron=0x2c333c,carbon=0x1c2229,brass=0xd69348,navy=0x203743,signal=0x64f4ff
const steel=0x89a1b3

// Recessed segmental arches with a different voussoir at the crown.
// Outside of a bay is local -Z. The opening remains physically clear.
function arch(b:Batch,x:number,z:number,r:number,y:number,h:number){
 const count=17
 const at=(a:number,k:number,d:number):V=>[x+(r+k)*cos(a*pi),y+(h+k)*sin(a*pi),z+d]
 for(let j=0;j<count;j++){
  const a=j/count,v=(j+1)/count,cap=j===8
  const ua=at(a,0,0),ub=at(v,0,0),va=at(a,0,.76),vb=at(v,0,.76)
  b.quad(ua,ub,vb,va,stone,F.stone)
  b.quad(ua,ub,[ub[0],y+h+.526,z],[ua[0],y+h+.526,z],rust,F.brick)
  const c=j%3===0?0xf2dfc3:stone
  const d=cap?-.192:-.108,w=cap?.386:.249
  b.quad(at(a+.001,0,d),at(v-.001,0,d),at(v-.001,w,d),at(a+.001,w,d),c,F.stone,undefined,[0,0,-1])
  b.quad(ua,ub,at(v,0,d),at(a,0,d),c,F.stone)
 }
 b.box(x,y+h+.214,z-.133,.438,.414,.21,stone,F.stone)
}
function shutters(b:Batch,x:number,y:number,z:number,w:number,h:number,bright=false){
 const colour=bright?0xd79b56:0x2c3943
 b.box(x,y,z,w+.343,h+.316,.175,stone,F.stone)
 b.box(x,y,z-.09,w+.121,h+.116,.171,carbon,F.paint)
 b.box(x,y,z-.122,w,h,.144,colour,bright?F.strip:F.darkGlass)
 for(const k of [-1,1]){
  b.box(x+k*w*.253,y-.19,z-.188,w*.426,h-.446,.09,0xc9d0c9,F.shutter)
  for(const f of [.051,.453])b.box(x+w*f*k,y-.174,z-.231,.052,h-.378,.09,stone,F.paint)
 }
 b.box(x,y+h*.5-.39,z-.207,w+.06,.091,.125,stone,F.paint)
 b.box(x,y-h*.5-.021,z-.142,w+.541,.148,.537,stone,F.stone)
 b.box(x,y+h*.5+.222,z-.069,w+.463,.133,.357,stone,F.stone)
}
function finial(b:Batch,x:number,y:number,z:number,r=.293){
 b.cyl(x,y+.064,z,r*1.347,.137,stone,F.stone,8)
 b.cyl(x,y+.22,z,r,.217,stone,F.stone,9,r*.641)
 b.oval(x,y+r+.242,z,r*.829,r,r*.829,stone,F.stone,8)
}
function lookout(q:Studio){
 const {b}=q
 // The 110 ft lookout retains its plaster belts and open upper landing.
 b.box(0,18.386,0,6.87,13.934,6.87,rust,F.brick)
 for(const y of [11.815,12.472,13.996,15.516,16.813,18.364,19.748,21.161,22.746,24.07,24.642,25.229]){
  const w=y>=24.64?7.811:7.121
  b.box(0,y,0,w,y>=24.64?.446:.332,w,stone,F.stone)
 }
 b.box(0,25.321,0,8.425,.242,8.425,stone,F.stone)
 b.box(0,28.392,0,6.026,5.919,6.026,navy,F.darkGlass)
 b.box(0,31.36,0,7.426,.874,7.426,rust,F.brick)
 b.box(0,31.803,0,8.359,.438,8.359,stone,F.stone)
 b.box(0,32.071,0,8.716,.161,8.716,stone,F.paint)
 for(let j=0;j<4;j++)q.place(0,0,0,j*pi*.5,()=>{
  for(const k of [-1,1]){
   b.box(k*3.118,18.291,-3.096,.771,11.576,.772,rust,F.brick)
   b.box(k*3.248,28.15,-3.242,.717,5.566,.78,rust,F.brick)
   for(const y of [25.732,26.311,27.628,28.916,30.421,30.78])b.box(k*3.248,y,-3.242,.877,.256,.924,stone,F.stone)
   shutters(b,1.534*k,15.234,-3.467,1.123,2.845)
   b.box(k*1.017,28.161,-3.256,.372,5.536,.443,stone,F.stone)
  }
  b.box(0,26.418,-4.081,8.39,.128,.192,stone,F.paint)
  b.box(0,25.56,-4.081,8.38,.263,.187,stone,F.stone)
  for(let i=-10;i<=10;i++)b.box(i*.395,25.952,-4.081,.173,.889,.172,stone,F.stone)
  for(let i=-4;i<=4;i++){
   b.box(i*.956,32.815,-3.736,.533,1.289,.422,stone,F.stone)
   b.box(i*.956,33.421,-3.736,.687,.158,.58,stone,F.stone)
  }
  b.box(0,32.29,-3.736,7.761,.384,.388,rust,F.brick)
  b.box(0,30.202,-3.327,6.77,.122,.103,light,F.strip)
  // Polished dial and two driven hands on the Hill Street face.
  if(!j){
   b.tube([0,20.824,-3.438],[0,20.824,-3.746],2.377,stone,F.stone,40)
   b.tube([0,20.824,-3.746],[0,20.824,-3.824],2.119,iron,F.paint,40)
   b.tube([0,20.824,-3.824],[0,20.824,-3.837],1.973,light,F.strip,48)
   for(let n=0;n<12;n++){
    const a=n*TAU/12
    b.beam([1.557*cos(a),20.824+1.557*sin(a),-3.89],[1.861*cos(a),20.824+1.861*sin(a),-3.89],n%3?.089:.154,carbon,F.paint)
   }
   b.tube([0,20.824,-3.93],[0,20.824,-4.26],.149,brass,F.silver,12)
   clockHands(q)
  }else shutters(b,0,20.719,-3.466,1.877,3.416,true)
  q.light(0,27.139,-3.9,8.4,light,1.67)
 })
 b.cyl(0,35.602,0,.092,7.332,iron,F.silver,8,.061)
 b.oval(0,39.311,0,.113,.141,.113,brass,F.silver,7)
 flag(b)
}
function clockHands(q:Studio){
 for(let j=0;j<2;j++){
  const b=new Batch()
  b.box(0,j?.463:.731,0,j?.14:.092,j?1.413:1.898,.094,carbon,F.paint)
  const arm=b.mesh(q.f.standard,true)
  arm.position.set(...q.b.pos([0,20.824,-3.938-j*.122]))
  arm.userData.route=['HillClock',j?12:1,24,483,true]
  arm.rotation.order='YXZ';arm.rotation.y=-hillBase.yaw
  q.chunk.add(arm,L.solid,()=>arm.geometry.dispose())
  q.tick.push(()=>{arm.rotation.z=TAU*q.city.hour/(j?12:1)})
 }
}
function flag(b:Batch){
 const at=(x:number,y:number,k=0):V=>[-x,39.023-y+.137*sin(2.37*x),.327*sin(2.854*x)+k]
 for(let j=0;j<22;j++){
  const x=j*.168+.069,u=x+.168
  for(let s=0;s<2;s++){
   const y=s*1.23
   b.quad(at(x,y),at(u,y),at(u,y+1.23),at(x,y+1.23),s?0xffffff:0xef213c,F.cloth)
  }
 }
 for(const side of [-1,1]){
  const outer=(a:number)=>at(.788+.476*cos(a*TAU),.611+.476*sin(a*TAU),.025*side)
  const inner=(a:number)=>at(.934+.429*cos(a*TAU),.611+.429*sin(a*TAU),.025*side)
  for(let i=0;i<19;i++){
   const k=(f:(t:number)=>V,a:number)=>f(.136+.728*a/19)
   b.quad(k(outer,i),k(outer,i+1),k(inner,i+1),k(inner,i),0xffffff,F.cloth)
  }
  for(let i=0;i<5;i++){
   const x=.949+.246*sin(TAU*i/5),y=.624-.246*cos(TAU*i/5)
   const vertex=(a:number)=>at(x+(a%2?.052:.117)*sin(a*pi/5),y-(a%2?.052:.117)*cos(a*pi/5),side*.036)
   for(let j=0;j<10;j++)b.tri(at(x,y,side*.036),vertex(j),vertex(j+1),0xffffff,F.cloth)
  }
 }
}
function hip(b:Batch,x:number,z:number,y:number,w:number,d:number,h:number){
 b.box(x,y,z,w,.313,d,stone,F.stone)
 const peak=(k:number):V=>[x+k*(w*.5-d*.332),y+h,z]
 for(const k of [-1,1]){
  const e=(u:number,v:number):V=>[x+w*.5*u,y+.112,z+d*.5*v]
  b.quad(e(-1,k),e(1,k),peak(1),peak(-1),rust,F.clay)
  b.tri(e(k,-1),e(k,1),peak(k),rust,F.clay)
  for(const dir of [-1,1])b.beam(e(k,dir),peak(k),.159,oxblood,F.paint)
 }
 b.beam(peak(-1),peak(1),.228,red,F.paint)
}
function tenderBay(q:Studio,id:number,gwide=4.883){
 const {b}=q
 const w=gwide,r=w*.5-.416
 arch(b,0,0,r,3.619,1.293)
 for(const k of [-1,1]){
  const x=k*(w*.5-.173)
  b.box(x,2.618,.433,.604,5.666,1.102,rust,F.brick)
  for(const y of [.471,1.479,2.499,3.478,4.516])b.box(x,y,.414,.7,y<.5?.588:.333,1.164,stone,F.stone)
  b.box(x,2.662,-.227,.206,.619,.112,carbon,F.paint)
  b.box(x,2.666,-.293,.085,.432,.089,id===1?signal:light,F.strip)
  if(id>=0)b.box(k*(r-.311),.011,5.168,.117,.022,11.54,0xffb731,F.paint)
 }
 if(id<0){
  b.box(0,2.388,.57,r*2,4.881,.232,red,F.paint)
  for(let j=-2;j<=2;j++){
   b.box(j*.817,2.194,.452,.689,2.102,.171,oxblood,F.paint)
   b.box(j*.817,2.212,.363,.589,1.999,.068,navy,F.darkGlass)
   b.box(j*.817,2.211,.32,.643,.051,.059,red,F.paint)
   b.box(j*.817,.657,.419,.603,.758,.131,red,F.paint)
  }
  b.box(0,3.741,.393,r*2,.316,.159,oxblood,F.paint)
 }else{
  b.box(0,4.721,1.811,w-.802,.123,.259,iron,F.paint)
  b.box(0,4.619,1.811,w-.969,.068,.231,light,F.led)
  b.box(0,1.817,11.732,w,3.675,.218,navy,F.shutter)
  for(let j=0;j<3;j++){
   b.box(0,5.139,3.622+j*2.915,w-.332,.274,.464,iron,F.paint)
   b.box(0,4.995,3.622+j*2.915,w-.518,.03,.211,light,F.led)
  }
  if(id!==1){
   const model=id===0?pumper:id===2?rescue:antique
   q.place(0,.062,id===0?5.708:4.691,pi,()=>model(b,b))
  }
  q.light(0,3.933,2.678,8.461,id===1?signal:light,1.551)
  q.light(0,3.933,8.669,8.122,light,1.775)
  for(const k of [-1,1]){
   b.box(k*(r-.108),1.722,.723,.177,3.391,.342,red,F.paint)
   b.box(k*(r-.128),.046,5.915,.113,.037,12.68,id===1?signal:light,F.strip)
   for(let j=0;j<5;j++){
    const z=1.657+j*2.131,x=k*(r-.147)
    b.cyl(x,.617,z,.141,1.127,red,F.paint)
    b.cyl(x,.631,z,.149,.265,steel,F.silver)
    b.box(x,1.242,z,.094,.172,.224,iron,F.paint)
   }
  }
 }
}

function dispatchConsole(q:Studio){
 const {b,w,sign}=q
 for(let j=-2;j<=2;j++){
  const x=-12.305+j*4.917
  b.box(x,2.178,11.443,4.613,4.427,.421,navy,F.shutter)
  b.box(x,2.279,11.215,4.094,2.373,.167,iron,F.silver)
  b.box(x,2.292,11.099,3.847,2.104,.132,0x09233d,F.paint)
  w.name(sign,j===1?'SWIFT   /   42':'0'+(3-j),x,2.954,11.022,j===1?2.742:1.491,.421,0,signal)
  for(let n=0;n<7;n++){
   const z=1.598+n*.147
   const d=.92+.741*sin(j*31+n*235)
   b.box(x+.596+d*.205,z,11.009,d*.626,.069,.041,j===1?signal:light,F.strip)
   b.box(x-1.211,z,11.009,.648,.081,.041,n===0?0xff5244:0x2189ba,F.strip)
  }
  b.box(x,.683,10.931,3.756,.87,.473,0x405266,F.paint)
  b.box(x,1.136,10.914,3.947,.083,.661,steel,F.silver)
  for(const k of [-1,1])b.box(x+k*1.872,1.712,10.962,.049,3.547,.046,j===1?signal:light,F.strip)
 }
 // Hose reels, overhead trunks and yellow bay dividers.
 for(let j=-2;j<=2;j++){
  const x=-12.306+j*4.92
  b.box(x,.092,10.042,4.319,.036,.187,0xf8ad32,F.paint)
  for(const k of [-1,1]){
   b.box(x+2.284*k,4.297,5.552,.134,.123,10.492,red,F.silver)
   b.box(x+2.261*k,3.927,5.552,.082,.113,10.492,light,F.strip)
  }
 }
}
function gallery(q:Studio){
 const {b,w,sign}=q
 b.box(-12.31,-.18,4.756,24.733,.449,15.091,0x969491,F.slab)
 b.box(-12.333,3.427,12.094,24.664,7.596,.646,stone,F.stone)
 b.box(-12.441,7.491,6.1,24.822,4.316,12.146,rust,F.brick)
 hip(b,-12.297,6.012,9.792,25.348,12.576,2.176)
 for(const x of [-24.491,-.091]){
  b.box(x,2.433,6.347,.531,5.864,12.353,rust,F.brick)
  b.box(x,6.698,.092,.818,6.741,1.013,rust,F.brick)
 }
 for(let j=0;j<5;j++){
  const x=-2.46-4.92*j
  q.place(x,0,0,0,()=>tenderBay(q,j===4?-1:j,4.92))
  b.box(x,5.447,-.169,1.037,.448,.214,oxblood,F.paint)
  w.name(sign,'0'+(j+1),x,5.449,-.283,.665,.342,0,light)
  for(const k of [-1,1])shutters(b,x+1.107*k,7.511,-.068,1.362,2.284,j%2===1)
  if(j<4){
   b.box(x-2.46,7.641,-.035,.473,4.086,.477,stone,F.stone)
   b.box(x-2.46,9.463,-.109,.762,.415,.551,stone,F.stone)
  }
  for(let k=0;k<2;k++){
   b.box(x+(k-.5)*2.46,10.482,-.037,.339,1.371,.358,stone,F.stone)
   for(let r=0;r<6;r++)b.box(x+(k-1)*2.46+.318+r*.361,10.356,-.161,.083,.85,.149,stone,F.stone)
  }
 }
 for(const y of [5.748,8.398,9.247,9.817,10.941])b.box(-12.337,y,-.083,24.878,.229,.374,stone,F.stone)
 for(const y of [.553,2.364,4.363,7.987,9.353])b.box(-26.148,y,5.512,4.285,.262,9.891,stone,F.stone)
 b.box(-26.155,4.584,6.024,4.029,9.58,10.656,rust,F.brick)
 for(const y of [2.897,7.325])shutters(b,-26.138,y,.635,1.672,2.68)
 // A projected threshold and the physical call console in bay 02.
 const x=-7.38
 for(let k=0;k<=3;k++){
  for(const d of [-1,1])b.beam([x+.62*d,.073,-1.247-k*.533],[x,.073,-1.62-k*.533],.089,signal,F.strip,.046)
 }
 b.box(x,4.326,-.139,3.539,.689,.268,iron,F.paint)
 w.name(sign,'SWIFT   /   42',x,4.344,-.278,2.671,.422,0,signal)
 b.box(x+1.485,.559,-.48,.486,1.073,.438,navy,F.silver)
 b.box(x+1.485,1.324,-.482,.746,.627,.214,iron,F.paint)
 b.box(x+1.485,1.331,-.595,.687,.553,.046,0x07446c,F.paint)
 for(let n=0;n<4;n++){
  b.box(x+1.419,1.118+n*.115,-.624,.391+n*.027,.041,.013,n===3?0xff744d:signal,F.strip)
 }
 for(const k of [-1,1])q.guest(-6.167+6.89*k,.054,-1.843,k===1?-.151:1.219,433722+k*822)
}
function porch(q:Studio){
 const {b,w,sign}=q
 b.box(13.628,5.929,2.048,27.463,12.372,10.779,rust,F.brick)
 b.box(13.62,4.426,9.097,11.368,9.46,5.418,rust,F.brick)
 b.box(13.613,6.106,-.826,10.259,12.767,9.664,rust,F.brick)
 hip(b,13.661,2.973,12.232,27.949,12.688,2.542)
 for(let j=0;j<3;j++){
  const mid=[4.218,13.645,23.129][j],z=j===1?-5.748:-3.494,wide=j===1?10.432:8.722
  q.place(mid,0,z,0,()=>{
   for(const y of [.414,1.68,2.966,4.27,5.547,6.317,7.818,9.309,10.77,11.422,12.15]){
    const d=y>11?.742:.312
    b.box(0,y,.042,wide+.13,y>11?.423:.359,d,stone,F.stone)
   }
   for(const k of [-1,1]){
    const x=k*(wide*.5-.28)
    b.box(x,5.923,-.103,.771,12.311,.475,rust,F.brick)
    for(let r=0;r<11;r++){
     b.box(x,.556+1.076*r,-.212,r%2?.735:.938,.38,.573,stone,F.stone)
    }
    b.box(x,12.411,-.145,1.118,.51,1.022,stone,F.stone)
    finial(b,x,12.653,-.145)
    if(j===1){
     shutters(b,x*.761,2.819,-.255,1.471,3.35)
     shutters(b,x*.731,8.987,-.233,1.498,3.239,true)
    }else{
     q.place(k*1.867,0,-.672,0,()=>tenderBay(q,-1,3.83))
     shutters(b,k*2.39,8.565,-.245,1.373,3.183)
    }
   }
   shutters(b,0,8.563,-.269,j===1?2.547:1.517,3.066,true)
   if(j===1){
    b.box(0,2.333,-.191,4.183,4.828,.328,iron,F.paint)
    b.box(0,2.167,-.371,3.759,4.298,.196,red,F.paint)
    for(const k of [-1,1]){
     b.box(.899*k,2.48,-.46,1.554,2.688,.091,0x355466,F.darkGlass)
     for(const y of [1.918,2.71,3.341])b.box(.899*k,y,-.541,1.584,.091,.09,red,F.paint)
    }
    arch(b,0,-.563,2.14,3.763,1.123)
    b.box(0,5.893,-.362,9.123,1.206,.399,stone,F.paint)
    b.box(0,5.902,-.583,8.954,.997,.066,oxblood,F.paint)
    w.name(sign,'CENTRAL FIRE STATION',0,5.935,-.624,8.594,.594,0,light)
    w.name(sign,'1909',0,10.951,-.294,1.431,.485,0,brass)
   }else{
    b.box(0,5.862,-.285,7.316,.741,.239,oxblood,F.paint)
    w.name(sign,j===0?'CIVIL DEFENCE HERITAGE GALLERY':'中央消防局',0,5.882,-.424,j===0?7.062:3.554,.495,0,light)
   }
   q.light(0,3.169,-2.113,7.419,0xffb168,1.328)
   q.light(0,8.783,-2.113,8.823,0xffdaa2,1.713)
  })
 }
 q.place(13.651,0,-1.961,0,()=>lookout(q))
}
function serviceRow(q:Studio){
 const {b}=q
 q.place(31.714,0,38.176,pi/2,()=>{
  b.box(0,2.351,5.73,54.322,5.569,11.714,carbon,F.paint)
  b.box(0,7.322,5.73,54.322,4.656,11.714,rust,F.brick)
  hip(b,0,5.75,9.671,55.413,12.186,2.277)
  for(let i=-5;i<=5;i++){
   const x=i*4.847
   b.box(x,2.463,-.124,4.676,4.613,.188,red,F.shutter)
   b.box(x,2.519,-.243,4.584,1.164,.099,navy,F.darkGlass)
   for(let k=-2;k<=2;k++)b.box(x+k*.913,2.519,-.291,.094,1.176,.112,red,F.paint)
   b.box(x,4.643,-.314,4.027,.087,.083,i%3?light:signal,F.strip)
   b.box(x+2.417,2.428,-.179,.251,5.341,.447,stone,F.stone)
   for(const k of [-1,1])shutters(b,x+1.168*k,7.347,-.19,1.379,2.717,i%4===0)
   if(i%3===1)q.light(x,4.163,-1.268,9.11,light,1.528)
  }
  for(const y of [4.993,5.531,8.816,9.436])b.box(0,y,-.132,54.416,.263,.419,stone,F.stone)
 })
 b.box(10.131,3.932,58.862,21.79,8.187,11.716,rust,F.brick)
 hip(b,10.318,58.862,8.194,21.419,12.144,2.384)
 for(const s of [-1,1])q.place(10.129,0,58.862+s*5.832,s>0?pi:0,()=>{
  for(let j=-3;j<=3;j++)for(const y of [2.347,6.349])shutters(b,j*2.796,y,-.053,1.426,2.21)
 })
 b.box(8.957,-.224,33.112,22.364,.536,37.678,0x747b7b,F.slab)
 b.box(17.513,3.683,14.134,7.693,7.797,6.165,stone,F.stone)
 for(let k=0;k<5;k++)b.box(20.398,2.733,21.827+6.653*k,1.119,5.236,5.582,navy,F.shutter)
}
function build(q:Studio){
 const p=hillBase
 q.place(p.x,p.y,p.z,p.yaw,()=>{
  gallery(q)
  dispatchConsole(q)
  porch(q)
  serviceRow(q)
 })
}
export function centralFire(m:Monuments){
 m.omit(interiors.hill)
 m.site(hillBase.x,hillBase.z,934,build)
}
