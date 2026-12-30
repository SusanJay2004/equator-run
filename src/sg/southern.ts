// A 2070 use for the old container quays. The open ground floors, the
// shade pavilion and the gantries are built with the walkable site mesh.
import type {V} from '../geometry'
import {RNG,TAU} from '../math'
import type {Monuments,Studio} from './atelier'
import {F} from './fabric'
import {tree} from './gardenDeck'
import {garden,spray} from './trees'
import {backWall} from './boutique'
import {table} from './venues/foodHall'
import {stallDish} from './bazaar'
import {quayCounters} from './quayCounters'
import {pierWalks,pierLights,quayStops,quaySites,quayLink,quayCurve,type QuaySite} from './southernPlan'

const cream=0xe5dfce,clay=0xb65238,chalk=0xeef1ed,jade=0x386969,basalt=0x303d43
const warm=0xffcd86,amber=0xf79850,spruce=0x446c49,oak=0xb28a5b
const sides=[-1,1]
function crown(q:Studio,x:number,y:number,z:number,h:number,seed:number,far:boolean){
 const r=new RNG(seed)
 if(!far)return tree(q,[x,y,z],h,r)
 const a=r.next()*TAU
 for(let j=0;j<2;j++)spray(q.leaves,[x,y+h*.31,z],a+j*1.57,h*1.28,h*.87,0,1,0xc4d69a,!!j)
 q.b.box(x,y+h*.29,z,h*.062,h*.6,h*.062,0x61513a,F.bark)
}
function seat(q:Studio,x:number,y:number,z:number){
 const {b}=q
 for(const s of sides)b.box(x+s*.94,y+.153,z,.297,.571,.59,basalt,F.steel)
 for(let j=-2;j<=2;j++)b.box(x,y+.446,z+j*.134,2.61,.094,.122,oak,F.wood)
}
function grove(q:Studio,plot:QuaySite,far:boolean){
 const {w,d,index}=plot,{b}=q,r=new RNG(index*307+51)
 // A cross path through the middle and two parallel sheltered walks.
 const root=(x:number,z:number)=>{
  const [a,y,c]=b.pos([x,0,z])
  return q.a.height.y(a,c)-y
 }
 const count=Math.max(2,Math.round(w/13)),rows=Math.max(2,Math.round(d/16))
 const flat=Math.abs(root(-w*.49,-d*.49))+Math.abs(root(w*.49,d*.49))<.045
 if(flat){
  for(const sx of sides)for(const sz of sides){
   const x=sx*(w*.25+1.12),z=sz*(d*.25+1.06)
   b.box(x,-.108,z,w*.5-5.2,.38,d*.5-5.11,0x789053,F.lawn)
   if(!far)b.box(x,.065,sz*3.584,w*.5-4.96,.16,.39,cream,F.curb)
  }
 }
 for(let j=0;j<rows;j++)for(let i=0;i<count;i++){
  const x=((i+.5+r.range(-.26,.26))/count-.5)*(w-5)
  const z=((j+.5+r.range(-.25,.25))/rows-.5)*(d-5)
  if(Math.abs(x)<5||Math.abs(z)<4.25||r.chance(.128))continue
  const h=r.range(7.8,14.87)
  crown(q,x,root(x,z)-.09,z,h,1307+i+j*count+index*1000,far)
 }
 if(!far)for(const s of sides)for(let x=8;x<w*.46;x+=21){
  const u=s*x,z=2.47*s,y=root(u,z)
  seat(q,u,y,z)
  b.cyl(u+2.26,y+1.915,z,.079,4.27,basalt,F.steel,6)
  b.cyl(u+2.26,y+4.014,z,.442,.115,warm,F.strip,8)
  b.cyl(u+2.26,y+4.123,z,.51,.154,jade,F.paint,8,.26)
  q.light(u+2.26,y+3.94,z,9.64,warm,2.19)
 }
}
// Shade gardens between the former service roads. A winding walk leaves
// a continuous 4.8 m clear path. Breaks in both verges coincide, keeping
// east-west shortcuts across the original wharf.
function meadow(q:Studio,p:QuaySite,far:boolean){
 const {b}=q,{w,d,index}=p
 const r=new RNG(index*977+331)
 const height=(x:number,z:number)=>{
  const [u,y,v]=b.pos([x,0,z])
  return q.a.height.y(u,v)-y
 }
 const curve=(x:number)=>Math.min(7.3,.141*d)*Math.sin(x*.0441+index)+1.058*Math.sin(x*.092-index)
 const edge=(x:number,side:number)=>side*(.448*d+Math.min(.025*d,2.392)*Math.sin(index+side*x*.105))
 const spans=Math.max(2,Math.round(w/66))
 for(let span=0;span<spans;span++){
  const start=w*(span/spans-.5)+2.931,end=w*((span+1)/spans-.5)-2.931
  const segments=Math.ceil((end-start)/(far?6:2.597))
  const rows=Math.max(1,Math.floor(d/23))
  for(const side of sides){
   const paint=r.pick([0x739545,0x8b9e58,0x527039,0x69884d])
   const vertex=(j:number,k:number):V=>{
    const x=start+(end-start)*j/segments
    const soften=Math.max(0.,1.-Math.min(x-start,end-x)*.206)
    const inner=curve(x)+side*(2.48+soften*soften*1.38)
    const z=inner+(edge(x,side)-inner)*k/rows
    return [x,height(x,z)+.059,z]
   }
   for(let j=0;j<segments;j++)for(let k=0;k<rows;k++){
    const a=vertex(j,k),c=vertex(j+1,k),h=vertex(j,k+1),u=vertex(j+1,k+1)
    if(side>0)b.quad(a,h,u,c,paint,F.meadow)
    else b.quad(a,c,u,h,paint,F.meadow)
    if(!far&&(k===0||k===rows-1)){
     if(k===0)b.beam(a,c,.106,cream,F.curb)
     if(k===rows-1)b.beam(h,u,.089,basalt,F.curb)
    }
   }
   // Separate random sequences keep every tree rooted in the same spot
   // in the simplified silhouette and the pedestrian model.
   const sites=Math.max(2,Math.floor((end-start)/11.21))
   for(let k=0;k<rows;k++)for(let j=0;j<sites;j++){
    const x=start+(end-start)*(j+r.range(.221,.779))/sites
    const width=(edge(x,side)-curve(x))*side
    const shift=5.21+Math.max(0,width-7.26)*(k+r.range(.183,.816))/rows
    if(width<6.49||r.chance(.121))continue
    const z=curve(x)+side*shift,h=r.range(7.111,13.27)
    crown(q,x,height(x,z)-.076,z,h,r.int(970007),far)
   }
   if(side!==(span%2?1:-1))continue
   const x=(start+end)*.5,z=curve(x)+side*3.182,y=height(x,z)
   const u=x-2.47,v=curve(u)+side*2.762
   if(!far)seat(q,x,y+.054,z)
   b.cyl(u,y+2.154,v,.094,4.72,jade,F.steel,6,.057)
   b.cyl(u,y+4.423,v,far?.724:.364,far?.619:.225,warm,F.led,7)
   if(!far){
    b.cyl(u,y+4.617,v,.473,.204,jade,F.paint,8,.23)
    q.light(u,y+4.209,v,10.62,warm,2.76)
   }
  }
 }
}
// Physical retail shell with the same rooms, awnings and box fronts as
// the established shopping streets. Wall UVs are in local metres.
function store(q:Studio,w:number,d:number,code:number,far:boolean){
 const {b}=q
 b.box(0,1.75,0,w,4.98,d,basalt,F.stone)
 b.box(0,4.281,0,w+5.591,.413,d+6.489,cream,F.porcelain)
 for(let j=0;j<4;j++)q.place(0,0,0,j*Math.PI*.5,()=>{
  const width=j%2?d:w,z=-(j%2?w:d)*.5
  b.box(0,4.113,z-2.748,width+5.477,.158,.338,oak,F.wood)
  if(far)return
  const count=Math.max(2,Math.round(width/6.5)),step=width/count
  for(let n=0;n<count;n++){
   const x=(n+.5)*step-width*.5,lobby=(n+1)%6===1
   backWall(q.g,lobby?12:(n+code*3+j*4)%23,x,1.881,z-.041,step-.14,3.74,false,0xf6e5c7)
   for(const t of [-.5,0,.5])b.box(x+step*t,1.862,z-.084,.09,4.04,.094,basalt,F.steel)
   b.box(x,3.784,z-.137,step-.41,.071,.24,warm,F.strip)
   if(n%2===0){
    b.box(x,1.86,z-2.25,.34,4.394,.56,cream,F.porcelain)
    b.box(x,.24,z-2.25,.45,.56,.677,basalt,F.stone)
   }
  }
 })
}
function wings(q:Studio,w:number,d:number,h:number,style:number,far:boolean){
 const {b,g}=q
 b.box(0,h*.5,0,w-.09,h,d-.09,basalt,F.stone)
 const shade=[0x81959a,0xa3ada9,0x85abad,0xc5b7a5][style%4]
 for(let j=0;j<4;j++)q.place(0,0,0,j*Math.PI*.5,()=>{
  const span=j%2?d:w,z=-.5*(j%2?w:d)
  g.panel(0,h*.5,z,span,h,0,shade,160+style%12,[0,0,span,h])
  if(far)return
  const n=Math.ceil(span/(j%2?5.77:5.2))
  for(let i=0;i<=n;i++)b.box((i/n-.5)*span,h*.5,z-.232,.294,h,.621,i%3?cream:chalk,F.porcelain)
 })
 b.box(0,h+.176,0,w+1.66,.438,d+1.66,chalk,F.porcelain)
 b.box(0,h+.442,0,w*.85,.114,d*.78,spruce,F.lawn)
 b.box(0,h+1.413,-d*.113,w*.344,2.381,d*.42,basalt,F.shutter)
 if(!far){
  b.box(0,h+2.731,-d*.113,w*.39,.247,d*.46,0x294358,F.solar)
  for(let i=0;i<4;i++)crown(q,(i-1.5)*w*.191,h+.417,d*.261,3.76+1.13*(i%2),style*354+i,far)
 }
}
function homes(q:Studio,p:QuaySite,far:boolean){
 const {w,d,floors,index,use}=p,{b}=q
 const high=use==='garden',shop=use==='arcade',edge=index%2?jade:clay
 const l=w-18,t=Math.min(d-17,shop?36:33),bays=high&&w<66?1:2
 store(q,l,t,index,far)
 const span=l/bays,deck=4.47
 b.box(0,deck,0,l+2.2,.371,t+2.2,edge,F.enamel)
 if(shop){
  const h=floors*3.16
  q.place(0,deck,0,0,()=>wings(q,l-4.9,t-3.84,h,index,far))
  shade(q,l+3,t+3,h+deck+4.138,3,far)
 }else{
  for(let i=0;i<bays;i++){
   const x=(i+.5-bays*.5)*span
   const height=3.16*(floors-(i?index%(high?6:3):0))
   const width=span*(bays===1?.683:.733),depth=t*(high?.676:.826),z=(i-.5)*t*.12
   q.place(x,deck,z,0,()=>{
    wings(q,width,depth,height,index+i,far)
    const step=high?3:2
    for(let j=step;j*3.16<=height+.01;j+=step){
     if(far&&j%6)continue
     const k=3.16*j
     b.box(0,k,0,width+2.89,.351,depth+2.78,cream,F.porcelain)
     if(!far)for(const side of sides){
      const t=side*(depth*.5+1.017),u=(j%3-1)*width*.16
      b.box(u,k+.392,t,width*.55,.66,.649,edge,F.enamel)
      b.box(u,k+.761,t,width*.54,.147,.592,0x567647,F.lawn)
      b.box(0,k-.102,t+side*.404,width+1.798,.054,.055,warm,F.strip)
     }
    }
    if(!far)for(const side of sides){
     const left=(i?1:-1)*width*.4
     b.box(left,height*.489,side*(depth*.5+.572),width*.113,height*.981,.783,chalk,F.porcelain)
     b.box(left,height*.483,side*(depth*.5+.975),width*.039,height*.941,.07,jade,F.titanium)
    }
   })
  }
  if(high&&bays===2){
   const h=deck+3.16*Math.floor(floors*.58)
   b.box(0,h,0,span*.6,.739,t*.323,cream,F.porcelain)
   b.box(0,h+1.71,0,span*.59,2.994,t*.295,0x4c838b,F.crownGlass)
   b.box(0,h+3.227,0,span*.61,.327,t*.358,spruce,F.lawn)
   if(!far)for(const s of sides){
    b.box(0,h-.308,s*t*.168,span*.39,.111,.092,warm,F.led)
    for(let j=-2;j<=2;j++)b.box(j*span*.063,h+1.77,s*t*.15,.097,3.168,.167,jade,F.steel)
   }
  }
 }
 for(const s of sides){
  const n=Math.max(2,Math.floor(l/14))
  for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*l,z=s*(t*.5+5.7)
   if(Math.abs(x)<3.4)continue
   b.cyl(x,.26,z,1.68,.65,index%3?cream:edge,F.curb,far?6:12,1.55)
   crown(q,x,.53,z,7.137+((i+index)%5),i+index*117,far)
  }
 }
}

// Folded sun screens. A shallow crease between successive bays casts its
// own shadow. The second skin also closes the roof from the ground.
function shade(q:Studio,w:number,d:number,y:number,bays:number,far:boolean){
 const {b}=q,n=far?4:10
 const at=(j:number,k:number,z:number,dy:number):V=>[
  ((j+k/n)/bays-.5)*w,y+Math.sin(Math.PI*k/n)*w/bays*.119+.027*z+dy,z
 ]
 for(let j=0;j<bays;j++)for(let k=0;k<n;k++){
  const v=d*.5
  const a=at(j,k,v,0),e=at(j,k+1,v,0),c=at(j,k+1,-v,0),l=at(j,k,-v,0)
  const A=at(j,k,v,-.342),E=at(j,k+1,v,-.342),C=at(j,k+1,-v,-.342),L=at(j,k,-v,-.342)
  b.quad(a,e,c,l,k===0||k===n-1?cream:0x375366,F.solar,[k*2,0,k*2+2,d])
  b.quad(L,C,E,A,0xbba886,F.wood,[k,0,k+1,d])
  b.quad(A,E,e,a,cream,F.porcelain)
  b.quad(C,L,l,c,cream,F.porcelain)
  if(!k||k===n-1)b.beam(k?e:a,k?c:l,.75,chalk,F.enamel)
  if(!far)for(const z of [-v,v]){
   const from=at(j,k,z,-.321),to=at(j,k+1,z,-.321)
   b.beam(from,to,.137,warm,F.strip)
   if(k%2===0)b.beam(at(j,k,z,-.381),at(j,n/2,z*.861,-3.89),.147,cream,F.enamel)
  }
 }
}
// Stainless extraction canopy, tiled splashback and crockery racks.
// The serving aisle is 1.12 m wide, between the hot line and the counter.
function kitchen(q:Studio,w:number,id:number,accent:number){
 const {b}=q,half=w*.5,steel=0x9eaaa9,steel2=0x717f84
 const warmWall=id%2?0xd9d7c5:0xbdd2c7
 b.box(0,1.812,.308,w,4.356,4.46,basalt,F.tiles)
 b.box(0,1.973,-1.963,w-.132,3.988,.099,warmWall,F.ceramicWall)
 b.box(0,4.117,-.658,w+.841,.247,9.29,cream,F.porcelain)
 b.box(0,4.239,-.624,w+.712,.083,9.061,0x395255,F.steel)
 // The back of each kiosk faces the sea. Keep its delivery door and
 // louvres visible to anyone walking around the block.
 b.box(0,1.887,2.562,w-.118,3.718,.126,accent,F.tiles)
 b.box(-1.163,1.132,2.657,1.27,2.443,.147,basalt,F.steel)
 b.box(-1.146,1.15,2.741,1.124,2.272,.057,steel2,F.enamel)
 b.box(-1.146,1.681,2.776,.628,.591,.044,0x254152,F.rubber)
 b.box(-.723,1.027,2.811,.213,.048,.081,steel,F.silver)
 b.box(1.089,2.341,2.661,2.22,1.289,.19,basalt,F.rubber)
 for(let j=0;j<12;j++)b.box(1.089,1.782+j*.102,2.767,2.145,.051,.126,steel2,F.silver)
 for(const side of sides){
  b.box(side*(half-.079),1.956,-1.026,.151,4.134,6.932,accent,F.tiles)
  b.box(side*(half-.016),1.924,-.097,.132,3.653,4.816,steel,F.shutter)
  b.box(side*half,.164,-.097,.168,.356,5.189,basalt,F.steel)
  b.box(side*(half-.133),1.97,-4.607,.281,4.174,.327,steel,F.silver)
  b.box(side*(half-.136),.427,-4.611,.308,.892,.359,accent,F.tiles)
 }
 b.box(0,.478,-2.236,w-.433,.937,.469,steel2,F.silver)
 b.box(0,.969,-2.261,w-.397,.087,.559,steel,F.silver)
 for(let j=-2;j<=2;j++){
  const x=j*(w-.49)*.2
  b.box(x,.46,-2.481,(w-.49)*.2-.044,.82,.052,steel,F.silver)
  b.box(x,.819,-2.539,.326,.044,.053,basalt,F.steel)
 }
 b.box(-.444,2.997,-2.378,2.526,1.671,.694,steel2,F.silver)
 b.box(-.444,2.262,-2.615,2.858,.283,1.201,steel,F.silver)
 b.box(-.444,2.09,-3.081,2.668,.047,.103,0xffefc2,F.led)
 for(let j=-6;j<=6;j++)b.box(-.444+j*.181,2.648,-2.741,.126,.219,.051,basalt,F.grate)
 // A stack of bowls and the colour of the service trays vary with the stall.
 for(const side of sides){
  const x=side<0?-2.56:1.99,span=side<0?1.291:1.986
  b.box(x,2.613,-2.117,span,.969,.218,accent,F.enamel)
  for(const s of sides)b.box(x+s*span*.462,1.798,-2.081,.054,2.228,.096,steel2,F.steel)
  for(let k=0;k<2;k++){
   const h=1.49+.498*k
   b.box(x,h,-2.234,span,.067,.446,steel,F.silver)
   for(let j=0;j<4;j++){
    const u=x+span*.24*(j-1.5)
    if(k&&side===1){
     const n=(j+id)%3+2
     for(let a=0;a<n;a++)
      b.cyl(u,h+.089+a*.048,-2.277,.088,.104,a%3===1?accent:chalk,F.ceramic,8,.147)
    }else{
     const h2=.184+.026*((j+id+k)%5)
     b.cyl(u,h+.034+h2*.5,-2.237,.1,h2,j%2?0x814b36:0xcc8b3b,F.enamel,8)
     b.cyl(u,h+.037+h2,-2.237,.108,.034,k?accent:cream,F.paint,8)
     b.cyl(u,h+.103,-2.237,.103,.066,cream,F.ceramic,8)
    }
   }
  }
 }
 if(id===7||id===1){
  b.box(.534,1.578,-2.328,.895,1.106,.497,basalt,F.steel)
  for(const y of [1.319,1.834]){
   b.box(.534,y,-2.587,.811,.47,.062,steel2,F.silver)
   b.box(.534,y-.056,-2.626,.716,.252,.038,0x783926,F.darkGlass)
   b.box(.534,y+.131,-2.687,.618,.045,.092,steel,F.silver)
  }
 }else{
  for(let j=0;j<2;j++){
   const x=.352+.749*j,h=j?.417:.305
   b.cyl(x,1.047+h*.5,-2.318,.213,h,steel,F.silver,12,.235)
   b.cyl(x,1.052+h,-2.318,.254,.074,steel2,F.silver,12,.129)
   b.cyl(x,1.131+h,-2.318,.066,.066,basalt,F.rubber,7)
   for(const side of sides)b.box(x+side*.274,.98+h,-2.318,.135,.048,.09,basalt,F.rubber)
  }
 }
 b.box(0,3.868,-3.856,w-.841,.114,.214,steel2,F.silver)
 b.box(0,3.804,-3.854,w-1.03,.067,.138,warm,F.led)
}

// Pendants, service counter and a shared table all belong to the same
// stall. Keep the front of each counter open for orders and deliveries.
export function foodRow(q:Studio,plot:QuaySite){
 const {b,w,sign}=q
 const row=quayCounters.filter(u=>u.site===plot.index)
 for(const [i,shop] of row.entries()){
  const {x,z,angle,width,dish,j}=shop
  const key=810413+plot.index*729+i*61,r=new RNG(key)
  q.place(x,0,z,angle,()=>{
   kitchen(q,width,dish.index,dish.hue)
   const edge=Math.min(6.27,width-.668)
   b.box(0,3.396,-4.713,edge+.408,1.137,.174,basalt,F.steel)
   b.box(0,3.413,-4.824,edge,1.014,.091,dish.hue,F.enamel)
   w.name(sign,dish.name,-.477,3.627,-4.876,2.686,.464,0,chalk)
   w.name(sign,dish.english,-.477,3.153,-4.876,Math.min(edge*.612,dish.english.length*.23),.224,0,0xffe4a2)
   w.name(sign,'S$ '+dish.price,edge*.353,3.408,-4.881,.854,.319,0,chalk)
   b.box(0,2.83,-4.735,edge,.064,.138,0xffedcc,F.led)
   // Radius is the throw in metres, independent of the shade diameter.
   q.light(.363,2.582,-4.831,6.58,0xffedce,2.264)
   b.box(.47,.476,-4.077,edge-.982,.998,.716,clay,F.tiles)
   b.box(.47,1.019,-4.077,edge-.816,.105,.813,cream,F.silver)
   b.box(.47,.271,-4.444,edge-.982,.082,.049,basalt,F.steel)
   for(let k=0;k<3;k++)stallDish(b,dish.index,.33+k*.68,1.074,-4.093,r)
   b.box(-1.29,1.176,-4.192,.381,.212,.307,basalt,F.paint)
   b.panel(-1.29,1.189,-4.351,.301,.127,0,0x5ea5a2,F.glass)
   q.guest(-.58,.011,-3.108,r.range(-.24,.14),key,undefined,'clerk')
   if(!(i%3))q.guest(2.217,.009,-5.376,Math.PI+.55,key+51)
  })
  // The lamp is separated from its suspension pipe and shade. A warm
  // diffuser also remains visible from underneath at night.
  const centre=shop.side*4.862
  for(const dx of [-2.422,2.422]){
   const px=x+dx,h=5.411+.082*Math.cos(key+dx)
   b.beam([px,h,centre],[px,12.469+plot.index%4,centre],.044,basalt,F.steel)
   b.cyl(px,h-.123,centre,.397,.346,j%2?jade:basalt,F.enamel,11,.154)
   b.cyl(px,h-.308,centre,.365,.065,warm,F.led,12)
   q.light(px,h-.41,centre,9.56,0xffe5bd,2.913)
   table(q,px,centre,r,dx>0?i%3!==1:i%3!==0)
  }
 }
}
function bazaar(q:Studio,p:QuaySite,far:boolean){
 const {w,d,index}=p,{b}=q,span=w-5,depth=d-6,bays=Math.round(span/16)
 const y=12+index%4
 shade(q,span,depth,y,bays,far)
 for(let j=0;j<bays;j++)for(const s of sides){
  const x=span*((j+.5)/bays-.5),z=s*depth*.349
  const upper=y-2.32+z*.027
  b.cyl(x,upper*.5-.1,z,.474,upper+.677,cream,F.porcelain,far?5:10,.343)
  for(const side of sides)b.beam([x,upper-2.32,z],[x+side*span*.495/bays,y+z*.027-.29,z],.429,jade,F.enamel)
  if(far)continue
  b.cyl(x,1.047,z,.536,2.23,basalt,F.steel,10)
  b.cyl(x,2.244,z,.549,.115,warm,F.strip,10)
  b.beam([x,upper-.742,z],[x,y+.027*z-2.038,z*1.246],.269,jade,F.enamel)
  q.light(x,upper-.746,z,15.84,warm,2.479)
  if(j===Math.floor(bays/2)){
   seat(q,x-2.62,0,z)
   seat(q,x+2.62,0,z)
  }
 }
 if(!far)foodRow(q,p)
}

// Double skin around an open rain court. Keep the radial walkways and
// the centre of the drum clear at eye level, including the collision.
function lantern(q:Studio,p:QuaySite,far:boolean){
 const {b,g}=q,r=Math.min(p.w,p.d)*.426,n=far?36:108
 const open=p.z>2400,sea=open?0x417879:0xc66c46
 const pt=(i:number,f:number,y:number,turn=0):V=>{
  const a=TAU*i/n+turn
  return [Math.cos(a)*r*f,y,Math.sin(a)*r*f]
 }
 for(let i=0;i<n;i++){
  const edge=(i:number)=>.963+.036*Math.cos(6.0*TAU*i/n)
  const h=(i:number)=>r*(.674+.15*Math.sin(3*TAU*i/n)+.027*Math.cos(6*TAU*i/n))
  const fan=(j:number)=>{
   const z=h(j)
   return [
    pt(j,.337,6.997),pt(j,.365,14.8,.047),pt(j,.73,z+.823,.121),
    pt(j,edge(j),z,.153),pt(j,edge(j),z-1.014,.153),pt(j,.749,z-2.03,.123),
    pt(j,.611,11.681,.051),pt(j,.514,7.425,.01),pt(j,.337,6.997)
   ]
  }
  const a=fan(i),e=fan(i+1)
  for(let j=0;j<a.length-1;j++){
   const tile=j===2?F.solar:j===3?F.enamel:j===5?F.crownGlass:F.porcelain
   const col=[oak,cream,0x315162,sea,cream,jade,oak,cream][j]
   b.quad(a[j],e[j],e[j+1],a[j+1],col,tile,[i*.87,0,(i+1)*.87,9])
  }
  // A real aperture through the centre. Fins extend down to the open
  // arcade while the upper glazing faces out across the wharf.
  if(!far){
   b.beam(a[4],e[4],.146,warm,F.strip)
   b.beam(a[0],e[0],.129,amber,F.strip)
   b.beam(a[4],a[6],i%3?.195:.376,i%3?chalk:sea,F.enamel)
   b.beam(a[6],a[7],.194,oak,F.wood)
   b.beam(a[1],a[2],.241,cream,F.enamel)
   if(!(i%6))q.light(...a[0],.448,warm,1.416)
  }
  if(i%(n/18)===0){
   const base=pt(i,.674,-.61,.097),branch=pt(i,.683,5.17,.097)
   b.tube(base,branch,.667,basalt,F.steel,far?5:10,.367)
   b.beam(branch,a[5],.572,cream,F.porcelain)
   b.beam(branch,a[7],.465,cream,F.porcelain)
  }
 }
 // Three small recessed kiosks. The diagonal sight lines stay open.
 for(let i=0;i<3;i++)q.place(0,0,0,TAU*(i+.5)/3,()=>{
  const z=r*.424
  b.box(0,2.742,z,11.4,6.406,5.57,sea,F.enamel)
  b.box(0,6.056,z,12.67,.579,6.577,cream,F.enamel)
  if(!far){
   backWall(g,p.index+i,0,2.17,z-2.838,10.972,4.28)
   b.box(0,4.49,z-3.115,11.564,.132,.694,warm,F.strip)
   seat(q,0,0,z+3.717)
   const door=z+2.844
   b.box(0,2.886,door+.394,11.98,.194,1.36,cream,F.enamel)
   b.box(0,2.792,door+.957,11.72,.069,.114,warm,F.led)
   for(const side of sides){
    const x=3.27*side
    b.box(x,1.479,door,3.389,2.136,.194,basalt,F.steel)
    g.place(x,0,door+.111,Math.PI,()=>backWall(g,7+i,0,1.478,0,3.123,1.886))
    b.box(x,.381,door+.122,3.532,.081,.316,oak,F.wood)
    q.light(x,2.704,door+.794,6.97,warm,2.31)
   }
   if(i===1)q.guest(.714,0,z+3.717,Math.PI-.19,p.index*501+78201,.468)
  }
 })
 for(let k=0;k<12;k++){
  const [x,,z]=pt(k*n/12,1,0,TAU/24)
  b.cyl(x,.137,z,1.978,.614,jade,F.ceramic,10)
  crown(q,x,.418,z,8.475+2*(k%2),p.index+103*k,far)
 }
}
function gantry(q:Studio,p:QuaySite,far:boolean){
 const {b}=q,w=p.w*.477,col=p.index%2?0xc05229:0xd97c33,d=p.d*.337
 const h=p.index%2?28:32
 for(const s of sides){
  const z=s*d
  for(const x of [-14,14]){
   b.box(x,1.175,z,6.73,2.477,1.895,basalt,F.industrial)
   b.beam([x,1.742,z],[x*.593,h,z*.323],1.87,col,F.industrial)
   if(!far)for(let j=0;j<4;j++)b.tube([x+j*1.43-2.19,.697,z-1.127],[x+j*1.43-2.19,.697,z+1.127],.71,basalt,F.rubber,8)
  }
  b.box(0,10.056,.808*z,24.984,1.18,.875,cream,F.industrial)
  b.box(0,h,z*.323,w*2,2.083,1.647,col,F.industrial)
  const mast:V=[-6,h+12.883,z*.323]
  b.beam([-11,h,z*.323],mast,1.29,col,F.steel)
  b.beam([4,h,z*.323],mast,1.336,col,F.steel)
  for(const side of sides)b.beam(mast,[side*w*.957,h+.678,z*.323],.173,basalt,F.steel)
  if(!far){
   b.box(0,h-.816,z*.323+s*.866,w*1.96,.137,.123,warm,F.strip)
   b.cyl(mast[0],mast[1]+.617,mast[2],.225,.482,0xff4536,F.led,6)
   q.light(...mast,.344,0xff3222,1.927)
   for(const x of [-13,13])b.tube([x,6.052,z*.915],[x,10.5,z*.799],.179,chalk,F.steel,5)
  }
 }
 b.box(-6,h+1.233,0,8.333,4.549,7.37,chalk,F.industrial)
 b.box(-6,h+1.414,0,8.481,1.489,7.41,0x196673,F.crownGlass)
 b.box(16,h,0,4.42,1.321,d*.741,basalt,F.industrial)
 for(const s of sides)for(const j of sides)b.beam([16+s*1.53,h,j*1.95],[16+s*1.53,h-10,j*1.95],.076,basalt,F.steel)
 b.box(16,h-10,0,4.241,.725,5.112,0xf1ac27,F.industrial)
}

// The old cargo line is a two-way cycle route, separate from the timber
// promenade. Each bay opens onto the water and back towards town.
function boardwalk(q:Studio,p:QuaySite,far:boolean){
 const {b}=q,{w,d,index,stretch}=p
 const level=(x:number,z:number)=>{
  const [u,y,v]=b.pos([x,0,z])
  return q.a.height.y(u,v)-y
 }
 const ground=(x:number,z:number,h=.054):V=>[x,level(x,z)+h,z]
 function band(a:number,e:number,left:number,right:number,color:number,f:number,h=.054){
  const n=Math.max(1,Math.ceil((e-a)/(far?6:2.749)))
  for(let i=0;i<n;i++){
   const x=a+(e-a)*i/n,u=a+(e-a)*(i+1)/n
   b.quad(ground(x,left,h),ground(x,right,h),ground(u,right,h),ground(u,left,h),
    color,f,[x,left,u,right])
  }
 }
 const lane=stretch%3===2?0x316566:0x9b4f3c
 const outer=w*.5-.31
 band(-outer,outer,-2.52,.384,lane,F.slab)
 band(-outer,outer,.384,.68,cream,F.slab)
 band(-outer,outer,.68,2.83,0x977157,F.wood)
 if(!far){
  for(const z of [-2.568,2.875])band(-outer,outer,z-.048,z+.048,chalk,F.porcelain)
  for(let x=-outer+1.14;x<outer-1.426;x+=3.744)band(x,x+1.38,-1.123,-1.028,chalk,F.slab,.069)
 }
 const lamp=(x:number,y:number,z:number)=>{
  b.cyl(x,y+1.944,z,far?.154:.091,4.381,jade,F.steel,6,.066)
  b.box(x,y+4.153,z-.854,.169,.107,2.052,basalt,F.steel)
  b.box(x,y+4.078,z-1.492,far?.71:.317,far?.456:.067,1.083,warm,F.pierGuide)
  if(far)return
  b.cyl(x,y+.243,z,.141,.63,basalt,F.steel,8)
  b.beam([x,y+3.167,z],[x,y+4.131,z-1.159],.073,jade,F.steel)
  b.box(x,y+4.26,z-1.322,.496,.071,1.38,0x304b60,F.solar)
  b.box(x,y+.697,z,.203,.071,.203,amber,F.enamel)
  q.light(x,y+4.011,z-1.497,16.93,warm,2.49)
 }
 const link=quayLink(p)
 if(link){
  const steps=Math.ceil(link.length/(far?3.411:1.531))
  const at=(t:number,s:number,h:number)=>{
   const {x,z}=quayCurve(link,t,s)
   return ground(x,z,h)
  }
  const fill=(t:number,u:number,left:number,right:number,color:number,f:number,h=.054)=>{
   b.quad(at(t,left,h),at(t,right,h),at(u,right,h),at(u,left,h),color,f,
    [outer+t*link.length,left,outer+u*link.length,right])
  }
  for(let j=0;j<steps;j++){
   const t=j/steps,u=(j+1)/steps
   fill(t,u,-2.52,.384,lane,F.slab)
   fill(t,u,.384,.68,cream,F.slab)
   fill(t,u,.68,2.83,0x977157,F.wood)
   if(!far)for(const z of [-2.568,2.875])fill(t,u,z-.048,z+.048,chalk,F.porcelain)
  }
  const signs=Math.round(link.length/3.744)
  if(!far)for(let j=0;j<signs;j++)fill((j+.309)/signs,(j+.691)/signs,-1.123,-1.028,chalk,F.slab,.069)
  const n=Math.ceil(link.length/20.53)
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,{x,z}=quayCurve(link,t,3.721),h=level(x,z)
   q.place(x,h,z,t*t*(3-2*t)*link.a,()=>lamp(0,0,0))
  }
 }
 const bays=quayStops(p),seed=new RNG(17131+index*659)
 const space=w/bays.length
 for(const [j,{x,z,seat:pause}] of bays.entries()){
  const y=level(x,z),tile=j+index*43
  const half=space*.5-2.197
  if(d>13){
   // Vary the back edge of the planting. Cut a through path between
   // every two beds. Keep branches away from both moving lanes.
   const back=d*.466,wide=d>20
   const grass=seed.pick([0x517039,0x8e9f47,0x5b8049,0x879957])
   band(x-half,x+half,-back,-2.941,grass,F.meadow)
   const count=wide?2:1
   for(let k=0;k<count;k++){
    const u=x+((k+.5)/count-.5)*half*1.911+seed.range(-1.067,1.067)
    const v=-2.94-(back-2.94)*seed.range(.427,.712)
    const h=seed.range(6.71,wide?13.581:9.23)
    crown(q,u,level(u,v)-.115,v,h,tile*146+k,far)
    if(!far)for(let n=0;n<4;n++){
     const px=u+(n<2?-1:1)*(.97+n*.308)
     garden(q.leaves,px,level(px,v)+.05,v,.88+.36*Math.sin(n+tile),new RNG(tile*829+k*19+n))
    }
   }
   if(wide){
    const shade=x+(tile%3-1)*1.697
    band(x-half,x+half,5.18,back,tile%2?0x87a258:0x679451,F.meadow)
    if(tile%4!==2){
     const v=back*.719
     crown(q,shade,level(shade,v)-.095,v,seed.range(6.68,10.091),tile*113,far)
    }
   }
  }
  lamp(x,y,z)
  if(!far&&pause){
   seat(q,x+2.388,level(x+2.388,z)+.03,z+.361)
   // A recessed cabinet and white bands around an orange rescue float.
   const u=x-2.141,t=z+.254,h=level(u,t)
   b.box(u,h+.699,t,.159,1.659,.144,basalt,F.steel)
   b.box(u,h+1.255,t,.87,.983,.24,0xc04725,F.enamel)
   for(let k=0;k<20;k++){
    const hook=(a:number):V=>[u+.316*Math.cos(a),h+1.196+.316*Math.sin(a),t-.188]
    b.tube(hook(k*TAU/20),hook((k+1)*TAU/20),.068,k%5===2?chalk:0xff6c25,F.rubber,6)
   }
   b.box(u,h+1.654,t-.125,.71,.054,.023,cream,F.porcelain)
  }
 }
}

// Raised planting and a shallow filter strip along retired service roads.
// Ends taper before the cross aisle. Both levels of detail share roots,
// lampposts and the uninterrupted 4.8 m middle of the footpath.
function rainGarden(q:Studio,p:QuaySite,far:boolean){
 const {b}=q,{w,d,index}=p
 const root=(x:number,z:number)=>{
  const [u,y,v]=b.pos([x,0,z])
  return q.a.height.y(u,v)-y
 }
 const bays=Math.max(1,Math.round(w/36))
 for(let j=0;j<bays;j++){
  const a=w*(j/bays-.5)+3.268,e=w*((j+1)/bays-.5)-3.268
  const lamp=(j+index)%2?1:-1
  for(const sign of sides){
   const seed=index*671+j*19+sign,r=new RNG(seed)
   const inner=(x:number)=>2.711+.147*Math.sin(.289*x+seed)+
    .724*Math.max(0,1.-.357*Math.min(x-a,e-x))**2
   const rim=(x:number)=>d*.5-.547+.196*Math.sin(.34*x+seed)
   const width=e-a,n=Math.ceil(width/(far?5.2:2.18))
   const colour=r.pick([0x92a557,0x6b8c41,0x829951,0x5e883f])
   const at=(i:number,t:number,rise:number):V=>{
    const x=a+i*width/n,z=sign*(inner(x)*(1-t)+rim(x)*t)
    return [x,root(x,z)+rise,z]
   }
   const panel=(i:number,t:number,u:number,h:number,col:number,finish:number)=>{
    const v=at(i,t,h),z=at(i+1,t,h),A=at(i,u,h),B=at(i+1,u,h)
    if(sign>0)b.quad(v,A,B,z,col,finish)
    else b.quad(v,z,B,A,col,finish)
   }
   for(let i=0;i<n;i++){
    panel(i,0,far?1:.84,.067,colour,F.meadow)
    if(far)continue
    panel(i,.84,1,.067,0x71614a,F.mulch)
    b.beam(at(i,0,.046),at(i+1,0,.046),.093,0xa99b7f,F.curb,.152)
    b.beam(at(i,1,.023),at(i+1,1,.023),.108,0x64736e,F.curb,.134)
   }
   if(!far)for(const k of [0,n])b.beam(at(k,0,.046),at(k,1,.046),.093,0xab9e86,F.curb,.152)
   const trees=Math.max(1,Math.round(width/12.34))
   for(let k=0;k<trees;k++){
    const x=a+(k+r.range(.36,.64))*width/trees
    const z=sign*(inner(x)*.46+rim(x)*.54)
    const h=r.range(6.09,Math.min(11.73,d*.863))
    const y=root(x,z)
    crown(q,x,y-.081,z,h,seed*7387+k,far)
    if(!far){
     const leaf=new RNG(seed*991+k*31)
     for(let l=0;l<4;l++){
      const u=x+(l-1.5)*1.087
      if(u<a+.71||u>e-.71)continue
      const v=sign*(inner(u)*.347+rim(u)*.653)
      garden(q.leaves,u,root(u,v)+.058,v,leaf.range(.525,1.173),leaf,k%4?11:13)
     }
    }
   }
   if(sign!==lamp||j%2!==0)continue
   const x=a+1.16,z=sign*(inner(x)+.438),y=root(x,z)
   b.cyl(x,y+1.41,z,.064,3.15,0x4b5d61,F.paint,7,.042)
   b.cyl(x,y+3.015,z,far?.395:.254,.114,0xffdfa6,F.bulb,8,.274)
   if(!far){
    b.cyl(x,y+3.117,z,.318,.086,0x40545d,F.paint,8,.21)
    q.light(x,y+2.914,z,7.95,warm,1.422)
   }
  }
 }
}

// Leave bags and spare balls on the bench, beyond the two-metre run-off.
function halfTime(q:Studio,x:number,z:number,side:number,seed:number,pair:boolean){
 const b=q.b,sign=seed%2?1:-1
 const turn=side===1?0:Math.PI
 const space=(n:number)=>x+n*sign
 q.guest(space(-.817),.003,z-side*.063,turn+.166*sign*side,563322+seed*3,.49)
 if(pair)q.guest(space(.366),.003,z-side*.081,turn-.273*sign*side,563323+seed*3,.49)
 const a=space(-.249),y=.614
 b.oval(a,y,z,.12,.12,.12,seed%3===0?0xb75822:0xcc702e,F.rubber,16,11)
 // Follow the sphere with the two great circles and curved channels.
 const seam=(k:number,t:number):V=>{
  const u=TAU*t,s=Math.sin(u),c=Math.cos(u)
  const w=k===0?0:k===1?.5:.163+.067*s*s
  const ang=Math.PI*(k===3?-w:w)+seed*.371
  return [a+.1206*c*Math.sin(ang),y+.1206*s,z+.1206*c*Math.cos(ang)]
 }
 for(let k=0;k<4;k++)for(let j=0;j<28;j++)
  b.beam(seam(k,j/28),seam(k,(j+1)/28),.0049,basalt,F.rubber)
 const c=space(.998)
 b.oval(c,.618,z+.021,.244,.174,.172,sign>0?0x313d62:0x462336,F.woven,12,7)
 b.box(c,.548,z,.426,.106,.277,basalt,F.woven)
 b.box(c,.621,z-side*.131,.303,.076,.038,seed%3?0x806245:0x398783,F.woven)
 for(const k of sides)b.box(c+k*.123,.655,z,.027,.181,.314,basalt,F.woven)
 b.beam([c-.123,.745,z],[c-.084,.817,z],.021,basalt,F.rubber)
 b.beam([c+.123,.745,z],[c+.084,.817,z],.021,basalt,F.rubber)
 b.beam([c-.084,.817,z],[c+.084,.817,z],.025,basalt,F.rubber)
 b.cyl(space(.7),.605,z-.164*side,.039,.221,0x4f7988,F.enamel,12,.037)
 b.cyl(space(.7),.726,z-.164*side,.034,.027,cream,F.rubber,10)
}

// The former marshalling yards share the old port's split roof profile.
// A 2 m runoff surrounds each full court. The solar wings drain inward.
export function courtYard(q:Studio,p:QuaySite,far:boolean){
 const {b}=q,{w,d,index}=p,n=Math.floor(w/39),pitch=w/n
 for(let j=0;j<n;j++)q.place((j-(n-1)*.5)*pitch,.102,0,0,()=>{
  const covered=j===0||(n>3&&j===2),seed=index*163+j*41
  const cool=(index+j)%3===1
  const field=cool?0x48748e:0x3f857d,key=cool?0xd08e55:0xb96648
  const under=cool?0x264d68:0x235654
  b.box(0,-.143,0,34.8,.286,20.8,under,F.acrylic)
  b.box(0,.002,0,28,.004,15,field,F.acrylic)
  const line=(x:number,z:number,w:number,d:number)=>b.box(x,.009,z,w,.005,d,chalk,F.paint)
  const arc=(x:number,r:number,a:number,e:number,count:number)=>{
   // A flat ribbon avoids a raised ridge and has one face per segment.
   const at=(k:number,v:number):V=>{
    const t=a+(e-a)*k/count
    return [x+Math.cos(t)*(r+v),.011,Math.sin(t)*(r+v)]
   }
   for(let k=0;k<count;k++)b.quad(at(k,-.026),at(k+1,-.026),at(k+1,.026),at(k,.026),chalk,F.paint)
  }
  if(!far){
   line(0,0,.052,15.324)
   arc(0,1.775,0,TAU,48)
  }
  for(const s of sides){
   // Leave the sidelines open. Keep the mesh behind
   // the entire weighted base of the basket, outside the runoff.
   const ex=s*17.603
   for(let k=-2;k<=2;k++)b.cyl(ex,1.948,4.173*k,.059,4.367,under,F.steel,7)
   b.box(ex,4.098,0,.081,.086,16.702,under,F.steel)
   if(!far){
    b.box(ex,.21,0,.078,.256,16.695,under,F.paint)
    b.box(ex,1.205,0,.054,.076,16.694,under,F.steel)
    // The open lattice keeps the street visible through the end net.
    for(let k=-61;k<=61;k++)b.box(ex,2.123,k*.13462,.012,3.91,.012,basalt,F.steel)
    for(let k=0;k<29;k++)b.box(ex+.009*s,.298+k*.13462,0,.012,.012,16.673,basalt,F.steel)
   }
   b.box(s*11.1,.005,0,5.8,.002,4.9,key,F.acrylic)
   line(0,s*7.5,28.1,.052)
   line(s*14,0,.052,15.041)
   if(far)continue
   const az=s>0?Math.PI:0,edge=Math.asin(6.575/6.725)
   const leg=1.575+6.725*Math.cos(edge)
   arc(s*12.425,6.725,az-edge,az+edge,62)
   arc(s*12.425,1.275,az-Math.PI/2,az+Math.PI/2,29)
   arc(s*8.2,1.775,az-Math.PI/2,az+Math.PI/2,29)
   line(s*8.2,0,.052,4.9)
   for(const t of sides){
    line(s*(14-leg*.5),t*6.575,leg,.052)
    line(s*11.1,t*2.425,5.8,.05)
    line(s*12.613,t*1.275,.376,.05)
    for(const lane of [1.75,2.6,3.54,4.42])line(s*(14-lane),t*2.52,.05,.14)
   }
   // Free-standing standards with padded base, white target and nylon net.
   b.box(s*16.36,.176,0,1.76,.452,1.32,basalt,F.rubber)
   b.beam([s*16.63,.31,0],[s*15.88,3.69,0],.262,basalt,F.steel)
   b.beam([s*16.62,.373,0],[s*16.219,2.181,0],.457,under,F.rubber)
   b.box(s*14.45,3.631,0,3.238,.181,.237,cream,F.enamel)
   for(const t of sides)b.beam([s*15.82,3.517,0],[s*12.926,3.177,t*.537],.072,basalt,F.steel)
   b.box(s*12.85,3.475,0,.09,1.05,1.8,0xe3e9dc,F.enamel)
   b.box(s*12.824,2.97,0,.157,.087,1.846,under,F.rubber)
   for(const t of sides){
    b.box(s*12.799,3.28,t*.27,.017,.45,.05,clay,F.paint)
    b.box(s*12.799,3.28+t*.2,0,.017,.05,.56,clay,F.paint)
   }
   b.box(s*12.728,3.005,0,.172,.097,.16,0xe55c1b,F.enamel)
   const x=s*12.425
   b.ring([x,3.04,0],.234,.019,0xfa551a,F.enamel,32)
   for(let a=0;a<12;a++)for(const t of sides){
    const start=TAU*a/12,end=start+t*TAU/12
    b.beam([x+.228*Math.cos(start),3.04,.228*Math.sin(start)],
     [x+.156*Math.cos(end),2.639,.156*Math.sin(end)],.0084,chalk,F.woven)
   }
   b.ring([x,2.64,0],.156,.0085,chalk,F.woven,12)
  }
  for(const s of sides){
   if(covered){
    const slope=(z:number)=>9.317+Math.abs(z)*.131
    b.beam([0,slope(0),0],[0,slope(11.86),s*11.86],36.524,0xece8de,F.acrylic,.273)
    b.box(0,10.792,s*11.83,36.61,.587,.195,key,F.enamel)
    for(let m=-2;m<=2;m++){
     const x=m*7.07
     b.beam([x,slope(.53)+.169,s*.53],[x,slope(11.234)+.169,s*11.234],6.835,0x39728d,F.solar,.051)
     if(far)continue
     b.beam([x,9.139,0],[x,10.65,s*11.713],.179,basalt,F.steel,.334)
     b.box(x,9.518,s*5.47,4.86,.134,.18,0xf9eed7,F.strip)
     b.box(x,9.601,s*5.47,4.914,.053,.213,under,F.steel)
     for(const t of sides)b.box(x+t*1.683,9.805,s*5.47,.043,.482,.044,basalt,F.steel)
    }
   }
   for(const t of sides){
    const x=t*13.64,z=s*10.149
    if(covered){
     b.box(x,5.068,z,.36,10.3,.36,under,F.steel)
     b.box(x,.885,z,.506,1.77,.506,key,F.rubber)
     if(!far){
      b.beam([x,7.168,z],[x,9.966,s*6.187],.217,under,F.steel)
      for(const u of sides)b.beam([x,7.37,z],[x+u*3.692,10.33,z],.194,under,F.steel)
     }
    }else{
     b.cyl(x,3.91,z,.106,8.19,basalt,F.paint,8,.067)
     b.box(x,7.965,z-s*.341,1.16,.164,.802,basalt,F.steel)
     b.box(x,7.866,z-s*.411,.999,.051,.559,chalk,F.strip)
    }
    if(!far){
     // Nighttime glare shares the lamp centre with the local light.
     // Keep it in the diffuser, even when the viewer stands below the eave.
     q.light(t*(covered?7.07:13.64),covered?9.498:7.863,s*(covered?5.47:9.738),19.472,0xfff1db,covered?5.651:4.519)
     seat(q,t*6.523,0,s*9.979)
     if((covered||seed%3===0)&&t===(seed%2?1:-1)*s)
      halfTime(q,t*6.523,s*9.979,s,seed*2+(s>0?1:0),s===(seed%3?-1:1))
    }
   }
   // Recessed beds, with three paved paths to reach the sideline.
   const border=d*.5-.568,depth=Math.min(4.71,border-12.423)
   const mid=border-depth*.5
   for(const t of sides){
    const x=t*10.1,z=s*mid,width=14.917
    b.box(x,-.082,z,width,.235,depth,0x9a9990,F.curb)
    b.box(x,.022,z,width-.309,.03,depth-.304,0x765936,F.mulch)
    if(!far){
     for(const u of sides){
      b.box(x,.059,z+u*(depth*.5-.069),width,.089,.135,cream,F.curb)
      b.box(x+u*(width*.5-.069),.059,z,.135,.089,depth-.276,cream,F.curb)
     }
     for(let k=0;k<9;k++){
      const r=new RNG(seed+k*631+s*55+t*76)
      garden(q.leaves,x-6.236+k*1.55,.035,z+r.range(-.27,.27)*depth,
       Math.min(.88,depth*.349)*r.range(.63,1.17),r)
     }
    }
   }
   const trees=covered?(d>=34?2:0):4
   for(let u=0;u<trees;u++){
    const x=(u-(trees-1)*.5)*(covered?15.943:8.947),z=s*mid
    crown(q,x,-.051,z,covered?4.4:5.3,seed+s*17+u,far)
   }
  }
 })
}

function drawPlot(q:Studio,p:QuaySite,far:boolean){
 q.place(p.x,q.a.height.y(p.x,p.z),p.z,p.yaw,()=>{
  if(p.use==='garden'||p.use==='loft'||p.use==='arcade')homes(q,p,far)
  if(p.use==='canopy')bazaar(q,p,far)
  if(p.use==='park')grove(q,p,far)
  if(p.use==='shore')boardwalk(q,p,far)
  if(p.use==='meadow')meadow(q,p,far)
  if(p.use==='court')courtYard(q,p,far)
  if(p.use==='verge')rainGarden(q,p,far)
  if(p.use==='lantern')lantern(q,p,far)
  if(p.use==='crane')gantry(q,p,far)
 })
}
export function southern(m:Monuments){
 const groups=new Map<string,QuaySite[]>()
 for(const p of quaySites){
  if(p.use==='verge'||p.use==='court')continue
  const key=Math.floor(p.x/355)+','+Math.floor(p.z/355)
  const row=groups.get(key)??[]
  row.push(p)
  groups.set(key,row)
 }
 // Keep streaming origins and the resident IDs of the existing district
 // fixed when adding streetside planting.
 const blocks=[...groups.values()].map(row=>({
  row,x:row.reduce((sum,p)=>sum+p.x,0)/row.length,
  z:row.reduce((sum,p)=>sum+p.z,0)/row.length
 }))
 for(const p of quaySites)if(p.use==='verge'||p.use==='court'){
  const d=(a:typeof blocks[number])=>Math.hypot(p.x-a.x,p.z-a.z)
  blocks.reduce((a,b)=>d(a)<d(b)?a:b).row.push(p)
 }
 for(const {row,x,z} of blocks){
  const draw=(q:Studio,far:boolean)=>row.forEach(p=>drawPlot(q,p,far))
  m.site(x,z,4660,q=>draw(q,false),undefined,{swapAt:751,draw:q=>draw(q,true)})
 }
}

// Two surveyed breakwaters south of the gardens have narrow timber
// decks. Follow the existing deck datum and leave both sides accessible
// to swimmers between the small covered fishing platforms.
export function southWalks(m:Monuments){
 for(const {id,points,half} of pierWalks){
  const t=m.r.a.areas[id]
  if(t?.kind!==8)continue
  const x=(t.left+t.right)*.5,z=(t.top+t.bottom)*.5,y=m.r.a.height.y(x,z)+.068
  const draw=(q:Studio,far:boolean)=>{
   const {b}=q
   for(let j=1;j<points.length;j++){
    const [u,v]=points[j-1],[a,c]=points[j]
    const len=Math.hypot(a-u,c-v),n=Math.round(len/94)
    q.place(u,y,v,Math.atan2(c-v,a-u),()=>{
     if(far){
      b.box(len*.5,-.489,0,len,.758,half*2.14,0x635143,F.wood)
      for(const side of sides)b.box(len*.5,-.124,half*side,len,.472,.33,basalt,F.steel)
     }
     // Recessed guides run just below the walking surface. The distant
     // mesh integrates their light across a wider fascia, so it does not
     // disappear into the water when smaller than a pixel.
     for(const side of sides){
      const inset=far?.32:.116
      const edgeLight=side===1?0xf8c184:0xb5dbed
      b.box(len*.5,far?.093:-.092,(half+.103)*side,len-.52,far?.286:.096,inset,edgeLight,F.pierGuide)
      // Deck-level studs, flush enough for a foot or a small wheel.
      if(!far)for(let u=2.2;u<len-.97;u+=4.4){
       const z=(half-.198)*side
       b.box(u,.006,z,.427,.015,.126,basalt,F.steel)
       b.box(u,.015,z,.326,.008,.059,edgeLight,F.pierGuide)
      }
     }
     for(let k=0;k<n;k++){
      const x=(k+.5)*len/n,side=(k+j)%2?1:-1,d=half*side*.817
      const w=half*2.18
      b.box(x,3.669,0,11.6,.295,w,cream,F.porcelain)
      b.box(x,3.844,0,11.32,.096,w-.152,0x274454,F.solar)
      for(let i=-1;i<=1;i++){
       const p=x+i*4.853
       b.box(p,1.647,d,.228,3.815,.195,jade,F.steel)
       if(far)continue
       b.beam([p,2.48,d],[p,3.569,-d*.573],.17,jade,F.enamel)
       b.box(p,1.053,d,.243,.44,.215,amber,F.paint)
      }
      b.box(x,3.603,-d*1.324,11.48,far?.327:.121,far?.375:.157,warm,F.pierGuide)
      if(!far){
       for(const d of [-1,1]){
        b.box(x,3.498,d*half*.54,10.528,.079,.181,basalt,F.enamel)
        b.box(x,3.446,d*half*.54,10.417,.049,.124,0xffdfaa,F.pierGuide)
       }
       if(half>2)seat(q,x+2.57,.018,d*.765)
      }
     }
     const lamps=pierLights(len,half)
     if(j===points.length-1)lamps.push({x:len-2.374,z:half*.79,shelter:false,y:8.091,radius:3.742})
     for(const lamp of lamps){
      const {x,z,y:h,radius}=lamp,tall=h>7
      if(lamp.shelter){
       if(!far)q.light(x,h,z,radius,warm,2.55)
       continue
      }
      if(far&&!tall){
       b.box(x,h,z,1.13,.82,.97,warm,F.pierGuide)
       continue
      }
      b.cyl(x,(h-.138)*.5-.21,z,tall?.419:.091,h+.274,basalt,F.steel,8,tall?.218:.066)
      b.cyl(x,h,z,tall?.367:.119,tall?.807:.393,tall?0xff3c30:warm,F.pierGuide,8)
      if(!tall){
       b.cyl(x,.157,z,.145,.32,basalt,F.steel,8,.098)
       b.cyl(x,h+.226,z,.183,.076,basalt,F.enamel,10,.128)
       b.cyl(x,h-.224,z,.146,.087,amber,F.steel,8)
       b.cyl(x,.878,z,.098,.097,warm,F.pierGuide,8)
      }
      q.light(x,h-.013,z,radius,tall?0xff4734:0xffe2af,tall?2.14:2.79)
     }
    })
   }
  }
  m.site(x,z,3800,q=>draw(q,false),undefined,{swapAt:1020,draw:q=>draw(q,true)})
 }
}
