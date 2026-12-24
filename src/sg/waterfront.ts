import {V,unit,cross,sub,between} from '../geometry'
import {RNG,cos,TAU,lerp} from '../math'
import {F} from './fabric'
import {ceiling,edges} from './buildings'
import {arc,pipe,lathe,pi,up,changeY,sculpt} from './loft'
import {Studio,Monuments} from './atelier'
import {bench,planter} from './fixtures'
import {terracePalm} from './sands'
import {Fountains} from './fountains'
import {prism} from './prism'

const pearl=0xf4f0df,steel=0xbbc4c3,metal=0x606f79,slate=0x242932,cyan=0x7bf7ff,
 wood=0x996442,brass=0xbd8d4e,cream=0xffdd9e,teal=0x1b4c5d

function bowl(q:Studio){
 const {b}=q
 const fountain=new Fountains()
 q.place(745.501,0,229.488,0,()=>{
  const centre:V=[0,0,0]
  b.cyl(0,-.969,0,11.416,.448,0x082634,F.darkGlass,64)
  lathe(b,centre,[[-1.27,11.13],[-.046,11.46],[.319,11.49],[.401,10.941],[.284,10.944]],78,steel,F.silver)
  const profile=(t:number)=>.143+.665*(t**1.27)-.762*(1.-t)**5
  const face=(u:number,t:number):V=>arc([0,profile(t),0],.571+10.361*t,TAU*u)
  for(let j=0;j<32;j++){
   pipe(b,t=>changeY(face(j/32,t),-.07),23,.079,metal,F.steel)
   const base=changeY(face(j/32,1),-.094)
   b.tube([base[0],.241,base[2]],base,.082,steel,F.silver)
   if(!(j%2))b.tube(arc([0,.182,0],10.146,j/32*TAU),base,.093,steel,F.steel)
  }
  for(let i=1;i<=9;i++){
   const v=i/9
   pipe(b,u=>changeY(face(u,v),-.095),83,.084,i%2===0?cream:steel,i%2===0?F.strip:F.silver)
  }
  sculpt(b,face,88,23,0x1597ad,F.vortex)
  for(const [y,r,w] of [[.461,11.124,.051],[.582,11.132,.027],[.913,10.991,.069],[.721,11.052,.041]]){
   b.ring([0,y,0],r,w,steel,F.silver,88)
  }
  b.ring([0,.838,0],10.852,.036,cream,F.led,97)
  for(let j=0;j<10;j++){
   const a=j*TAU/10
   const p=arc([0,.859,0],10.864,a)
   const point=arc([0,.68,0],9.308,a+.483)
   b.tube(changeY(p,-.314),changeY(p,.073),.164,metal,F.steel)
   fountain.jet(b,p,point,.069,1.77,84)
   q.light(...p,6.3,j%2===0?cream:cyan,.962)
  }
 })
 fountain.finish(q)
}
// The north crystal rises as a collection of folded, canted faces.
// The ledges, fanned mullions and horizontal louvers terminate on the
// same non-rectangular perimeter as the mapped pavilion.
function facets(q:Studio){
 const {b,g,w,sign}=q,shape=q.tower(172013197)
 if(!shape)return
 const cx=730.652,cz=91.8
 const rows=shape.points
 const corner=(k:number,t:number):V=>{
  const j=k%rows.length
  const x=rows[j],z=rows[j+1]
  const h=20.43+.23*(x-cx)-.082*(z-cz)+2.103*cos(.281*x)
  const f=1+.046*t
  return [cx+(x-cx)*f+1.029*t,-.537+(h+.537)*t,cz+(z-cz)*f-.871*t]
 }
 const peak:V=[cx+2.82,23.57,cz+1.4]
 for(let k=0;k<rows.length;k+=2){
  const panel=(u:number,v:number)=>between(corner(k,v),corner(k+2,v),u)
  const a=panel(0,0),b0=panel(1,0),p=panel(0,1),p1=panel(1,1)
  const length=Math.hypot(b0[0]-a[0],b0[2]-a[2])
  const n=unit(cross(sub(b0,a),sub(p,a)))
  g.quad(a,b0,p1,p,k%6?0x739594:0x6787a1,126,[0,0,length,20.8],n)
  b.tri(p,p1,peak,0x758488,F.silver,up)
  b.beam(p,p1,.192,steel,F.silver)
  b.beam(p,peak,.083,metal,F.steel)
  b.beam(a,p,.288,pearl,F.silver)
  b.beam(panel(.027,.341),panel(.912,.871),.132,steel,F.silver)
  const segs=Math.max(1,Math.round(length/1.689))
  for(let i=0;i<segs;i++){
   const u=i/segs
   b.beam(panel(u,.083),panel(u,1),.084,slate,F.silver)
   if(!(i%5))b.beam(panel(u,.119),panel(u,.902),.1,cream,F.strip)
  }
  for(let j=1;j<36;j++){
   const v=j/36,l=panel(0,v),r=panel(1,v)
   b.beam(l,r,.246,j%11===1?cream:pearl,j%11===1?F.strip:F.silver,j%11===1?.127:.051)
  }
  b.beam(panel(.01,.063),panel(.99,.063),.654,slate,F.silver,.876)
  b.beam(panel(.01,.042),panel(.99,.042),.759,cream,F.led,.092)
 }
 b.box(713.462,12.63,92.43,.522,3.368,10.23,slate,F.steel,.412)
 w.name(sign,'O R C H I D',712.995,12.63,92.312,8.884,1.08,-1.157,cream)
}
function platform(q:Studio){
 const {b,leaves,sign,w}=q
 const plaza=q.a.areas.find(t=>t.kind===9&&Math.abs(t.left-682)<.5&&Math.abs(t.top-153.8)<.5)
 if(plaza){
  ceiling(b,plaza,.106,0xa87a5b,F.board)
  edges(plaza,(x,z,c,s,len)=>{
   const dot=(t:number,y:number):V=>[x+t*c*len,y,z+t*s*len]
   for(const h of [.095,.114])b.beam(dot(0,h),dot(1,h),.213,h>.1?cream:brass,h>.1?F.strip:F.steel,.032)
  })
 }
 const path=q.a.areas.find(t=>t.kind===1&&t.left>105&&t.left<106&&t.right>2400)
 if(!path)return
 const a=path.points
 // Retaining wall follows the actual shoreline, including the steps at
 // the concave viewing deck. Leave the pavilion access bridges clear.
 for(let i=0;i<a.length-2;i+=2){
  const x=a[i],z=a[i+1],u=a[i+2],v=a[i+3]
  if(x<532||x>787||z>409||z< -65||u<520||u>796||v>421||v< -79)continue
  const len=Math.hypot(u-x,v-z)
  if(len>.1){
   const nx=(z-v)/len,nz=(u-x)/len
   const at=(s:number,y:number,d=0):V=>[lerp(x,u,s)+d*nx,y,lerp(z,v,s)+d*nz]
   b.beam(at(0,-.835),at(1,-.835),.333,0x807768,F.stone,1.932)
   b.beam(at(0,-.421),at(1,-.421),.39,slate,F.steel,.26)
   b.beam(at(0,-.374),at(1,-.374),.436,cream,F.strip,.081)
   const inside=(z>v?1:-1)
   if(x<735&&x>678&&z>164&&z<267){
    for(let j=0;j<4;j++){
     const d=-(j+.5)*.625*inside,h=-.036-.139*j
     b.beam(at(0,h,d),at(1,h,d),.716,wood,F.wood,.191)
     b.beam(at(0,h+.06,d-.26*inside),at(1,h+.06,d-.26*inside),.05,cream,F.strip,.052)
    }
   }
   if(z>323&&z<342||z>119&&z<147||x<557&&z>392)continue
   const n=Math.ceil(len/2.523)
   for(let j=0;j<n;j++){
    const p=at(j/n,.693,.137*inside)
    b.cyl(...p,.062,1.237,steel,F.silver,7)
    if(!(j%4))b.cyl(...changeY(p,.577),.082,.067,cream,F.led,8)
   }
   for(const h of [.46,.764,1.28]){
    b.tube(at(0,h,.12*inside),at(1,h,.12*inside),h>1?.061:.019,metal,F.silver,7)
   }
  }
 }
 const rng=new RNG(676356)
 // Radial slats and low timber benches frame the central access route.
 for(let j=0;j<10;j++){
  const a=pi+(.189+j*.047)*pi
  const d=arc([740,.143,228],36.331,a)
  if(d[0]<707||d[2]<187||d[2]>244)continue
  bench(b,d[0],.139,d[2],2.867,a+pi*.5)
 }
 const place=(x:number,z:number,yaw:number,i:number)=>{
  q.place(x,.096,z,yaw,()=>{
   planter(b,leaves,0,0,0,0,5.142,rng,true)
   terracePalm(q,[0,.469,0],rng.range(5.772,8.136),rng)
   bench(b,0,0,-1.379,2.883,0)
   b.cyl(2.22,2.741,.183,.126,5.366,metal,F.silver,9,.062)
   b.cyl(2.22,5.302,.183,.443,.147,slate,F.steel,15,.427)
   b.cyl(2.22,5.218,.183,.392,.04,cream,F.led,16)
   if(i%2===0){
    b.box(2.21,3.856,.056,1.057,2.426,.089,0x153845,F.steel)
    w.billboard(sign,i%8,2.21,3.857,.003,1.033,2.307)
   }
   q.light(2.22,5.164,.082,11.416,cream,2.341)
  })
 }
 const segments=[[562,418,621,348],[645,314,682,268],[727,174,759,139],[772,115,785,53],[787,31,808,3]]
 let id=0
 for(const [x,z,u,v] of segments){
  const len=Math.hypot(u-x,v-z),yaw=Math.atan2(v-z,u-x)
  const n=Math.floor(len/12.2)
  for(let j=0;j<n;j++){
   const t=(j+.5)/n
   place(lerp(x,u,t),lerp(z,v,t),yaw,id++)
  }
 }
 for(const [x,z,angle] of [[702.18,245.4,-1.121],[705.242,225.321,-1.223],[710.323,197.862,-.922],[721.849,183.514,-.774]]){
  place(x,z,angle,id++)
 }
}
export function waterfront(m:Monuments){
 m.omit([172013197])
 m.site(731,92,1843,facets)
 m.site(648,161,1538,prism)
 m.site(703,222,967,platform)
 m.site(745,229,823,bowl)
}
