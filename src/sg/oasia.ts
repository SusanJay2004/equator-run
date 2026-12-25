import {Batch,V} from '../geometry'
import {cos,sin,TAU,RNG,lerp,smooth} from '../math'
import {Studio} from './atelier'
import {F} from './fabric'
import {ceiling} from './buildings'
import {backWall} from './boutique'
import {garden,spray} from './trees'
import {arc,pi,sculpt,changeY} from './loft'
import {ink,steel,bronze,aluminium,marble,granite,gold,pearl,oasiaLot,shape,tree,gallery} from './gardenDeck'

// Oasia Hotel Downtown. Map one quarter of its rounded rectangular
// perimeter into a quarter circle at the tip of the open steel bower.
export const terraces=[23.94,53.792,103.46,148]
const soffits=[34.126,67.827,118.73,165],rooms=[4,4,8,5]
export const bowerHeight=190.9
export const halfRun=21.223,rCorner=11.272,flat=halfRun-pi*rCorner*.25
const crimson=0xcb352b,rust=0x8c342d,scarlet=0xff7547
export function bower(u:number,y:number,d=0):V{
 const s=u<0?-1:1
 const t=smooth(148,190.9,y)
 const phi=Math.max(0,Math.abs(u)-flat)/rCorner
 const x=s*(Math.min(Math.abs(u),flat)+(rCorner+d)*sin(phi))
 const z=-flat-(rCorner+d)*cos(phi)
 const theta=u*pi*.25/halfRun
 const radius=17.662+d
 return [lerp(x,radius*sin(theta),t),y,lerp(z,-radius*cos(theta),t)]
}
// X and Y in the red envelope are distances on the cladding, never
// normalized per quad. The mesh and the colour bands meet at each seam.
function trellis(b:Batch,side:number,lo:number,hi:number,from=-halfRun,to=halfRun,d=0,n=14,coat=0xffffff){
 const base=2*halfRun*side
 const m=hi>149?Math.max(1,Math.ceil((hi-lo)/5)):1
 sculpt(b,(u,v)=>bower(lerp(from,to,u),lerp(lo,hi,v),d),n,m,coat,F.trellis,true,[base+from,lo,base+to,hi])
}
function wreath(b:Batch,y:number,h:number,d:number,c:number,s:number){
 sculpt(b,(u,v)=>bower((u*2-1)*halfRun,y+v*h,d),14,1,c,s,true,[0,y,halfRun*2,y+h])
}
function slab(b:Batch,y:number,c:number,k:number,down=false,d=-.152){
 const p:V=[0,y,0]
 for(let j=0;j<14;j++){
  const a=bower((j/7-1)*halfRun,y,d),e=bower(((j+1)/7-1)*halfRun,y,d)
  if(down)b.tri(p,a,e,c,k)
  else b.tri(p,e,a,c,k)
 }
}
function hedge(q:Studio,r:RNG,at:number,y:number,tall:number,d=.618,hanging=false){
 const angle=-pi*.5+at*pi*.25/halfRun
 const count=Math.max(1,Math.ceil(tall/2.269))
 const tint=r.pick([0xc9e8aa,0xd9d97e,0x95b273,0xeafdda,0xb3d77f,0x9bbc8d])
 for(let j=0;j<count;j++){
  const shift=j/count-.416,w=r.range(2.274,4.634)*(1-.682*shift)
  const h=(hanging?-1:1)*tall/count
  const anchor=bower(at,y+h*j,d)
  const next=bower(at,y+h*(j+1.41),d)
  const root=arc(anchor,.296*sin(j*3.41),angle+pi*.5)
  const curve=(next[0]-anchor[0])*cos(angle)+(next[2]-anchor[2])*sin(angle)
  const reach=curve+r.range(-.061,.37)
  spray(q.leaves,root,angle+r.range(-.172,.172),w,h*1.411,reach,r.pick([0,1,2,4,7,10,11]),tint,r.chance(.5),j===0)
  if(r.chance(.621))spray(q.leaves,arc(root,1.021,angle+1.577),angle+.195,w*.934,h*1.227,reach*.933,r.pick([1,11,12]),0xdbefd3,r.chance(.5))
 }
}
function roomBand(q:Studio,side:number,start:number,end:number,rooms:number,r:RNG){
 const {b,g}=q
 const dy=(end-start)/rooms
 // Glazed bays sit back from the red mesh on an exposed maintenance
 // catwalk. Stack larger vertically linked windows in the office wing.
 for(let j=0;j<rooms;j++){
  const y=dy*j+start,k=(j+side)%3,wide=y<52
  const offset=(k-1)*1.184
  const low=y+.948,high=y+dy-.549
  trellis(b,side,y,low)
  trellis(b,side,high,y+dy)
  trellis(b,side,low,high,-halfRun,-13.386+offset,0,4)
  trellis(b,side,low,high,13.386+offset,halfRun,0,4)
  const span=26.772/(wide?6:8)
  for(let i=0;i<(wide?6:8);i++){
   const u=span*i-13.386+offset,v=u+span
   const id=side*12+i+20,s=26+Math.floor(y*.267)
   const dark=r.chance(.317)
   const a=bower(u,low,-1.28),e=bower(v,low,-1.28)
   g.quad(e,a,changeY(a,high-low),changeY(e,high-low),dark?0x463942:0xffe4be,246,[id+.004,s+.006,id+.995,s+.993])
   const solid=(i*3+j+side)%8===1
   if(solid)trellis(b,side,low,high,u,v,0,2)
   else{
    const p=bower(u,low)
    const q=bower(v,low)
    const d=changeY(a,high-low)
    const h=changeY(e,high-low)
    b.quad(a,e,q,p,0x895047,F.silver)
    b.quad(changeY(p,high-low),changeY(q,high-low),h,d,0x4e362b,F.silver)
    b.quad(a,p,changeY(p,high-low),d,rust,F.silver)
    b.quad(q,e,h,changeY(q,high-low),rust,F.silver)
    trellis(b,side,low,high,u,u+(wide?.189:.324),.008,1)
   }
   if(r.chance(i===0||i>=7?.543:.247)){
    hedge(q,r,u+.692,y+.426,r.range(2.42,7.71),.547)
   }
  }
  wreath(b,y+.081,.129,.114,rust,F.silver)
  const a=(j+1)%4===0?1:-1
  for(const sign of [-1,1]){
   const at=17.24*sign
   const p=bower(at,y,.271)
   const u=at*pi*.25/halfRun
   b.box(p[0],y+.197,p[2],5.487,.534,.459,rust,F.silver,u)
   b.panel(p[0]+.423*sin(u),y+.113,p[2]-.423*cos(u),5.023,.087,u,bronze,F.brass)
   if(r.chance(.659))hedge(q,r,at,y+.367,r.range(2.289,7.864),.49,true)
  }
  hedge(q,r,a*r.range(14.57,19.137),y+.026,r.range(5.067,9.381),.512)
  if(r.chance(.65))hedge(q,r,-a*r.range(14.58,19.784),y+.281,r.range(2.238,7.611),.466)
 }
 slab(b,start+.019,0x604233,F.board,true)
 slab(b,end-.003,0x855943,F.board)
}
function veranda(q:Studio,side:number,y:number,hi:number,r:RNG,upper:boolean){
 const {b,g}=q,reach=hi-y
 const w=upper?14.75:side%2===0?14.145:10.216
 const foot=y+.732,head=hi-1.094
 const deck=upper?0x76dcd4:pearl
 trellis(b,side,y-.081,foot,-halfRun,halfRun,.022)
 trellis(b,side,head,hi,-halfRun,halfRun,.023)
 for(const s of [-1,1]){
  trellis(b,side,foot,head,s<0?-halfRun:w,s<0?-w:halfRun,0,5)
  const a=bower(w*s,foot),e=bower(w*s,head)
  b.beam(a,e,.184,rust,F.silver)
  b.beam(changeY(a,.193),changeY(e,-.129),.092,scarlet,F.strip)
  for(let i=0;i<4;i++){
   const d=bower(s*(w+2.145*i),y+.832,-2.196)
   garden(q.leaves,...d,r.range(1.672,2.891),r)
  }
  hedge(q,r,s*(w+1.631),y+.137,r.range(7.224,11.724))
  hedge(q,r,s*(w+3.049),head-.221,r.range(5.26,7.39),.642,true)
 }
 wreath(b,y+.478,.177,.178,deck,F.strip)
 wreath(b,head+.212,.175,.199,scarlet,F.strip)
 // A single load-bearing core per corner. Four rotations create all
 // four, leaving an actual side-to-side view across the centre.
 b.box(13.851,y+reach*.5,-13.837,9.748,reach+.121,9.316,0x402b26,F.flute)
 b.box(13.851,y+reach*.5,-18.644,9.928,reach+.172,.786,rust,F.silver)
 for(let i=0;i<7;i++){
  const x=9.841+i*1.233
  b.box(x,y+reach*.5,-19.134,.258,reach,.339,i%2===0?bronze:steel,F.silver)
  if(i%3===0)b.panel(x,y+reach*.5,-19.32,.078,reach-.643,0,pearl,F.strip)
 }
 const shade=side%2===1&&!upper
 if(shade){
  b.box(0,y+1.677,-7.723,17.853,3.372,5.34,ink,F.wall)
  for(let i=0;i<4;i++)backWall(g,i%2?16:6,-6.567+i*4.402,y+1.618,-10.443,4.286,3.109,true,0xe9cd9f)
  b.box(0,y+3.413,-8.078,18.012,.42,8.836,bronze,F.silver)
  b.box(0,y+3.326,-12.604,18.047,.163,.269,pearl,F.strip)
 }
 for(let j=0;j<8;j++){
  const u=w*((j+.5)/4-1)
  const pit=bower(u,y+.028,-3.08)
  const h=r.range(3.117,Math.min(7.892,reach*.831))
  garden(q.leaves,...pit,r.range(1.374,2.386),r)
  if(j%3===1)tree(q,pit,h,r,true)
  if(r.chance(.566))hedge(q,r,u,foot,r.range(1.423,4.427),.241,true)
  const point=bower(u,hi-.433,-3.297)
  b.cyl(point[0],point[1],point[2],.396,.753,bronze,F.silver,7)
  b.cyl(point[0],point[1]-.367,point[2],.344,.062,pearl,F.led,7)
 }
 if(!upper){
  q.place(13.851,y,-13.837,0,()=>{
   for(const yaw of [pi,-pi*.5])q.place(0,0,0,yaw,()=>{
    g.panel(0,3.272,-4.897,8.022,6.016,0,0xe9c4a3,247,[1.05,.012,1.962,.991])
    b.box(0,reach-.585,-5.176,9.977,.81,1.927,bronze,F.silver)
    b.panel(0,reach-.707,-6.172,8.312,.167,0,pearl,F.strip)
    for(const v of [-4,-3,-2,-1,0,1,2,3,4]){
     b.box(v,reach*.5,-5.023,.093,reach,.231,bronze,F.silver)
    }
   })
  })
  b.cyl(0,y+.173,-14.832,2.167,.411,granite,F.silver,20)
  b.cyl(0,y+.369,-14.832,2.179,.098,pearl,F.strip,20)
  b.cyl(0,y+.473,-14.832,2.018,.169,0x628848,F.lawn,20)
  tree(q,[0,y+.562,-14.833],Math.min(6.812,reach*.668),r,true)
  garden(q.leaves,0,y+.596,-14.832,2.727,r)
  for(let j=-2;j<=2;j++){
   const w=j*3.38
   b.box(w,y+reach-.23,-13.54,.549,.472,17.271,0x7b5334,F.wood)
   b.box(w,y+reach-.457,-13.54,.097,.086,16.357,pearl,F.strip)
  }
 }
 q.light(0,y+3,-15.138,12.561,pearl,3.416)
}

function bowerFrame(q:Studio,side:number,r:RNG){
 const {b}=q,begin=165,lip=bowerHeight
 // Open steel lattice and overlapping strips of expanded metal. The
 // previous level remains visible through slots at the top from above.
 for(let j=0;j<18;j++){
  const from=(j/9-1)*halfRun,to=from+halfRun/9
  const a=j%6===1?3.546:j%3===0?1.429:.018
  const end=lip-a
  const d=j%2===0?.265:.081
  trellis(b,side,begin,end,from,to-.272,d,1,j%3===0?0xffc7bd:0xfffaf7)
  trellis(b,side,begin,end,from+.036,to-.311,d-.322,1,0x883731)
  // Circular truss above the greenery, including its radial ties.
  const step=4
  for(let i=0;i<step;i++){
   const h0=lerp(begin,lip,i/step),h1=lerp(begin,lip,(i+1)/step)
   const p=bower(from,h0,-.733),u=bower(from,h1,-.733)
   b.beam(p,u,.149,ink,F.silver)
   if((i+j)%2===0)b.beam(p,bower(to,h1,-.733),.099,steel,F.silver)
  }
  if(j%4===1)hedge(q,r,from,begin-.681,r.range(4.221,15.82),.796)
  if(j%6===1){
   const point=bower(from,end,-.172)
   b.cyl(point[0],end-.22,point[2],.167,.548,pearl,F.led,6)
  }
 }
 for(let k=0;k<=4;k++){
  const y=lerp(begin,lip-.588,k*.25)
  wreath(b,y,.436,-.816,ink,F.steel)
  wreath(b,y,.431,-.719,steel,F.silver)
  if(k%2===0)wreath(b,y+.243,.112,.427,k===4?gold:0xff5530,F.strip)
 }
 if(side%2===0){
  b.box(0,148.122,-9.673,15.697,.428,5.839,0xdad2be,F.stone)
  b.box(0,148.345,-9.673,15.1,.062,5.419,0x2faba4,F.aqua)
  for(const s of [-1,1]){
   b.box(0,148.341,-9.673+2.817*s,15.34,.102,.122,0x99efde,F.strip)
   b.cyl(7.478*s,148.769,-7.126,.085,.932,aluminium,F.steel,5)
  }
 }else{
  for(let j=0;j<4;j++){
   const u=(j-1.5)*2.584
   b.box(u,148.231,-10.812,1.533,.371,3.113,marble,F.cloth)
   b.beam([u,148.523,-11.54],[u,149.247,-12.499],1.528,bronze,F.wood,.144)
  }
 }
}
export function oasia(q:Studio){
 const r=new RNG(oasiaLot),{b}=q
 for(const t of shape(q,oasiaLot,-852,1119)){
  if(t.arcade===1)gallery(q,t,'O A S I A',[12,16,2,6],pearl,true)
  else ceiling(b,t,t.base,0x553325,F.board,true)
 }
 q.place(-852.331,0,1118.93,.161,()=>{
  islandRoof(q,new RNG(oasiaLot+2))
  for(let side=0;side<4;side++)q.place(0,0,0,side*pi*.5,()=>{
   let bottom=4
   for(let i=0;i<4;i++){
    const y=terraces[i],h=soffits[i]
    roomBand(q,side,bottom,y,rooms[i],r)
    veranda(q,side,y,h,r,i===3)
    bottom=h
   }
   bowerFrame(q,side,r)
   wreath(b,4,.506,.158,bronze,F.silver)
   wreath(b,4.113,.135,.208,gold,F.strip)
   if(side%2===0){
    b.box(0,5.51,-23.911,10.412,1.586,.822,ink,F.silver)
    q.w.name(q.sign,'O A S I A',0,5.467,-24.398,9.82,1.412,0,pearl)
   }
  })
 })
}

function islandRoof(q:Studio,r:RNG){
 const {b,g}=q
 for(let side=0;side<4;side++)q.place(0,0,0,side*pi*.5,()=>{
  // Skylight monitor, louvred plant screen and pendant lighting around
  // the top of each lift. The outside is cut back below the curved veil.
  q.place(13.853,165,-13.837,0,()=>{
   b.box(0,.301,0,9.476,.728,9.424,0xa6987b,F.deck)
   for(let j=0;j<6;j++){
    const x=1.51*j-3.801
    b.box(x,.75,0,1.313,.323,7.662,0x435361,F.solar)
    b.box(x,.843,0,.028,.119,7.64,aluminium,F.silver)
   }
   b.box(0,-.263,0,9.974,.236,9.774,pearl,F.strip)
   for(let i=0;i<4;i++)q.place(0,0,0,i*pi*.5,()=>{
    for(let j=0;j<6;j++)b.box((j-2.5)*1.519,-8.509,-4.953,.199,16.798,.276,bronze,F.silver)
    g.panel(0,-13.501,-4.946,7.673,6.86,0,0xe3c68a,247,[2.003,3.003,2.998,3.998])
    b.box(0,-9.722,-5.221,8.767,.411,1.156,0x6c4e36,F.silver)
    b.panel(0,-9.841,-5.862,8.519,.142,0,pearl,F.strip)
    for(let j=0;j<8;j++)b.box(0,-8.198+j*.859,-4.926,9.251,.133,.372,j%4===1?crimson:steel,F.silver)
   })
  })
  for(let k=0;k<6;k++){
   const root=bower(8.428+k*1.924,165.772,-4.884)
   garden(q.leaves,...root,r.range(1.221,2.331),r)
  }
  tree(q,[13.473,165.936,-14.628],r.range(4.125,7.399),r,true)
  b.box(0,165.14,-17.556,19.628,.371,4.293,0x765336,F.board)
  b.box(0,165.416,-15.457,19.51,.56,.261,bronze,F.silver)
  b.panel(0,165.52,-15.274,19.4,.151,pi,pearl,F.strip)
  for(let i=-3;i<=3;i++)garden(q.leaves,i*2.446,165.322,-17.578,r.range(1.63,3.225),r)
  // Planting circles, covered daybeds and a shallower centrepiece
  // break up the orthogonal geometry under the circular roof opening.
  tree(q,[6.738,148.419,-5.523],r.range(5.209,9.418),r,true)
  for(let i=0;i<=3;i++)garden(q.leaves,4.39+i*1.478,148.081,-5.356,r.range(1.26,2.114),r)
  if(side%2===1){
   for(const x of [-5.136,5.136]){
    b.cyl(x,150.128,-12.539,.089,4.251,bronze,F.silver,7)
    b.cyl(x,150.128,-8.557,.089,4.251,bronze,F.silver,7)
   }
   for(let k=-6;k<=6;k++)b.box(k*.854,152.324,-10.306,.786,.251,6.249,k%2?0xe6d7b0:marble,F.cloth)
  }
 })
 b.cyl(0,148.126,0,5.184,.265,aluminium,F.silver,32)
 b.cyl(0,148.298,0,5.121,.141,pearl,F.strip,32)
 b.cyl(0,148.471,0,4.892,.224,0x57722a,F.lawn,31)
 for(let j=0;j<18;j++)garden(q.leaves,...arc([0,148.53,0],3.894,j*TAU/18),r.range(1.38,2.316),r)
 tree(q,[0,148.617,0],11.729,r,true)
 q.light(0,150.281,0,8.253,pearl,3.441)
}

export function oasiaSkyline(q:Studio){
 const {b,g,leaves}=q,r=new RNG(182)
 q.place(-852.331,0,1118.93,.161,()=>{
  for(let side=0;side<4;side++)q.place(0,0,0,side*pi*.5,()=>{
   let y=-1.882
   for(let i=0;i<4;i++){
    const h=terraces[i],hi=soffits[i]
    for(const dir of [-1,1]){
     trellis(b,side,y,hi,dir<0?-halfRun:13,dir<0?-13:halfRun,.007,4)
     for(let j=y+4;j<hi;j+=5.226){
      const u=dir*r.range(12.538,18.683)
      spray(leaves,bower(u,j,.714),-pi*.5+u*.028,5.419,r.range(4.216,7.921),.267,0,0xadc394,true)
     }
    }
    g.panel(0,(y+h)*.5,-22.48,26.4,h-y,0,0x93564d,223,[0,y,26.4,h])
    const n=rooms[i]
    for(let j=0;j<n;j++){
     const level=lerp(y,h,j/n)
     trellis(b,side,level,level+1.581,-13,13,0,1)
     const a=r.range(-12.417,12.492)
     spray(leaves,bower(a,level,.213),-pi*.5,4.762,4.859,.373,1,0xb2dc81,false)
    }
    for(const x of [-10,-5,0,5,10])b.panel(x,(y+h)*.5,-23.57,1.041,h-y,0,0xf3d19d,F.trellis,[x,y,x+1,h])
    b.box(13.851,h*.5+hi*.5,-13.837,9.748,hi-h+.291,9.316,0x402b26,F.flute)
    wreath(b,h,.713,.137,pearl,F.strip)
    slab(b,h,0x998152,F.board)
    slab(b,hi,0x604233,F.board,true)
    for(let j=-2;j<=2;j++)spray(leaves,bower(j*5.129,h,-1.218),-pi*.5,7.16,r.range(3.28,5.94),.44,1,0xd2eaba,true)
    y=hi
   }
   trellis(b,side,y,bowerHeight)
   wreath(b,bowerHeight-.474,.266,.449,gold,F.strip)
  })
 })
}
