import {Batch,V,unit} from '../geometry'
import {sin,cos,RNG,TAU} from '../math'
import {Studio} from './atelier'
import {F} from './fabric'
import {L} from './optics'
import {pi} from './loft'
import {backWall} from './boutique'
import {ceiling,edges} from './buildings'
import {garden} from './trees'

const pearl=0xe3e3dd,gold=0xdaa875,iron=0x283440,cap=0xc5bca6,ice=0x99deff,warm=0xffda99,bronze=0x897154
const metal=0x778493,taupe=0x98836a,coal=0x17242b
export const links=[827847308,827847309] as const
const floor=193/55

export const centres=[[903.544,363.324,.607],[961.33,264.04,.442],[1000.3,171.47,.271]]
export function hotelForm(index:number){
 const west=[-17.502,-19.121,-18.613][index]
 const depth=[14.826,14.516,12.584][index]
 const offset=west+depth
 const base=[34.661,31.827,13.293][index]-offset-.34-depth
 const side=(y:number)=>offset+.34+base*Math.max(0,1-y/84.8)**1.427
 // On Tower 3 the two half-slabs end at different points above the
 // driveway. It is also the narrowest of the three lobby sections.
 const bay=0,garden=[-.689,-.722,-4.112][index]
 const span=[56.911,60.117,46.488][index]
 const span2=[56.193,59.451,54.29][index]
 return {west,depth,offset,base,side,bay,garden,span,span2}
}
function window(q:Studio,a:V,b:V,c:V,d:V,i:number,j:number,f=250,n?:V){
 q.g.quad(a,b,c,d,0x617581,f,[i+.012,j+.012,i+.988,j+.988],n)
}
function wing(q:Studio,index:number,east:boolean){
 const {b}=q,{west,depth,bay,garden:gardens,span,span2,side}=hotelForm(index)
 const shift=east?gardens:bay,z0=shift-(east?span2:span)*.5,z1=2*shift-z0
 const s=east?1:-1
 const r=depth,panels=index===2?14:16
 const edge=(y:number,add=0)=>(east?side(y):west)+add
 const pane=(y:number,add=0)=>edge(y,east?r+add:-add)
 const wid=(z1-z0)/panels
 const point=(y:number,i:number,addon=0):V=>[pane(y,addon),y,z0+wid*i]
 const seed=251+index*27+(east?100:0)
 const plants=new RNG(seed)
 for(let level=0;level<55;level++){
  const lo=!level?-.431:floor*level,hi=floor*(level+1),dx=pane(hi)
  // A continuous strip of glazing faces the inner volume. Illuminated
  // horizontal floors stay visible through the tapering atrium.
  if(level<25){
   const offset=east?0:r
   const x0=edge(lo,offset),x1=edge(hi,offset)
   const n=unit([-s,(x1-x0)*s/(hi-lo),0])
   for(let j=0;j<8;j++){
    const a=z0+(z1-z0)*j/8,z=a+(z1-z0)/8
    window(q,[x0,lo,a],[x0,lo,z],[x1,hi,z],[x1,hi,a],seed+j,level+153,level%4===0?247:250,n)
   }
   b.box(x1-.218*s,hi,shift,.784,.286,z1-z0,pearl,F.silver)
   if(!(level%2))b.box(x1-.613*s,hi-.018,shift,.105,.118,z1-z0,warm,F.strip)
  }
  // Rooms look across Marina Bay to the west and out over hotel
  // balconies to the east. Project each room into its own glass pane.
  if(level>=3){
   const n=unit([s,s*(pane(lo)-pane(hi))/(hi-lo),0])
   for(let i=0;i<panels;i++){
    const u=east?i+1:i,v=east?i:i+1
    window(q,point(lo,u),point(lo,v),point(hi,v),point(hi,u),seed+i,level*2+31,250,n)
   }
  }
  const inBand=level===2||level%10===4
  if(level<2)continue
  const radius=east?1.69:inBand?.869:.416
  b.box(dx+s*radius*.344,hi,shift,radius,.24,z1-z0+.21,east?pearl:metal,F.silver)
  if(east){
   for(const z of [z0+.381,z1-.381])b.box(dx+.85,hi-1.706,z,1.876,3.452,.209,pearl,F.silver)
   b.box(dx+1.297,hi+.513,shift,.167,1.017,z1-z0,0x809498,F.darkGlass,0,false)
   b.box(dx+1.292,hi+1.045,shift,.228,.127,z1-z0,pearl,F.silver,0,false)
   if(level%3===0&&level<54)for(let j=0;j<6;j++){
    const z=z0+2.118+(j+plants.next()*.411)*((z1-z0)-4.32)/6
    garden(q.leaves,dx+.992,hi+.362,z,plants.range(1.01,1.536),plants)
   }
  }
  if(inBand)b.box(dx+s*radius*.837,hi+.052,shift,.182,.106,z1-z0+.291,warm,F.skyline,0,false)
 }
 // Ribs are continuous where the bay facade is flat. Split those on
 // the curved garden elevation until the two towers meet.
 for(let i=0;i<=panels;i++){
  const xtra=east?.126:.338,large=!(i%4)
  const count=east?9:1
  for(let j=0;j<count;j++){
   const lo=j?Math.min(193,10.521+j*9.26):10.521,hi=!east||j===count-1?193:lo+9.26
   b.beam(point(lo,i,xtra),point(hi,i,xtra),east?.182:.713,pearl,F.silver,east?.219:.206)
   if(large&&!east)b.beam(point(lo,i,.843),point(hi,i,.843),.239,index===1?ice:warm,F.skyline,.373)
  }
 }
 // The ends are solid shear walls. Use alternating smooth and recessed
 // panels interrupted by a service line and gold reveals near the edges.
 for(const sign of [-1,1]){
  const z=sign<0?z0:z1
  const place=(x:number,y:number,d=0):V=>[edge(y,x),y,z+sign*d]
  for(let j=0;j<24;j++){
   const y0=j===0?-.416:j*193/24,y1=(j+1)*193/24
   b.quad(place(0,y0),place(r,y0),place(r,y1),place(0,y1),pearl,F.shell,[0,y0,r,y1],[0,0,sign])
   for(const k of [1.261,r-1.261]){
    b.beam(place(k,y0,.058),place(k,y1,.058),.136,gold,F.brass)
   }
   const k=east?r-.196:.196
   b.beam(place(k,y0),place(k,y1),.418,0xf0ece2,F.silver,.887)
   b.beam(place(k,y0,.457),place(k,y1,.457),.189,warm,F.skyline)
  }
 }
 const x=edge(193)+r*.5
 b.box(x,194.554,shift,r-.773,4.672,z1-z0-1.872,0x3d525e,F.glass)
 b.box(x,191.903,shift,r+.18,1.926,z1-z0+.32,bronze,F.silver)
 b.box(x,192.89,shift,r+.361,.311,z1-z0+.49,warm,F.skyline)
 for(let i=0;i<panels;i++){
  const z=z0+.5*wid+i*wid
  b.box(pane(193,-.366),195.119,z,.307,4.477,.257,taupe,F.silver)
  if(i%2===0)b.box(pane(193,-.167),195.041,z,.109,3.607,.158,warm,F.strip)
 }
}

// The glass shell is separate from the geometry it encloses. Bake the
// tangent-frame positions into one transparent draw for the three hotels.
function glaze(q:Studio,pane:Batch,w:number,bottom:number,top:number,x:number,z:number,c:number,coat:number,lean=0){
 const pt=(d:number,h:number,r:number)=>q.b.pos([x+d,h,z+r])
 pane.quad(pt(w*.5,bottom,0),pt(-w*.5,bottom,0),pt(-w*.5,top,lean),pt(w*.5,top,lean),c,coat)
}
function ground(q:Studio,pane:Batch,index:number,east:boolean){
 const {b,g,sign}=q,{west,depth,span,span2,side,bay,garden:gardens}=hotelForm(index)
 const x=east?side(0)+depth:west,z=east?gardens:bay
 const width=east?span2:span
 const h=floor*3,lean=east?side(0)-side(h):0
 const name=['TOWER   1','TOWER   2','TOWER   3'][index]
 const rng=new RNG((east?125:347)+index)
 const frame=east?pi*.5:-pi*.5
 const tint=index===1?ice:warm
 q.place(x,0,z,frame,()=>{
  const d=7.662
  b.box(0,.056,d*.5,width,.192,d,0x918576,F.tiles)
  b.box(0,h-.102,d*.5,width,.161,d+.133,0x70513a,F.deck)
  b.box(0,3.291,d,width+.131,6.912,.237,coal,F.stone)
  const suite=[19,8,3,14,16,0,21,20,10,18]
  const n=index===2?5:7
  for(let i=0;i<n;i++){
   const span=width/n,u=span*((i+.5)-n*.5)
   const mid=i===(n-1)*.5
   backWall(g,mid?12:suite[(i*(east?7:3)+(east?4:1)+index*13)%suite.length],u,3.169,d-.184,span-.411,6.083,false,0xd7b799)
   b.box(u-span*.5,4.937,d-.481,.584,10.6,1.758,0x8e7769,F.stone)
   b.box(u-span*.5,4.999,d-1.38,.183,9.987,.131,gold,F.strip)
   b.box(u,6.578,d-.987,span,.447,2.351,metal,F.silver)
   b.box(u,6.781,d-2.135,span,.153,.175,tint,F.strip)
   for(let k=0;k<2;k++)g.panel(u+span*.5*(k-.5),8.529,d-.683,span*.5+.116,3.943,0,0x8a7461,247,[33+i+.01,30+k+.01,33+i+.99,30+k+.99])
   if(mid||i===n-1){
    b.box(u,1.017,4.798,4.673,1.751,1.547,0x664939,F.wood)
    b.box(u,.521,3.977,4.714,.119,.092,pearl,F.strip)
    b.box(u,1.928,4.771,4.788,.142,1.649,gold,F.brass)
    if(!mid||index!==2||east)q.w.name(sign,mid?name:'S A N D S',u,1.139,3.958,3.192,.488,0,tint)
   }else{
    b.box(u,1.022,4.358,3.152,1.197,1.193,i%2?0xa17858:0x364955,F.cloth)
    b.box(u,1.569,4.822,3.173,1.068,.487,i%2?0xbb946a:0x47526a,F.cloth)
    b.cyl(u-2.073,.725,4.557,.616,1.361,taupe,F.stone,10,.802)
    for(let k=0;k<4;k++)garden(q.leaves,u-2.089+.2*cos(1.9*k),1.381,4.557+.42*sin(1.9*k),rng.range(1.31,2.596),rng)
   }
   if(i%2===0)q.light(u,4.197,3.617,9.643,0xffcb81,1.148)
   for(const side of [-1,1]){
    const offset=u+side*span*.194
    b.cyl(offset,h-1.931,4.185,.077,4.137,gold,F.brass,6)
    b.cyl(offset,6.683,4.185,.631,1.095,0xffc98b,F.strip,8,.408)
   }
  }
  const panels=index===2?16:20
  for(let j=0;j<=panels;j++){
   const dx=width*(j/panels-.5)
   if(j<panels)glaze(q,pane,width/panels+.021,.144,h,dx+width/panels*.5,0,0x9dbac9,16,lean)
   b.beam([dx,-.066,-.103],[dx,h+.102,lean-.103],.194,taupe,F.silver,.153)
   if(j%4===0){
    b.beam([dx,.016,-.117],[dx,h,lean-.117],.556,pearl,F.silver,.563)
    b.beam([dx,.147,-.435],[dx,h,lean-.435],.098,gold,F.brass,.091)
    b.box(dx,.349,0,.735,.719,.804,iron,F.stone)
   }
  }
  b.box(0,.169,0,width,.348,.477,coal,F.silver)
  b.box(0,3.454,lean*.328,width,.144,.23,taupe,F.silver)
  b.box(0,6.731,lean*.64,width,.151,.314,iron,F.silver)
  if(!east){
   b.box(0,10.043,-.766,width,.93,1.681,0xb4ae9d,F.silver)
   b.box(0,9.887,-1.609,width,.179,.135,tint,F.skyline)
   b.box(0,5.517,-2.78,width-.351,.458,5.869,iron,F.fascia)
   b.box(0,5.346,-5.561,width-.369,.132,.117,gold,F.brass)
   b.box(0,5.249,-5.346,width-.591,.096,.108,tint,F.strip)
   const u=index===2?-12.976:0
   b.box(u,6.821,-5.426,15.839,2.413,.675,coal,F.fascia)
   q.w.name(sign,name,u,6.832,-5.841,10.156,1.483,0,warm)
   const n=index===2?6:8
   for(let i=0;i<=n;i++){
    const dx=(i/n-.5)*(width-2.857)
    b.beam([dx,5.69,-5.174],[dx,9.838,-.336],.124,cap,F.silver)
    b.beam([dx,5.117,-4.971],[dx,5.117,-.133],.156,bronze,F.silver,.305)
    if(i%2===0)q.light(dx,4.848,-4.371,12.481,0xffd8a1,1.027)
   }
  }
 })
}
function atrium(q:Studio,pane:Batch,index:number){
 const {b,leaves}=q
 const {west,offset,depth,side,base,span,bay,garden:gardens,span2}=hotelForm(index)
 const r=new RNG(961+index*43)
 const lo=Math.max(bay-span*.5,gardens-span2*.5)
 const hi=Math.min(bay+span*.5,gardens+span2*.5)
 const x=offset+base*.5,z=(hi+lo)*.5,width=base+.34
 b.box(x,.039,z,width+.921,.166,hi-lo+.434,0xa69982,F.tiles)
 b.box(offset+.092,137.462,0,1.092,111.239,span-4.817,0x555960,F.silver)
 for(const sign of [-1,1]){
  const edge=sign===1?hi-.472:lo+.472
  const px=(i:number,y:number):V=>[offset+i*(side(y)-offset),y,edge]
  const count=Math.max(2,Math.ceil(width/2.691))
  for(let j=0;j<18;j++){
   const h=j*4.695,h1=h+4.695
   const a=px(0,h),c=px(1,h1),u=px(1,h),d=px(0,h1)
   pane.quad(b.pos(a),b.pos(u),b.pos(c),b.pos(d),0x80afc3,index===2?36:21)
   b.beam(a,u,j%2===0?.29:.157,iron,F.silver,.207)
   if(!(j%3))b.box((u[0]+offset)*.5,h+.104,edge+sign*.134,u[0]-offset,.119,.119,gold,F.strip)
   b.beam(u,c,.348,taupe,F.silver)
   for(let i=1;i<count;i++){
    const v=i/count,top=px(v,h1),from=px(v,h)
    b.beam(from,top,.123,cap,F.silver)
    if(!(j%3)){
     const behind:V=[from[0],h+.52,from[2]-sign*.726]
     b.beam(behind,from,.093,taupe,F.silver)
     b.beam(behind,px(v,h+1.793),.079,metal,F.silver)
    }
   }
  }
  if(width>10){
   const m=offset+width*.433
   q.place(m,0,edge,sign===1?pi:0,()=>{
    b.box(0,3.478,-.461,10.842,.659,1.361,iron,F.silver)
    b.box(0,3.196,-1.101,10.536,.104,.119,warm,F.strip)
    for(let j=-2;j<=2;j++){
     b.box(j*2.425,1.584,-.343,.119,3.211,.147,gold,F.brass)
     if(j!==0)b.box(j*2.428-Math.sign(j)*.368,1.379,-.496,.079,1.14,.154,cap,F.silver)
    }
    q.light(0,3.021,-1.297,9.726,warm,1.215)
   })
  }
 }
 for(let j=0;j<7;j++){
  const z0=lo+3.122+(hi-lo-6.244)*j/6
  const u=x+base*.254*(j%2===0?-1:1)
  b.cyl(u,.983,z0,1.167,2.119,iron,F.silver,11,1.641)
  b.cyl(u,1.899,z0,1.674,.133,gold,F.strip,11)
  for(let k=0;k<6;k++)garden(leaves,u+.764*cos(k*2.31),1.971,z0+.973*sin(k*2.31),r.range(1.735,3.14),r)
  if(!(j%2))q.light(u,4.679,z0,12.643,0xffd4a4,1.037)
 }
 // Delicate hanging rods in the atrium catch the light at different
 // heights. Keep the stainless cables separate from the glowing ends.
 const n=index===2?17:48
 for(let i=0;i<n;i++){
  const t=i/n,j=TAU*t*2.618
  const z0=lo+2.673+t*(hi-lo-5.346)
  const y=7.748+12.633*(.5+.5*sin(t*TAU*1.719))
  const p=offset+width*(.264+.157*cos(j))
  b.cyl(p,(y+34)*.5,z0,.037,34-y,metal,F.silver,4)
  b.cyl(p,y,z0,.127,3.127+1.763*cos(j),i%5?warm:ice,F.strip,6,.073)
 }
 for(let i=0;i<5;i++){
  const u=lo+2.616+(hi-lo-5.232)*i/4
  b.box(x,33.935,u,width+.26,.287,.491,taupe,F.silver)
 }
 b.box(west+depth+width*.27,34.028,z,.423,.316,hi-lo-.187,bronze,F.silver)
}

// The low, curved wing north of Tower 3 encloses a car loop. Build the
// upper plate and the two street-level volumes from the arcade data, so
// the pickup path and the narrow island between the two lanes stay open.
export const northWing=172482919
function northTerminal(q:Studio){
 const {b,g,sign}=q
 for(const t of q.a.cell(1014,82).towers){
  if(t.id!==northWing)continue
  const upper=t.arcade===2
  if(upper){
   ceiling(b,t,t.h,0xb9b5a4,F.tiles)
   ceiling(b,t,4,0x705238,F.deck,true)
  }
  edges(t,(x,z,c,s,w,inside,dist)=>{
   if(w<.104)return
   q.place(x,0,z,Math.atan2(s,c),()=>{
    const m=w*.5
    if(!upper){
     if(w<3.7){
      b.box(m,1.881,0,w,4.387,.174,iron,F.stone)
      return
     }
     const n=Math.ceil(w/5.681),span=w/n
     for(let j=0;j<n;j++){
      const u=(j+.5)*span
      backWall(g,[8,12,9,16,13,19,6,0][(Math.floor(dist)+j)%8],u,1.871,.053,span+.052,4.41,false,0x9eaaa9)
      b.box(u,2.084,0,.123,4.216,.169,metal,F.silver)
      b.box(u-.5*span,1.979,0,.243,4.35,.314,pearl,F.silver)
      b.box(u,3.596,-.173,span,.574,.319,iron,F.fascia)
      b.box(u,3.282,-.337,span-.064,.091,.133,warm,F.strip)
     }
     return
    }
    const n=Math.ceil(w/4.314)
    const pane=w/n
    for(let j=0;j<n;j++){
     const x=(j+.5)*pane,seed=Math.floor(dist)+j
     for(let k=0;k<4;k++){
      const y=6.25+4.5*k
      g.panel(x,y,0,pane+.114,4.513,0,0x466574,k===0?246:250,[seed+.012,183+k+.01,seed+.988,183+k+.99])
     }
     b.box(x-pane*.5,13.106,-.173,.243,18.178,.438,metal,F.silver)
     if(j%3===0)b.box(x-pane*.5,13.213,-.414,.104,17.232,.136,warm,F.strip)
     if(z<110&&j%2===0){
      b.box(x,22.437,1.911,pane*.872,.893,1.847,0x485446,F.stone)
      garden(q.leaves,x,22.741,1.981,1.945,new RNG(seed+998))
     }
    }
    b.box(m,4.51,-.191,w+.341,1.024,.852,iron,F.silver)
    for(const h of [8.419,13,17.61,21.851]){
     b.box(m,h,-.312,w+.517,.627,.877,pearl,F.silver)
     if(h<10||h>20)b.box(m,h-.238,-.86,w+.346,.177,.147,warm,F.skyline)
    }
    if(z>120&&s<-.876&&w>23){
     b.box(m,6.592,-1.091,17.83,2.291,.638,iron,F.fascia)
     q.w.name(sign,z>128?'DROP  OFF':'SKY PARK',m,6.517,-1.453,11.621,1.482,0,z>128?warm:0x8deaff)
    }
   })
  })
 }
 const [x,z,angle]=centres[2]
 q.place(x,0,z,angle,()=>{
  for(const v of [-49.77,-38.51]){
   b.box(-2.311,3.815,v,19.183,.106,.306,ice,F.strip)
   for(let j=0;j<3;j++)q.light(-7.864+6.228*j,3.354,v,7.841,warm,.811)
  }
  for(let i=0;i<=14;i++){
   const t=pi*(i/14-.5),dx=3.481+4.384*cos(t),dz=-44.42+5.427*sin(t)
   b.box(dx,3.823,dz,.223,.118,1.44,ice,F.strip,t*.919)
   if(i%4===2)q.light(dx,3.356,dz,7.626,0x8ad5ff,1.06)
  }
  for(const [z,title] of [[-39.99,'DROP  OFF'],[-52.132,'TAXI']] as const){
   b.box(-10.382,3.005,z,2.617,.774,.256,iron,F.silver)
   q.w.name(sign,title,-10.382,3.005,z+.147,2.216,.458,pi,pearl)
  }
 })
}

function canopy(q:Studio,pane:Batch,index:number){
 const {b,sign}=q
 const north=index===2
 // Sheares Link at the southern end and the off-street loop at the
 // north end have entirely different roadway widths and roof spans.
 q.place(north?-11.46:10.443,0,north?-34.01:26.425,north?-pi*.5:pi,()=>{
  const width=north?25.827:49.693
  const run=north?16.718:21.51
  const p=(t:number,v:number,d=0):V=>{
   const a=sin(t*pi)
   return [(t-.5)*width,6.974+1.183*a-.936*sin(pi*v)+d,2.615-(run-5.793*(1-a))*v]
  }
  const sheets=18
  for(let i=0;i<sheets;i++){
   const u=i/sheets,U=(i+1)/sheets
   for(let j=0;j<6;j++){
    const v=j/6,V=(j+1)/6
    const a=p(u,v),b0=p(U,v),c=p(U,V),d=p(u,V)
    if(i<3||i>=sheets-3)b.quad(a,b0,c,d,0x626054,F.silver)
    else pane.quad(b.pos(a),b.pos(b0),b.pos(c),b.pos(d),0x80a2ad,43)
    b.beam(a,d,.222,pearl,F.silver,.323)
    if(i===sheets-1)b.beam(b0,c,.223,pearl,F.silver,.323)
    b.beam(a,b0,.116,metal,F.silver)
    if(j===5)b.beam(c,d,.393,pearl,F.silver,.517)
    if(i%3===0)b.beam(p(u,v,-.142),p(u,V,-.142),.095,warm,F.strip)
   }
  }
  const n=north?2:3
  for(let j=0;j<=n;j++){
   const t=north?[.179,.52,.876][j]:.094+j*.812/n
   const [x,,z]=p(t,.388)
   b.cyl(x,2.336,z,.613,4.837,pearl,F.silver,9,.311)
   b.cyl(x,.54,z,.857,1.246,coal,F.stone,9,.727)
   b.cyl(x,1.141,z,.761,.154,warm,F.strip,9)
   for(const k of [-1,1])for(const d of [.121,.772])b.beam([x,3.461,z],p(t+k*.085,d),.279,cap,F.silver)
   q.light(x,5.53,z-2.611,14.243,0xffcc91,1.127)
  }
  const y=7.879
  b.box(0,y,-run+2.319,21.133,2.381,1.014,iron,F.fascia)
  b.box(0,y-1.077,-run+2.261,21.194,.121,1.057,gold,F.brass)
  q.w.name(sign,north?'TOWER   3':'MARINA  BAY  SANDS',0,y,-run+1.772,north?10.214:18.72,1.514,0,warm)
 })
}

function connector(q:Studio,i:number){
 const {b,g}=q,t=q.tower(links[i])
 if(!t)return
 let primary=-1
 edges(t,(x,z,c,s,w)=>{if(s<-.732)primary=Math.max(primary,w)})
 const h=t.h,rng=new RNG(23867+i)
 ceiling(b,t,h,0x796d58,F.deck)
 edges(t,(x,z,c,s,w)=>{
  if(w<.152)return
  const yaw=Math.atan2(s,c)
  const end=Math.abs(s)<.729
  q.place(x,0,z,yaw,()=>{
   const n=Math.ceil(w/6.984),size=w/n
   for(let j=0;j<n;j++){
    const dx=(j+.5)*size,v=75+i*11+j
    backWall(g,[6,16,12,22,8,19,0,18,12,10,23][(v+Math.floor(x))%11],dx,2.756,0,size+.117,5.881,false,0xb1b7ae)
    for(let k=0;k<2;k++){
     const level=(h-5.66)/2
     g.panel(dx,5.65+level*(k+.5),0,size+.103,level+.22,0,0xb18e74,247,[v+.01,k+.013,v+.99,k+.99])
    }
    b.box(dx-.5*size,h*.5,-.094,.209,h+.441,.57,metal,F.silver)
    b.box(dx,h*.5,-.063,.114,h+.178,.212,cap,F.silver)
    if(j%3===1)b.box(dx-.5*size,h*.5,-.439,.163,h-.817,.168,warm,F.strip)
    if(!end&&j%2===1)q.light(dx,4.791,-2.642,11.093,0xffcf81,.861)
    if(w>18&&j%2===0){
     b.box(dx,h+.38,.984,size*.759,.839,1.661,iron,F.silver)
     garden(q.leaves,dx,h+.321,.914,2.471+rng.next(),rng)
    }
   }
   b.box(w*.5,h-.433,-.241,w+.21,1.327,.986,pearl,F.silver)
   b.box(w*.5,h-.737,-.803,w-.12,.239,.214,warm,F.skyline)
   b.box(w*.5,5.647,-1.966,w,.467,4.417,metal,F.silver)
   b.box(w*.5,5.495,-4.106,w,.127,.137,ice,F.strip)
   if(w>25&&s<0&&w===primary){
    b.box(w*.5,7.142,-1.799,17.778,2.664,.824,iron,F.silver)
    q.w.name(q.sign,'SANDS   ATRIUM',w*.5,7.142,-2.251,14.727,1.427,0,pearl)
   }
  })
 })
}
export function hotels(q:Studio){
 const pane=new Batch()
 centres.forEach(([x,z,theta],i)=>q.place(x,0,z,theta,()=>{
  for(const east of [true,false]){
   wing(q,i,east)
   ground(q,pane,i,east)
  }
  atrium(q,pane,i)
  if(i!==1)canopy(q,pane,i)
 }))
 for(let i=0;i<2;i++)connector(q,i)
 northTerminal(q)
 q.chunk.static(pane,q.f.laminate,L.glass,11)
}
