import {Batch,V,add,unit,sub,scale,between} from '../geometry'
import {RNG,sin,cos,TAU} from '../math'
import {Studio,Monuments} from './atelier'
import {Tower,inShape} from './atlas'
import {F} from './fabric'
import {L} from './optics'
import {ceiling,edges} from './buildings'
import {pi,lathe,pipe,smoothChain,changeY} from './loft'
import {backWall,boutique} from './boutique'
import {skyloop} from './skyloop'
import {marques} from './wordmarks'
import {garden,coconut} from './trees'

const ivory=0xe6e2d2,sand=0xb19c7b,brass=0xc68f56,teak=0xac7151,nickel=0x91a0aa,steel=0x63727a,iron=0x263440,coal=0x11171d
const pearl=0xffdc9a,amber=0xffad4b,blue=0x64c8ff,ice=0x8aedea
export const expoLots=[1056849313,1056849314,1056849315]
export const shoppingCentre=2298319
const ball=821764692,facet=172013197

// Opposing rims of the gallery skylight sampled along the shopping centre.
// The two sides have different radii, especially at the northern turn.
const rail=(a:number[][])=>smoothChain(a.map(([x,z])=>[x,14.88,z]))
const front=rail([[574.2,432.2],[607.4,405.8],[658.4,346.4],[688.8,307],[716,269.6],[753.5,218.47],[780.4,154.8],[795.2,120.6],[803.6,96.6],[817,53.2],[828.6,32.8],[846,16],[865.2,1.2]])
const back=rail([[602,461.8],[642,422.6],[681,379],[719.6,329.4],[753.4,279.2],[772.2,234.8],[811.4,156],[824,126.2],[834.2,88.4],[848,59.2],[858,44.6],[864.6,37.8],[882,27]])
export function vaultPoint(t:number,u:number,offset=0):V{
 const a=front(t),b=back(t)
 const radius=Math.hypot(a[0]-b[0],a[2]-b[2])*.5
 const depth=radius+.874+offset
 const top=Math.min(20.31,radius*.869+1.103)+offset
 const p=between(a,b,.5-.5*cos(pi*u)*depth/radius)
 return changeY(p,top*sin(pi*u))
}
function vault(q:Studio){
 const {b}=q,glazing=new Batch()
 const n=108,m=16
 const grid:V[][]=[],normals:V[][]=[]
 // Rib normals follow the ellipse across the span. The glazed shell is
 // translucent, so the tension ties are visible below the high panels.
 for(let i=0;i<=n;i++){
  const t=i/n,axis=unit(sub(back(t),front(t)))
  const row:V[]=[],norm:V[]=[]
  for(let j=0;j<=m;j++){
   const a=pi*j/m
   row.push(vaultPoint(t,j/m))
   norm.push(unit([-cos(a)*axis[0],1.083*sin(a),-cos(a)*axis[2]]))
  }
  grid.push(row);normals.push(norm)
 }
 for(let i=0;i<=n;i++){
  const t=i/n,a=grid[i],end=!i||i===n
  for(let j=0;j<m;j++){
   const rib=j<5||j>11
   if(i<n){
    const c=grid[i+1],r=normals[i],s=normals[i+1]
    glazing.quad(a[j],c[j],c[j+1],a[j+1],rib?0x709ab3:0x9dc3cb,rib?32:49,undefined,[r[j],s[j],s[j+1],r[j+1]])
    if(i%3===0||j%2===0)b.beam(a[j],c[j],.139,steel,F.silver)
    if([0,3,13].includes(j))b.beam(a[j],c[j],j===0?.376:.19,j===3?0xffdda4:pearl,F.strip)
    if(j===8)b.beam(a[j],c[j],.858,nickel,F.silver,.26)
   }
   b.beam(a[j],a[j+1],end?.553:i%3?.139:.323,ivory,F.silver)
   if(i%6===0){
    const q0=vaultPoint(t,j/m,-1.137),q1=vaultPoint(t,(j+1)/m,-1.137)
    b.beam(q0,q1,.167,rib?pearl:ivory,rib?F.strip:F.silver)
    b.beam(j%2?a[j+1]:a[j],j%2?q0:q1,.097,nickel,F.silver)
   }
   if(end){
    const lo=between(a[0],a[m],.5-.5*cos(pi*j/m))
    const hi=between(a[0],a[m],.5-.5*cos(pi*(j+1)/m))
    const normal=unit(sub(vaultPoint(t,.5),vaultPoint(t?1-1/n:1/n,.5)))
    glazing.quad(lo,hi,a[j+1],a[j],0x759aaa,22,undefined,normal)
    if(j)b.beam(lo,a[j],.211,steel,F.silver)
    b.beam(add(a[j],scale(normal,.303)),add(a[j+1],scale(normal,.303)),.18,pearl,F.skyline)
   }
  }
  if(i%6===0){
   b.beam(a[0],a[m],.336,iron,F.steel)
   b.beam(changeY(a[0],.26),changeY(a[m],.26),.207,amber,F.strip)
   if(!end)for(const k of [4,8,12])b.beam(a[k],between(a[0],a[m],k===4?.243:k===12?.757:.5),.091,steel,F.silver)
  }
 }
 for(let i=0;i<n;i++){
  const a=grid[i],d=grid[i+1]
  for(const k of [0,m]){
   b.beam(changeY(a[k],-.161),changeY(d[k],-.161),2.967,steel,F.silver,.517)
   b.beam(changeY(a[k],.237),changeY(d[k],.237),.507,pearl,F.skyline,.31)
  }
 }
 q.chunk.static(glazing,q.f.laminate,L.glass,9)
}

// The shell is 30 m across and rises 17 m from its deck. Each of the ten
// narrow radial frames carries eleven curved panels. Four smaller panels
// glaze the ocular opening. Fins inside the glass block the high sun.
export function pavilionPoint(u:number,t:number,inset=0):V{
 const a=-.102+(1.425+.102)*t
 return [cos(u*TAU)*cos(a)*(15.08-inset),1.93+sin(a)*(15.41-inset),sin(u*TAU)*cos(a)*(15.08-inset)]
}
function sphere(q:Studio){
 const glass=new Batch(),{b,leaves}=q,rng=new RNG(721)
 const x=620.026,z=295.482
 q.place(x,0,z,0,()=>glass.place(x,0,z,0,()=>{
  b.cyl(0,-.644,0,16.278,1.939,steel,F.stone,60,16.153)
  b.cyl(0,.279,0,16.272,.211,ivory,F.tiles,60,16.32)
  b.cyl(0,-.12,0,16.318,.143,pearl,F.skyline,60,undefined,false)
  b.cyl(0,.384,0,15,.041,0xc1ad8e,F.tiles,48)
  const point=pavilionPoint
  for(let i=0;i<10;i++){
   const u=i/10
   pipe(b,v=>point(u,v,.057),18,.086,nickel,F.silver,5)
   for(let j=0;j<11;j++){
    const r=j/11,s=(j+1)/11
    for(let k=0;k<4;k++){
     const a=u+k/40,d=u+(k+1)/40
     const n=(a:number,t:number)=>unit(sub(point(a,t),[0,1.93,0]))
     glass.quad(point(a,r),point(d,r),point(d,s),point(a,s),0xb4ddec,29,undefined,[n(a,r),n(d,r),n(d,s),n(a,s)])
    }
   }
  }
  for(let i=0;i<4;i++){
   const a=i*.25
   for(let j=0;j<8;j++)glass.tri(point(a+j/32,1),point(a+(j+1)/32,1),[0,17.326,0],0xc1dfdb,31,[0,1,0])
   b.beam([0,17.326,0],point(a,1),.075,ivory,F.silver)
  }
  for(let i=1;i<=11;i++){
   const t=i/11,p=point(0,t),r=p[0],y=p[1]
   const d=1.242-.573*t
   lathe(b,[0,0,0],[[y-.061,r+.019],[y+.051,r+.019],[y+.072,r*.953],[y+.117,Math.max(.41,r-d)],[y-.094,Math.max(.445,r-d+.02)]],48,ivory,F.silver)
   if(i>1)lathe(b,[0,0,0],[[y-.07,r-.19],[y-.127,r-d+.039]],48,i>=10?pearl:0xb6aa93,F.strip)
   if(i%3===0)b.cyl(0,y,0,r+.027,.107,0xeddabb,F.strip,48,undefined,false)
  }
  b.cyl(0,17.153,0,2.324,.14,pearl,F.skyline,24,undefined,false)
  for(let i=0;i<10;i++){
   const a=(i+.5)*TAU/10
   q.place(11.534*cos(a),.397,11.534*sin(a),a+pi/2,()=>{
    if(i!==3&&i!==4){
     b.cyl(0,.38,0,1.092,.75,ivory,F.stone,10,1.184)
     b.cyl(0,.074,0,1.156,.087,pearl,F.strip,10)
     coconut(leaves,b,[0,.746,0],rng.range(4.467,6.844),rng,false)
     for(let k=0;k<8;k++)garden(leaves,.739*cos(k*.785),.693,.775*sin(k*.785),rng.range(.524,1.24),rng)
     for(const s of [-1,1]){
      b.box(s*1.983,.991,0,1.347,1.981,.521,teak,F.wood)
      q.w.billboard(q.sign,(i*3+(s===1?2:0))%8,s*1.983,1.161,-.287,1.18,1.358,0,false)
     }
    }
   })
   q.light(10.51*cos(a),5.446,10.51*sin(a),11.011,0xffdb98,.827)
  }
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   if(!i&&!j)continue
   q.place(i*5.234,.396,j*5.117,.586,()=>{
    b.box(0,1.031,0,3.93,.179,1.657,teak,F.wood)
    for(const s of [-1,1])b.box(s*1.704,.513,0,.149,1.037,1.496,sand,F.wood)
    for(let k=-1;k<=1;k++){
     b.box(k*1.226,1.318,0,.046,.359,.098,steel,F.silver)
     b.box(k*1.226,1.607,0,.763,.462,.069,iron,F.silver)
     b.panel(k*1.226,1.604,.041,.721,.419,pi,k?ice:0xff6554,F.strip)
    }
   })
   q.guest(i*5.216,.413,j*5.202+1.417,.63,rng.int(1907)+255)
  }
  b.cyl(0,.583,0,2.257,.383,ivory,F.stone,24)
  b.cyl(0,.737,0,2.283,.128,blue,F.skyline,24)
  for(let i=0;i<3;i++){
   const h=1.426+1.068*i
   pipe(b,t=>[1.615*cos(t*TAU),h+2.937*t,1.615*sin(t*TAU)],32,.074,i===1?ice:pearl,F.illumine,6)
  }
  q.light(0,5.316,0,15.872,0xcdf4ff,1.371)
 }))
 q.chunk.static(glass,q.f.laminate,L.glass,8)
}

function crystal(q:Studio){
 const {b}=q,t=q.tower(facet)
 if(!t)return
 const shell=new Batch(),inside=0x1f2b30
 ceiling(b,t,.236,inside,F.stone)
 ceiling(b,t,6.321,teak,F.wood)
 // The irregular lower polygon anchors each corner. The upper eaves
 // fan outward and climb towards the deep side of the peninsula.
 const roof=(x:number,z:number):V=>[t.x+(x-t.x)*1.116,14.632+(t.z-z)*.192+(x-t.x)*.132,t.z+(z-t.z)*1.116]
 const mid=roof(t.x,t.z)
 let id=307
 edges(t,(x,z,c,s,w)=>{
  const p:V=[x,0,z],u=x+c*w,v=z+s*w,n:V=[s,0,-c]
  const index=id++
  const a=roof(x,z),d=roof(u,v)
  const face=(t:number,y:number)=>between(between(p,[u,0,v],t),between(a,d,t),y)
  b.tri(a,d,mid,steel,F.silver,[0,1,0])
  b.beam(a,d,.476,ivory,F.silver)
  b.beam(a,mid,.342,iron,F.silver)
  b.beam(changeY(a,-.218),changeY(d,-.218),.23,pearl,F.skyline)
  const count=Math.ceil(w/3.37)
  for(let i=0;i<count;i++){
   const u=i/count,v=(i+1)/count
   const p0=face(u,0),p1=face(v,0),p2=face(v,1),p3=face(u,1)
   shell.quad(p0,p1,p2,p3,0x688797,39,undefined,n)
   b.beam(p0,p3,.139,iron,F.silver)
   const key=index*23+i
   q.g.quad(p0,p1,[p1[0],5.784,p1[2]],[p0[0],5.784,p0[2]],0xd6a67f,247,[key+.016,5.01,key+.984,5.974],n)
  }
  for(let i=1;i<=8;i++){
   const a=face(0,i/9),d=face(1,i/9)
   b.beam(a,d,.106,i===4?pearl:steel,i===4?F.strip:F.silver)
  }
  q.place(x,0,z,Math.atan2(s,c),()=>{
   b.box(w/2,-.708,0,w,2.127,.483,iron,F.silver)
   b.box(w/2,.163,-.37,w,.147,.428,pearl,F.skyline)
   if(w<14)return
   b.box(w/2,4.607,-1.579,w*.683,1.549,.321,iron,F.silver)
   q.w.name(q.sign,'CRYSTAL   PAVILION',w/2,4.623,-1.806,w*.619,1.074,0,pearl)
   for(let j=0;j<w;j+=4.83)q.light(j,4.669,-1.19,7.04,0xf6c573,.93)
  })
 })
 b.box(730.87,9.1,94.396,13.399,5.79,15.913,0x222e33,F.glass,.321)
 for(let i=0;i<11;i++){
  const a=i*2.39996
  b.cyl(731+7.336*sin(a),8.563,94+9.573*cos(a),.111,4.68,i%2?pearl:ice,F.skyline,7)
 }
 q.chunk.static(shell,q.f.laminate,L.glass,8)
}

// Three parent plates sit above seven separate ground footprints. Their
// matching arcade polygons are shared with collision and road clearance.
export function conventionShapes(q:Studio,id:number){
 const anchor=q.tower(id)
 if(!anchor)return []
 return q.a.cell(anchor.x,anchor.z).towers.filter(t=>t.id===id)
}
function southPlate(q:Studio,t:Tower,north:boolean){
 const {b,g,sign}=q,low=t.base||-.241,h=t.h,pier=t.arcade===1
 if(!pier){
  ceiling(b,t,h,0x797c77,F.tiles)
  ceiling(b,t,t.base,0x625c50,F.silver,true)
 }
 const mall=q.tower(shoppingCentre)
 edges(t,(x,z,c,s,len,inner,chain)=>{
  const yaw=Math.atan2(s,c)
  const u=x+len*.5*c,v=z+len*.5*s
  const enclosed=mall&&inShape(u+.65*s,v-.65*c,mall)
  q.place(x,0,z,yaw,()=>{
   const centre=len*.5
   if(pier){
    if(enclosed)return
    const count=Math.ceil(len/5.38)
    const span=len/count
    b.box(centre,.376,0,len,.819,.179,steel,F.stone)
    for(let i=0;i<count;i++){
     const x=(i+.5)*span
     const seed=(t.seed+i)%31
     if(span>3.19){
      backWall(g,[12,9,12,0,19,8,22][seed%7],x,1.953,0,span+.013,4.129,false,0xb6cacf)
      b.box(x,1.928,-.064,.083,4.07,.109,nickel,F.silver)
     }else b.panel(x,1.923,0,span+.013,4.166,0,steel,F.darkGlass)
     b.box(x-span/2,1.972,0,.324,4.151,.237,ivory,F.silver)
     b.box(x,3.317,-.064,span,.079,.117,iron,F.steel)
     if(i%2)q.light(x,3.396,-.426,8.913,pearl,.907)
    }
    return
   }
   const lower=enclosed?14.78:low
   if(len<1){
    b.box(centre,(lower+h)*.5,0,len,h-lower,.19,steel,F.silver)
    return
   }
   g.panel(centre,(lower+h)*.5,0,len,h-lower,0,0x4b5c66,133,[chain,lower,chain+len,h])
   b.box(centre,h-.522,0,len+.19,1.064,1.123,ivory,F.silver)
   b.box(centre,h-.99,-.557,len,.243,.227,pearl,F.skyline)
   if(enclosed)return
   b.box(centre,4.991,-.316,len+.21,1.85,.796,iron,F.fascia)
   b.box(centre,4.397,-.782,len,.133,.125,pearl,F.strip)
   b.box(centre,9.034,-.913,len+.443,.444,2.012,ivory,F.silver)
   b.box(centre,8.911,-1.936,len,.169,.161,pearl,F.skyline)
   const count=Math.ceil(len/5.931),width=len/count
   for(let j=0;j<count;j++){
    const x=j*width
    b.box(x,14.588,-.246,.284,20.62,.537,ivory,F.silver)
    b.beam([x,7.011,0],[x,9.157,-1.872],.208,nickel,F.silver)
    b.box(x,16.919,-.596,.094,14.5,.117,j%4===0?amber:nickel,j%4===0?F.strip:F.silver)
    if(j%2===0)b.box(x+width/2,12.485,-.18,width,.618,.659,steel,F.silver)
   }
   if(len>45||len>35&&v>460&&s<0){
    const message=north?'SANDS   THEATRE':'EXPO  &  CONVENTION'
    const w=north?21.518:26.89
    b.box(centre,13.212,-.799,w+2.486,3.629,.347,iron,F.fascia)
    q.w.name(sign,message,centre,13.245,-1.022,w,2.026,0,pearl)
   }
  })
 })
}
function podium(q:Studio){
 const {b}=q
 for(const id of expoLots)for(const t of conventionShapes(q,id))southPlate(q,t,id!==expoLots[0])
 // Each of the overlapping wave-roof sections follows its own footprint,
 // rather than an extruded rectangle with a repeated length and angle.
 for(let id=827847245;id<=827847307;id++){
  const t=q.tower(id)
  if(!t||t.x<500||t.x>960||t.z<=0||t.h<25.01)continue
  const shade=(id%4===0?0xc1c6c2:id%4===1?0xadbbbf:0xb5bec0)
  ceiling(b,t,t.h,shade,F.silver)
  edges(t,(x,z,c,s,len)=>{
   const a=Math.atan2(s,c),u=x+c*len/2,v=z+s*len/2
   b.box(u,(t.h+24.91)*.5,v,len+.038,t.h-24.91,.144,steel,F.grate,a)
   b.box(u,t.h-.36,v,len+.29,.794,.483,ivory,F.silver,a)
   if(len>11)b.box(u,t.h-.81,v,len,.156,.522,id%3?pearl:blue,F.strip,a)
  })
 }
}

function arcade(q:Studio){
 const {b,g}=q,t=q.tower(shoppingCentre),glazing=new Batch()
 let position=0
 if(!t)return
 ceiling(b,t,14.877,0x94877a,F.silver)
 edges(t,(x,z,c,s,len,inner,chain)=>{
  const yaw=Math.atan2(s,c),w=len
  const face=s<.32&&c<.846,towerX=x
  q.place(x,0,z,yaw,()=>{
   const m=w/2
   if(!face){
    g.panel(m,6.861,0,w,16.018,0,0x647d85,126,[chain,-1.148,chain+len,14.87])
    b.box(m,14.499,-.041,w+.19,.79,.812,ivory,F.silver)
    return
   }
   const bays=Math.ceil(w/12.77),span=w/bays
   for(let i=0;i<bays;i++){
    const x=(i+.5)*span
    const k=(position++*7+11)%127
    const display=[14,13,15,5,10,19,23,11,18,6,16,21,22,14,12,13,17][k%17]
    for(let n=0;n<3;n++){
     const height=n===0?4.687:5.07,y=n===0?2.229:4.562+(n-.5)*5.061
     const u=(17*k+n*6)%125
     if(!n&&span>6){
      const depth=boutique(b,x,span,display,k)
      backWall(g,display,x,2.122,depth+.008,span+.019,3.92,true)
      glazing.place(towerX,0,z,yaw,()=>glazing.panel(x,2.001,-.051,span,4.08,0,0xb8cdd3,16))
     }else{
      for(let j=0;j<2;j++){
       const id=u+j
       g.panel(x+(j-.5)*.5*span,y,0,span*.5+.036,height,0,n===1?0x87bed3:0xe8bd94,n===1?247:246,[id+.015,n+.02,id+.987,n+.993])
      }
     }
    }
    const count=Math.ceil(span/3.635)
    for(let j=0;j<count;j++){
     const dx=x+(j/count-.5)*span
     b.box(dx,7.274,-.069,.134,15.234,.458,nickel,F.silver)
     if(j===0){
      b.box(dx,7.176,-.431,.406,14.455,.479,ivory,F.silver)
      b.box(dx,7.428,-.702,.107,13.116,.053,k%2?pearl:blue,F.strip)
     }
    }
    if(span<6)continue
    b.box(x,4.289,-.739,span-.18,1.096,.764,k%4?iron:0x513733,F.fascia)
    const marque=marques[k%marques.length]
    q.w.name(q.sign,marque,x,4.265,-1.155,Math.min(span*.731,1.58+marque.length*.365),.789,0,k%5?pearl:ice)
    b.box(x,5.184,-1.836,span-.124,.218,3.79,steel,F.silver)
    b.box(x,5.135,-3.714,span-.123,.152,.131,brass,F.brass)
    b.box(x,4.993,-3.655,span-.49,.116,.127,pearl,F.strip)
    for(const off of [-.38,.38])b.beam([x+off*span,5.291,-3.361],[x+off*span,7.114,-.147],.064,ivory,F.silver)
    q.light(x,4.516,-2.767,12.812,0xffd598,1.201)
   }
   b.box(m,-.524,0,w,1.683,.72,iron,F.silver)
   b.box(m,3.621,-.084,w,.102,.177,nickel,F.silver)
   for(const y of [4.936,9.485,14.419]){
    b.box(m,y,-.043,w+.331,.807,1.22,y>13?ivory:steel,F.silver)
    b.box(m,y-.356,-.731,w,.13,.345,pearl,F.strip)
   }
   if(w>28.5&&(z>430||z>346&&z<372||z>182&&z<204)){
    const wide=Math.min(34.97,len-3.36)
    b.box(m,11.976,-.835,wide,3.551,.311,iron,F.silver)
    q.w.name(q.sign,z>445?'S A N D S':z>410?'THE  SHOPPES':z>240?'MARINA  BAY  SANDS':'BAYFRONT',m,11.934,-1.073,wide*.821,2.293,0,pearl)
   }
  })
 })
 q.chunk.static(glazing,q.f.laminate,L.glass,11)
}

export function marinaShops(m:Monuments){
 skyloop(m)
 m.omit([shoppingCentre,ball,facet,...expoLots])
 m.omitIn(t=>t.id>=827847245&&t.id<=827847307&&t.x>500&&t.x<960&&t.z>0)
 m.site(783,273,2514,podium,'sands-podium')
 m.site(780,221,2408,arcade,'sands-shops')
 m.site(766,242,2410,vault,'sands-vault')
 m.site(620,296,1821,sphere,'sands-glass')
 m.site(734,91,1627,crystal,'sands-facet')
}
