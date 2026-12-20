import {Batch,Ink,S,tone,V} from './geometry'
import type {StreetBuilder} from './roads'
import {DETAIL,FINE,GROUND,SMALL} from './render'
import {abs,at,clamp,cos,dist,dist2,floor,hypot,lerp,max,min,offset,P,RNG,sin,smooth,TAU} from './math'
import {palmsAtPool,resorts,resortAxis,baths,court} from './isleLots'
import {motorPool,poolCabana,plunge,reef,roofTrees} from './terraces'
import {wordmarkUV} from './wayfinding'
import {palm} from './architecture'
import {starLand} from './star'
import {umbrella} from './shorefront'
import {bulb,commit,fit,makeStrip} from './starMarket'

const white=0xfff4dd,pearl=0xece8d7,shade=0xb2ab9f,teak=0x955426,sea=0x41e5dd,copper=0xc18245,moss=0x50813d
const terra=0x864e36,ink=0x132a33,navy=0x1c414a,blue=0x4e8b96,brass=0xdca968,lamp=0xffd6a1,rose=0xff7161
const pi=Math.PI
type Axis=(u:number)=>P
type Strip=ReturnType<typeof makeStrip>
function sculpture(b:Batch,x:number,y:number,z:number,size:number){
 const polar=(a:number,r:number):V=>[x+cos(a)*r*size,y+sin(a)*r*size,z]
 for(const s of [-1,1]){
  for(let i=0;i<24;i++){
   const a=pi*(i/24+.034)+(s>0?0:pi),k=pi/24
   const q=i/24,h=(i+1)/24
   b.quad(polar(a,1),polar(a+k,1),polar(a+k,.983-.291*sin(h*pi)),polar(a,.983-.291*sin(q*pi)),brass,S.gilt)
  }
  const p=polar(s*pi/4,.396)
  b.oval(...p,size*.093,size*.093,size*.093,white,S.strip,7,5)
 }
 b.oval(x,y,z,.123*size,.123*size,.123*size,sea,S.neon,8,6)
}
// The O R I A wordmark is built from separate luminous channel letters.
// It casts onto the louvres behind it in the afternoon.
function letters(b:Batch,size:number){
 const col=0xffd693
 function stroke(x:number,y:number,x2:number,y2:number){
  b.beam([-x*size,y*size,0],[-x2*size,y2*size,0],.113*size,col,S.strip,.158*size)
 }
 const loop=(x:number,y:number,w:number,h:number,a:number,v:number)=>{
  for(let i=0;i<24;i++){
   const q=lerp(a,v,i/24),k=lerp(a,v,(i+1)/24)
   stroke(x+w*cos(q),y+h*sin(q),x+w*cos(k),y+h*sin(k))
  }
 }
 loop(-1.956,0,.516,.621,0,TAU)
 stroke(-.859,-.604,-.859,.603)
 stroke(-.87,.595,-.449,.595);stroke(-.87,-.042,-.449,-.042)
 loop(-.45,.276,.322,.319,-pi*.5,pi*.5)
 stroke(-.526,-.03,-.093,-.625)
 stroke(.551,-.604,.551,.607)
 stroke(1.2,-.605,1.681,.606);stroke(1.68,.606,2.173,-.606)
 stroke(1.4,-.21,1.993,-.21)
}
function wing(sc:StreetBuilder,id:number){
 const hotel=resorts[id],ori=id===0,n=id?15:25,skin=ori?0x659aa6:id===1?0x458584:0x42616f
 const fence=ori?0x699799:0x709389,clad=id===2?0xd8a56c:pearl
 const fitout=[10,12,0,8,9,17,23,4,0,22,8,12,10,9]
 const step=3.74,base=7.59,w=hotel.span*2/n
 const led=id===0?0xffdb9a:id===1?sea:0xffaa73
 const random=new RNG(114812+id*391)
 const left=hotel.x-hotel.span,d=hotel.depth*.5
 const axes=(j:number)=>resortAxis(id,j*2/n-1)
 const count=(j:number)=>Math.round(hotel.h*(1-.469*((j+.5)*2/n-1)**2))
 const edge=(u:number,y:number,z:number):V=>{
  const q=axes(u)
  return [q.x,y,q.z+z]
 }
 const loft=(b:Batch,j:number,u:number,y:number,h:number,r:number,c:Ink,k:number)=>{
  const v=(x:number,m:number,z:number)=>edge(x,m,r*z)
  b.quad(v(j,y,-1),v(j,y,1),v(u,y,1),v(u,y,-1),c,k)
  b.quad(v(j,h,1),v(u,h,1),v(u,h,-1),v(j,h,-1),c,k)
  for(const s of [-1,1])b.quad(v(j,y,s),v(u,y,s),v(u,h,s),v(j,h,s),c,k,[0,0,w,h-y])
  for(const t of [j,u])b.quad(v(t,y,1),v(t,y,-1),v(t,h,-1),v(t,h,1),c,k,[0,0,d*2,h-y])
 }
 // Each stack follows the same parabolic axis as the collision volumes.
 // Recessed room windows sit behind real, continuous ribbons of balconies.
 for(let lo=0;lo<n;lo+=5){
  const bg=new Batch(),surface=new Batch(),mid=new Batch(),near=new Batch()
  const center=axes(lo+2.5)
  for(let j=lo;j<lo+5;j++){
   const p=axes(j),q=axes(j+1)
   const tangent=Math.atan2(q.z-p.z,q.x-p.x),span=dist(p,q)
   const floors=count(j),top=base+step*floors
   const gate=abs((j+.5)*2/n-1)<.147
   const end=j===0||j===n-1
   const x=(p.x+q.x)*.5,z=(p.z+q.z)*.5
   const facade=(s:number,where:number,low:number,upp:number,b:Batch,col:number,mat:number,uv=0)=>{
    b.quad(edge(j,low,s*where),edge(j+1,low,s*where),edge(j+1,upp,s*where),edge(j,upp,s*where),col,mat,
     [0,uv,span,uv+upp-low])
   }
   if(gate){
    bg.tile(x,.182,z,w+.241,d*2+1.314,0x837768,S.granite)
    mid.tile(x,.195,z,.044,d*2+1.061,lamp,S.strip)
    for(const u of [-1,1])mid.box(x+u*2.5,6.08,z,1.311,.115,23,lamp,S.strip)
   }else{
    loft(bg,j,j+1,-.53,6.823,d+.872,navy,S.glass)
    for(const s of [-1,1]){
     const a=tangent+(s>0?pi:0)
     mid.place(x,0,z+s*(d+1.021),a,()=>{
      mid.window(0,2.84,0,span-.867,5.319,0,fitout[(j+id*7+(s+1)*3)%fitout.length])
      for(let i=-2;i<=2;i++)mid.box(i*span/5,2.87,-.058,.099,5.61,.089,copper,S.railSteel)
      mid.box(0,5.748,-.231,span,.273,.621,ink)
      mid.box(0,5.603,-.48,span,.061,.106,led,S.strip)
      if(j%3===0)mid.panel(0,5.095,-.481,4.64,.953,0,white,S.lit,wordmarkUV(hotel.name))
     })
     bg.cyl(x,3.286,z+s*(d+2.038),.497,6.817,white,S.flute,9,.412)
     mid.cyl(x,5.872,z+s*(d+2.038),.421,.915,copper,S.gilt,9,.751)
    }
   }
   loft(bg,j,j+1,6.219,base,d+3.171,clad,S.wall)
   loft(bg,j,j+1,top,top+.437,d+.716,clad,S.wall)
   for(const s of [-1,1]){
    facade(s,d+3.202,6.616,6.812,surface,led,S.strip)
    facade(s,d+2.928,base-.333,base-.169,surface,copper,S.gilt)
    facade(s,d-2.72,base,top,bg,skin,S.glass)
    if(end&&s===1){
     const t=j===0?0:n
     bg.quad(edge(t,base,d-2.723),edge(t,base,-d+2.72),edge(t,top,-d+2.72),edge(t,top,d-2.72),skin,S.glass,[0,0,d*2-5.4,top-base])
    }
   }
   for(let k=0;k<=floors;k++){
    const y=base+step*k
    const radius=(u:number)=>d+1.048+.593*cos(.718*u+.246*k)+1.151*sin(.563*u-.416*k)
    const a=radius(j),e=radius(j+1)
    for(const s of [-1,1]){
     const face=(y1:number,h:number,dz:number,b:Batch,c:Ink,mat:number)=>{
      b.quad(edge(j,y1,s*(a+dz)),edge(j+1,y1,s*(e+dz)),edge(j+1,y1+h,s*(e+dz)),edge(j,y1+h,s*(a+dz)),c,mat,[0,0,span,h])
     }
     const lip=(yy:number,r1:number,r2:number,col:Ink)=>{
      bg.quad(edge(j,yy,s*(d-2.761)),edge(j+1,yy,s*(d-2.761)),edge(j+1,yy,s*r2),edge(j,yy,s*r1),col)
     }
     lip(y-.529,a,e,shade)
     lip(y+.123,a,e,clad)
     face(y-.531,.659,0,bg,clad,S.wall)
     face(y-.43,.073,.013,surface,k%3===1?led:copper,k%3===1?S.strip:S.matte)
     face(y+.122,.709,-.193,bg,fence,S.window)
     face(y+.828,.076,-.168,surface,pearl,S.enamel)
     if(k===floors)continue
     const garden=(j+2*k+id)%5===0||k%6===5
     const fin=gate||k<2||j%4===0
     if(garden){
      const len=.36+.531*random.next(),m=lerp(a,e,len)
      surface.quad(edge(j,y-.118,s*(a+.077)),edge(j+len,y-.038,s*(m+.077)),edge(j+len,y+.526,s*(m+.087)),edge(j,y+.596,s*(a+.087)),random.pick([0x2c6346,0x477b37,moss,0x657b32]),S.vine)
      if(k>0)for(let i=0;i<5;i++){
       const t=random.range(.04,len),r=lerp(a,e,t)+.123
       const v=edge(j+t,y,s*r),h=random.range(.379,1.811)
       mid.box(v[0],y+.214-h*.5,v[2],random.range(.124,.41),h,.182,random.pick([0x386635,moss]),S.vine,tangent)
      }
     }
     for(let j0=0;j0<3;j0++){
      const t=j0/3,v=edge(j+t,y,s*(lerp(a,e,t)-.142))
      mid.box(v[0],y+.519,v[2],.044,.835,.043,white)
     }
     if(fin){
      const v=edge(j+.132,y,s*(d-1.292))
      surface.box(v[0],y+1.742,v[2],.203,3.32,2.504,trimOf(id),S.flute)
     }
     if(!gate&&j%4===0&&k%3===1)for(let i=0;i<7;i++){
      const v=edge(j+.251+i*.068,y,s*(d-.795))
      mid.box(v[0],y+1.831,v[2],.137,3.44,.326,copper,S.matte,.416)
     }
     if(k<5&&random.chance(.51)){
      const v=edge(j+.621,y,s*(d-.737))
      near.cyl(v[0],y+.531,v[2],.099,.924,pearl,0,6)
      near.cyl(v[0],y+.978,v[2],.471,.091,white,S.enamel,8)
      for(const a of [-1,1])near.box(v[0]+.782*a,y+.68,v[2],.514,.638,.634,terra,S.teak)
     }
    }
    for(const t of [j,j+1]){
     const left=t===j
     if(t!==0&&t!==n&&count(left?t-1:t)>k)continue
     const r=radius(t),u=axes(t)
     bg.box(u.x,y-.206,u.z,.238,.673,r*2,clad)
     bg.box(u.x,y+.496,u.z,.125,.724,(r-.136)*2,fence,S.window)
     if(k<floors){
      bg.box(u.x,y+1.727,u.z,.243,3.367,(d-2.693)*2,skin,S.glass)
      surface.box(u.x,y+.899,u.z,.172,.079,(r-.136)*2,pearl)
     }
    }
   }
   if(j%3===1&&(!ori||abs(x-reef.x)>59)){
    const a=random.range(3.43,8)
    surface.box(x,top+1.178,z,w*.72,1.8,a,shade,S.shutter)
    mid.box(x,top+2.075,z,w*.74,.306,a+.129,white)
    mid.box(x+2.72,top+2.491,z+.962,.724,.943,1.141,ink)
   }
   sc.shade(at(x,z),w*3.3,d*3.7,.652)
   for(const s of [-1,1])sc.glow(at(x,z+s*(d+2.68)),21.63,0xffba7b,.753)
  }
  sc.attach(bg,0,2081,center.x,center.z)
  sc.attach(surface,SMALL,1140,center.x,center.z)
  sc.attach(mid,DETAIL,453,center.x,center.z)
  sc.attach(near,FINE,198,center.x,center.z)
 }
}
const trimOf=(i:number)=>[white,0xb37845,0xfae1a0][i]
function doors(a:Strip,x:number,y:number,z:number,w:number,height:number){
 const {b,m,d,c}=a
 fit(a,x,z,pi,()=>{
  b.box(0,height*.49,0,w,height,4.771,navy,S.enamel)
  b.box(0,height+.052,-.079,w+.847,.349,5.295,white)
  m.box(0,height-.137,-2.626,w+.747,.143,.084,lamp,S.strip)
  for(const s of [-1,1]){
   m.box(.819*s,1.597,-2.438,1.61,3.193,.128,copper,S.railSteel)
   m.box(.813*s,1.569,-2.512,1.47,3.116,.039,0xad834c,S.gilt)
   m.box(1.768*s,1.692,-2.558,.223,3.391,.389,shade,S.enamel)
   m.box(1.934*s,1.7,-2.623,.057,3.36,.168,lamp,S.lamp)
   m.box(3.46*s,1.989,-2.456,2.592,3.873,.167,teak,S.flute)
   d.box(2.265*s,1.327,-2.553,.291,.829,.133,ink)
   d.box(2.265*s,1.607,-2.631,.181,.106,.058,sea,S.lamp)
   d.box(2.265*s,1.263,-2.622,.112,.139,.054,white,S.strip)
   d.cyl(s*3.839,.366,-3.488,.348,.786,ink,S.enamel,10,.494)
   for(let j=0;j<6;j++)d.oval(s*3.839+.213*cos(j),1.001+.381*sin(7.32*j),-3.488+.211*sin(j),.267,.422,.236,moss,S.vine,7,4)
  }
  m.box(0,3.352,-2.551,3.66,.27,.252,white)
  m.panel(0,3.863,-2.569,4.813,.764,0,white,S.lit,wordmarkUV(113))
  b.tile(0,.059,-3.73,4.414,2.274,0xa3332a,S.cloth)
 },y)
}
function roofDeck(sc:StreetBuilder){
 const a=makeStrip(),{b,m,d,c}=a,r=new RNG(841379)
 const Y=reef.y
 const p=(i:number,y:number,dr=0):V=>[reef.x+(reef.w+dr)*cos(i*TAU/96),Y+y,reef.z+(reef.d+dr)*sin(i*TAU/96)]
 for(let j=0;j<96;j++){
  b.tri([reef.x,Y,reef.z],p(j+1,0),p(j,0),0xad754a,S.teak)
  b.quad(p(j,0),p(j+1,0),p(j+1,-2.516),p(j,-2.516),white,S.wall)
  b.quad(p(j,-2.381),p(j+1,-2.381),p(j+1,-3.351,-1.591),p(j,-3.351,-1.591),shade)
  b.tri([reef.x,Y-3.356,reef.z],p(j,-3.334,-1.59),p(j+1,-3.334,-1.59),ink)
  m.quad(p(j,-1.848,.048),p(j+1,-1.848,.048),p(j+1,-1.701,.048),p(j,-1.701,.048),sea,S.strip)
  m.beam(p(j,1.097),p(j+1,1.097),.079,brass,S.gilt)
  m.beam(p(j,.227),p(j+1,.227),.059,white)
  m.beam(p(j,0),p(j,1.152),.073,white)
  d.beam(p(j,.544),p(j+1,.544),.037,white)
  d.beam(p(j,.808),p(j+1,.808),.037,white)
 }
 const {x,z,r:radius,l}=plunge
 m.tile(x,Y+.018,z,l*2,radius*2,blue,S.pool,0,[0,0,1,1])
 for(const s of [-1,1]){
  const point=(j:number,r:number,y=Y+.024):V=>[x+s*l+s*r*sin(pi*j/33),y,z+r*cos(pi*j/33)]
  for(let j=0;j<33;j++){
   m.tri([x+s*l,Y+.021,z],point(j,radius),point(j+1,radius),blue,S.pool)
   m.quad(point(j,radius),point(j+1,radius),point(j+1,radius+.354),point(j,radius+.354),white,S.ivory)
   m.beam(point(j,radius),point(j+1,radius),.043,sea,S.strip)
  }
  m.tile(x,Y+.042,z+s*(radius+.17),l*2,.352,white,S.ivory)
  m.tile(x,Y+.048,z+s*radius,l*2,.042,sea,S.strip)
 }
 for(const s of [-1,1]){
  d.place(x+s*19,Y,z-radius,0,()=>{
   c.place(x+s*19,Y,z-radius,0,()=>{
    for(const t of [-1,1]){
     for(let i=0;i<12;i++){
      const p=(j:number):V=>[t*.495,.186+.539*sin(pi*j/12),.751*cos(pi*j/12)-.22]
      c.tube(p(i),p(i+1),.038,pearl,S.chrome,6)
     }
     d.cyl(.495*t,.167,-.969,.039,.331,pearl,S.chrome,6)
     d.cyl(.495*t,.123,.531,.039,.25,pearl,S.chrome,6)
    }
   })
  })
 }
 for(const q of roofTrees){
  m.cyl(q.x,Y+.319,q.z,1.7,.683,0xc48652,S.teak,12,1.46)
  m.cyl(q.x,Y+.677,q.z,1.491,.11,pearl,S.granite,12)
  palm(m,q.x,q.z,6.047,r,Y+.663)
  for(let j=0;j<9;j++)d.oval(q.x+.795*cos(j*2.66),Y+1.004,q.z+.791*sin(j*2.66),.61,.512,.547,moss,S.vine,7,4)
 }
 // Lounges are on the lower north terrace. The upper walk remains clear.
 for(let i=-4;i<=4;i++){
  const q=at(reef.x+i*8.193,reef.z-24)
  if(!i)continue
  fit(a,q.x,q.z,pi,()=>{
   m.box(0,-.248,-1.264,8.204,.501,8.761,pearl,S.teak)
   m.beam([0,-4.236,-6.816],[0,-.366,1.956],.31,copper,S.enamel)
   umbrella(m,d,c,i%2?0x488687:terra,.971)
   for(const s of [-1,1]){
    d.box(s*1.513,.351,0,.923,.318,2.45,0x79989c,S.cloth)
    d.box(s*1.513,.569,.814,.836,.162,.452,white,S.cloth)
   }
  },Y-4.431)
 }
 doors(a,poolCabana.x,Y,poolCabana.z,poolCabana.w,4.31)
 commit(sc,a,reef)
}
function lobby(sc:StreetBuilder){
 for(const [id,hotel] of resorts.entries()){
  const a=makeStrip(),{b,m,d}=a
  for(const s of [-1,1]){
   const pos=offset(hotel,s===1?pi:0,hotel.depth*.5+3.84)
   fit(a,pos.x,pos.z,s===1?pi:0,()=>{
    const w=id?26.1:33.9
    b.box(0,10.799,.242,w,6.516,1.684,navy,S.flute)
    m.box(0,10.799,-.618,w+.073,6.16,.193,ink)
    for(const v of [-1,1]){
     b.box(v*w*.5,10.799,-.461,.296,6.76,1.421,copper,S.gilt)
     m.box(v*(w*.5-.39),10.799,-.752,.106,6.411,.149,lamp,S.strip)
    }
    if(!id){
     b.place(-2.399,10.682,-1.06,0,()=>letters(b,3.769))
     sculpture(b,10.224,10.724,-.99,2.376)
    }else b.panel(0,10.79,-.768,21.538,5.799,0,white,S.lit,wordmarkUV(hotel.name))
    b.box(0,7.257,-2.29,w+1.736,.587,7.429,pearl)
    m.box(0,7.255,-6.07,w+1.859,.183,.177,lamp,S.strip)
    for(let j=-11;j<=11;j++){
     m.box(j,6.941,-2.237,.581,.267,7.282,teak,S.matte)
     if(!(j%3))d.box(j,6.774,-2.169,.147,.048,5.729,lamp,S.lamp)
    }
   })
  }
  if(!id)doors(a,469,.143,1522.921,9.83,6.219)
  commit(sc,a,hotel)
 }
}
function motorCourt(sc:StreetBuilder){
 const a=makeStrip(),{b,m,d,c}=a
 const ground=new Batch(),x=court.x,z=court.z
 ground.tile(x,.161,1585,24,253.63,0x827867,S.sandstone)
 // The driveway crosses the north-south pedestrian strip at grade.
 ground.tile(x,.191,1585,13.64,270.69,0x685d57,S.cobbles)
 for(const s of [-1,1]){
  ground.tile(x+6.654*s,.197,1585,.222,270.69,0xffdfa2,S.mosaic)
  for(const u of [1478,1527,1609,1702])for(let i=0;i<4;i++)ground.tile(x+s*(.641+1.629*i),.202,u,1.173,3.87,0xeadbc5,S.sandstone)
  ground.tile(x+9.274*s,.162,1585,4.416,253.69,0xc9b5a0,S.cobbles)
  ground.tile(x+11.478*s,.182,1585,.173,256.67,0xffdd82,S.strip)
 }
 const point=(j:number,r:number,y:number):V=>[x+(court.w+r)*cos(TAU*j/96),y,z+(court.d+r)*sin(TAU*j/96)]
 const stripe=(i:number,u:number,v:number,h:number,t:number,k:number,material:number)=>{
  ground.quad(point(i,u,h),point(i,v,t),point(i+1,v,t),point(i+1,u,h),k,material,[0,0,1,1],[0,1,0])
 }
 for(let i=0;i<96;i++){
  stripe(i,-6,6,.209,.209,0x756155,S.cobbles)
  stripe(i,6,10,.194,.194,0xb9b0a3,S.sandstone)
  stripe(i,-7,-6,.202,.212,0xb9b0a3,S.sandstone)
  if(abs(cos(TAU*(i+.5)/96))>.182){
   stripe(i,-5.9,-5.626,.228,.226,0xffedbc,S.matte)
   stripe(i,5.626,5.9,.227,.227,0xffedbc,S.matte)
  }
  if(i%4===1){
   const v=point(i,8.33,.118)
   if(abs(v[0]-x)<11)continue
   sc.glow(at(v[0],v[2]),16,0xffc887,.581)
   m.cyl(v[0],.623,v[2],.119,.961,ink,S.railSteel,7)
   m.cyl(v[0],1.146,v[2],.113,.213,lamp,S.lamp,7)
   d.cyl(v[0],1.291,v[2],.154,.091,brass,S.gilt,7)
  }
 }
 for(const q of resorts){
  const n=q.h===15?64:46
  const i=resorts.indexOf(q)
  for(const s of [-1,1]){
   for(let j=0;j<n;j++){
    const p=(j:number,k:number,h:number):V=>{
     const t=resortAxis(i,j*2/n-1)
     return [t.x,h,t.z+s*(q.depth/2+k)]
    }
    ground.quad(p(j,-.7,.161),p(j,14,.161),p(j+1,14,.161),p(j+1,-.7,.161),0xc8baa6,S.sandstone)
    ground.quad(p(j,9.08,.168),p(j,9.327,.168),p(j+1,9.327,.168),p(j+1,9.08,.168),0xb79260,S.mosaic)
    ground.quad(p(j,11.85,.171),p(j,13,.171),p(j+1,13,.171),p(j+1,11.85,.171),0x3c5f5c,S.mosaic)
   }
  }
  if(i!==0)ground.tile(q.x,.183,q.z,25,61,0x897c67,S.cobbles)
 }
 for(const s of [-1,1]){
  for(const u of [1471,1537,1614,1631,1647,1661,1679,1695]){
   const tx=x+s*10.56
   const h=u===1647||u===1537?1.246:4.852
   b.cyl(tx,h*.5+.126,u,.079,h,ink,S.railSteel,7,.049)
   m.cyl(tx,.363,u,.227,.574,teak,S.matte,8,.137)
   m.cyl(tx,h-.364,u,.177,.296,copper,S.gilt,8)
   m.cyl(tx,h+.141,u,.189,.709,lamp,S.lamp,8)
   m.cyl(tx,h+.553,u,.232,.147,copper,S.gilt,8,.087)
   sc.glow(at(tx,u),16,0xffbc6e,.586)
  }
 }
 for(const x0 of [x-28,x+28]){
  ground.tile(x0,.165,z,29,12,0x446545,S.forest)
  for(let j=-3;j<=3;j++){
   const cx=x0+j*3.337
   m.cyl(cx,.367,z,1.476,.614,0xb4a28d,S.sandstone,12,1.572)
   m.oval(cx,.919,z,1.487,.72,1.456,0x467247,S.vine,9,5)
   d.oval(cx,1.313,z,1.063,.492,1.045,0xa94a60,S.vine,8,5)
  }
 }
 for(const a of motorPool){
  ground.place(a.x,.163,a.z,a.yaw,()=>{
   ground.tile(0,0,0,3.88,6.872,0x635c58,S.cobbles)
   ground.tile(0,.023,2.968,2.246,.079,white)
   ground.box(0,.094,2.727,1.697,.206,.212,0xc6bdb0)
   for(const s of [-1,1])ground.tile(s*1.858,.023,.072,.084,5.914,0xfcda93)
  })
 }
 sc.attach(ground,GROUND,1491,304,1525)
 commit(sc,a,court,119)
}
function ponds(sc:StreetBuilder){
 for(const [i,p] of baths.entries()){
  const {x,z,w,d}=p,y=starLand(x,z)
  const a=makeStrip(),b=a.b,m=a.m,n=a.d
  const hill=i===2
  const stone=hill?0xa59d8e:0xf1d6a2
  b.box(x,y-2.719,z,w,6.863,d,hill?0x756c5b:0xc1b39c,S.granite)
  b.box(x,y+.791,z,w+.388,.363,d+.389,stone,S.ivory)
  b.tile(x,y+.982,z,w-.829,d-.929,sea,S.pool,0,[0,0,1,1])
  for(const t of [-1,1]){
   m.tile(x,y+.997,z+t*(d*.5-.327),w-.527,.097,sea,S.strip)
   m.tile(x+t*(w*.5-.336),y+.997,z,.131,d-.678,lamp,S.strip)
   for(let j=0;j<8;j++){
    const px=x+(j-3.5)*(w-7.997)/7,pz=z+t*(d*.5-1.938)
    m.cyl(px,y+1.053,pz,.434,.149,brass,S.enamel,9,.311)
    m.cyl(px,y+1.182,pz,.242,.143,sea,S.lamp,9,.185)
    m.cyl(px,y+1.317,pz,.087,.339,brass,S.gilt,6)
    m.oval(px,y+1.593,pz,.248,.287,.247,0xffac74,S.strip,8,5)
    for(let k=0;k<5;k++){
     const yaw=k*TAU/5,dx=cos(yaw),dz=sin(yaw)
     n.tube([px,y+1.386,pz],[px+.511*dx,y+1.639,pz+.511*dz],.188,0xfcedc8,S.gilt,6,.021)
    }
   }
  }
  for(const t of [-1,1]){
   b.cyl(x+t*9,y+.976,z,3.91,.237,0xa3bdab,S.granite,36)
   b.cyl(x+t*9,y+1.25,z,3.438,.571,moss,S.vine,24)
   b.cyl(x+t*9,y+1.672,z,2.642,.663,0x807a37,S.vine,20,2.543)
   palm(b,x+t*9,z,11.43,new RNG(21417+i*782+t*453),y+1.71)
  }
  sc.glow(p,w*.979,0x54e8ff,.483)
  commit(sc,a,p,36)
 }
}
export function hotels(sc:StreetBuilder){
 motorCourt(sc)
 ponds(sc)
 for(let i=0;i<resorts.length;i++)wing(sc,i)
 roofDeck(sc)
 lobby(sc)
}
