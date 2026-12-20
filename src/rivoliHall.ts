import {Batch,S,V} from './geometry'
import {cos,sin,RNG} from './math'
import {rivoli,galleryPosters,lineAt} from './townPlan'
import {Works,placeWork} from './estates'
import {filmUV,labelUV} from './eastIndex'
import {flowerPot} from './porcelainRow'
import type {StreetBuilder} from './roads'

// Neon tube paths in a 6 by 10 grid, laid out in viewing order.
const strokes:Record<string,number[][]>={
 A:[[0,0,2.43,10,3.61,10,6,0],[1,3.76,5,3.76]],
 B:[[0,0,0,10,4.57,10,6,8.67,6,6.52,4.61,5,0,5],[4.61,5,6,3.71,6,1.28,4.52,0,0,0]],
 C:[[6,7.69,6,8.61,4.39,10,1.72,10,0,8.47,0,1.53,1.72,0,4.42,0,6,1.37,6,2.41]],
 D:[[0,0,0,10,3.4,10,6,7.7,6,2.31,3.42,0,0,0]],
 E:[[6,10,0,10,0,0,6,0],[0,5,4.61,5]],
 F:[[6,10,0,10,0,0],[0,5,4.61,5]],
 G:[[6,7.5,6,8.53,4.35,10,1.57,10,0,8.47,0,1.47,1.74,0,4.54,0,6,1.47,6,4.63,3.62,4.63]],
 H:[[0,0,0,10],[0,5,6,5],[6,10,6,0]],
 I:[[.46,10,5.54,10],[3,10,3,0],[.46,0,5.54,0]],
 J:[[0,3,0,1.58,1.52,0,4.26,0,5.83,1.51,5.83,10]],
 K:[[0,0,0,10],[6,10,0,4.81,6,0]],
 L:[[0,10,0,0,6,0]],
 M:[[0,0,0,10,3,5.1,6,10,6,0]],
 N:[[0,0,0,10,6,0,6,10]],
 O:[[1.58,0,4.44,0,6,1.572,6,8.501,4.46,10,1.56,10,0,8.476,0,1.57,1.58,0]],
 P:[[0,0,0,10,4.548,10,6,8.621,6,6.219,4.622,4.616,0,4.616]],
 R:[[0,0,0,10,4.555,10,6,8.571,6,6.317,4.55,4.993,0,4.993],[2.33,4.993,6,0]],
 S:[[6,8.039,6,8.477,4.362,10,1.616,10,0,8.513,0,6.627,1.621,5.061,4.429,5.061,6,3.628,6,1.476,4.482,0,1.537,0,0,1.473,0,2.271]],
 T:[[0,10,6,10],[3,10,3,0]],
 U:[[0,10,0,1.46,1.53,0,4.45,0,6,1.52,6,10]],
 V:[[0,10,2.657,0,3.344,0,6,10]],
 W:[[0,10,.772,0,3,4.755,5.221,0,6,10]],
 Y:[[0,10,3,5.63,6,10],[3,5.63,3,0]]
}
const gold=0xe3a456,amber=0xffb02a,red=0xeb331d,emerald=0x0a5957
const jade=0x60ffc2,onyx=0x23202a,pearl=0xfde9c3,cream=0xffefca
export function letters(b:Batch,text:string,x:number,y:number,z:number,h:number,ink:number,vertical=false,lit=true,spacing=.94){
 const inked=lit?S.neon:S.stucco
 for(let k=0;k<text.length;k++){
  const g=strokes[text[k]]
  if(!g)continue
  const offset=(text.length*.5-k-.5)*h
  const cx=x+(vertical?0:offset*spacing),cy=y+(vertical?1.376*offset:0)
  for(const path of g)for(let i=2;i<path.length;i+=2){
   const pt=(j:number)=>[cx+h*(.3-path[j]*.1),cy+h*(path[j+1]*.1-.5)]
   const [ax,ay]=pt(i-2),[bx,by]=pt(i)
   const angle=Math.atan2(by-ay,bx-ax),dx=h*.052*cos(angle),dy=h*.052*sin(angle)
   b.quad([ax-dx-dy,ay-dy+dx,z],[bx+dx-dy,by+dy+dx,z],[bx+dx+dy,by+dy-dx,z],[ax-dx+dy,ay-dy-dx,z],ink,inked)
  }
 }
}
function blade(t:Works){
 const {base:b,style:a,mid,near}=t
 b.box(0,15.988,-18.335,4.081,20.73,3.474,emerald,S.enamel)
 b.box(0,16.513,-20.016,3.336,19.29,.405,onyx,S.onyx)
 a.box(0,26.513,-18.2,3.75,.51,3.69,cream,S.enamel)
 for(let i=0;i<4;i++){
  const y=26.861+i*.559
  a.box(0,y,-18.283,3.037-.591*i,.432,3.369-.637*i,emerald,S.enamel)
  a.box(0,y+.277,-18.283,2.527-.593*i,.11,2.879-.631*i,jade,S.neon)
 }
 b.cyl(0,29.41,-18.24,.106,2.77,gold,S.gilt,8,.049)
 a.oval(0,30.735,-18.24,.245,.285,.245,amber,S.lamp,7,4)
 letters(a,'RIVOLI',0,16.73,-20.242,2.162,amber,true)
 for(const s of [-1,1]){
  b.box(s*2.032,15.85,-18.396,.262,21.15,3.35,pearl,S.stucco)
  b.box(s*1.718,16.26,-20.19,.136,19.492,.121,red,S.neon)
  a.box(s*2.04,16.233,-20.185,.094,19.242,.116,jade,S.strip)
  a.place(s*2.177,16.77,-18.451,s*Math.PI*.5,()=>{
   a.box(0,0,0,2.758,18.372,.069,emerald,S.enamel)
   letters(a,'RIVOLI',0,0,-.05,1.973,0xffe14d,true)
  })
  for(let i=0;i<33;i++)mid.box(1.365*s,i*.566+7.22,-20.297,.112,.113,.113,0xffdc87,S.lamp)
 }
 a.box(0,6.931,-20.28,2.967,.816,.276,0x752521,S.enamel)
 near.panel(0,6.929,-20.425,2.828,.74,0,0xee0000,S.streetSign,labelUV(28))
}
function corner(t:Works,s:number){
 const {base:b,style:a,mid,near}=t
 const x=s*17.919,z=-16.158
 b.box(s*18.709,7.368,-11.442,11.781,14.731,8.417,pearl,S.stucco)
 b.cyl(x,7.692,z,6.214,15.341,pearl,S.stucco,34)
 for(const [height,radius,width,colour,surface] of [
  [.729,6.33,1.382,emerald,S.enamel],[1.451,6.407,.137,gold,S.gilt],
  [4.414,6.39,.483,emerald,S.enamel],[4.741,6.824,.191,red,S.strip],
  [5.064,6.939,.469,emerald,S.enamel],[5.31,6.937,.144,jade,S.strip],
  [5.526,6.87,.242,emerald,S.enamel],[6.417,6.23,1.389,0x975134,S.wall],
  [7.217,6.454,.227,gold,S.enamel],[7.498,6.577,.178,emerald,S.enamel],
  [13.513,6.477,.188,emerald,S.enamel],[13.926,6.527,.203,gold,S.strip],
  [14.355,6.669,.276,emerald,S.enamel],[14.791,6.827,.219,emerald,S.enamel],
  [15.271,6.861,.326,0xffd886,S.lamp],[15.579,6.914,.251,emerald,S.enamel],
  [15.926,5.76,.572,pearl,S.stucco],[16.454,5.245,.557,emerald,S.stucco]
 ]){
  const layer=width>.32?b:a
  layer.cyl(x,height,z,radius,width,colour,surface,34,radius,false)
 }
 b.cyl(x,16.581,z,5.242,.271,emerald,S.stucco,34)
 for(let j=-2;j<=4;j++){
  const yaw=j*s*Math.PI/7
  const face=(dist:number,y:number):V=>[x+dist*sin(yaw),y,z-dist*cos(yaw)]
  b.tube(face(6.094,10.591),face(6.403,10.591),1.123,emerald,S.enamel,16)
  a.tube(face(6.418,10.591),face(6.478,10.591),.926,gold,S.gilt,16)
  a.tube(face(6.506,10.591),face(6.528,10.591),.824,0x315875,S.window,16)
  mid.box(...face(6.59,10.591),1.687,.112,.075,emerald,0,yaw)
  mid.box(...face(6.599,10.591),.084,1.691,.064,emerald,0,yaw)
  if(j>=-1&&j<=2){
   const p=face(6.277,2.917)
   b.box(...p,1.877,2.691,.266,emerald,S.enamel,yaw)
   a.panel(...face(6.427,2.917),1.556,2.326,yaw,0xffffff,S.poster,filmUV((j+(s<0?1:2))%3))
   near.box(...face(6.373,4.292),2.057,.118,.473,0xffcf84,S.lamp,yaw)
  }
 }
}
function lobby(t:Works){
 const {base:b,style:a,mid,near}=t
 b.tile(0,.163,-17.354,31.156,20.032,0xf8d9af,S.terrazzo)
 for(let i=-4;i<=4;i++){
  const q=i*2.359
  a.tile(q,.173,-17.151,.094,18.744,emerald,S.enamel)
  a.tile(0,.172,-17.151+q,21.629,.089,emerald,S.enamel)
 }
 for(let i=0;i<3;i++)a.cyl(0,.176+.009*i,-18.1,3.421-i*.485,.017,[amber,emerald,gold][i],S.enamel,28)
 a.tile(0,.216,-18.1,3.356,1.149,0xab0000,S.streetSign,Math.PI,labelUV(28))
 b.box(0,2.525,-7.904,21.376,5.091,.485,emerald,S.enamel)
 for(const {x,id} of galleryPosters){
  b.box(x,2.358,-8.281,3.405,4.278,.462,onyx,S.onyx)
  a.box(x,2.438,-8.507,2.857,4.047,.223,gold,S.gilt)
  a.panel(x,2.407,-8.642,2.549,3.789,0,0xffffff,S.poster,filmUV(id))
  mid.box(x,4.482,-8.64,3.03,.066,.582,0xffe88d,S.lamp)
  for(const s of [-1,1]){
   const l=x+s*2.344
   a.box(l,2.432,-8.408,.263,4.869,.466,cream,S.stucco)
   mid.box(l,2.432,-8.653,.075,3.932,.037,amber,S.lamp)
   near.box(l,.661,-8.349,.421,.998,.716,inkStone,S.onyx)
  }
 }
 const r=new RNG(877112)
 for(const i of [-1,1]){
  const x=i*11.572
  b.box(x,1.073,-12.203,3.667,2.102,7.28,emerald,S.stucco)
  b.box(x,3.917,-12.203,3.757,2.111,7.527,cream,S.stucco)
  b.box(x,2.419,-12.203,3.197,1.421,6.875,0x406374,S.window)
  a.panel(x,2.218,-15.67,3.156,1.726,0,(i<0?6:1)<<16,S.parlour)
  a.box(x,1.433,-15.921,3.934,.127,.766,gold,S.enamel)
  a.box(x,3.439,-15.967,3.664,.833,.318,emerald,S.enamel)
  letters(mid,'TICKETS',x,3.447,-16.142,.462,0xffd58b)
  for(let j=-1;j<=1;j+=2){
   a.box(x+j*1.616,2.241,-15.78,.166,1.683,.461,0xbb8d57,S.gilt)
   mid.box(x+j*.421,2.259,-15.834,.08,1.717,.081,0xa1896d,S.gilt)
  }
  near.tube([x,2.094,-15.831],[x,2.094,-15.91],.162,onyx,S.onyx,10)
  for(const u of [-11.776,-19.526,-24.29]){
   const l=7.65*i
   mid.box(l,4.677,u,1.649,.129,.212,0xffedce,S.lamp)
  }
  flowerPot(near,i*11.467,.17,-16.933,1.582,r,0xff8124)
  b.cyl(i*9.174,2.616,-19.317,.343,5.124,cream,S.stucco,12)
  a.cyl(i*9.174,.828,-19.317,.392,1.326,emerald,S.enamel,12)
  for(const h of [1.441,4.217,4.571])mid.cyl(i*9.174,h,-19.317,.426,.121,gold,S.gilt,12)
 }
}
const inkStone=0x222429
function facade(t:Works){
 const {base:b,style:a,mid}=t
 b.box(0,8.396,7.103,49.392,16.798,29.794,0xf0e1c8,S.stucco)
 b.box(0,11.419,-12.945,34.13,12.843,10.39,pearl,S.stucco)
 b.box(0,16.582,4.362,36.851,1.13,30.661,emerald,S.wall)
 b.box(0,17.586,-2.661,29.113,1.81,30.376,pearl,S.stucco)
 b.box(0,18.524,-2.794,29.334,.419,30.471,gold,S.stucco)
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const span=13.318-1.913*j
   a.box(s*span*.585,18.517+j*.518,-17.687,span,.497,1.341,emerald,S.stucco)
   a.box(s*span*.585,18.589+j*.518,-18.371,span,.09,.094,amber,S.neon)
  }
  for(const v of [7.662,16.594]){
   a.box(s*7.211,v,-18.351,10.514,.412,.342,gold,S.stucco)
   mid.box(s*7.211,v,-18.543,10.43,.118,.074,amber,S.lamp)
  }
  const x=s*7.151
  b.box(x,12.184,-18.271,5.829,8.51,.213,emerald,S.enamel)
  a.panel(x,12.187,-18.409,5.153,7.81,0,0xffffff,S.poster,filmUV(s===1?1:2))
  for(const j of [-1,1]){
   mid.box(x+j*2.68,12.184,-18.397,.087,8.38,.077,amber,S.neon)
   a.box(x+j*3.524,12.21,-18.343,.22,7.016,.491,emerald,S.stucco)
   a.box(x+j*3.931,12.22,-18.299,.224,6.087,.332,emerald,S.stucco)
  }
  const q=s*24.72
  b.box(q,8.264,7.054,.247,16.413,30.225,0xe2ae65,S.stucco)
  for(let j=0;j<4;j++){
   a.box(q,6.182,j*7.1-3.723,.413,12.431,.499,gold,S.stucco)
   a.panel(q+s*.236,8.127,j*7.1-.133,5.716,8.622,s*Math.PI*.5,0xffffff,S.poster,filmUV((j+2)%3))
   mid.box(q+s*.348,12.676,j*7.1-.133,.391,.22,6.289,0xffd69e,S.lamp)
  }
 }
 b.box(0,5.53,-21.822,31.2,1.617,7.513,emerald,S.enamel)
 a.box(0,5.534,-25.656,29.811,1.391,.174,onyx,S.onyx)
 letters(a,'RIVOLI  CINEMA',0,5.52,-25.756,.967,0xffc447,false,true,1.51)
 for(const [height,length,col] of [[4.741,31.83,amber],[4.903,31.68,jade],[6.139,31.68,jade],[6.382,31.917,red]]){
  b.box(0,height,-25.922,length,.083,.094,col,S.neon)
  for(const s of [-1,1])b.box(s*15.697,height,-21.986,.084,.086,7.823,col,S.neon)
 }
 for(const s of [-1,1]){
  mid.box(13.189*s,5.482,-25.788,2.749,.839,.088,0xf60000,S.enamel)
  mid.panel(13.189*s,5.482,-25.839,2.756,.827,0,0xb90000,S.streetSign,labelUV(28))
 }
 b.box(0,4.79,-21.872,31.326,.142,7.988,emerald,S.enamel)
 b.box(0,6.371,-21.872,31.377,.104,7.981,0x686354,S.wall)
 for(let i=-29;i<=29;i++){
  for(const z of [-25.512,-24.82])mid.oval(i*.51,4.611,z,.077,.121,.077,0xffda96,S.lamp,6,3)
 }
 for(let j=-5;j<=5;j++)a.box(0,4.661,-21.349+j*.55,31.254,.084,.117,0x9d7050,S.gilt)
 for(const y of [4.617,12.553,16.523])b.box(0,y,21.842,49.74,.324,.765,emerald)
 for(let i=-3;i<=3;i++){
  a.panel(i*6.33,8.631,22.266,3.644,5.53,Math.PI,0xffffff,S.poster,filmUV((i+3)%3))
  mid.box(i*6.33,2.224,22.063,3.01,4.384,.357,0x6c7679,S.shutter)
 }
}
export function cinema(t:Works,sc:StreetBuilder){
 placeWork(t,rivoli,()=>{
  facade(t)
  corner(t,-1);corner(t,1)
  blade(t);lobby(t)
 })
 for(const x of [-17.5,0,17.5]){
  sc.glow(lineAt(rivoli,x,-21.643),16,0xff913f,.862)
  sc.glow(lineAt(rivoli,x,-13.64),9,0xffcf86,.681)
  sc.glow(lineAt(rivoli,x,-25.565),9,0x5effb8,.38)
  sc.shade(lineAt(rivoli,x,-16.51),26,26,.596)
 }
}
