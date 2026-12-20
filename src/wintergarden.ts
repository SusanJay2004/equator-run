import {Batch,Ink,S,V,between} from './geometry'
import {abs,cos,sin,lerp,TAU,max,min,clamp,RNG} from './math'
import {berth,beam,gang,gangHeight,decks,opening,stairB,flightPad,basin,skiff,aftBoat} from './liner'
import {Shipyard,white,pearl,navy,putty,brass,cham,warm,red,orange,lagoon,teal,lemon,oak,burl,deep,cyan,steel,wine,banister,crossSection,pennant,edgeStrip} from './shipyard'

const half=Math.PI*.5,sides=[-1,1],level=decks[1],sky=decks[2]

function conservatory(q:Shipyard){
 const {keel:b,trim:t,room:r,fine:f,glass}=q
 const y=sky+5.681
 // An elliptical lantern emerges from the ballroom's rectangular cornice.
 // Bias the glazing joints in opposite directions to make the diamond ribs.
 const n=32,m=7
 const p=(i:number,k:number):V=>{
  const a=TAU*(i+.5*k)/n,angle=k*1.42/m
  return [13.915*cos(a)*cos(angle),y+6.72*sin(angle),8.89*sin(a)*cos(angle)]
 }
 for(let k=0;k<m;k++)for(let i=0;i<n;i++){
  const A=p(i,k),B=p(i+1,k),C=p(i+1,k+1),D=p(i,k+1)
  glass.quad(A,B,C,D)
  b.beam(A,D,.113,brass,S.gilt)
  t.beam(B,D,.071,k%2===0?brass:teal,S.gilt)
  if(k%2===0||k===m-1)t.beam(A,B,k%3===0?.174:.086,k%3===0?cham:lagoon,S.strip)
  if(k%2&&i%2)r.oval(...A,.188,.154,.183,warm,S.lamp,7,4)
 }
 for(const a of sides)for(const s of sides){
  const d:V=[13.84*a,y,8.859*s]
  for(let i=0;i<8;i++){
   const j=i+(a>0?s>0?0:24:s>0?8:16)
   b.tri(d,p(j,0),p(j+1,0),teal,S.flute)
  }
 }
 t.cyl(0,y+6.622,0,2.18,.369,teal,S.marine,24)
 t.cyl(0,y+6.83,0,1.947,.072,cyan,S.strip,24)
 b.cyl(0,y+6.952,0,1.836,.331,brass,S.gilt,24,1.013)
 b.oval(0,y+7.531,0,.701,.821,.701,lemon,S.lamp,14,9)
 b.cyl(0,y+8.65,0,.157,2.88,brass,S.gilt,10,.045)
 for(const s of sides){
  for(const [k,c] of [[0,navy],[.147,brass],[.277,teal],[.511,cyan],[.596,navy]]){
   const h=c===cyan?.091:c===brass?.142:.226,d=.514+k*.604
   const mat=c===cyan?S.strip:c===brass?S.gilt:S.marine
   b.box(0,y-.53+k,8.842*s,27.965+.577*k,h,d,c,mat)
   b.box(13.788*s,y-.53+k,0,d,h,18.063+.577*k,c,mat)
  }
  for(const a of sides){
   const x=13.618*s,z=8.696*a
   b.cyl(x,sky+2.929,z,.343,5.862,teal,S.flute,9)
   t.cyl(x,y+.635,z,.313,1.571,brass,S.gilt,10,.105)
   t.oval(x,y+1.337,z,.306,.471,.313,cham,S.lamp)
   r.box(x+.309*s,sky+3,z,.124,4.687,.136,cham,S.strip)
  }
 }
 b.tile(0,sky+.012,0,27.31,17.389,0x192c3c,S.onyx)
 r.tile(0,sky+.028,0,12.799,8.536,0xffffff,S.floorLight)
 for(const s of sides){
  t.box(0,sky+.034,4.39*s,13.061,.062,.193,brass,S.gilt)
  t.box(6.57*s,sky+.034,0,.193,.062,8.972,brass,S.gilt)
  for(const z of [-6.4,6.4]){
   const x=s*8.927
   r.box(x,y-.66,z,2.14,1.763,.876,deep,S.marine)
   r.box(x,y-.62,z-Math.sign(z)*.451,1.989,1.654,.063,0x242632,S.grate)
   for(const a of sides){
    const m=x+a*.503
    f.place(m,y-.64,z-Math.sign(z)*.498,0,()=>{
     f.ring([0,0,0],.437,.058,brass,S.gilt,22,true)
     f.oval(0,0,0,.263,.263,.137,deep,S.machined)
    })
   }
  }
  for(let i=0;i<11;i++){
   const z=7.671*s,x=(i-5)*1.342,h=(1+sin(i*4))*.261+1.75
   r.box(x,y-h*.45,z,.056,h,.061,brass,S.gilt)
   r.oval(x,y-h,z,.204,.459,.196,i%2?cyan:warm,S.strip,8,4)
  }
 }
 // A faceted mirrorball is hung well clear of the playable floor.
 r.cyl(0,y+3.739,0,.078,6.461,brass,S.gilt,7)
 const pos=(j:number,k:number):V=>{
  const u=TAU*j/32,v=Math.PI*(k/16-.5)
  return [1.247*cos(u)*cos(v),y-.212+1.247*sin(v),1.247*sin(u)*cos(v)]
 }
 const rng=new RNG(133754)
 for(let k=0;k<16;k++)for(let j=0;j<32;j++){
  const light=rng.chance(.104)
  r.quad(pos(j,k),pos(j,k+1),pos(j+1,k+1),pos(j+1,k),rng.pick([cham,cyan,white,0xff93b6]),light?S.lamp:S.chrome)
 }
 for(const k of [0,1,2])t.ring([0,y+1.197+k*.472,0],3.593+k*.375,.077,k===1?cyan:cham,S.strip,48)
}
function wheelhouse(q:Shipyard){
 const {keel:b,trim:t,room:r,fine:f}=q
 const y=sky+5.737
 const shape=[[43.217,-8.58],[45.612,-11.343],[55.946,-11.997],[62.624,-9.68],[63.433,-6.31],[63.433,6.31],[62.624,9.68],[55.946,11.997],[45.612,11.343],[43.217,8.58]]
 for(let i=0;i<shape.length;i++){
  const a=shape[i],z=shape[(i+1)%shape.length]
  const p=(a:number[],h=0):V=>[a[0],y+h,a[1]]
  b.tri(p(a,.577),p(z,.577),[53,y+.577,0],pearl,S.marine)
  b.tri(p(a,-.108),p(z,-.108),[53,y-.108,0],0xb0a584,S.onyx)
  b.beam(p(a,.194),p(z,.194),.344,pearl,S.marine,.741)
  t.beam(p(a,-.081),p(z,-.081),.36,lemon,S.strip,.091)
  t.beam(p(a,.226),p(z,.226),.361,brass,S.gilt,.124)
 }
 r.tile(53,sky+.011,0,15.463,17.551,0x132c39,S.onyx)
 for(const s of sides){
  b.box(53.446,sky+.762,8.76*s,16.277,.181,.48,teal,S.marine)
  b.box(60.916,sky+.61,4.391*s,.613,.847,8.92,pearl,S.marine)
  for(const x of [46,48,58.541,60.393]){
   b.beam([x,sky+.482,s*8.92],[x-.564,y,s*(x>58?9.8:11.43)],.176,pearl,S.marine,.36)
  }
  for(let i=0;i<5;i++){
   t.beam([60.936,sky+.811,s*i*2.077],[63.026,y,s*i*2.154],.121,pearl,S.marine,.143)
  }
  r.box(52.949,sky+.033,8.56*s,15.36,.066,.121,lemon,S.strip)
 }
 q.name(62.07,sky+4.977,0,11.295,1.129,half,'T I D E L I N E')
 b.box(61.818,sky+4.984,0,.49,1.275,11.552,navy,S.marine)
 // Helm and brass binnacle. There is space to step up between the consoles.
 q.place(60.53,sky,0,-half,()=>{
  t.box(0,.656,0,2.512,1.311,.579,deep,S.flute)
  t.box(0,1.297,0,2.588,.149,.63,brass,S.gilt)
  r.cyl(0,1.451,0,.357,.26,brass,S.gilt,14,.315)
  r.oval(0,1.579,0,.291,.223,.291,0xcaf2d3,S.window,10,5)
  f.ring([0,1.147,-.553],.649,.083,burl,S.marine,32,true)
  for(let i=0;i<8;i++){
   const a=i*TAU/8
   f.tube([0,1.147,-.553],[.841*cos(a),1.147+.841*sin(a),-.553],.037,brass,S.gilt,7,.043)
  }
  f.tube([0,1.147,0],[0,1.147,-.62],.108,brass,S.gilt,9)
 })
}
function waterline(q:Shipyard){
 const {trim:t,room:r,fine:f}=q
 // Air operations at the stern.
 const x=flightPad.x-berth.x
 t.cyl(x,level+.011,0,11.164,.044,0x365365,S.marine,56)
 t.ring([x,level+.052,0],9.74,.229,0xfbc466,S.strip,52)
 t.ring([x,level+.053,0],10.568,.092,cham,S.strip,52)
 t.tile(x,level+.065,0,1.014,4.372,white,S.strip)
 for(const s of sides)t.tile(x,level+.064,2.037*s,7.15,.962,white,S.strip)
 for(let i=0;i<24;i++){
  const a=i*TAU/24,u=x+10.931*cos(a),v=10.931*sin(a)
  r.cyl(u,level+.11,v,.161,.176,deep,S.marine,7)
  r.cyl(u,level+.244,v,.111,.149,i%3?cyan:red,S.lamp,7,.089)
  r.tile(x+10.171*cos(a),level+.056,10.171*sin(a),.359,.597,pearl,S.strip,a)
 }
 // An infinity pool with a lane mosaic, grab rails and recessed perimeter light.
 const {x:u,z,w,d}=basin
 t.tile(u,level+.051,z,w,d,0x49b6bd,S.pool,0,[0,0,1,1])
 for(const s of sides){
  for(const k of [0,.476]){
   const c=k?0xefd4ad:cyan
   r.box(u,level+.041,(d*.5+k)*s,w+2*k,.073,k?.822:.17,c,k?S.onyx:S.strip)
   r.box(u+s*(w*.5+k),level+.041,0,k?.822:.17,.073,d+2*k,c,k?S.onyx:S.strip)
  }
  for(const j of sides){
   const x=u+4.86+j*.434
   const ladder=(a:number):V=>[x,level+.462+.391*sin(a),(d*.5+.034+.388*cos(a))*s]
   for(const a of [0,Math.PI]){
    const p=ladder(a)
    r.cyl(x,level+.25,p[2],.046,.572,steel,S.chrome,7)
   }
   edgeStrip(f,Array.from({length:14},(_,k)=>ladder(Math.PI*k/13)),.099,steel,S.chrome)
  }
  for(let j=0;j<4;j++){
   const p=64.721+j*4.17
   r.box(p,level+.063,s*9.461,2.047,.059,.349,0x86a4ad,S.grate)
  }
 }
 // Fender gate, tender boarding platform and rescue davits.
 const a=aftBoat.x-berth.x
 const y=decks[0]
 q.place(a,y,17.961,Math.PI,()=>{
  for(const s of sides){
   t.cyl(s*2.43,1.972,0,.194,3.932,pearl,S.marine,10)
   r.cyl(s*2.43,4.031,0,.216,.22,cyan,S.lamp,10)
   r.cyl(s*2.43,.466,0,.254,.81,navy,S.marine,9)
   r.beam([s*2.43,3.661,0],[s*2.43,4.051,-5.239],.251,pearl,S.marine)
   r.beam([s*2.43,1.917,0],[s*2.43,4.051,-5.239],.096,steel,S.railSteel)
   r.box(s*2.43,-.743,-5.24,.059,9.51,.058,steel,S.railSteel)
   f.ring([s*2.43,1.36,.103],.491,.113,orange,S.marine,21,true)
  }
  t.box(0,3.34,0,4.884,1.061,.263,navy,S.marine)
  q.name(0,3.338,.147,4.706,.878,Math.PI,'接 驳 快 艇','L A U N C H    /    0 1')
  r.box(0,-7.208,-4.674,6.88,.492,3.31,teal,S.marine)
  r.box(0,-6.929,-4.674,6.877,.105,3.364,oak,S.teak)
  r.box(0,-6.937,-6.36,6.73,.067,.073,cyan,S.strip)
  for(let i=0;i<18;i++)r.box(0,-6.762+i*.367,-4.194,1.723,.083,.112,steel,S.machined)
  for(const s of sides)r.box(s*.872,-3.573,-4.194,.098,7.1,.098,steel,S.machined)
 })
}
function wayfinding(q:Shipyard){
 const {room:r,trim:t,fine:f}=q
 // Freestanding cross-deck directions. The two headings can be read while
 // running either way along the central carpet.
 for(const s of sides)for(const floor of [0,1]){
  const y=decks[floor],x=(floor?22.971:24.04)*s
  q.place(x,y,0,s*half,()=>{
   const width=floor?4.81:6.84
   r.box(0,4.696,0,width,.882,.223,navy,S.marine)
   r.box(0,4.241,0,width,.045,.253,cham,S.strip)
   for(const a of sides)r.box(a*(width/2-.221),5.379,0,.071,.612,.086,brass,S.gilt)
   const dir=s<0
   const legend=floor?(dir?'飞 行 甲 板':'天 际 泳 池'):(dir?'船 尾  ·  快 艇':'船 头  ·  观 潮')
   const en=floor?(dir?'B   /   H E L I P A D':'B   /   S K Y   P O O L'):(dir?'A   /   L A U N C H':'A   /   B O W')
   q.name(0,4.673,.123,width-.12,.874,Math.PI,legend,en)
   q.name(0,4.673,-.123,width-.12,.874,0,floor?'大 堂    ↓    A':'星 潮 大 堂',floor?'G R A N D    S T A I R S':'A   /   A T R I U M')
  })
 }
 for(const s of sides)for(const a of sides){
  q.place(26.534*s,level,stairB.z*a,s*half,()=>{
   t.box(0,4.371,0,4.123,.941,.224,teal,S.marine)
   q.name(0,4.379,.121,4.005,.871,Math.PI,'舞 厅  ·  驾 驶 台','C   /   U P P E R   D E C K')
   for(const c of sides)r.box(c*1.927,5.242,0,.093,1.016,.083,brass,S.gilt)
  })
 }
}
export function terrace(q:Shipyard){
 conservatory(q)
 wheelhouse(q)
 waterline(q)
 wayfinding(q)
}
