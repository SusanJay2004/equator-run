import {S,V} from './geometry'
import {at,cos,lerp,RNG,sin,TAU} from './math'
import {Centre,lodgePlan,lodges} from './townPlan'
import {placeWork,type Works} from './estates'
import {arch,floral,floorMosaic,flowerPot,hangingLamp} from './porcelainRow'
import {letters} from './rivoliHall'
import type {StreetBuilder} from './roads'

const lake=0x18595a,stone=0xf4eacc,deep=0x0f3943,jade=0x1b766e,gilt=0xe5ac5e,peach=0xd86f46
const wing=0xfff8de,night=0x183547,twist=TAU/8,sea=0x24aaa4
const circle=(a:number,r:number,h:number):V=>[sin(a)*r,h,cos(a)*r]

function deck(t:Works,r:number,m:boolean){
 const {base:b,style:s,mid:q}=t
 const n=48
 for(let i=0;i<n;i++){
  const a=i*TAU/n,h=(i+1)*TAU/n
  const arc=(lo:number,hi:number,y:number,c:number,surface:number)=>{
   s.quad(circle(a,lo,y),circle(a,hi,y),circle(h,hi,y),circle(h,lo,y),c,surface,[0,0,hi-lo,.585],[0,1,0])
  }
  arc(r,r+.924,.197,m?wing:stone,S.stucco)
  arc(r-.113,r,.197,m?sea:jade,S.mark)
  arc(3.743,r-.113,.197,m?0xe4d7b9:0xd3c1a5,S.terrazzo)
  arc(3.579,3.743,.197,m?sea:jade,S.mark)
  arc(3.539,3.579,.197,stone,S.mark)
  arc(3.444,3.539,.197,gilt,S.mark)
  arc(2.882,3.444,.197,m?night:lake,S.enamel)
  arc(.043,2.882,.197,m?0xf1e9d4:0xe9d4ad,S.terrazzo)
  const p=circle(a,3.16,.202)
  q.tile(p[0],p[1],p[2],.169,.169,i%2?gilt:wing,S.mark,-a+twist)
  s.quad(circle(a,r+.924,.126),circle(h,r+.924,.126),circle(h,r+.924,.197),circle(a,r+.924,.197),0x97785a,S.concrete)
 }
 floorMosaic(q,0,.201,0,3.806,3.806,m?4:11,.2719)
 q.tile(0,.206,0,3.278,3.278,gilt,S.mark)
 q.tile(0,.208,0,3.227,3.227,m?0x125364:0x193f3c,S.granite)
 q.tile(0,.211,0,2.951,2.951,m?0x22808c:0x2a5b50,S.teak)
 q.tile(0,.215,0,2.934,2.934,m?0x1c6268:0x244c49,S.granite)
 b.tile(0,.181,0,2*r+2.08,2*r+2.08,m?0xaba592:0xbc9474,S.cobbles)
 for(const s of [-1,1]){
  b.tile(0,.186,s*(r+1.633),2.382,3.408,0xd9c6a5,S.terrazzo)
  b.tile(s*(r+1.633),.186,0,3.408,2.382,0xd9c6a5,S.terrazzo)
 }
}
function seat(t:Works,modern:boolean){
 const {style:s,mid:m}=t
 for(const i of [-1,1]){
  s.box(i*.748,.444,0,.232,.542,.568,stone,S.granite)
  m.box(i*.825,.792,.238,.061,.823,.078,modern?deep:lake,S.enamel)
  m.box(i*.891,.712,.022,.054,.338,.062,modern?deep:lake,S.enamel)
  m.box(i*.891,.888,0,.08,.068,.526,gilt,S.teak)
 }
 for(let i=-2;i<=2;i++){
  m.box(0,.638,.101*i,2.119,.072,.089,modern?0xba7042:0x9b552e,S.teak)
 }
 for(let i=-1;i<=1;i++)m.box(0,.983+.139*i,.247,2.119,.124,.063,modern?0xba7042:0x9b552e,S.teak)
}
function table(t:Works,modern:boolean){
 const {style:b,mid:s,near:q}=t
 const base=modern?deep:jade
 // Mosaic-inlaid stone table. The removable wooden board is a dynamic prop.
 b.box(0,.555,0,1.007,.733,.535,base,S.stucco)
 s.box(0,.263,0,1.212,.132,.699,gilt,S.granite)
 b.box(0,.881,0,2.242,.166,1.152,stone,S.stucco)
 s.box(0,.812,0,2.143,.043,1.163,base,S.enamel)
 floorMosaic(q,0,.966,0,2.21,1.12,modern?2:10,.212)
 s.tile(0,.968,0,2.154,.913,base,S.cloth)
 for(const j of [-1,1]){
  const z=j*1.034
  b.cyl(0,.415,z,.222,.483,base,S.enamel,14,.145)
  b.cyl(0,.649,z,.306,.087,stone,S.stucco,16)
  s.cyl(0,.697,z,.293,.025,j<0?peach:jade,S.enamel,16)
  s.cyl(0,.263,z,.254,.121,stone,S.concrete,16)
  q.place(0,0,0,j===1?Math.PI:0,()=>letters(q,'CONGKAK',0,.576,-.274,.137,stone,false,false,1.023))
 }
}
// An eight-sided bandstand with open arches, raised ironwork and glazed tiles.
function bandstand(t:Works,c:Centre){
 const {base:b,style:s,mid:m,near:n}=t
 const {columns,r}=lodgePlan(c)
 const rng=new RNG(92467)
 const e=r*cos(twist/2),width=r*sin(twist/2)
 for(const {x,z,ang} of columns){
  s.cyl(x,.751,z,.355,1.18,lake,S.stucco,8,.358)
  b.cyl(x,2.742,z,.241,3.764,stone,S.flute,14,.202)
  for(const [y,d,h] of [[.311,.424,.243],[1.196,.389,.157],[1.399,.301,.213],[4.101,.317,.141],[4.268,.329,.171],[4.427,.396,.147]]){
   m.cyl(x,y,z,d,h,y===1.399||y===4.101?gilt:jade,S.stucco,9)
  }
  const a=ang-twist/2,u=sin(a)*e,v=cos(a)*e
  placeWork(t,{x:u,z:v,yaw:-a},()=>{
   s.box(0,4.612,0,width*2.104,.391,.36,lake,S.stucco)
   m.box(0,4.412,.197,width*2.074,.077,.057,gilt,S.gilt)
   m.box(0,4.848,.196,width*2.086,.079,.056,gilt,S.gilt)
   floral(m,0,4.62,.188,2*width,.31,8,18,1)
   arch(m,0,3.433,.107,width-.218,.992,.163,jade)
   arch(m,0,3.433,-.113,width-.267,.951,.078,gilt)
   for(let k=-7;k<=7;k++){
    const dx=k*.349
    const f=4.478-.818*(dx/width)**2
    m.box(dx,(4.537+f)*.5,0,.045,4.58-f,.131,k%2?gilt:lake,S.enamel)
   }
   if(Math.abs(sin(a)*cos(a))<.1){
    for(const f of [-1,1])hangingLamp(n,f*1.785,3.485,.254,.238,0xffbf64)
   }else{
    flowerPot(n,1.781,.203,-.391,1.281,rng)
    flowerPot(n,-1.781,.203,-.391,1.289,rng,0xff9040)
   }
  })
  for(let ring=0;ring<2;ring++){
   const lo=ring?.471:2.023,hi=ring?2.647:9.633,bottom=ring?7.43:4.894
   const point=(u:number,v:number):V=>{
    const radius=lerp(hi,lo,v)
    const alpha=a+u*twist*.5
    const h=bottom+(ring?.993:2.618)*(v*.387+v*v*.613)+.303*u**4*(1-v)
    return circle(alpha,radius*cos(twist*.5)/cos(u*twist*.5),h)
   }
   for(let k=0;k<12;k++){
    const l=k/6-1,w=(k+1)/6-1
    for(let j=0;j<6;j++){
     const f=j/6,g=(j+1)/6
     b.quad(point(l,f),point(w,f),point(w,g),point(l,g),ring?0x226460:0x237d6c,S.tileRoof,[k*.439,f*hi,(k+1)*.439,g*hi])
    }
    s.beam(point(l,0),point(w,0),.155,gilt,S.gilt)
   }
   for(let k=0;k<6;k++){
    s.beam(point(1,k/6),point(1,(k+1)/6),.167,lake,S.enamel)
    const p=point(1,k/6),q=point(1,(k+1)/6)
    p[1]-=.147;q[1]-=.147;m.beam(p,q,.155,stone,S.stucco)
   }
   const q=point(1,0)
   s.cyl(q[0],q[1]+.117,q[2],.107,.398,peach,S.enamel,8,.033)
  }
  s.beam([x,4.482,z],[0,5.042,0],.177,lake,S.enamel)
 }
 b.cyl(0,4.979,0,8.105,.226,stone,S.stucco,8)
 b.cyl(0,7.176,0,2.246,.856,deep,S.stucco,8)
 s.cyl(0,7.14,0,2.277,.382,0xffce8a,S.ricepaper,8)
 b.cyl(0,8.681,0,.426,.693,gilt,S.gilt,8,.065)
 m.cyl(0,4.592,0,1.172,.188,lake,S.enamel,16)
 m.cyl(0,4.412,0,.92,.177,0xffce85,S.ricepaper,16)
}
// Woven radial canopy on pairs of sloping steel stays. Alternating high
// and low corners give the edge a sail silhouette from the coastal path.
function breeze(t:Works,c:Centre){
 const {base:b,style:s,mid:m,near:n}=t
 const {columns,r}=lodgePlan(c)
 const edgeHeight=(u:number)=>6.162+1.582*cos(4*u)
 const sail=(u:number,f:number):V=>{
  const rho=lerp(13.42,2.214,f)+.39*cos(4*u)*(1-f)
  const h=lerp(edgeHeight(u),9.668,f)+.644*(1-cos(f*TAU))*(-.92+.068*sin(8*u))
  return circle(u,rho,h)
 }
 for(const [i,{x,z,ang}] of columns.entries()){
  const flip=i%2===0
  const y=edgeHeight(ang)-.16
  b.cyl(x,.627,z,.365,.945,night,S.enamel,12,.326)
  s.cyl(x,1.149,z,.311,.144,peach,S.enamel,12,.193)
  b.tube([x,1.1,z],circle(ang,r-.532,y-.623),.195,deep,S.enamel,10,.164)
  const seat=circle(ang,r-.532,4.681)
  const a=ang-twist*.5
  for(const u of [ang-.153,ang+.153]){
   s.tube(seat,sail(u,.182),.124,wing,S.enamel,8,.093)
   s.tube(circle(ang,r-.293,3.234),sail(u,.429),.097,deep,S.enamel,7,.059)
  }
  const column=(u:number,f:number)=>{
   const q=sail(u,f);q[1]-=.109;return q
  }
  for(let k=0;k<14;k++){
   const left=a+(k-7)*twist/14,right=a+(k-6)*twist/14
   const ink=flip?0xd6eee4:wing
   for(let j=0;j<10;j++){
    const f=j/10,g=(j+1)/10
    b.quad(sail(left,f),sail(right,f),sail(right,g),sail(left,g),k===0||k===13?0xb6dbc8:ink,S.cloth)
    if(k===0||k===7){
     const a=column(left,f),p=column(left,g)
     s.tube(a,p,.096,deep,S.enamel,7)
     a[1]-=.103;p[1]-=.103;m.tube(a,p,.031,k===0?0x6bf3ff:0xffbb66,S.lamp,5)
    }
   }
   for(const f of [0,1]){
    s.tube(sail(left,f),sail(right,f),.128,night,S.enamel,8)
    m.tube(column(left,f),column(right,f),.041,flip?0xffb356:sea,S.lamp,5)
   }
   m.tube(column(left,.47),column(right,.47),.041,deep,S.enamel,5)
  }
  const br=circle(ang,r-1.54,5.487)
  n.tube(seat,br,.043,wing,S.enamel,8)
  n.cyl(br[0],br[1],br[2],.666,.128,peach,S.enamel,10,.26)
  n.cyl(br[0],br[1]-.056,br[2],.533,.096,0xfff7ce,S.lamp,16)
  m.tube(br,circle(a,r*.277,8.72),.031,deep,S.enamel,6)
 }
 b.cyl(0,9.762,0,2.328,.375,wing,S.stucco,32)
 b.cyl(0,10.179,0,2.181,.512,sea,S.enamel,32,.37)
 s.cyl(0,9.557,0,2.032,.139,0x7ce8ef,S.ricepaper,32)
 m.cyl(0,9.216,0,.214,.583,night,S.enamel,12)
}
export function openPavilion(t:Works,id:number,sc:StreetBuilder){
 const c=lodges.find(q=>q.id===id)!
 const {r,seats,modern}=lodgePlan(c)
 placeWork(t,{x:c.x,z:c.z,yaw:0},()=>{
  deck(t,r,modern)
  for(const p of seats)placeWork(t,p,()=>seat(t,modern))
  if(modern)breeze(t,c)
  else bandstand(t,c)
  table(t,modern)
 })
 sc.shade(c,r*1.67,r*1.67,.31)
 const d=modern?5.113:3.747
 for(const j of [-1,1])sc.glow(at(c.x+j*d,c.z),r*1.183,modern?0xbefff1:0xffbb73,.617)
 sc.glow(at(c.x,c.z),6.517,0xffce8f,.516)
}
