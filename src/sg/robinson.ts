import {Batch,tone,V} from '../geometry'
import {sin,cos,RNG} from '../math'
import {F} from './fabric'
import {garden,spray} from './trees'
import {agency,louvers,shaft,stepBlock,storey,podium,gallery} from './robinsonPlan'
import type {Tower} from './atlas'
import type {Front} from './shopPlan'
import type {Lettering} from './wordmarks'

const carbon=0x1b232d,carbonBlue=0x152634,ink=0x0b141f,frame=0x485155,carbonGold=0x3c3331
const nickel=0xb3b8b6,silk=0xeceadd,bronze=0xbc8b54,satin=0xbfaa8c,champagne=0xffe3b5
const sun=0xffc082,ice=0xbdeefb,mist=0x90e0f1,vermillion=0xff582f

// A second level of occupied rooms unbroken by the shop fascias. Keep
// the virtual interior UVs off the edge so the window ray stays in one bay.
export function galleryWindows(g:Batch,b:Batch,p:Front){
 const {x,z,y,yaw,span,soffit}=p
 const bays=Math.max(1,Math.round(span/3.113))
 const base=soffit-.063,high=gallery-.179,h=high-base,at=(high+base)*.5
 const w=span/bays
 g.place(x,y,z,yaw,()=>{
  for(let j=0;j<bays;j++){
   const k=(p.seed%300+j*117)%706
   g.panel((j+.5)*w-span*.5,at,-.041,w+.003,h,0,j%3===1?0xffebc5:0xc7b199,j%4===2?246:247,[k+.017,.014,k+.983,.986])
  }
 })
 b.place(x,y,z,yaw,()=>{
  for(let j=0;j<=bays;j++){
   const u=j*w-span*.5
   b.box(u,at,-.089,.084,h,.199,carbon,F.silver)
   if(j%3===0)b.box(u,at,-.211,.147,h,.301,bronze,F.brass)
  }
  b.box(0,base+.091,-.219,span,.213,.738,frame,F.silver)
  b.panel(0,base+.046,-.599,span,.073,0,champagne,F.strip)
  b.panel(0,high-.459,-.198,span,.056,0,carbon,F.steel)
  b.panel(0,high-.186,-.258,span,.047,0,champagne,F.strip)
 })
}

// A continuous horizontal rail, including the return round the right
// corner. The lower rail has a deep soffit. Each fin is made of a top
// plane, a folded leading edge and an underside.
function corner(b:Batch,w:number,h:number,H:number,r:number,c:number,kind:number,shade=true,light=0){
 const l=w*.5,cap=(a:number):V=>[sin(a),0,-cos(a)]
 const start:V=[-l,h,-r],end:V=[l,h,-r]
 b.panel(0,h+H*.5,-r,w,H,0,c,kind,[0,0,w,H])
 if(light)b.panel(0,h+.039,-r-.011,w,.046,0,light,F.strip)
 if(shade){
  b.tile(0,h+H,-r*.5,w,r,c,F.silver)
  b.quad(start,end,[l,h,0],[-l,h,0],frame,F.silver,[0,0,w,r],[0,-1,0])
 }
 let a=0,p=end,n=cap(0)
 const top=(v:V):V=>[v[0],h+H,v[2]]
 const N=r>.91?8:4
 for(let i=1;i<=N;i++){
  a=i/N*Math.PI*.5
  const m=cap(a),q:V=[l+m[0]*r,h,m[2]*r]
  b.quad(p,q,top(q),top(p),c,kind,[i-1,0,i,H],[n,m,m,n])
  if(shade){
   b.tri(top(p),top(q),[l,h+H,0],c,F.silver,[0,1,0])
   b.tri(p,q,[l,h,0],frame,F.silver,[0,-1,0])
  }
  p=q;n=m
 }
}
function canopies(b:Batch,w:number,main:boolean){
 corner(b,w,-.323,.708,1.198,carbonBlue,F.fascia,true,sun)
 corner(b,w,.333,.137,1.336,satin,F.silver)
 corner(b,w,.453,.129,1.141,ice,F.strip,false)
 const num=Math.ceil(w/1.632)
 if(main){
  // Look up from the pavement into acoustic baffles and a luminous
  // runner under the cantilever. Local z is positive towards the lobby.
  b.box(0,-.208,1.196,w,.398,3.18,carbon,F.wood)
  b.box(0,-.495,.967,w,.117,.279,frame,F.silver)
  for(let j=0;j<num;j++){
   const u=(j+.5)*w/num-w*.5
   b.box(u,-.425,1.026,.151,.157,3.429,bronze,F.brass)
   if(j%2===0)b.box(u+.19,-.45,1.318,.081,.134,2.518,champagne,F.whitebar)
  }
  for(const z of [-.301,2.255])b.box(0,-.502,z,w,.093,.073,champagne,F.strip)
 }
}
function seventyOne(b:Batch,w:number,main:boolean){
 canopies(b,w,main)
 for(let j=1;j<=14;j++){
  const y=j*storey-.104
  const c=tone(nickel,.757+j*.017)
  const bright=j>11
  corner(b,w,y-.161,.311,.724,c,F.silver,true,bright?0xeeffff:j%3===0?0x94b7b8:0x70858c)
  corner(b,w,y+.218,.107,.626,bright?ice:nickel,bright?F.strip:F.silver)
  if(j<14){
   corner(b,w,y+.516,.066,.451,nickel,F.silver,j<6)
   corner(b,w,y-.54,.108,.677,satin,F.silver,j<=6)
  }
 }
 const count=Math.max(2,Math.round(w/5.438))
 for(let i=0;i<count;i++){
  const x=i*w/count-w*.5
  b.box(x,storey*7,-.104,.137,storey*14,.372,frame,F.silver)
  if(i%3===1)b.panel(x,storey*7,-.297,.075,storey*13.8,0,bronze,F.brass)
 }
}

// A continuous ceramic ribbon folds down into the shelter over the
// entrance. Its upper edge flares out like the old terminal roof.
export function fold(t:number){
 const u=Math.abs(t)
 const rise=1-Math.exp(-5.68*u*u)
 const curl=1-Math.exp(-8*u*u)
 const y=.452+7.48*rise+.464*sin(4.32*t)*rise
 const z=-3.465+2.255*curl-.166*cos(10.5*t)
 return {y,z,h:1.127+1.28*rise+.61*sin(3.14*rise)}
}
function ribbon(b:Batch,w:number){
 const steps=52
 const point=(i:number,v:number,d:number):V=>{
  const t=i/steps*2-1,{z,y,h}=fold(t)
  return [t*w*.5,y+h*v,z+d-(.18-.23*t)*v]
 }
 const band=(u:number,v:number,a:number,d:number,c:number,k:number)=>{
  for(let i=0;i<steps;i++){
   const p=point(i,u,a),q=point(i+1,u,a),r=point(i+1,v,d),s=point(i,v,d)
   b.quad(q,p,s,r,c,k,[(i+1)*w/steps,u,i*w/steps,v])
  }
 }
 band(0,1,0,0,silk,F.titanium)
 band(.035,.082,-.038,-.038,champagne,F.led)
 band(.617,.803,-.017,-.017,carbon,F.fascia)
 band(.642,.668,-.035,-.035,bronze,F.brass)
 band(.728,.751,-.035,-.035,ice,F.strip)
 band(.938,.997,-.063,-.063,satin,F.silver)
 for(let i=0;i<steps;i++){
  const p=point(i,0,0),q=point(i+1,0,0)
  const a=point(i,1,0),d=point(i+1,1,0)
  const back=(v:V):V=>[v[0],v[1],.133]
  b.quad(p,q,back(q),back(p),i%3===2?carbonGold:frame,F.wood,[i,0,i+1,3])
  b.quad(back(a),back(d),d,a,satin,F.silver)
  if(i%2===0){
   const u=point(i,.008,-.011),v=point(i,.994,-.011)
   b.beam(u,v,.033,bronze,F.brass)
   const r=point(i,0,.214)
   b.beam(r,[r[0],r[1],-.229],.065,champagne,F.strip,.072)
  }
  if(i===0||i===steps-1){
   const l=i===0?p:q,h=i===0?a:d
   b.quad(l,h,back(h),back(l),nickel,F.silver)
  }
 }
}
function bigDigits(b:Batch,x:number,y:number,z:number,one:boolean,scale=1){
 // Local -Z faces the street, so a viewer standing outside and facing
 // the plaque reads from positive to negative local X.
 const point=(u:number,v:number,d:number):V=>[x-u*scale,y+v*scale,z+d]
 for(const i of [-1,1]){
  const bar=(a:number,h:number,u:number,v:number,thin=false)=>{
   const start=(d:number)=>point(a+i*.663,h,d)
   const end=(d:number)=>point(u+i*.663,v,d)
   const w=scale*(thin?.094:.192)
   b.beam(start(-.098),end(-.098),w*1.366,bronze,F.brass,.254)
   b.beam(start(-.232),end(-.232),w,one?ice:champagne,F.led,.076)
  }
  if(one&&i===1){
   bar(.161,-.905,.161,1.056)
   bar(-.319,.752,.194,1.067)
  }else{
   bar(-.598,.948,.571,.948)
   bar(.514,1.007,-.464,-.933)
   bar(-.364,-.116,.243,-.116,true)
  }
 }
}
function seventySeven(b:Batch,w:number,yaw:number,base:number){
 const face=Math.abs(yaw+1.016)<.087&&w>41
 const eave=podium-base
 const n=Math.max(2,Math.ceil(w/2.713))
 for(let j=0;j<=n;j++){
  const p=(j/n-.5)*w
  if(j<n)b.box(p,eave*.5,-.149,.179,eave,.378,carbonGold,F.silver)
  if(j%2===0){
   b.box(p,eave*.523,-.319,.159,eave*.961,.495,nickel,F.silver)
   b.panel(p,eave*.538,-.581,.054,eave*.789,0,satin,F.strip)
  }
 }
 for(let i=0;i<=4;i++){
  const h=storey*i
  b.box(0,h-.044,-.298,w+.14,.463,.833,carbonBlue,F.fascia)
  b.box(0,h+.203,-.409,w+.27,.137,.974,bronze,F.silver)
  b.panel(0,h-.142,-.745,w,.058,0,i===4?champagne:nickel,F.strip)
 }
 b.box(0,eave-.237,-.535,w+.223,.512,1.269,frame,F.silver)
 b.panel(0,eave-.102,-1.184,w+.191,.182,0,champagne,F.strip)
 if(!face)return
 ribbon(b,w)
 // Tall pylon with machined figures, just above the first storey.
 const x=w*.388,y=4.213
 b.box(x,y,-.764,4.321,7.716,1.591,carbonBlue,F.fascia)
 b.panel(x,y,-1.586,4.117,7.413,0,0x20242e,F.darkGlass)
 for(const i of [-1,1]){
  const d=x+i*2.184
  b.box(d,y,-1.532,.151,7.472,.239,bronze,F.brass)
  b.panel(d,y,-1.678,.069,6.812,0,champagne,F.led)
 }
 bigDigits(b,x,y+.216,-1.592,false,1.193)
 b.panel(x,y-2.651,-1.599,2.684,.064,0,vermillion,F.led)
}

// Visibility and navigation still see the same single envelope(s) as the
// generic tower renderer. All raised blades are attached above headroom.
export function exchangeFrame(b:Batch,t:Tower,w:number,yaw:number){
 const h=t.h-t.base
 if(t.id===louvers)seventyOne(b,w,w>60&&yaw<0)
 if(t.id===agency)seventySeven(b,w,yaw,t.base)
 if(t.id===shaft||t.id===stepBlock){
  const core=t.id===shaft
  const n=Math.max(1,Math.round(w/2.259))
  for(let j=0;j<n;j++){
   const u=(j/n-.5)*w
   b.box(u,h*.5,-.261,.154,h,.572,core?0x60737b:nickel,F.silver)
   if(j===0)b.panel(u,h*.5,-.565,.101,h,0,ice,F.strip)
  }
  b.box(0,h-.757,-.21,w+.328,1.697,.949,carbonBlue,F.fascia)
  b.panel(0,h-.266,-.718,w,.298,0,silk,F.led)
  for(let f=0;f<h-2;f+=core?18.85:3.77){
   b.box(0,f+.154,-.314,w+.128,.476,.844,frame,F.silver)
   b.panel(0,f+.247,-.752,w,.127,0,satin,F.strip)
  }
  if(core){
   b.box(w*.361,h*.5,-.229,1.963,h,1.092,carbonBlue,F.fascia)
   for(let j=0;j<4;j++){
    const p=w*.361+(j-1.5)*.391
    b.box(p,h*.5,-.714,.211,h,.537,j===0?bronze:nickel,F.silver)
   }
  }
 }
}

// A hanging garden breaks up the structural rhythm, with a safety rail,
// a return curb behind the planter and draping climbers on the exposed side.
function terrace(b:Batch,g:Batch,x:number,y:number,w:number,rng:RNG,parapet=false){
 const depth=parapet?.866:1.676
 b.box(x,y-.273,-depth*.469,w,.68,depth*1.09,ink,F.fascia)
 b.box(x,y-.068,-depth,w,.152,.188,satin,F.silver)
 b.panel(x,y-.481,-depth*1.02,w-.09,.068,0,parapet?ice:champagne,F.strip)
 b.box(x,y+.393,-depth*.469,w,1.196,.068,0x366679,F.darkGlass)
 b.box(x,y+1.041,-depth*.469,w,.067,.088,satin,F.brass)
 for(let j=-w*.5+.124;j<w*.5;j+=1.929)b.box(x+j,y+.448,-depth*.526,.065,1.21,.126,frame,F.silver)
 for(let j=-w*.5+.493;j<w*.5-.166;j+=rng.range(.762,1.36)){
  const length=rng.range(.759,1.57)
  garden(g,x+j,y+.061,-depth*.829,length,rng,rng.pick([4,10,12]))
  if(rng.chance(.66)){
   const h=rng.range(.927,1.88)
   spray(g,[x+j,y-h,-depth*1.124],-1.57,rng.range(.84,2.441),h+.38,-.23,5,0xc0cd97,rng.chance(.5),true)
  }
  if(rng.chance(.173))garden(g,x+j,y+.19,-depth*.616,length*1.82,rng,11)
 }
}
type StreetEdge={b:Batch;t:Batch;leaves:Batch;words:Lettering}
export function roofPlanting(p:StreetEdge,t:Tower,x:number,z:number,y:number,yaw:number,w:number){
 const {b,leaves:g,words,t:n}=p
 const r=new RNG(t.seed)
 const front=Math.abs(yaw+1.014)<.083
 if(!front&&t.id!==louvers)return
 b.place(x,y,z,yaw,()=>g.place(x,y,z,yaw,()=>n.place(x,y,z,yaw,()=>{
  if(t.id===agency&&w>41){
   terrace(b,g,-.259*w,t.h+.12,.453*w,r,true)
   terrace(b,g,.18*w,t.h+.094,.291*w,r,true)
   for(const s of [-1,1])terrace(b,g,s*w*.39,16.77,.177*w,r)
   words.name(n,'GOLDEN SHOE',w*.388,7.263,-1.612,2.68,.37,0,sun)
   words.name(n,'ROBINSON 77',w*.388,11.199,-1.612,3.5,.512,0,champagne)
   // Charcoal fins above the double doors. The edge follows the same
   // equation as the ribbon, leaving a narrow open service slot behind.
   for(let j=-31;j<=31;j++){
    const u=j/31
    const {y:base,h}=fold(u*.61),low=t.base+base+h+.109
    const high=16.37
    if(high<=low+.813)continue
    const f=u*w*.305
    b.box(f,(low+high)*.5,-.619,.116,high-low,.694,j%4===0?bronze:carbonGold,F.silver,u*.34)
    if(j%8===0)b.panel(f,(low+high)*.5,-.979,.063,high-low,0,champagne,F.strip)
   }
  }else if(t.id===louvers){
   if(w<40){
    terrace(b,g,0,t.base+storey*2,w*.872,r)
    terrace(b,g,w*.151,t.base+storey*6,w*.648,r)
    return
   }
   terrace(b,g,w*.287,t.base+storey*4,w*.388,r)
   terrace(b,g,-w*.329,t.base+storey*6,w*.303,r)
   terrace(b,g,-w*.053,t.base+storey*10,w*.822,r)
   if(!front)return
   const u=-w*.417,v=t.base+storey*1.071
   b.box(u,v,-.694,5.81,7.774,1.528,carbonBlue,F.fascia)
   b.box(u,v,-1.45,5.633,7.664,.083,0x305164,F.darkGlass)
   for(const dx of [-2.8,2.8]){
    b.box(u+dx,v,-1.431,.154,7.66,.318,satin,F.silver)
    b.panel(u+dx,v,-1.606,.059,7.414,0,mist,F.strip)
   }
   bigDigits(b,u,v+.533,-1.498,true,1.662)
   words.name(n,'SEVENTY ONE',u,v-1.981,-1.561,4.034,.564,0,ice)
   b.panel(u,v-2.827,-1.518,3.57,.097,0,sun,F.strip)
   const axis=u-3.28
   b.box(axis,v,-1.126,.987,7.674,2.138,carbonBlue,F.fascia)
   b.panel(axis,v,-2.216,.123,7.431,0,sun,F.led)
   for(const k of [-1,1]){
    const dir=k*Math.PI*.5
    n.panel(axis+.513*k,v,-1.193,1.816,7.572,dir,frame,F.fascia)
    for(let j=0;j<3;j++){
     n.panel(axis+.537*k,v+j*.412+2.177,-1.193,1.369,.116,dir,j===0?sun:ice,F.led)
    }
    words.name(n,'71 ROBINSON',axis+.55*k,v-.165,-1.193,1.766,.381,dir,ice)
   }
  }
 })))
}
