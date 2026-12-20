import {Batch,S,tone,V} from './geometry'
import {DETAIL,FINE,SMALL} from './render'
import {cos,sin,RNG,TAU} from './math'
import {addressUV,labelUV} from './eastIndex'
import {gate,verandah,threshold,point,terraces,Terrace} from './eastLots'
import type {StreetBuilder} from './roads'
import {insideTerrace} from './sittingRoom'

const PI=Math.PI,ivory=0xffefd1,porcelain=0xfff7e6,brass=0xc89147
const night=0x211e21,jasper=0x233e36
// Pigment, window joinery, relief, dado and roof.
const colours=[
 [0xff938f,0x774236,0xed5d53,0x9a5656,0xb65335],
 [0x7ecfc2,0x135444,0xe9ac54,0x1e7666,0xa5492f],
 [0xf4c768,0x45474b,0x85a783,0xb25a43,0xcc6b43],
 [0xa6d9ea,0x284b63,0x447b89,0x227c8a,0xbb5a37],
 [0xf4a8c7,0x3b3853,0xf7cb64,0xa65057,0x974e44],
 [0xafdc87,0x354423,0x559743,0x45876e,0xb25034],
 [0xffc291,0x20585a,0xcf503c,0x96604c,0xc4663c],
 [0xc1b4e1,0x3d335f,0x5e608a,0x70425c,0x985340],
 [0xf9e6c8,0x7a2e29,0xb14b36,0x745b4c,0xa94330],
 [0x56c1bd,0xe5e6cb,0x117974,0x18515f,0xb8532c],
 [0xf4937f,0xf9ecdb,0xa34031,0x9f4f50,0xc85d32],
 [0xffce57,0x9c452d,0xe27735,0x865348,0xa84432]
]
const sequences=[
 [4,1,3,0,0,2,9,8,4,4],
 [9,5,8,10,6,3,7,7,1,4],
 [6,3,10,8,5,4,9,2,8,9],
 [1,2,11,5,3,8,0,0,9,5]
]
export const palette=(a:Terrace)=>colours[sequences[a.row][a.col%10]]
const height=[8.232,8.602,8.449,8.083]
const eaves=3.882
export function floral(b:Batch,x:number,y:number,z:number,w:number,h:number,i:number,nx:number,ny:number,yaw=0){
 b.panel(x,y,z,w,h,yaw,(i&15)<<16,S.majolica,[0,0,nx,ny])
}
export function floorMosaic(b:Batch,x:number,y:number,z:number,w:number,d:number,i:number,pitch=.233){
 b.tile(x,y,z,w,d,(i&15)<<16,S.majolica,0,[0,0,Math.round(w/pitch),Math.round(d/pitch)])
}
export function arch(b:Batch,x:number,y:number,z:number,w:number,h:number,t:number,ink:number,steps=12){
 let p:V=[x+w,y,z],q:V=[x+w+t,y,z]
 for(let k=1;k<=steps;k++){
  const a=k*PI/steps,c=cos(a),s=sin(a)
  const u:V=[x+w*c,y+h*s,z],v:V=[x+(w+t)*c,y+(h+t)*s,z]
  b.quad(p,u,v,q,ink,S.stucco)
  p=u;q=v
 }
}
function bloom(b:Batch,x:number,y:number,z:number,r:number,petal:number,disk:number,lobes=6){
 for(let k=0;k<lobes;k++){
  const a=k*TAU/lobes,c=cos(a),s=sin(a),t=r*.268
  const l=x+c*r*.61,u=y+s*r*.61
  b.quad([x,y,z],[l+s*t,u-c*t,z-.024],[x+c*r,y+s*r,z],[l-s*t,u+c*t,z-.021],petal,S.stucco)
 }
 b.panel(x,y,z-.028,r*.33,r*.33,0,disk,S.stucco)
}
function streetWindow(b:Batch,f:Batch,x:number,y:number,w:number,h:number,shutter:number,trim:number,index:number,open:number){
 const wood=tone(shutter,.783),top=y+h,fan=w*.31,glass=index%2?0xffbc56:0x5db8af
 const l=w*.489
 b.panel(x,y+h*.5,-.06,w+.113,h+.022,0,night,0)
 b.panel(x,y+h*.5,-.071,w-.072,h-.068,0,0x90b3ae,S.window)
 b.panel(x,top+fan*.5,-.105,w,fan,0,glass,S.fanlight)
 arch(b,x,top,-.124,w*.5,fan,.095,trim)
 arch(f,x,top,-.129,w*.5+.097,fan+.097,.057,ivory)
 f.box(x,top+fan+.077,-.174,.145,.25,.127,porcelain,S.stucco)
 b.box(x,top+.013,-.137,w+.291,.112,.167,trim,S.stucco)
 b.box(x,y-.064,-.214,w+.39,.186,.392,ivory,S.stucco)
 f.box(x,y-.18,-.163,w+.172,.072,.287,trim)
 for(const i of [-1,1]){
  b.box(x+i*(w*.5+.053),y+h*.5,-.086,.106,h,.231,ivory,S.stucco)
  f.panel(x+i*(w*.5+.055),y+h*.5,-.205,.034,h,0,trim,S.stucco)
  const hinge=open*i,c=x+l*i
  const cx=c-i*l*.5*cos(hinge),cz=-.164-i*l*.5*sin(hinge)
  b.panel(cx,y+h*.5,cz,l,h,hinge,wood,0)
  const slat=(dx:number,dy:number,dz:number,sx:number,sy:number,col:number,s:number,rows=1)=>{
   b.panel(cx+cos(hinge)*dx-sin(hinge)*dz,y+dy,cz+sin(hinge)*dx+cos(hinge)*dz,sx,sy,hinge,col,s,[0,0,1,rows])
  }
  slat(0,h*.51,-.008,l-.106,h-.183,shutter,S.blinds,Math.round(17*h))
  slat(0,h*.42,-.02,l,.081,wood,0)
  slat(0,h*.421,-.025,l,.046,shutter,S.stucco)
  f.panel(c,y+.213,-.218,.138,.044,0,brass,S.gilt)
  f.panel(c,y+h-.178,-.218,.138,.044,0,brass,S.gilt)
 }
}
function shell(b:Batch,a:Terrace){
 const {d,w,face,open}=a,[wall,,,,roof]=palette(a)
 const h=height[a.row],forward=verandah-face
 const z0=forward-.733,z1=d+.793,m=(z0+z1)*.5,top=h+2.94
 if(open){
  b.box(0,eaves*.5,(d+7.71)*.5,w-.027,eaves,d-7.71,wall,S.stucco)
  for(const s of [-1,1]){
   b.box(s*(w*.5-.1),eaves*.5,3.855,.177,eaves,7.731,ivory,S.stucco)
   b.box(s*(w+1.891)*.25,eaves*.5,.058,(w-1.891)*.5,eaves,.196,wall,S.stucco)
  }
  b.box(0,3.66,.031,2.01,.53,.204,wall,S.stucco)
 }else b.box(0,1.935,d*.5,w-.023,3.87,d,wall,S.stucco,0,false)
 b.box(0,(eaves+h)*.5,(forward+d)*.5,w-.021,h-eaves,d-forward,wall,S.stucco)
 b.box(0,eaves-.021,forward,.99*w,.241,.379,ivory,S.stucco)
 b.box(0,h,z0+.354,w,.273,.791,0x53332a)
 for(const z of [z0,z1]){
  b.quad([w*.5,h+.11,z],[-w*.5,h+.11,z],[-w*.5,top,m],[w*.5,top,m],roof,S.tileRoof,[0,0,w,Math.abs(z-m)])
  b.box(0,h+.108,z,w,.179,.196,tone(roof,.79),S.wall)
 }
 for(const i of [-1,1]){
  const x=i*(w*.5-.041)
  b.tri([x,h,z0+.48],[x,top,m],[x,h,z1-.324],tone(wall,.79),S.stucco)
  b.beam([x,h+.166,z0],[x,top+.186,m],.156,ivory,S.stucco,.288)
  b.beam([x,h+.108,z1],[x,top+.182,m],.157,tone(wall,.9),S.stucco,.237)
 }
 b.box(0,top+.091,m,w,.224,.32,tone(roof,.79),S.tileRoof)
}
function upper(b:Batch,f:Batch,a:Terrace){
 const {w,n}=a,[wall,wood,trim,dado,roof]=palette(a),h=height[a.row]
 const base=4.694+.06*(a.row%2),wh=h-base-1.389
 for(const [y,depth,thick,ink] of [
  [4.073,.529,.133,tone(dado,.773)],[4.236,.367,.221,ivory],[4.336,.488,.051,porcelain],
  [h-.853,.246,.052,trim],[h-.584,.373,.091,ivory],[h-.423,.446,.091,trim],
  [h-.327,.524,.136,porcelain],[h-.142,.729,.15,0x633d32]
 ]){
  b.box(0,y,-depth*.5+.053,w-.038,thick,depth,ink,S.stucco)
 }
 const pos=[-2.096,0,2.096]
 for(const [k,x] of pos.entries()){
  const ajar=(n*5+k*7)%13
  streetWindow(b,f,x,base,1.45,wh,wood,trim,k+n,ajar===1?1.167:ajar===3?.63:ajar===8?.203:0)
  floral(b,x,4.466,-.089,1.979,.231,n%5+8,9,1)
  for(const i of [-1,1]){
   const l=x+i*.74
   bloom(f,l,h-1.075,-.088,.186,ivory,trim)
   f.panel(l,h-.971,-.114,.084,.236,0,trim,0)
  }
 }
 for(const x of [-3.407,-1.057,1.057,3.407]){
  const d=Math.abs(x)>2?.338:.264
  b.box(x,(4.217+h-.423)*.5,-.1,d,h-4.64,.318,ivory,S.stucco)
  b.panel(x,(4.754+h-.833)*.5,-.268,d*.713,h-5.587,0,wall,S.stucco)
  f.panel(x,(4.754+h-.833)*.5,-.278,.041,h-5.79,0,ivory,S.stucco)
  for(const y of [4.598,h-1.173,h-.741]){
   f.box(x,y,-.151,d+.107,.11,.391,porcelain,S.stucco)
  }
  bloom(f,x,h-1.422,-.294,.158,trim,ivory,5)
 }
 for(let i=-11;i<=11;i++){
  const x=i*.304
  f.box(x,h-.511,-.262,.105,.187,.198,ivory,S.stucco)
  if(!(i%2))f.box(x,h-.064,-.472,.157,.182,.654,0x79513a,S.stucco)
 }
 f.tube([-w*.5,h+.16,-.785],[w*.5,h+.16,-.785],.062,0x474644,0,7,.065,false)
 f.tube([3.448,h+.146,-.78],[3.448,3.881,-.375],.061,0x5d5d50,0,6)
 for(let i=-13;i<=13;i++){
  const x=i*.254
  f.tube([x,h+.142,-.742],[x,h+.189,-.542],.072,tone(roof,i%2?.87:1.13),0,5,.078,false)
 }
}
export function flowerPot(f:Batch,x:number,y:number,z:number,scale:number,r:RNG,fruit=0xff4b79){
 const pot=r.pick([0x3f7484,0x9f482f,0xaf4825,0x85432b,0x476553,0xe2e3ce])
 const s=scale,p=y+s*.49
 f.cyl(x,y+s*.213,z,s*.168,s*.421,pot,S.enamel,8,s*.262)
 f.cyl(x,y+s*.436,z,s*.293,s*.098,tone(pot,1.173),S.enamel,8)
 f.cyl(x,y+s*.489,z,s*.236,.012,0x382b21,0,8)
 for(let k=0;k<14;k++){
  const a=k*2.361+cos(x),d=r.range(.19,.49)*s,h=r.range(.19,.949)*s
  const dx=sin(a),dz=cos(a),u=x+d*dx,v=z+d*dz,w=r.range(.044,.144)*s
  const ink=r.pick([0x598230,0x365723,0x57943d,0x407b42,0x748331,0x83a83f])
  const left:V=[u-dz*w,p+h*.681,v+dx*w],right:V=[u+dz*w,p+h*.681,v-dx*w]
  const tip:V=[u+dx*w,p+h,v+dz*w]
  f.tri([x,p,z],left,tip,ink,S.foliage)
  f.tri([x,p,z],tip,right,tone(ink,1.12),S.foliage)
  if(k%3===1&&fruit){
   const q=s*.074
   f.quad([u-q,p+h,v],[u,p+h+q,v+.044],[u+q,p+h,v],[u,p+h-q,v-.029],fruit,S.stucco)
   f.quad([u,p+h,v-q],[u,p+h+q,v],[u,p+h,v+q],[u,p+h-q,v],tone(fruit,1.16),S.stucco)
  }
 }
}
export function hangingLamp(b:Batch,x:number,y:number,z:number,r:number,colour:number){
 b.cyl(x,y+.319,z,.017,.559,night,0,5)
 b.cyl(x,y,z,r,r*1.733,colour,S.ricepaper,10)
 b.cyl(x,y+r*.935,z,r*.674,.063,brass,S.gilt,8)
 b.cyl(x,y-r*.935,z,r*.693,.077,brass,S.gilt,8)
 b.cyl(x,y-r*1.478,z,r*.274,r*.789,0xc53816,S.silk,7,r*.341)
}
function porch(b:Batch,f:Batch,a:Terrace){
 const {n,face,w,open}=a,[wall,wood,trim,dado]=palette(a)
 const low=gate-face,edge=verandah-face,cap=threshold
 // Terracotta treads with a floral tile on each vertical face.
 for(let k=0;k<=2;k++){
  const front=edge-(2-k)*.42,high=k===0?.292:k===1?.436:cap
  b.box(0,high-.083,front+.212,w-.026,.161,.421,dado,S.stucco)
  b.tile(0,high+.004,front+.212,w-.023,.419,ivory,S.terrazzo)
  floral(b,0,high-.074,front-.006,w-.058,.126,n+5,35,1)
  f.box(0,high-.016,front-.027,w-.049,.039,.084,ivory,S.stucco)
 }
 floorMosaic(b,0,.152,(low+edge-.84)*.5,w-.037,edge-.84-low,n+5,.287)
 floorMosaic(b,0,cap+.002,edge*.5,w-.029,-edge,n+2,.371)
 b.box(0,cap-.119,-.054,w-.036,.206,.334,dado,S.stucco)
 // Keep hardware, door leaves and cabinets out of the centre walk line.
 for(const s of [-1,1]){
  const x=s*2.119
  b.box(x,1.052,-.089,2.103,.82,.156,dado,S.stucco)
  floral(b,x,1.095,-.175,2.101,.719,n+1,9,3)
  streetWindow(b,f,x,1.568,1.253,1.464,wood,dado,n+s,(n+s)%4===0?.81:.036)
  const post=s*1.029
  b.box(post,1.999,-.142,.198,2.837,.318,wood)
  f.box(post,2.007,-.313,.104,2.719,.043,dado,S.stucco)
  for(let i=0;i<4;i++)bloom(f,post,1.041+i*.642,-.352,.069,brass,ivory,4)
  const x0=s*(w*.5-.19)
  b.box(x0,2.208,edge+.151,.372,3.342,.423,ivory,S.stucco)
  b.box(x0,1.077,edge+.149,.445,1.004,.513,trim,S.stucco)
  floral(b,x0,1.08,edge-.112,.354,.873,n,2,5)
  b.box(x0,1.606,edge+.135,.48,.132,.557,porcelain,S.stucco)
  b.box(x0,3.53,edge+.15,.516,.199,.592,porcelain,S.stucco)
  f.panel(x0,2.538,edge-.064,.172,1.633,0,wall,S.stucco)
  f.box(x0,3.631,edge+.167,.623,.092,.749,trim,S.stucco)
  f.box(x0,3.692,(edge-.14)*.5,.174,.179,-edge+.32,0x5c352b)
  if(!open){
   const center=s*.468
   b.box(center,1.892,-.061,.914,2.572,.101,tone(wood,.69))
   for(const y of [1.312,2.549]){
    b.panel(center,y,-.124,.737,1.015,0,wood,S.stucco)
    f.panel(center,y,-.13,.616,.887,0,tone(wood,.917),S.stucco)
   }
   // A low pair of ventilated swinging doors, or pintu pagar.
   const k=(.06+.177*(n%3))*s
   f.place(s*.919,0,-.304,k,()=>{
    f.box(-s*.446,.956,0,.881,.68,.082,dado,S.stucco)
    f.box(-s*.436,1.626,0,.881,.117,.085,wood)
    f.box(-s*.86,1.21,0,.073,1.091,.083,wood)
    f.panel(-s*.435,1.452,0,.866,.33,0,brass,S.grille,[0,0,3,1])
    floral(f,-s*.437,.967,-.046,.523,.513,n+6,1,1)
    f.oval(-s*.795,1.286,-.075,.042,.047,.042,brass,S.gilt,6,3)
   })
  }
 }
 b.box(0,3.228,-.144,2.294,.164,.254,wood)
 b.box(0,3.516,-.193,1.974,.497,.157,0x422920)
 if(open){
  const trade=shopNo(n)
  b.panel(0,3.512,-.278,1.923,.489,0,0xb90000,S.streetSign,labelUV(trade))
 }else{
  floral(b,0,3.516,-.282,1.788,.381,n+10,5,1)
 }
 f.box(.29,3.792,edge*.58,.912,.067,.107,0xffedc3,S.lamp)
 if(n%4===0||open)for(const s of [-1,1])hangingLamp(b,2.749*s,3.07,edge+.45,.219,n%5?0xff5123:0xffbd5a)
}
export const shopNo=(n:number)=>n===6?0:n===13?3:n===18?7:n===23?6:n===28?5:1
function gateWall(b:Batch,f:Batch,a:Terrace){
 const {w,n}=a,[wall,wood,trim,dado]=palette(a),span=(w-2.192)*.5
 const low=gate-a.face
 const r=new RNG(8741*n+249)
 for(const k of [-1,1]){
  const x=k*(w+2.192)*.25,z=low
  b.box(x,.474,z,span,.681,.244,wall,S.stucco)
  floral(b,x,.52,z-.128,span-.375,.346,n,11,2)
  b.box(x,.822,z,span,.091,.327,ivory,S.stucco)
  b.box(x,1.35,z,span,.054,.05,jasper)
  b.panel(x,1.087,z,span,.471,0,n%4?jasper:ivory,S.grille,[0,0,7,1])
  const end=k*(w*.5-.088)
  b.box(end,.47,low*.5,.168,.67,-low,wall,S.stucco)
  b.box(end,.841,low*.5,.177,.079,-low,ivory,S.stucco)
  b.box(end,.799,z,.174,1.39,.322,dado,S.stucco)
  const post=k*1.187
  b.box(post,.845,z,.343,1.397,.416,wall,S.stucco)
  b.box(post,1.516,z,.399,.091,.489,ivory,S.stucco)
  f.cyl(post,1.599,z,.125,.09,trim,S.stucco,7,.097)
  f.oval(post,1.765,z,.136,.156,.136,porcelain,S.stucco,7,4)
  // Sliding return leaves sit open against the side walls.
  f.box(k*1.109,1.236,z+.698,.033,.066,1.06,jasper)
  f.box(k*1.109,.352,z+.698,.048,.067,1.06,jasper)
  f.panel(k*1.109,.789,z+.698,1.04,.861,PI*.5,jasper,S.grille,[0,0,4,2])
  f.box(k*1.109,.814,z+1.224,.04,.874,.04,jasper)
  if(k<0)continue
  b.panel(post,1.151,z-.214,.273,.248,0,0x200000,S.streetSign,addressUV(n))
  f.box(post,.684,z-.215,.099,.262,.042,0xd4ccba,S.enamel)
  f.box(post,.726,z-.241,.044,.064,.024,night)
  f.box(post,.643,z-.241,.015,.018,.019,0xff8314,S.lamp)
 }
 f.box(-1.354,1.011,low-.054,.512,.431,.321,dado,S.enamel)
 f.box(-1.354,1.142,low-.224,.397,.06,.042,0x302c2c)
 f.box(-1.354,1.216,low-.068,.59,.059,.39,ivory,S.enamel)
 flowerPot(f,-2.68,.153,low+.855,r.range(.8,1.289),r,r.pick([0xff6191,0xff5553,0xffeb83,0xfffabe]))
 if(n%3!==1)flowerPot(f,2.39,.156,low+1.594,r.range(1.157,1.671),r,n%2?0:0xe4465b)
 if(n%5===3)flowerPot(f,2.909,threshold,-.554,.891,r,0xff4a57)
}
export function porcelainRow(sc:StreetBuilder){
 for(let group=0;group<8;group++){
  const houses=terraces.slice(group*5,group*5+5)
  const bulk=new Batch(),walls=new Batch(),porches=new Batch(),detail=new Batch(),rich=new Batch()
  for(const a of houses){
   const {x,z,yaw}=a
   const front=verandah-a.face
   bulk.place(x,0,z,yaw,()=>shell(bulk,a))
   walls.place(x,0,z,yaw,()=>walls.place(0,0,front,0,()=>detail.place(x,0,z,yaw,()=>detail.place(0,0,front,0,()=>upper(walls,detail,a)))))
   porches.place(x,0,z,yaw,()=>detail.place(x,0,z,yaw,()=>{
    porch(porches,detail,a)
    gateWall(porches,detail,a)
   }))
   if(a.open)rich.place(x,0,z,yaw,()=>insideTerrace(rich,a,shopNo(a.n)))
   sc.shade(point(a,0,front),a.w*1.723,8,.81)
   sc.shade(point(a,0,gate-a.face),a.w*1.22,1.964,.366)
   sc.glow(point(a,0,front+.62),a.open?8.14:6.97,0xffc183,a.open?.781:.464)
  }
  const {x,z}=houses[2]
  sc.attach(bulk,0,995,x,z)
  sc.attach(walls,SMALL,413,x,z)
  sc.attach(porches,DETAIL,259,x,z)
  sc.attach(detail,FINE,103,x,z)
  sc.attach(rich,FINE,74,x,z)
 }
}
