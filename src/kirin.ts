import {add,Batch,between,cross,Ink,scale,S,sub,unit,V} from './geometry'
import {abs,clamp,cos,floor,hypot,lerp,max,min,sin,TAU} from './math'
import type {StreetBuilder} from './roads'
import {DETAIL,SMALL} from './render'
import {sentinel} from './quay'

const ivory=0xf8eed4,pearl=0xedf9eb,celadon=0x58b5ad,teal=0x157d8a,jade=0x0a4c55
const blue=0x153653,ink=0x152a31,gold=0xe6a134,pale=0xffd875,foam=0xb9dfcf
const sides=[1,-1]
const pi=Math.PI
const bez=(a:V,b:V,c:V,d:V,t:number)=>between(between(between(a,b,t),between(b,c,t),t),between(between(b,c,t),between(c,d,t),t),t)
const length=(a:V)=>hypot(...a)
const sym=(p:V,s:number):V=>[p[0]*s,p[1],p[2]]
type Knot=[V,V,V,V]
// Transport a local frame along a cubic. A fixed up-vector would flip on the
// steep parts of the curled horns. The inner core travels with its outer ridge.
function curl(b:Batch,path:Knot,radius:number,end:number,c:Ink,s:number,n=13,m=9,flat=1,bow=0){
 const at=(t:number)=>bez(...path,t),guide=(t:number)=>unit(sub(at(t+.002),at(t-.002)))
 let axis=cross(guide(0),[0,1,0])
 if(length(axis)<.25)axis=cross(guide(0),[1,0,0])
 const rows:V[][]=[],normals:V[][]=[]
 for(let i=0;i<=n;i++){
  const t=i/n,p=at(t),u=guide(t),v=unit(cross(u,axis))
  axis=unit(cross(v,u))
  const r=lerp(radius,end,t)*(1+bow*sin(t*pi))
  const row:V[]=[],normal:V[]=[]
  for(let j=0;j<m;j++){
   const a=j*TAU/m
   const q=add(scale(axis,cos(a)),scale(v,flat*sin(a)))
   row.push(add(p,scale(q,r)))
   normal.push(unit(add(scale(axis,flat*cos(a)),scale(v,sin(a)))))
  }
  rows.push(row);normals.push(normal)
 }
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const k=(j+1)%m,a=rows[i],d=rows[i+1],e=normals[i],f=normals[i+1]
  b.quad(a[j],a[k],d[k],d[j],c,s,undefined,[e[j],e[k],f[k],f[j]])
 }
}
function plinth(b:Batch,trim:Batch){
 for(const [y,r,h,c] of [[.23,6.31,.27,blue],[.43,6.22,.15,celadon],[.563,6.17,.131,ivory],[.365,5.88,.45,teal]] as const)b.cyl(0,y,0,r,h,c,S.celadon,64)
 b.cyl(0,.635,0,5.87,.035,0x078e97,S.pool,64)
 b.cyl(0,.796,0,3.375,.45,blue,S.ivory,56,3.11)
 b.cyl(0,.983,0,3.12,.081,gold,S.celadon,56)
 b.cyl(0,1.188,0,2.735,.401,celadon,S.celadon,48,2.619)
 b.ring([0,.487,0],6.243,.052,pale,S.strip,96)
 b.ring([0,.668,0],6.131,.063,teal,S.celadon,96)
 for(let i=0;i<32;i++){
  const a=i*TAU/32
  b.place(0,0,0,a,()=>{
   b.box(0,.44,-6.224,.238,.136,.045,0xffc564,S.strip,pi/4)
   if(i%2===1)b.box(0,.78,-3.282,.339,.049,.075,foam,S.strip)
   const t=i%2===0
   for(const s of sides){
    const line:Knot=[[s*.49,.658,-3.262],[s*.246,1.41,-2.965],[s*.198,t?1.782:1.417,-2.74],[0,t?2.027:1.684,-2.41]]
    curl(trim,line,.059,.053,t?gold:foam,S.celadon,5,5)
   }
  })
 }
 for(let i=0;i<12;i++){
  const a=i*TAU/12
  b.place(0,0,0,a,()=>{
   b.oval(0,.707,-5.684,.159,.062,.15,0xc6fffb,S.lamp,8,4)
   for(let j=0;j<3;j++){
    const h=1.74+.193*cos(7*i)+j*.218
    const points:Knot=[[-1.04,1.09,-2.01],[-.769,h+.61,-2.86],[.706,h+.283,-2.55],[1.376,h-.12,-2.11]]
    curl(b,points,.294,.029,j===2?pearl:j===1?celadon:teal,S.celadon,8,6)
   }
  })
 }
}
function trunk(b:Batch,fine:Batch){
 const shape=(a:number,v:number,d=0):V=>{
  const t=clamp(v),w=1.375+.883*(1-t)**3+.198*sin(t*pi)-.261*sin(t*TAU)
  return [cos(a)*(w+d),1.434+t*6.594,1.01*sin(t*4.17)+.18+(w*.877+d)*sin(a)]
 }
 const normal=(a:number,t:number)=>unit(cross(sub(shape(a,t+.01),shape(a,t-.01)),sub(shape(a+.01,t),shape(a-.01,t))))
 const n=48
 for(let j=0;j<26;j++)for(let i=0;i<n;i++){
  const a=i*TAU/n,h=(i+1)*TAU/n,t=j/26,k=(j+1)/26
  const chest=sin(a)<-.71
  b.quad(shape(a,t),shape(a,k),shape(h,k),shape(h,t),chest?ivory:0x99d8c8,S.celadon,undefined,[normal(a,t),normal(a,k),normal(h,k),normal(h,t)])
 }
 // Rounded relief plates, offset by half a scale every row.
 const count=25
 for(let i=0;i<count;i++)for(let j=0;j<14;j++){
  const a=(i+.5*(j%2))*TAU/count,v=.067+j*.063
  if(sin(a)<-.648)continue
  const p=(u:number,t:number,h:number)=>shape(a+.152*u,v+t*.061,h)
  const centre=p(0,0,.137)
  for(let k=0;k<7;k++){
   const from=(q:number)=>p(cos(q),sin(q),.022+.035*(1-sin(q)))
   const q=TAU*k/7,f=from(q),g=from(q+TAU/7)
   fine.tri(centre,f,g,j>10?ivory:i%4===1?foam:pearl,S.celadon)
   if(k>3)fine.beam(f,g,.018,0x288880,S.celadon)
  }
 }
 for(let j=0;j<10;j++){
  const v=.049+j*.079
  for(const s of sides){
   const a=(t:number)=>shape(-pi*.5+s*t,v+t*.047,.064)
   curl(b,[a(0),a(.286),a(.546),a(.853)],.074,.043,j%3?foam:gold,S.ivory,7,7)
  }
 }
}
function paws(b:Batch,m:Batch){
 const bead:V=[0,4.213,-1.702]
 b.oval(...bead,.792,.801,.789,0x32ded5,S.celadon,25,16)
 for(let i=0;i<8;i++)m.place(...bead,TAU*i/8,()=>{
  curl(m,[[0,.814,0],[.31,.49,-.96],[-.182,-.61,-.988],[0,-.787,0]],.029,.039,pale,S.strip,12,5)
 })
 for(const s of sides){
  const q=(x:number,y:number,z:number):V=>[s*x,y,z]
  curl(b,[q(1.27,6.42,.23),q(2.537,5.968,-.367),q(2.372,3.664,-1.761),q(.572,3.933,-1.743)],.569,.385,ivory,S.ivory,17,12)
  b.oval(s*.82,3.879,-1.766,.414,.378,.496,ivory,S.ivory,13,8)
  for(let j=0;j<4;j++){
   const a=1.029+.166*j
   curl(b,[q(a*.624,3.93,-1.692),q(a*.561,4.273,-1.921-j*.11),q(.375,4.556-.113*j,-2.013-.108*j),q(.245,4.523-j*.195,-2.032-.112*j)],.126,.039,pearl,S.ivory,8,7)
   m.oval(.257*s,4.534-j*.196,-2.049-.112*j,.069,.096,.115,gold,S.celadon)
  }
  b.tube(q(1.261,3.974,-1.613),q(1.405,4.033,-1.552),.451,gold,S.celadon,18)
  for(let i=0;i<5;i++)curl(b,[q(1.587,5.177,-.26),q(1.978,5.686,-.179),q(2.428,4.43,.742+i*.17),q(2.22-.169*i,4.67-.43*i,1.845+.173*i)],.268,.001,i%2?foam:pearl,S.ivory,9,8,.68)
 }
}
function crown(b:Batch,m:Batch){
 b.oval(0,8.642,-.806,1.727,1.704,1.706,pearl,S.ivory,26,17)
 b.oval(0,9.316,-1.516,1.56,.997,1.1,ivory,S.ivory,21,15)
 // A carved snout with a dark recessed opening around the outlet.
 b.oval(0,8.812,-2.307,1.003,.747,1.025,ivory,S.ivory,22,12)
 b.oval(0,8.431,-2.789,.918,.48,.975,blue,S.celadon,22,12)
 b.oval(0,8.124,-2.761,.871,.362,1.071,ivory,S.ivory,22,12)
 b.oval(0,9.17,-2.923,.746,.379,.647,0x79baac,S.celadon,22,13)
 b.oval(0,9.132,-3.463,.576,.277,.156,teal,S.celadon,22,11)
 b.tube([0,8.485,-3.162],[0,8.516,-3.689],.243,teal,S.celadon,16,.204)
 for(const s of sides){
  const q=(x:number,y:number,z:number):V=>[s*x,y,z]
  b.oval(s*1.197,8.217,-1.964,.666,.65,.672,pearl,S.ivory,17,10)
  b.oval(s*.294,9.154,-3.595,.15,.077,.059,ink,S.celadon,11)
  curl(b,[q(.084,8.999,-3.313),q(1.371,8.914,-3.79),q(.878,8.319,-2.961),q(1.416,8.577,-2.054)],.187,.267,pearl,S.ivory)
  // Smoked glass irises, turquoise inlay and a single catchlight.
  b.oval(s*1.026,9.102,-2.495,.448,.342,.308,jade,S.celadon,16,9)
  b.oval(s*1.04,9.131,-2.56,.377,.297,.323,pale,S.celadon,17,9)
  b.oval(s*1.042,9.14,-2.64,.201,.213,.272,ink,S.celadon,13,9)
  b.oval(s*1.094,9.236,-2.879,.061,.067,.057,pearl,S.strip,9)
  curl(b,[q(.317,9.294,-2.453),q(.818,9.936,-2.956),q(1.62,9.274,-2.503),q(2.173,9.508,-1.632)],.16,.116,ivory,S.ivory,18,11,1.27,1.1)
  curl(m,[q(.36,9.379,-2.519),q(1.083,10.047,-2.859),q(1.645,9.353,-2.531),q(2.17,9.581,-1.622)],.038,.023,gold,S.celadon)
  // Gilded horns fork off the same sweep, smaller ivory prongs curl inward.
  curl(b,[q(.73,9.89,-.89),q(.85,11.61,-1.99),q(2.503,10.532,.19),q(1.958,12.178,.784)],.356,.008,gold,S.celadon,18,13)
  curl(b,[q(1.123,10.589,-.967),q(1.393,11.298,-1.829),q(2.349,11.361,-.91),q(2.227,12.074,-.886)],.188,.001,pale,S.celadon,12,8)
  curl(b,[q(.94,9.951,-.821),q(1.554,11.538,-1.343),q(1.808,11.211,.582),q(1.011,11.802,1.183)],.224,.009,pearl,S.ivory)
  for(let k=0;k<4;k++)b.oval(s*(.778+k*.074),10.11+k*.091,-.997-k*.015,.35-k*.024,.069,.337-k*.019,teal,S.celadon,14,6)
  b.oval(s*1.49,9.54,-.437,.632,.594,.442,ivory,S.ivory,16,9)
  b.oval(s*1.66,9.545,-.638,.384,.347,.281,celadon,S.celadon,14,8)
  for(let i=0;i<3;i++){
   const y=8.858-i*.105
   curl(b,[q(.759,y,-3.072),q(2.72,y-.39,-3.673),q(2.006+.379*i,7.022+i*.236,-.301),q(3.257-.16*i,8.179+i*.53,.365)],.073,.016,i===0?gold:ivory,S.celadon,22,8)
  }
  for(let i=0;i<8;i++){
   const y=9.618-i*.348,x=1.38+.17*sin(i*.781)
   curl(b,[q(x,y,-.865),q(2.517,y-.28,-1.497),q(1.585,y-.24,1.43),q(2.314-i*.081,y+.729-.274*i,2.309+.113*i)],
    .356,.009,i%3===1?foam:ivory,S.ivory,13,9,1.21,1.04)
   curl(m,[q(x+.273,y,-.865),q(2.893,y-.211,-1.497),q(1.9,y-.131,1.57),q(2.316-i*.081,y+.74-.274*i,2.309+.113*i)],
    .033,.009,i%2===0?teal:gold,S.celadon,13,6)
  }
  for(let i=0;i<5;i++){
   const x=.337*i
   curl(b,[q(x,8.183,-2.348),q(x+.346,7.307,-3.096),q(x+.016,6.19,-1.794),q(x*.61+.354,5.58+i*.143,-2.627+.377*i)],
    .269,.011,i%2?foam:ivory,S.ivory,14,7,.87,.53)
  }
  b.tube(q(.538,8.768,-3.344),q(.594,8.364,-3.415),.123,ivory,S.ivory,10,.002)
 }
 for(let i=0;i<10;i++)curl(b,[[0,10.01-.591*i,.03+.16*i],[0,10.753-.6*i,1.476+.24*i],[0,10.117-.622*i,1.996+.26*i],[0,11.026-.64*i,2.76+.207*i]],
  .361,.001,i%3?teal:celadon,S.celadon,12,9,1.308,.982)
 b.oval(0,10.086,-1.999,.352,.43,.212,gold,S.celadon,16,10)
 b.oval(0,10.123,-2.082,.272,.319,.185,jade,S.celadon,16,10)
}
export function kirin(sc:StreetBuilder){
 const b=new Batch(),fine=new Batch(),q=sentinel
 b.place(q.x,q.y,q.z,q.yaw,()=>fine.place(q.x,q.y,q.z,q.yaw,()=>{
  plinth(b,fine);trunk(b,fine);paws(b,fine);crown(b,fine)
 }))
 sc.attach(b,0,934,q.x,q.z);sc.attach(fine,DETAIL,135,q.x,q.z)
 sc.shade(q,19,19,.86);sc.glow(q,21,0x22ffd8,1.04)
}
