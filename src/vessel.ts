import {Batch,Ink,S,V,between} from './geometry'
import {abs,cos,sin,lerp,TAU,max,min,clamp,RNG} from './math'
import {berth,terminal,shipPoint,beam,gang,gangHeight,decks,hull,plates,stacks,deckWidth,opening,stairB,flightPad,basin} from './liner'
import type {Scenery} from './roads'
import {grand} from './grand'
import {terrace} from './wintergarden'
import {deckGear} from './deckGear'
import {Shipyard,white,pearl,navy,putty,brass,cham,warm,red,orange,lagoon,teal,lemon,oak,burl,deep,cyan,steel,wine,banister,crossSection,pennant,edgeStrip} from './shipyard'

const half=Math.PI*.5,tau=TAU,sides=[-1,1],deck=decks[0]
function fairedHull(q:Shipyard){
 const {keel:b,trim:t,room:r}=q
 const curve:[number,number,number][]=[]
 for(const s of sides)for(const p of s===1?[...hull].reverse():hull)curve.push([p[0],0,s*p[1]])
 curve.push(curve[0])
 type Level=[number,number,number,number,number?,number?]
 const lines:Level[]=[
  [-3.9,.898,.868,red],[-1.355,.938,.93,0xd93131],[-1.163,.946,.941,pearl],
  [.236,.981,.976,navy],[2.21,.997,.995,navy,S.porthole,1],
  [4.34,1,1,0x192b43,S.porthole,2],[4.469,1,1,brass,S.gilt],
  [5.956,1,1,pearl],[6.072,1,1,lemon,S.strip],[deck,1,1,navy]
 ]
 let d=0
 for(let i=1;i<curve.length;i++){
  const a=curve[i-1],z=curve[i],d1=d+Math.round(Math.hypot(a[0]-z[0],a[2]-z[2])/2.07)
  const point=(u:V,k:Level):V=>[u[0]*k[1],k[0],u[2]*k[2]]
  for(let j=1;j<lines.length;j++){
   const row=lines[j],prev=lines[j-1],v=row[5]||0
   b.quad(point(a,prev),point(z,prev),point(z,row),point(a,row),row[3],row[4]??S.marine,[d,v,d1,v+1])
  }
  d=d1
 }
 // Recessed transom and long backlit bronze hull lettering.
 for(const s of sides){
  q.place(0,0,s*21.61,s<0?0:Math.PI,()=>{
   for(const x of [-32,32]){
    t.box(x,3.153,.008,17.94,2.567,.235,navy,S.marine)
    q.name(x,3.153,-.119,17.74,2.348,0,'T I D E L I N E','潮  汐  号     •     S  I  N  G  A  P  O  R  E')
   }
   for(let i=-8;i<=8;i++){
    const u=i*7.611
    t.box(u,5.194,-.059,5.87,.784,.146,navy,S.marine,0,false)
    for(const a of [-2.027,0,2.027]){
     r.box(u+a,5.194,-.139,1.84,.626,.047,0x96b9b4,S.window)
     r.box(u+a,5.44,-.172,1.84,.069,.042,i%3===0?cyan:warm,S.lamp)
    }
   }
  })
 }
 q.name(-94.64,3.11,0,16.1,2.64,-half,'T I D E L I N E','SINGAPORE     •     01° N')
 for(const s of sides){
  const a=91.899,z=beam(a)*s,ang=Math.atan2(-.552*s,1)+(s>0?Math.PI:0)
  q.place(a,3.114,z,ang,()=>{
   r.box(0,0,-.17,6.871,2.01,.365,navy,S.marine)
   q.name(0,.02,-.369,6.68,1.19,0,'TIDELINE')
   t.ring([-1.51*s,-.997,-.604],.521,.164,brass,S.gilt,12,true)
   t.beam([-1.51*s,-.997,-.641],[-1.51*s,-3.05,-.524],.158,steel,S.machined)
   for(const sg of sides)t.beam([-1.51*s,-3.056,-.524],[-1.51*s+sg*.95,-2.517,-.578],.176,steel,S.machined)
  })
 }
}
function floors(q:Shipyard){
 const {keel:b,room:r,trim:t}=q
 for(const {a,b:u,inner,m,n,k} of plates)for(const s of sides){
  const y=decks[k],y0=y-.31
  const top:V[]=[[a,y,s*m],[u,y,s*n],[u,y,s*inner],[a,y,s*inner]]
  const foot=top.map(p=>[p[0],y0,p[2]] as V)
  b.quad(top[0],top[1],top[2],top[3],k===1?0xc79467:0xd0a26d,S.teak)
  if(k){
   b.quad(foot[0],foot[1],foot[2],foot[3],0xddc79b,S.onyx)
   for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.quad(foot[i],foot[j],top[j],top[i],pearl,S.marine)
   }
  }
  if(m<deckWidth(a,k)-.001)continue
  const p=(x:number,y:number,w:number):V=>[x,y,w*s]
  const u0=p(a,y,m),u1=p(u,y,n)
  if(!k&&s<0&&a<0&&u>0){
   const f=gang.w*.5
   banister(q,u0,[-f,y,-m]);banister(q,[f,y,-m],u1)
  }else banister(q,u0,u1)
  if(k){
   b.beam(p(a,y-.263,m),p(u,y-.263,n),.421,pearl,S.marine,.566)
   t.beam(p(a,y-.191,m+.22),p(u,y-.191,n+.22),.046,brass,S.gilt,.158)
   b.beam(p(a,y-.462,m+.223),p(u,y-.462,n+.223),.047,k===2?cyan:lemon,S.strip,.066)
  }
 }
 for(let k=0;k<3;k++)for(const x of k===0?[-94.6,105.4]:k===1?[-83,83]:[-58.5,64.5]){
  const d=deckWidth(x,k),y=decks[k]
  banister(q,[x,y,-d],[x,y,d])
  if(k){
   b.box(x,y-.263,0,.421,.566,d*2,pearl,S.marine)
   t.box(x,y-.45,0,.436,.08,d*2,k===2?cyan:lemon,S.strip)
  }
 }
 for(const s of sides){
  const y=decks[1]
  banister(q,[-opening.w,y,opening.d*s],[opening.w,y,opening.d*s],2.569,1)
  for(const sign of sides){
   banister(q,[opening.w*sign,y,opening.d*s],[opening.w*sign,y,2.73*s],2.03,1)
   const x=stairB.from*sign,h=decks[2],m=stairB.z*s
   banister(q,[x,h,m-1.82],[x,h,m+1.82],1.894,1)
   for(const a of [-1.82,1.82])banister(q,[x,h,m+a],[stairB.to*sign,h,m+a],1.613,1)
  }
 }
 // Outriggers tying the open promenades back to the superstructure.
 for(const s of sides)for(let i=-7;i<=7;i++){
  const x=i*8.14
  for(const k of [1,2]){
   const y=decks[k]
   const w=k===1?18.52:14.4
   if(k===2&&(abs(x)>49||abs(x)>26&&abs(x)<41))continue
   const inside=k===2&&abs(x)>24?7:12.43
   r.beam([x,y-.47,w*s],[x,y-.47,inside*s],.331,pearl,S.marine,.259)
   if(abs(x)>4)r.beam([x,y-.62,(w-.764)*s],[x,y-2.671,inside*s],.31,pearl,S.marine,.41)
   t.beam([x,y-.641,(w-.69)*s],[x,y-.641,(w-2.53)*s],.222,warm,S.lamp,.046)
  }
 }
}
function tenders(q:Shipyard){
 const {keel:b,room:r,trim:t,fine:f}=q
 for(const side of sides)for(const i of [-4,-3,-2,-1,1,2,3,4]){
  const x=Math.sign(i)*(14+(abs(i)-1)*13.68)
  q.place(x,deck,side*22.553,side>0?Math.PI:0,()=>{
   crossSection(t,0,1.942,0,4.17,.825,0,2.795,0,5.6,1.359,0xb73717,S.marine,12)
   crossSection(b,0,2.794,0,5.616,1.38,0,3.374,0,5.509,1.264,orange,S.marine,12,true)
   crossSection(t,0,3.38,0,4.77,1.148,0,4.34,0,3.94,.844,orange,S.marine,12,true)
   for(let j=-3;j<=3;j++){
    const a=abs(j)/3
    r.box(j*1.043,3.793,-.897+a*a*.281,.89,.599,.461,navy,S.window)
    if(j%3===0)f.box(j*1.043,3.897,-1.129+a*a*.281,.68,.086,.056,warm,S.strip)
   }
   for(const s of sides){
    t.box(s*3.47,5.469,2.59,.248,.236,5.572,putty,S.marine)
    t.beam([s*3.47,5.384,.595],[s*3.47,4.486,3.868],.16,pearl,S.marine)
    r.box(s*3.47,4.718,0,.055,1.55,.062,steel,S.railSteel)
    r.box(s*3.47,3.032,0,.178,.31,2.23,pearl,S.marine)
   }
  })
 }
}
function funnels(q:Shipyard){
 const {keel:b,trim:t,room:r}=q,y=decks[2]
 for(const [j,x] of stacks.entries()){
  const height=j===0?14.42:12.17
  q.place(x,y,0,0,()=>{
   t.box(0,.7,0,8.04,1.42,8.31,deep,S.marine)
   const levels=[
    [1.42,4.214,4.23,navy],[1.56,4.224,4.24,cyan],[1.796,4.39,4.62,pearl],
    [2.023,5.42,4.66,pearl],[2.24,5.54,4.734,red],[height-3.246,6.81,3.66,red],[height-3.006,6.89,3.68,cham],
    [height-2.572,6.879,3.71,navy],[height-2.461,6.89,3.72,warm],[height,6.67,3.61,deep]
   ]
   const f=(h:number)=>-.313*h+.386
   for(let i=1;i<levels.length;i++){
    const [h,w,d,c]=levels[i],[g,v,k]=levels[i-1]
    crossSection(b,f(g),g,0,v,k,f(h),h,0,w,d,c,c===cham||c===warm||c===cyan?S.strip:S.marine,30,i===levels.length-1)
   }
   for(const k of [0,.56,1.15]){
    const h=height-k-.198
    crossSection(t,f(h),h,0,6.931,3.734,f(h),h+.107,0,6.931,3.734,steel,S.machined,28)
   }
   for(const side of sides){
    const u=f(height*.509)
    q.place(u,height*.49,side*4.199,side<0?0:Math.PI,()=>{
     // A compass rose suspended between two swept gold pinstripes.
     t.ring([0,0,-.332],2.186,.135,pearl,S.marine,24,true)
     for(let i=0;i<8;i++){
      const a=i*tau/8,l=i%2===0?2.579:1.218
      const tip:V=[cos(a)*l,sin(a)*l,-.448]
      for(const dir of sides)t.tri(tip,[.49*cos(a+dir*.641),.49*sin(a+dir*.641),-.36],[0,0,-.518],dir<0?cham:warm,S.gilt)
     }
     for(const k of [0,.347])for(const s of sides){
      r.beam([s*2.34,.236-k,-.221],[s*5.319,1.147-k,1.366],.091,cham,S.strip)
     }
    })
    t.cyl(f(height)+side*2.16,height+.231,0,1.336,.54,deep,S.machined,20,1.316,false)
    r.cyl(f(height)+side*2.16,height+.011,0,1.244,.075,0x03040c,0,18)
   }
  })
 }
}
function mast(q:Shipyard){
 const {keel:b,room:r,trim:t}=q
 const x=49.317,y=decks[2]+6.027
 for(const s of sides){
  b.beam([x+2.23,y,5.32*s],[x-1.317,y+8.324,0],.516,pearl,S.marine)
  t.beam([x+2.71,y+.331,6.053*s],[x-1.7,y+8.485,0],.111,cyan,S.strip)
  b.oval(x+4.533,y+1.32,s*5.607,1.62,1.754,1.62,pearl,S.marine,14,9)
  t.cyl(x+4.533,y+.371,s*5.607,1.341,.825,steel,S.machined)
  t.cyl(x-.038,y+8.766,s*3.131,.043,5.706,pearl,S.marine)
 }
 b.cyl(x-1.2,y+8.725,0,.361,17.601,pearl,S.marine,10,.099)
 b.box(x-1,y+8.121,0,3.236,.55,12.25,pearl,S.marine)
 b.box(x-.17,y+4.679,0,3.64,.414,14.86,pearl,S.marine)
 t.oval(x-1.2,y+17.578,0,.226,.285,.226,red,S.neon)
 for(let i=0;i<2;i++){
  const z=(i===1?-1:1)*5.88
  t.cyl(x-1,y+8.647,z,.143,1.31,putty,S.railSteel)
  t.oval(x-1,y+9.33,z,.22,.27,.22,i===0?lagoon:red,S.neon)
  t.box(x-1,y+8.285,z*.51,.37,.232,5.65,navy,S.marine)
 }
 for(const [x,top] of [[-92.478,13.674],[100.173,14.74]]){
  b.cyl(x,deck+top/2,0,.171,top,pearl,S.marine,9,.077)
  t.oval(x,deck+top,0,.233,.29,.233,lemon,S.lamp,8,6)
  if(x<0)pennant(t,x,deck+top-.291,0,1.371)
  for(const s of sides){
   t.beam([x,deck+top-2,0],[x*.979,deck+.25,s*4.73],.049,putty,S.marine)
   const head:V=x>0?[49,y+7.927,5.729*s]:[-43,deck+25,3.163*s],tail:V=[x,deck+top-.729,0]
   const pt=(f:number):V=>{
    const p=between(head,tail,f)
    p[1]-=5.236*sin(f*Math.PI)
    p[2]+=s*max(0,sin(f*Math.PI))*1.962
    return p
   }
   edgeStrip(t,Array.from({length:17},(_,i)=>pt(i/16)),.039,steel,S.railSteel)
   for(let k=0;k<29;k++){
    const [a,h,z]=pt((k+.5)/29)
    r.box(a,h-.104,z,.136,.201,.137,k%6===0?cyan:warm,S.lamp)
   }
  }
 }
}
type Palm=(b:Batch,x:number,z:number,h:number,r:RNG,base?:number)=>void
function gangway(q:Shipyard,palm:Palm){
 const {keel:b,trim:t,room:r,fine:f}=q,rng=new RNG(9385)
 const a=gang.start-berth.z,l=gang.end-berth.z,w=gang.w*.5
 const rise=(z:number)=>gangHeight(z+berth.z)
 const span=(x:number,y:number,v:number,d:number,c:Ink,s:number)=>{
  t.quad([x-v/2,rise(a)+y,a],[x+v/2,rise(a)+y,a],[x+v/2,rise(l)+y,l],[x-v/2,rise(l)+y,l],c,s,[0,0,v,l-a])
 }
 span(0,0,gang.w,0,0x224351,S.onyx)
 span(0,.012,5.91,0,0x87223a,S.cloth)
 for(const s of sides){
  const x=s*w
  banister(q,[x,.14,a],[x,deck,l],1.73,1)
  b.beam([x,-.165,a],[x,deck-.303,l],.412,navy,S.marine,.711)
  t.beam([x+s*.208,-.269,a],[x+s*.208,deck-.442,l],.055,cyan,S.strip,.122)
  for(const d of [2.786,2.897,4.49])span(s*d,.024,.038,0,cham,S.gilt)
  for(let i=0;i<6;i++){
   const z=lerp(a+.56,l-.64,i/5),y=rise(z)
   t.cyl(x,y-3.91,z,.426,7.94,steel,S.machined,9)
   t.cyl(x,y+.556,z,.214,1.461,teal,S.marine,12)
   t.cyl(x,y+1.286,z,.242,.157,brass,S.gilt,12)
   t.oval(x,y+1.53,z,.271,.277,.271,warm,S.lamp,9,5)
   q.glow(x,z,9.31,warm,.72)
   if(s===1&&(i===0||i===5))t.box(0,y-.391,z,w*2,.55,.377,navy,S.marine)
  }
 }
 for(let i=0;i<44;i++){
  const z=lerp(a+.423,l-.41,i/43)
  f.tile(0,rise(z)+.021,z,5.891,.071,0xb13d47,S.cloth)
 }
 // Fenders, bollards and lines to the quay.
 for(const side of sides)for(const j of [0,1]){
  const x=side*(46.471+j*21.36)
  const shore:V=[x*1.235,.951,a-1.318],hook:V=[x,deck+.356,-21.017]
  t.cyl(shore[0],.642,shore[2],.322,1.073,deep,S.marine,10)
  t.cyl(shore[0],1.068,shore[2],.423,.153,orange,S.marine,10)
  t.cyl(x,deck+.27,hook[2],.331,.723,steel,S.machined,10)
  for(const k of sides){
   const p=(f:number):V=>{
    const v=between(shore,hook,f)
    v[0]+=k*.221;v[1]-=2.1*sin(f*Math.PI)
    return v
   }
   edgeStrip(t,Array.from({length:13},(_,i)=>p(i/12)),.139,0xbeab8a,S.cloth)
  }
 }
 const z=a-1.81
 b.box(0,6.021,z,13.262,2.032,1.549,navy,S.marine)
 for(const s of sides){
  q.name(0,6.033,z+s*.778,12.894,1.863,s<0?0:Math.PI,s<0?'T I D E L I N E':'SINGAPORE',s<0?'潮  汐  号      •      S O U T H   P I E R      /      G A T E   0 1':'南  岸  客  运  码  头      •      A R R I V A L S')
  t.box(0,5.031,z+s*.771,13.51,.122,.135,lemon,S.strip)
  t.box(0,7.119,z+s*.771,13.68,.173,.151,cham,S.gilt)
  t.box(0,4.941,z,8.213,.148,1.114,warm,S.lamp)
  q.glow(4.9*s,z,12,cham,.698)
  if(s===1)t.tile(0,.16,a-7.871,5.879,15.74,0x8b2238,S.cloth)
  r.tile(2.82*s,.17,a-7.88,.069,15.732,cham,S.gilt)
  for(let i=0;i<6;i++){
   const u=s*3.622,v=z-.36-i*2.356
   r.cyl(u,.718,v,.052,1.136,brass,S.gilt,9)
   r.cyl(u,.213,v,.273,.147,brass,S.gilt,9,.136)
   f.oval(u,1.272,v,.116,.121,.116,cham,S.gilt,8,5)
   if(i<5)edgeStrip(f,Array.from({length:7},(_,j)=>[u,1.121-.291*sin(j*Math.PI/6),v-2.356*j/6]),.075,wine,S.cloth)
  }
 }
 for(const u of [-4.28,-2.583,-.86,.86,2.583,4.28]){
  r.cyl(u,.527,a-2.38,.115,.786,steel,S.machined,10)
  r.cyl(u,.835,a-2.38,.122,.046,warm,S.strip,10)
 }
 for(const p of terminal){
  const x=p.u,z=p.z-berth.z
  const {w,d,h}=p,k=Math.sign(x)
  q.sc.shade(shipPoint(x,z),w*1.61+1,d*1.56+1,.89)
  q.place(x,.14,z,0,()=>{
   if(p.kind==='arch'){
    b.box(0,3.49,0,w,7.226,d,teal,S.flute)
    for(const s of sides){
     t.box(0,3.19,s*.653,.492,6.696,.105,cham,S.gilt)
     t.box(0,2.57,s*.721,.118,4.693,.063,warm,S.lamp)
     t.box(0,.525,0,w+.271,1.11,d+.097,navy,S.marine)
    }
    for(let i=0;i<4;i++)t.box(k*.186*i,7.12+.18*i,0,3.861-i*.785,.171,1.211,brass,S.gilt)
    return
   }
   if(p.kind==='desk'){
    b.box(0,1.49,0,w,2.978,d,teal,S.flute)
    r.box(0,1.971,-1.433,3.892,1.176,.078,navy,S.window)
    t.box(0,3.091,0,4.981,.81,d+.404,navy,S.marine)
    t.box(0,3.541,0,5.021,.096,d+.494,cham,S.gilt)
    t.box(0,2.699,0,5.01,.07,d+.521,cyan,S.strip)
    q.name(0,3.112,-1.634,4.84,.772,0,k>0?'票 务  TICKETS':'服 务  CONCIERGE')
    for(let i=-1;i<=1;i++){
     r.box(i*1.301,2.021,-1.521,.049,1.311,.065,brass,S.gilt)
     f.box(i*1.301-.351,1.623,-1.551,.437,.364,.132,deep,S.machined)
    }
    r.box(0,1.331,-1.46,w+.23,.121,.64,brass,S.gilt)
    q.glow(x,z,7.2,cyan,.473)
    return
   }
   if(p.kind==='banner'){
    t.cyl(0,4.46,0,.079,8.932,steel,S.machined,8)
    t.oval(0,8.949,0,.213,.238,.213,warm,S.lamp,9,4)
    t.box(1.263*k,8.151,0,2.893,.098,.122,brass,S.gilt)
    t.box(1.33*k,5.526,0,2.339,5.069,.06,teal,S.cloth)
    for(const v of [-.061,.061]){
     t.ring([1.33*k,6.392,v],.79,.044,cham,S.strip,15,true)
     for(let i=0;i<8;i++){
      const a=i*Math.PI*.25
      t.tri([1.33*k+.68*cos(a),6.392+.68*sin(a),v],[1.33*k+.23*cos(a-.751),6.392+.23*sin(a-.751),v],[1.33*k+.23*cos(a+.751),6.392+.23*sin(a+.751),v],brass,S.gilt)
     }
     t.box(1.33*k,3.589,v,2.313,.086,.028,lemon,S.strip)
    }
    return
   }
   if(p.kind==='tree'){
    t.cyl(0,.413,0,1.721,.82,teal,S.flute,14,1.943)
    r.cyl(0,.831,0,1.967,.117,cham,S.gilt,14)
    r.cyl(0,.913,0,1.842,.087,0x2a5336,S.grass,14)
    palm(t,0,0,rng.range(7.644,11.661),rng,.914)
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6
     r.oval(1.371*sin(a),.968,1.371*cos(a),.451,.351,.453,rng.pick([0x548334,0x215a26,0x438431]),S.foliage,6,3)
    }
    q.glow(x,z,6.65,lagoon,.57)
    return
   }
   t.box(0,.383,0,w,.67,d,white,S.onyx)
   r.box(0,.762,0,w+.04,.145,d+.02,burl,S.teak)
   r.box(0,.231,0,w+.016,.06,d+.038,lemon,S.strip)
  })
 }
}
export function buildLiner(sc:Scenery,palm:Palm){
 const q=new Shipyard(sc)
 plateVessel(q,palm)
 q.finish(sc)
}
export function plateVessel(q:Shipyard,palm:Palm){
 q.place(berth.x,0,berth.z,0,()=>{
  fairedHull(q);floors(q);tenders(q);funnels(q);mast(q)
  gangway(q,palm)
  grand(q)
  terrace(q)
  deckGear(q)
 })
}
