import * as T from 'three'
import {Batch,Ink,S,V,between} from './geometry'
import {abs,at,cos,dist,dist2,heading,hypot,max,min,mix,offset,P,RNG,sin,TAU} from './math'
import {balcony,bridges,club,crowns,halfSpan,launch,lifts,order,palms,pool,roof,roofY,seats,spanDistance,supertrees,walkY} from './decks'
import {Scenery} from './roads'
import {DETAIL,FINE} from './render'
import {markUV} from './marks'
import {Greenery,plant,shrub} from './greenery'
import type {palm} from './architecture'

const gold=0xc59857,warm=0xffdb91,steel=0x493f43,white=0xfff1d4,ink=0x10232b,sea=0x26d5be
const pi=Math.PI
const xyz=(p:P,y:number):V=>[p.x,y,p.z]
const print=(b:Batch,id:number,x:number,y:number,z:number,w:number,h:number,a:number)=>b.panel(x,y,z,w,h,a,0xffffff,S.print,markUV(id))

function portal(b:Batch,small:boolean,top:boolean){
 const w=small?3.21:6
 if(!small){
  b.box(0,2.65,0,w*2,5.3,5,0x214e56,S.window)
  b.box(0,5.31,.51,w*2+.4,.39,6.46,gold)
  b.box(0,4.99,2.91,w*2+.5,.086,1.77,warm,S.strip)
  for(const s of [-1,1]){
   for(let j=0;j<13;j++)b.box(s*(2.33+j*.294),2.53,2.544,.097,4.93,.327,j%2?gold:0x82583b)
   b.box(s*5.856,2.488,2.921,.085,4.961,.096,warm,S.strip)
  }
 }
 const z=small?0:2.57
 b.box(0,1.751,z,4.267,3.754,.231,0x141a22)
 for(const s of [-1,1]){
  const x=s*.87
  b.box(x,1.48,z+.142,1.713,2.92,.175,0x847056,S.chrome)
  for(const u of [-1,1])b.box(x+u*.69,1.48,z+.238,.027,2.871,.037,0xc59b67)
  b.box(s*1.846,1.562,z+.15,.058,3.117,.04,sea,S.strip)
 }
 b.box(1.998,1.46,z+.188,.21,.52,.04,gold)
 b.box(1.998,1.47,z+.238,.092,.089,.031,warm,S.neon)
 b.box(0,3.56,z+.166,4.923,1.271,.24,0xdeac6c)
 print(b,(small?68:65)+Number(top),0,3.553,z+.308,4.726,1.135,pi)
 b.tile(0,.017,z+1.68,4.8,2.93,ink)
 b.tile(0,.024,z+3.071,4.8,.105,sea,S.strip)
 for(let j=0;j<16;j++)b.tile(-1.884+.25*j,.035,z+3.464,.072,.672,gold,S.tactile)
}

function sunbed(b:Batch,x:number,z:number,i:number){
 const hue=i%2?0x005e68:0xb74432
 b.place(x,roofY,z,0,()=>{
  b.cyl(0,1.41,-.38,.062,2.79,0x927453,S.chrome,8)
  b.cyl(0,.104,-.38,.36,.175,steel,0,10)
  b.cyl(0,2.854,-.38,.088,.53,warm,0,8)
  for(let i=0;i<12;i++){
   const a=TAU*i/12,point=(a:number,y:number,r:number):V=>[r*cos(a),y,-.38+r*sin(a)]
   const c=i%2?white:hue
   b.tri([0,3,-.38],point(a,2.35,2.37),point(a+pi/6,2.35,2.37),c,S.cloth)
   b.quad(point(a,2.35,2.37),point(a,2.218,2.37),point(a+pi/6,2.218,2.37),point(a+pi/6,2.35,2.37),c,S.cloth)
   b.beam([0,2.945,-.38],point(a,2.31,2.32),.044,gold)
  }
  for(const s of [-1,1]){
   const x=s*1.394
   b.box(x,.289,.33,1.08,.164,2.363,0x925433)
   for(const d of [-1,1])b.box(x,.144,.291+d*.91,.952,.261,.112,gold)
   b.box(x,.488,.553,1.016,.244,1.804,white,S.cloth)
   b.beam([x,.479,-.321],[x,.986,-1.066],1.022,white,S.cloth,.24)
   b.box(x,.636,.65,.603,.035,1.633,hue,S.cloth)
   b.cyl(x*.39,.49,.326,.321,.114,0xb57947,0,9)
   b.cyl(x*.39,.263,.326,.051,.49,steel,0,5)
   b.cyl(x*.39,.659,.326,.077,.223,s<0?0xee833f:0x33bcd4,0,9,.09)
   b.box(x*.39+.019,.838,.326,.019,.231,.021,white)
  }
 })
}
function skyPool(sc:Scenery,vegetation:Greenery,palmTree:typeof palm){
 const b=new Batch(),m=new Batch(),f=new Batch(),panes=new Batch()
 const trees=new Batch(),leaves=new Batch(),pots=new Batch()
 const Y=roofY,x0=roof.x,z0=roof.z,n=224,r=new RNG(933882)
 const edge=(i:number,y:number,s=1):V=>[x0+roof.w*s*cos(i*TAU/n),Y+y,z0+roof.d*s*sin(i*TAU/n)]
 for(let i=0;i<n;i++){
  const a=edge(i,0),c=edge(i+1,0),left=edge(i,-2.04,1.012),right=edge(i+1,-2.04,1.012)
  b.tri([x0,Y,z0],c,a,0xb7936b,S.teak)
  b.quad(a,c,right,left,0x68463a)
  b.beam(edge(i,-.51,1.005),edge(i+1,-.51,1.005),.277,warm,S.strip)
  m.beam(a,c,.177,0x8b6541)
  if(a[0]>397&&a[0]<406&&a[2]>-179)continue
  const p=edge(i,1.124),q=edge(i+1,1.124)
  m.beam(p,q,.061,gold,S.chrome);m.beam(a,p,.069,steel)
  panes.quad(a,c,q,p,0x88bfc8)
  if(i%4===0)m.beam(edge(i,1.134),edge(i+1,1.134),.029,warm,S.lamp)
 }
 for(const p of palms){
  b.cyl(p.x,Y+.296,p.z,1.39,.596,0xe2cfac,S.sandstone,12,1.48)
  m.cyl(p.x,Y+.6,p.z,1.32,.05,0x465b33,S.grass,12)
  m.ring([p.x,Y+.137,p.z],1.394,.083,0xefad5e,S.strip,14)
  for(let i=0;i<6;i++)shrub(pots,p.x+.83*sin(i),p.z+.83*cos(i),r,i%2?7:5,1.127,Y+.64)
  palmTree(trees,p.x,p.z,r.range(6.61,11.4),r,Y+.6)
 }
 b.tile(pool.x,Y+.042,pool.z,pool.w,pool.d,0x59f8fd,S.pool,0,[0,0,1,1])
 b.tile(pool.x,Y+.023,pool.z,pool.w+.855,pool.d+.855,white,S.sandstone)
 for(const s of [-1,1]){
  const z=pool.z+s*(pool.d/2+.064)
  b.tile(pool.x,Y+.052,z,pool.w+.186,.096,0x9dffff,S.strip)
  for(let i=-4;i<=4;i++){
   const x=pool.x+13.6*i
   for(const a of [-1,1]){
    m.tube([x+a*.331,Y+.018,z+s*.681],[x+a*.331,Y+.617,z+s*.681],.038,steel,S.chrome,6)
    m.tube([x+a*.331,Y+.617,z+s*.681],[x+a*.331,Y+.617,z-s*.349],.038,steel,S.chrome,6)
    m.tube([x+a*.331,Y+.617,z-s*.349],[x+a*.331,Y+.08,z-s*.349],.038,steel,S.chrome,6)
   }
   f.tile(x+1.348,Y+.038,z+s*.794,1.189,.341,0xffffff,S.print,s<0?pi:0,markUV(67))
  }
 }
 seats.forEach((p,i)=>sunbed(f,p.x,p.z,i))
 m.place(342,Y,-204,0,()=>portal(m,false,true))
 m.place(342,.143,-151.8,0,()=>portal(m,false,false))
 b.box(342,9.741,-154.173,23.82,3.983,.394,0x1e302f)
 print(b,64,342,9.745,-153.953,19.11,3.88,pi)
 sc.glow(at(342,-147),25,0xffb775,.87)
 // The observation lounge overlooks the launch line on its west side.
 b.cyl(club.x,Y+2.53,club.z,18,5.03,0x243946,S.window,44)
 b.cyl(club.x,Y+5.053,club.z,21.92,.429,warm,S.strip,44)
 b.cyl(club.x,Y+5.579,club.z,21.42,.669,0x88634d,S.teak,44)
 for(let i=0;i<42;i++){
  const a=i*TAU/42
  const p=offset(club,a,18.05)
  m.place(p.x,Y,p.z,a,()=>{
   m.box(0,2.399,0,.181,4.784,.245,gold)
   m.box(0,2.386,-.126,.052,4.361,.029,warm,S.strip)
   if(i%7===0){
    m.box(0,4.263,-.223,7.16,1.425,.363,steel)
    print(m,73,0,4.272,-.421,7.018,1.297,0)
   }
  })
 }
 // Lights guide the eye from the lifts toward the bay.
 for(const s of [-1,1]){
  m.box(369,Y+.901,-195+s*.42,.091,1.829,.091,gold)
  m.box(369,Y+2.027,-195+s*.42,4.123,1.038,.161,ink)
  print(m,71,369,Y+2.027,-195+s*.542,4.061,1.016,s===1?pi:0)
  const x=launch.x+s*3.6
  m.box(x,Y+1.71,launch.z,.236,3.45,.236,steel)
  m.box(x,Y+1.741,launch.z-.136,.128,3.421,.076,0xffb44e,S.neon)
  m.tile(x,Y+.048,launch.z-4.65,.196,9.55,warm,S.strip)
 }
 m.tile(launch.x,Y+.029,launch.z-3.54,7.26,11.91,0x294b51,S.rubber)
 m.tile(launch.x,Y+.067,launch.z-7.7,5.843,1.46,white,S.print,pi,markUV(72))
 for(let i=0;i<4;i++)for(const s of [-1,1]){
  const v=launch.z-5.2+i*1.5
  m.beam([launch.x+1.455*s,Y+.084,v],[launch.x,Y+.084,v+.617],.326,0xffbd56,S.strip,.03)
 }
 sc.attach(b,0,1610,x0,z0);sc.attach(m,DETAIL,782,x0,z0);sc.attach(f,FINE,371,299,-190)
 vegetation.plantBlock(trees,leaves,pots,x0,z0)
 const glass=sc.attach(panes,DETAIL,591,x0,z0)
 if(glass)glass.material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,color:0x7ee2ef,opacity:.128})
}

function skyTrees(sc:Scenery,vegetation:Greenery){
 const colors=[0xfa6193,0xc175ff,0x4aebf7,0xee67f6,0xff995f,0xa396fd,0x6cf4b1]
 for(const [i,p] of supertrees.entries()){
  const b=new Batch(),d=new Batch(),f=new Batch(),climbers=new Batch(),leaves=new Batch(),small=new Batch()
  const h=crowns[i],c=colors[i],x=p.x,z=p.z,r=new RNG(99356+i*101)
  const Y=walkY,hasLift=!!lifts.find(l=>l.deck==='garden'&&l.z===p.z&&abs(l.x-x)<10)
  const rad=(y:number)=>3.04+1.66*(1-min(1,y/(h*.42)))**2+1.13*(y/h)**4
  const pt=(a:number,y:number,dr=0):V=>[x+(rad(y)+dr)*cos(a),y,z+(rad(y)+dr)*sin(a)]
  for(let j=0;j<10;j++){
   const y=j*h*.088,k=(j+1)*h*.088
   b.cyl(x,(y+k)*.5,z,rad(y),k-y,0x326442,S.vine,18,rad(k),false)
   if(j%2)d.ring([x,y,z],rad(y)+.155,.122,0x582c48,0,26)
  }
  for(let j=0;j<17;j++){
   const a=TAU*j/17
   for(let k=0;k<9;k++){
    const y=k*h*.095,y2=(k+1)*h*.095
    const u=a+.034*k
    d.beam(pt(u,y,.118),pt(u+.034,y2,.118),.218,0x653449)
    if(k%2===1)f.beam(pt(u,y,.258),pt(u+.034,y2,.258),.058,c,S.crown)
   }
  }
  for(let j=0;j<323;j++){
   const a=r.range(0,TAU),y=r.range(.16,h*.79)
   if(hasLift&&abs(a-pi)<.692&&(y<4.51||abs(y-20.5)<3.38))continue
   const q=pt(a,y,r.range(.03,.29)),size=r.range(1.33,3.43)
   plant(leaves,q[0],y,q[2],size*1.17,size*.819,a+pi/2,r.pick([4,4,5,5,6,7]),r.range(-.08,.164))
  }
  for(let j=0;j<54;j++){
   const a=TAU*j/54
   if(hasLift&&abs(a-pi)<.626)continue
   const pos=pt(a,.28,.276)
   shrub(small,pos[0],pos[2],r,j%3?5:7,r.range(.67,1.581),.24)
   if(j%3===0){
    const q=pt(a,.29,1.274)
    d.cyl(q[0],.325,q[2],.238,.229,steel,0,7)
    d.cyl(q[0],.461,q[2],.201,.049,c,S.lamp,7)
   }
  }
  const span=.338*h
  const branch=(a:number,u:number,s:number):V=>{
   const angle=a+u*s,f=3.18+span*u**2.18
   return [x+f*cos(angle),h*(.44+u*.56),z+f*sin(angle)]
  }
  for(let j=0;j<21;j++){
   const a=TAU*j/21
   for(let k=0;k<8;k++){
    const u=k/8,v=(k+1)/8
    b.beam(branch(a,u,.513),branch(a,v,.513),.292-.133*u,0x80395e)
    b.beam(branch(a,u,-.428),branch(a,v,-.428),.201,0x683451)
    const light=(u:number):V=>{
     const p=branch(a,u,.513)
     return [p[0]+.151*cos(a),p[1]-.109,p[2]+.151*sin(a)]
    }
    d.beam(light(u),light(v),.085,c,S.crown)
    if(k>=5){
     const e=branch(a+.095,(u+v)*.5,.513)
     d.beam(branch(a,u,.513),e,.103,0x8d6073)
     d.beam(e,branch(a+.219,v,.513),.098,c,S.crown)
     d.oval(e[0],e[1],e[2],.137,.137,.137,0xffbb79,S.lamp,5,3)
    }
   }
   for(let k=0;k<3;k++){
    const t=branch(a+.17*k,.792+r.next()*.2,.415)
    const l=r.range(1.8,5.8)
    f.beam(t,[t[0],t[1]-l,t[2]],.019,0x6f4a59)
    f.cyl(t[0],t[1]-l,t[2],.047,r.range(.126,.667),c,S.lamp,5)
   }
  }
  b.cyl(x,h*.848,z,5.74,h*.091,0x613550,S.window,30,8.35)
  b.ring([x,h*.894,z],8.35,.373,c,S.crown,40)
  b.ring([x,h,z],span+3.18,.251,c,S.crown,48)
  b.ring([x,h+.141,z],span+3.175,.075,warm,S.strip,48)
  b.cyl(x,Y-.437,z,balcony-1.25,.822,0xac6a34,0,48,balcony)
  b.cyl(x,Y-.042,z,balcony,.084,0xd6a06e,S.teak,48)
  b.ring([x,Y-.274,z],balcony-.333,.244,warm,S.strip,48)
  f.ring([x,Y+.022,z],5.19,.08,c,S.strip,48)
  b.cyl(x,.225,z,8.7,.059,0xc1a792,S.sandstone,40)
  d.ring([x,.28,z],8.597,.131,0xa96242,0,48)
  for(let j=0;j<60;j++){
   const a=TAU*j/60
   const q=at(x+cos(a+pi/60)*balcony,z+sin(a+pi/60)*balcony)
   if(spanDistance(q)<halfSpan+.38)continue
   const edge=(angle:number,h:number):V=>[x+cos(angle)*balcony,Y+h,z+sin(angle)*balcony]
   d.beam(edge(a,0),edge(a,1.142),.075,0x533941)
   d.beam(edge(a,1.161),edge(a+pi/30,1.161),.076,gold,S.chrome)
   for(let k=0;k<3;k++)f.beam(edge(a,.235+.285*k),edge(a+pi/30,.235+.285*k),.033,k===0?warm:steel,k===0?S.strip:0)
   if(j%5===0)d.cyl(q.x,Y+1.204,q.z,.113,.079,c,S.neon,7)
  }
  if(hasLift){
   b.box(p.x-3.691,9.961,p.z,1.68,19.01,3.43,0x6c5d67,S.chrome)
   for(const y of [Y,.271])d.place(x-4.316,y,z,pi/2,()=>portal(d,true,y>10))
   if(i===0){
    b.box(x-10.04,5.225,z,1.491,1.8,6.61,ink)
    print(d,70,x-10.822,5.235,z,6.544,1.613,-pi/2)
    for(const s of [-1,1])d.box(x-10.261,2.22,z+s*3.025,.21,4.39,.192,gold)
   }
  }
  sc.shade(p,30,30,.616);sc.glow(p,36,c,1.03)
  sc.attach(b,0,1422,x,z);sc.attach(d,DETAIL,495,x,z);sc.attach(f,FINE,189,x,z)
  vegetation.plantBlock(climbers,leaves,small,x,z)
 }
}

function walkway(sc:Scenery,path:P[],id:number){
 const b=new Batch(),m=new Batch(),d=new Batch(),Y=walkY
 const a=path[0],z=path[path.length-1]
 const edge=(i:number,side:number,y:number):V=>{
  const yaw=heading(path[max(0,i-1)],path[min(path.length-1,i+1)])
  return xyz(offset(path[i],yaw,0,side*halfSpan),Y+y)
 }
 for(let i=1;i<path.length;i++){
  const q=mix(path[i-1],path[i],.5)
  if(dist(q,a)<6.63||dist(q,z)<6.63)continue
  b.quad(edge(i-1,-1,-.027),edge(i-1,1,-.027),edge(i,1,-.027),edge(i,-1,-.027),0xdfa662,S.teak)
  b.quad(edge(i-1,-1,-.483),edge(i,-1,-.483),edge(i,1,-.483),edge(i-1,1,-.483),0x914426)
  for(const s of [-1,1]){
   const p=(j:number,dy:number)=>edge(j,s,dy)
   b.quad(p(i-1,-.027),p(i,-.027),p(i,-.51),p(i-1,-.51),0xf09839)
   b.beam(p(i,-.309),p(i-1,-.309),.162,0xffac54,S.strip)
   if(dist(q,a)<9.156||dist(q,z)<9.156)continue
   m.beam(p(i,1.15),p(i-1,1.15),.089,0xeca029,S.chrome)
   m.beam(p(i,.127),p(i-1,.127),.085,gold)
   for(let j=0;j<5;j++)d.beam(p(i,.256+j*.186),p(i-1,.256+j*.186),.028,j===4?warm:steel,j===4?S.strip:0)
   for(let j=1;j<=2;j++){
    const u=between(p(i-1,0),p(i,0),j/2)
    m.beam(u,[u[0],Y+1.137,u[2]],.069,0x563649)
    if(j===2)m.cyl(u[0],Y+1.222,u[2],.091,.123,id%2?0x62ffef:0xffbe56,S.lamp,6)
   }
   if(i%4===3){
    const left=i<path.length/2
    const anchor=left?a:z
    const t=xyz(anchor,crowns[order[id+(left?0:1)]]*.85)
    b.beam(p(i,-.369),t,.057,0x655463)
    m.beam(p(i,-.364),p(i,1.431),.144,0x654452)
   }
  }
 }
 const mid=path[Math.floor(path.length/2)]
 sc.attach(b,0,895,mid.x,mid.z);sc.attach(m,DETAIL,364,mid.x,mid.z);sc.attach(d,FINE,218,mid.x,mid.z)
}
export function skypark(sc:Scenery,vegetation:Greenery,palmTree:typeof palm){
 skyPool(sc,vegetation,palmTree)
 skyTrees(sc,vegetation)
 bridges.forEach((ps,i)=>walkway(sc,ps,i))
}
