import {passenger as rider} from './riders'
import {busCab} from './trafficCabin'
import type {Faces} from './facialMesh'
import {Batch,between,V,tone} from '../geometry'
import {cos,sin,lerp,clamp,smooth,TAU} from '../math'
import {Lettering} from './wordmarks'
import {archLiner,pipe,pi,sculpt,bezier} from './loft'
import {black,satin,carbon,chalk,alloy,red,sky,daylight,amber,offset,band} from './coach'
import {G,label,plate,Envelope} from './bodies'

const trim=0x121a24,graphite=0x222b33,rubber=0x0c1016,wax=0xd3d8df
const orange=0xfe8436,green=0x9dffbe,teal=0x00665d,glass=0x193543
export const sideDoors=[[-5.45,-4.302],[-1.594,-.32],[4.237,5.404]]
const rim=5.54,w=1.263

// Low-floor electric double decker with a wraparound glasshouse. The
// front/rear sections share a continuous return radius with the side.
export function vista(b:Batch,words:Lettering,d:Envelope,lod:number,pilot=false,faces?:Faces){
 const detailed=lod===0
 const {front,back,half:L,height:H}=d
 const pane=detailed?G.glaze:G.glass
 const loops=detailed?26:12
 const face=(k:number,u:number,y:number,out=0):V=>{
  const q=Math.abs(u),a=smooth(.67,1.,q)
  const round=Math.max(0,(q-.72)/.28)*pi*.5
  const x=q<=.72?q*w:.72*w+.28*w*sin(round)
  const f=k<0?.184:.081
  const rake=f*smooth(.98,H+.26,y)+.041*smooth(3.87,H,y)
  const z=L-rake+(cos(round)-1)*.413+.022*cos(q*1.852)
  return [Math.sign(u)*(x+out*sin(round)),y,k*(lerp(z,rim,a**4)+out*cos(round))]
 }
 const edge=(k:number,y:number,z:number,o=0):V=>[k*(w+o),y,z]
 b.box(0,.553,0,1.797,.673,10.973,trim,G.dark)
 b.box(0,.888,0,1.701,.12,11.582,trim,G.dark)
 if(detailed)interior(b,pilot,d,faces)
 for(const k of [-1,1]){
  const loop=(u:number,y:number,h=0)=>face(k,2*u-1,y,h)
  const surf=(a:number,z:number,c:number,mat:number,out=0,m=1)=>{
   sculpt(b,(t,v)=>loop(t,lerp(a,z,v),out),loops,m,c,mat,k<0)
  }
  const line=(y:number,c:number,f:number,r:number,o=0)=>{
   pipe(b,t=>loop(t,y,o),loops,r,c,f,detailed?6:4)
  }
  surf(.227,1.177,chalk,G.paint,.0,4)
  surf(.166,.299,graphite,G.dark)
  surf(1.16,2.349,glass,k<0?pane:G.grille,0,3)
  surf(2.349,2.806,rubber,G.dark,0,2)
  surf(2.806,3.983,glass,pane,0,3)
  surf(3.98,4.168,graphite,G.dark,0,2)
  surf(4.164,4.238,chalk,G.paint)
  for(const y of [1.16,2.347,2.812,3.987]){
   line(y,trim,G.dark,.034,.004)
  }
  line(4.138,green,G.lamp,.017,.008)
  line(.26,rubber,G.rubber,.045,.01)
  for(const s of [-1,1]){
   for(const u of [.774,.948]){
    pipe(b,t=>face(k,u*s,1.066+3.024*t,.023),11,u===.774?.043:.026,graphite,G.dark,5)
   }
   const p=(a:number,y:number,o=0)=>face(k,s*a,y,o)
   const stroke=(a:number,z:number,h:number,to:number,c:number,f:number,t:number,o=.037)=>{
    pipe(b,u=>p(lerp(a,z,u),lerp(h,to,u),o),9,t,c,f,5)
   }
   const jet=(u:number,v:number)=>p(lerp(.436,.922,u),.514+.49*v+.061*(u-.5)**2,.032)
   sculpt(b,jet,11,2,rubber,G.dark)
   stroke(.44,.834,.914,.956,k<0?daylight:red,k<0?G.head:G.tail,.024,.067)
   stroke(.829,.92,.955,.711,k<0?daylight:red,k<0?G.head:G.brake,.024,.067)
   stroke(.421,.835,.46,.46,wax,G.silver,.019,.014)
   stroke(.013,.412,.915,.915,sky,G.lamp,.012)
   if(detailed)for(let j=0;j<4;j++){
    const u=.512+.067*j
    const x=p(u,.712,.068)
    b.oval(...x,.029,.055,.024,k<0?daylight:red,k<0?G.head:G.brake,7,4)
   }
   stroke(.783,.9,.605,.592,amber,G.turn,.023,.063)
   if(k<0){
    const joint=p(.887,2.662,.052)
    const arm=offset(joint,s*.312,-.141,-.414)
    b.beam(joint,arm,.076,graphite,G.dark)
    b.beam(arm,offset(arm,0,-.29,.012),.071,graphite,G.dark)
    const end=offset(arm,0,-.339,.028)
    b.oval(...end,.083,.192,.107,graphite,G.dark,10,5)
    b.oval(...offset(end,0,0,.068),.072,.162,.068,glass,G.glass,10,5)
   }
  }
  const y=2.567,z=loop(.5,y)[2]+k*.019
  b.box(0,y,z,1.997,.398,.047,rubber,G.dark)
  label(b,words,'36',-.685,y,z+k*.029,.403,.297,k<0?0:pi,0xffb634)
  label(b,words,pilot?'SUNTEC  CITY':k<0?'CHANGI  AIRPORT':'JEWEL',.221,y,z+k*.029,k<0?1.114:.86,.176,k<0?0:pi,k<0?0xffc954:0x9afdc0)
  plate(b,words,0,.552,loop(.5,.552)[2]+k*.022,k,3)
  if(k<0){
   if(detailed)for(const s of [-1,1]){
    const a=face(k,s*.607,1.198,.035),e=face(k,s*.185,1.296,.033)
    b.beam(a,e,.0194,rubber,G.rubber)
    pipe(b,t=>face(k,(.621*t-.014)*s,1.326-.078*t,.045),12,.0117,rubber,G.rubber,5)
   }
  }else{
   for(let j=0;j<9;j++)line(1.266+j*.116,graphite,G.dark,.029,.003)
   line(3.96,red,G.brake,.022,.041)
  }
 }
 // Roof cassette, shallow climate-control pods and a full-length
 // illuminated light well on the upper deck.
 b.box(0,4.163,0,2.494,.152,11.603,wax,G.matte)
 for(const k of [-1,1]){
  b.box(0,4.236,k*2.46,1.86,.176,3.732,graphite,G.dark)
  b.box(0,4.312,k*2.46,1.809,.061,3.651,wax,G.matte)
  if(detailed)for(let i=0;i<2;i++){
   b.cyl(.426*(i*2-1),4.341,k*2.93,.342,.041,trim,G.grille,16)
  }
 }
 for(const k of [-1,1]){
  const edgeBox=(a:number,z:number,y:number,h:number,out:number,wide:number,c:number,mat:number)=>{
   b.box(...edge(k,y,(a+z)*.5,out),wide,h,z-a,c,mat)
  }
  const strip=(y:number,h:number,c:number,mat:number,out=-.018)=>edgeBox(-rim,rim,y,h,out,.044,c,mat)
  strip(4.167,.123,chalk,G.paint)
  strip(4.049,.145,trim,G.dark)
  strip(4.139,.033,green,G.lamp,.017)
  strip(2.536,.536,chalk,G.paint)
  strip(2.724,.076,teal,G.matte,-.006)
  strip(2.672,.026,green,G.lamp,.004)
  const glassWall=(z0:number,z1:number,low:number,high:number)=>{
   const n=Math.max(1,Math.round((z1-z0)/1.207))
   const panel=(u:number,v:number)=>edge(k,lerp(low,high,v),lerp(z0,z1,u))
   sculpt(b,panel,n,1,glass,pane,k>0)
   for(let i=0;i<=n;i++){
    const z=lerp(z0,z1,i/n)
    b.box(...edge(k,(low+high)*.5,z),.094,high-low,.051,trim,G.dark)
   }
   for(const y of [low,high])edgeBox(z0,z1,y,.062,.011,.069,rubber,G.dark)
  }
  glassWall(-rim,rim,2.772,3.997)
  const door=k<0?sideDoors:[]
  const panes=k<0?[[-4.302,-1.594],[-.32,4.237]]:[[-rim,rim]]
  for(const [a,z] of panes)glassWall(a,z,1.168,2.299)
  const breaks=[-rim,rim,front-.603,front+.603,back-.607,back+.607,...door.flat()].sort((u,v)=>u-v)
  for(let j=1;j<breaks.length;j++){
   const a=breaks[j-1],z=breaks[j],m=(a+z)*.5
   if(door.some(([s,v])=>m>s&&m<v))continue
   if(Math.abs(m-front)<.5||Math.abs(m-back)<.5){
    const wheel=(t:number,o=0)=>edge(k,.514+.587*sin(pi*t),m-.604*cos(pi*t),o)
    const n=detailed?22:11
    band(b,t=>wheel(t),t=>edge(k,1.181,wheel(t)[2]),chalk,G.paint,n,1)
    band(b,t=>wheel(t),t=>wheel(t,-.347),rubber,G.rubber,n,1)
    pipe(b,t=>wheel(t,.007),n,.041,trim,G.dark,6)
    archLiner(b,.731*k,.892*k,.511,m,.586,rubber,G.rubber,12)
    if(detailed)pipe(b,t=>wheel(t,.038),n,.009,alloy,G.silver,4)
    continue
   }
   edgeBox(a,z,.694,.97,-.073,.144,chalk,G.paint)
   edgeBox(a,z,.238,.129,-.073,.152,graphite,G.dark)
   edgeBox(a,z,.341,.028,.001,.018,teal,G.matte)
   if(detailed){
    edgeBox(m-.061,m+.061,1.031,.046,.008,.021,amber,G.lamp)
    edgeBox(a,a+.01,.629,.723,.001,.013,graphite,G.dark)
   }
  }
  for(const [a,z] of door){
   const centre=(a+z)*.5
   edgeBox(a,z,2.357,.38,.004,.067,graphite,G.dark)
   edgeBox(a,z,.173,.092,-.161,.318,trim,G.dark)
   for(const t of pilot?[a,z]:[a,centre,z]){
    b.box(...edge(k,1.273,t,.008),.094,2.103,.069,trim,G.dark)
   }
   if(!pilot)for(const t of [(a+centre)*.5,(z+centre)*.5]){
    const sz=(z-a)*.244
    const panel=(u:number,v:number)=>edge(k,.246+1.926*v,t+sz*(u*2-1),.008)
    sculpt(b,panel,1,1,glass,pane,true)
    for(const y of [.248,2.171])edgeBox(t-sz,t+sz,y,.096,.003,.067,trim,G.dark)
    edgeBox(t-sz,t+sz,.965,.027,.016,.062,0xfcb234,G.matte)
    if(detailed)b.beam([k*1.149,.51,t],[k*1.149,1.764,t],.024,orange,G.matte)
   }
   edgeBox(a+.106,z-.106,2.363,.039,.039,.028,green,G.lamp)
  }
  label(b,words,'S I N G A P O R E',k*1.278,2.487,2.674,2.532,.144,k*pi*.5,trim)
  label(b,words,'EQUATOR   RUN',k*1.279,.741,1.27,2.123,.301,k*pi*.5,trim)
  label(b,words,'36',k*1.28,.787,-2.71,.657,.409,k*pi*.5,trim)
 }
}
function interior(b:Batch,pilot:boolean,d:Envelope,faces?:Faces){
 b.box(0,2.477,0,2.438,.271,11.591,0x3a414a,G.matte)
 b.box(0,.267,0,2.437,.074,11.563,0x363943,G.matte)
 b.box(0,2.591,0,2.461,.062,11.532,0x687383,G.matte)
 b.box(.461,1.032,-5.584,1.459,.286,.414,trim,G.dark)
 b.box(0,1.263,5.446,2.344,2.126,.416,teal,G.matte)
 b.box(0,1.225,5.444,2.486,2.192,.411,0x244b53,G.dark)
 const passenger=(x:number,h:number,z:number,id:number)=>rider(b,x,h+.291,z,id,faces)
 let j=0
 for(const top of [false,true]){
  const y=top?2.654:.525
  const roof=top?4.044:2.273
  for(const k of [-1,1]){
   b.box(.628*k,roof,0,.067,.028,11.337,0xd5faff,G.interior)
   b.tube([.403*k,roof-.095,-5.52],[.403*k,roof-.095,5.417],.019,orange,G.cushion,5)
   for(let i=-6;i<=6;i++){
    const z=i*.817+.142
    if(!top&&(z>4.16||z< -4.124||k===-1&&z> -1.858&&z<-.026)||k>0&&z> -3.24&&z< -1.34)continue
    b.box(k*.764,y+.446,z+.209,.849,.608,.122,0x19699b,G.cushion)
    b.box(k*.764,y+.733,z+.214,.835,.079,.14,0x82e1dc,G.cushion)
    b.box(k*.764,y+.142,z,.839,.143,.448,0x1b83a3,G.cushion)
    if(j%5<3)passenger(.951*k,y,z,j)
    else if(j%7<2)passenger(.566*k,y,z,j)
    if(i%3===0)b.box(.338*k,(y+roof)*.5,z,.033,roof-y,.032,orange,G.cushion)
    j++
   }
  }
 }
 for(let i=0;i<11;i++){
  b.box(.76,.492+i*.209,-3.45+i*.196,.862,.178,.212,graphite,G.dark)
  b.box(1.196,.561+i*.209,-3.45+i*.196,.012,.031,.209,i<8?green:red,G.interior)
 }
 b.beam([1.176,1.201,-3.471],[1.176,3.451,-1.397],.031,orange,G.cushion)
 if(!pilot)busCab(b,d,faces)
}
