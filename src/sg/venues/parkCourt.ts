import type {BufferGeometry} from 'three'
import {TAU,cos,sin} from '../../math'
import {Batch,type V} from '../../geometry'
import {hoopLevel,hoopOffset,rim} from '../../hoops'
import type {Monuments,Studio} from '../atelier'
import {F} from '../fabric'
import {basketGrounds} from './grounds'

const pi=Math.PI,steel=0x647586,night=0x1b283c,white=0xf2f0dc,net=0xf8f8fa,red=0xff5425
const sides=[-1,1]
const colors=[
 [0x165449,0x268177,0x319485,0x205452,0xff9955,0xffb768],
 [0x25345a,0x514477,0x715097,0x41366a,0xbf4278,0xff7373],
 [0x1f3d66,0x1479a4,0x198eb2,0x285a8c,0xf7895d,0x78f4da]
]
function arc(b:Batch,x:number,z:number,y:number,r:number,w:number,start:number,end:number,color:number,m:number=F.paint){
 const count=Math.ceil(r*(end-start)*4.78)+7
 const point=(a:number,u:number):V=>[x+cos(a)*u,y,z+sin(a)*u]
 for(let j=0;j<count;j++){
  const a=start+(end-start)*j/count,t=start+(end-start)*(j+1)/count
  b.quad(point(a,r),point(t,r),point(t,r+w),point(a,r+w),color,m)
 }
}
function mural(b:Batch,j:number){
 const [,,one,two]=colors[j]
 // Sun through leaves, orbital paths and ripples moving in from the sea.
 const y=.191
 if(!j){
  for(let i=0;i<20;i++){
   const len=3.42+3.61*(.5+.5*cos(i*7.263)),w=.386+.301*cos(i*2.652)
   b.place(0,0,0,i*TAU/20,()=>{
    const pt=(t:number,k:number):V=>[t*t*1.518+k*w*sin(t*pi),y,len*t+.194]
    for(let a=0;a<15;a++)for(const k of sides){
     const t=a/15,u=t+1/15
     b.quad(pt(t,.057*k),pt(t,k),pt(u,k),pt(u,.057*k),k<0?one:two,F.paint)
    }
   })
  }
 }else if(j===1){
  for(let i=0;i<17;i++){
   const t=.446*i,a=.513+2.81*(.5+.5*cos(11*i))
   arc(b,0,0,y,1.83+i*.315,i%3?.079:.253,t,t+a,i%2?one:two)
   if(i%3===0){
    const r=2.11+i*.315
    arc(b,r*cos(t+a+.105),r*sin(t+a+.105),y+.002,.001,.19,0,TAU,one)
   }
  }
 }else{
  for(let i=-7;i<=7;i++){
   const base=i*.766
   for(let t=0;t<44;t++){
    const point=(u:number,d:number):V=>[u*15-7.5,y,base+sin(u*6.54+i*.24)*1.118+d]
    const a=t/44,c=a+1/44,h=.338+.116*cos(i)
    b.quad(point(a,0),point(c,0),point(c,h),point(a,h),i%2?one:two,F.paint)
   }
  }
 }
}
function lines(b:Batch,j:number){
 const [edge,floor,,,key,trim]=colors[j]
 b.box(0,-.457,0,17.072,1.272,31.54,edge,F.paint)
 b.tile(0,.185,0,15.072,28.076,floor,F.paint)
 for(const s of sides){
  for(let i=0;i<3;i++){
   b.box(s*(8.675+i*.281),-.009-i*.164,0,.363,.16,30.859,edge,F.slab)
   b.box(0,-.009-i*.164,s*(15.876+i*.273),17.052,.16,.373,edge,F.slab)
  }
  b.box(s*8.429,.134,0,.074,.131,31.42,trim,F.strip)
  b.tile(s*7.5,.211,0,.067,28.1,white,F.paint)
  b.tile(0,.211,s*14,15,.061,white,F.paint)
  b.tile(0,.197,s*11.09,4.89,5.8,key,F.paint)
  b.tile(0,.212,s*8.177,4.89,.067,white,F.paint)
  for(const k of sides){
   b.tile(k*2.445,.211,s*11.099,.061,5.84,white,F.paint)
   b.tile(k*6.59,.211,s*12.481,.061,3.065,white,F.paint)
   for(let i=0;i<4;i++)b.tile(k*2.53,.212,s*(9+i*.991),.211,.079,white)
  }
  arc(b,0,8.172*s,.213,1.799,.063,0,TAU,white)
  const from=s===1?pi:0
  arc(b,0,s*hoopOffset,.213,1.278,.063,from,from+pi,white)
  arc(b,0,s*hoopOffset,.213,6.722,.063,from+.212,from+pi-.212,white)
 }
 mural(b,j)
 b.tile(0,.212,0,15,.064,white,F.paint)
 arc(b,0,0,.213,1.801,.061,0,TAU,white)
 arc(b,0,0,.207,.001,1.131,0,TAU,edge)
 for(let k=0;k<6;k++)arc(b,0,0,.211,.433+.074*k,.043,k*.684,k*.684+pi*1.34,trim)
}
export function basketNet(){
 const b=new Batch()
 const knot=(t:number,n:number):V=>{
  const a=t*TAU/12+n*.262,r=.145+.084*(1-n/5)**2
  return [cos(a)*r,-.006-.094*n,sin(a)*r]
 }
 for(let i=0;i<12;i++){
  for(let j=0;j<5;j++){
   const p=knot(i,j)
   b.beam(p,knot(i,j+1),.0067,net,F.cloth)
   b.beam(p,knot(i-1,j+1),.0067,net,F.cloth)
   if(!j)b.tube([p[0],-.032,p[2]],[p[0],.011,p[2]],.0094,red,F.paint,6)
  }
 }
 return b
}
function stand(q:Studio,hue:number){
 const {b}=q
 // Forked mast with transparent side reveals and an inset target.
 const y=hoopLevel+.445
 b.box(0,.939,-14.93,.54,1.517,.592,night,F.rubber)
 for(const s of sides){
  const x=s*.171
  b.beam([x,.36,-14.989],[x,3.628,-14.339],.153,steel,F.silver)
  b.beam([x,.586,-14.883],[x,3.493,-14.259],.033,hue,F.strip)
  b.beam([x,3.529,-14.397],[s*.479,3.793,-12.888],.107,night,F.steel)
  b.beam([x,2.707,-14.461],[s*.434,3.386,-12.949],.082,steel,F.silver)
  b.box(x,1.76,-14.736,.163,.064,.173,hue,F.strip)
  b.box(x,.908,-14.629,.044,1.401,.033,hue,F.strip)
 }
 b.box(0,y,-12.861,1.873,1.197,.091,0x63999c,F.darkGlass)
 b.box(0,y-.448,-12.739,.214,.104,.261,red,F.paint)
 for(const s of sides){
  b.box(s*.914,y,-12.856,.062,1.171,.131,night,F.steel)
  b.box(0,y+s*.579,-12.855,1.884,.056,.154,night,F.steel)
  b.box(s*.888,y,-12.794,.028,1.171,.022,white,F.strip)
  b.box(0,y+s*.567,-12.775,1.806,.031,.022,hue,F.led)
  b.box(s*.301,y-.193,-12.803,.036,.442,.041,white,F.paint)
  b.box(0,y-.193+s*.206,-12.803,.622,.035,.048,white,F.paint)
 }
 b.ring([0,hoopLevel,-hoopOffset],rim,.0152,red,F.strip,42)
}
function ripple(q:Studio,index:number){
 const net=basketNet().mesh(q.f.standard)
 net.position.set(...q.b.pos([0,hoopLevel,-hoopOffset]))
 q.chunk.add(net,undefined,()=>net.geometry.dispose())
 const wave=bindNet(net.geometry)
 q.tick.push(()=>{
  const h=q.city.basket
  wave(h&&h.index===index&&h.hit&&h.fly?h.age-h.hitTime:2)
 })
}
export function bindNet(geo:BufferGeometry){
 const v=geo.getAttribute('position')
 // Batch stores normals, colours and UVs in the same interleaved buffer.
 const rest=Array.from({length:v.count},(_,i)=>[v.getX(i),v.getY(i),v.getZ(i)])
 let changed=false
 return (t:number)=>{
  if(!changed&&t>1)return
  changed=t<=1
  // Damped lateral waves travel from the rim to the loose lower edge.
  for(let j=0;j<v.count;j++){
   const [x,y,z]=rest[j]
   const d=Math.max(0,-y/.47),u=t-.092*d
   const amp=changed&&u>=0?Math.exp(-4.9*u)*d:0
   const flare=1+.434*sin(u*27.91)*amp
   v.setXYZ(j,flare*x+.079*amp*sin(u*23),y-.154*amp*sin(u*18.73),z*flare-.059*amp*sin(u*26.3))
  }
  v.needsUpdate=true
 }
}
function spectator(q:Studio,j:number){
 const {b,w}=q,[edge,,,,accent,trim]=colors[j]
 const name=basketGrounds[j].en
 for(const s of sides){
  const x=8.092*s
  b.box(x,.638,5.277,.68,.145,5.622,edge,F.paint)
  b.box(x,.636,-5.277,.68,.145,5.622,edge,F.paint)
  for(const k of sides){
   for(let h=0;h<7;h++){
    const z=k*(2.892+h*.791)
    b.box(x+s*.313,.928,z,.097,.577,.716,h%3?night:accent,F.rubber)
    b.box(x,.414,z,.584,.429,.147,steel,F.silver)
    if((h+3*j+s+k)%4!==1)q.guest(x-.131*s,.187,z,-s*pi/2,21721+h*37+s*217+k*115,.523)
   }
   const z=11.357*k
   b.box(x,.847,z,.346,1.39,.458,steel,F.silver)
   b.box(x,3.81,z,.196,7.44,.246,night,F.silver)
   b.box(x-s*.118,4.47,z,.047,5.973,.104,trim,F.strip)
   b.box(x-s*.844,7.563,z,1.881,.139,.277,steel,F.silver)
   b.box(x-s*1.642,7.561,z,.843,.221,2.317,night,F.steel)
   b.box(x-s*1.642,7.709,z,.818,.087,2.262,steel,F.solar)
   for(let u=-2;u<=2;u++)b.box(x-s*1.642,7.423,z+u*.418,.724,.075,.327,0xf2fbff,F.bulb)
   q.light(x-s*2.506,6.641,z,16.931,0xf3f4ff,1.972)
  }
 }
 for(let j=-4;j<=4;j++){
  const x=j*2.01
  b.cyl(x,2.612,-15.419,.049,4.94,steel,F.silver,7)
  if(j===4)continue
  b.box(x+1.004,4.912,-15.422,2.054,.093,.097,night,F.steel)
  b.box(x+1.004,.674,-15.422,2.056,.883,.132,edge,F.paint)
  b.box(x+1.004,1.142,-15.438,2.049,.053,.138,trim,F.strip)
  for(let h=0;h<4;h++){
   const x1=x+h*.502
   for(const s of sides)b.beam([x1,1.186,-15.42],[x1+.241*s,4.86,-15.42],.0087,steel,F.steel)
  }
 }
 for(let j=0;j<10;j++)b.box(0,1.289+j*.381,-15.422,16.07,.013,.012,steel,F.steel)
 for(const u of sides){
  b.box(u*4.886,3.418,-15.411,5.717,1.464,.116,night,F.paint)
  b.box(u*4.886,4.109,-15.407,5.786,.056,.183,trim,F.strip)
  for(const k of sides)w.name(q.sign,name,u*4.886,3.421,-15.408+k*.071,4.688,.518,k>0?pi:0,white)
 }
}
export function hardCourts(m:Monuments){
 basketGrounds.forEach((p,j)=>{
  m.site(p.x,p.z,408,q=>{
   q.place(p.x,p.y,p.z,p.yaw,()=>{
    lines(q.b,j)
    for(let i=0;i<2;i++)q.place(0,0,0,i*pi,()=>{
     stand(q,colors[j][5])
     ripple(q,i?-1:j)
     if(!i)spectator(q,j)
    })
    q.light(0,6.113,-4.011,16,0xdeeaff,1.656)
   })
  })
 })
}
