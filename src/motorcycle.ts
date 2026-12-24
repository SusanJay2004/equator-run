import * as T from 'three'
import {Batch,S,V,Ink,add,between,unit,cross,sub} from './geometry'
import {abs,clamp,cos,lerp,max,min,sin,smooth,TAU} from './math'
import type {Driver} from './vehicles'
import {PLAYER,COACH} from './layers'

const ink=0x131824,mesh=0x303741,black=0x1b2130,alu=0xa2b8c1,titanium=0x818897
const gold=0xf6a328,white=0xf6f4ea,red=0xfc1d08,pearl=0x00ffff,marine=0x117b8a
const axle=.727,front=.323,rear=.338
const sides=[-1,1] as const

// Sweep a rounded polygon through transverse sections [z,centre,half-width,half-height].
type Section=[number,number,number,number]
function shell(b:Batch,rows:Section[],c:Ink,material=S.paint as number,n=12,soft=true){
 const point=([z,y,w,h]:Section,t:number):V=>[w*cos(t),y+h*sin(t),z]
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
  const a=TAU*j/n,d=TAU*(j+1)/n
  const normal=(k:number,t:number)=>unit(cross(sub(point(rows[k],t+.17),point(rows[k],t-.17)),sub(point(rows[min(k+1,rows.length-1)],t),point(rows[max(k-1,0)],t))))
  b.quad(point(rows[i],a),point(rows[i],d),point(rows[i+1],d),point(rows[i+1],a),c,material,undefined,
   soft?[normal(i,a),normal(i,d),normal(i+1,d),normal(i+1,a)]:undefined)
 }
}
function band(b:Batch,p:V,q:V,w:number,c:Ink,s=S.paint as number){b.tube(p,q,w,c,s,10)}
function wheel(b:Batch,isFront:boolean,full=true){
 const R=isFront?front:rear,W=isFront?.068:.101,N=full?44:20
 // Torus with a round tread crown, sidewall, bead, and the inner rim.
 const profile=[[.50,.172],[.72,.201],[.86,.224],[.99,.251],[1,R-.048],[.88,R-.029],[.67,R-.013],[.35,R-.003],
 [0,R],[-.35,R-.003],[-.67,R-.013],[-.88,R-.029],[-1,R-.048],[-.99,.251],[-.86,.224],[-.72,.201],[-.50,.172],[.50,.172]]
 const p=(x:number,r:number,t:number):V=>[x,r*sin(t),r*cos(t)]
 for(let i=0;i<N;i++)for(let j=0;j<profile.length-1;j++){
  const a=TAU*i/N,d=TAU*(i+1)/N,[x,r]=profile[j],[u,h]=profile[j+1]
  const n=(k:number,t:number)=>{
   const [w,f]=profile[max(k-1,0)],[y,g]=profile[min(profile.length-1,k+1)]
   return unit(p(g-f,(w-y)*W,t))
  }
  b.quad(p(x*W,r,a),p(x*W,r,d),p(u*W,h,d),p(u*W,h,a),j===1||j===14?0xdb572a:j<=2||j>=13?mesh:0x272835,j<=2||j>=13?S.paint:S.rubber,undefined,[n(j,a),n(j,d),n(j+1,d),n(j+1,a)])
 }
 band(b,[-W*1.25,0,0],[W*1.25,0,0],.057,mesh,S.chrome)
 const size=isFront?.155:.129
 for(const s of sides){
  const x=W*s*.76
  for(let i=0;i<6;i++){
   const a=TAU*i/6
   b.beam(p(x*.56,.034,a),p(x*.71,.195,a+.228),.023,0x353941,S.paint,.032)
   if(full)b.beam(p(x*.6,.087,a+.1),p(x*.77,.195,a-.179),.019,0x4d5459,S.paint)
  }
  if(!isFront&&s<0){
   b.tube([x,0,0],[x-.032,0,0],size,titanium,S.chrome,24)
   continue
  }
  for(let j=0;j<N;j++){
   const a=j*TAU/N,d=(j+1)*TAU/N
   b.quad(p(x,size*.58,a),p(x,size,a),p(x,size,d),p(x,size*.58,d),alu,S.chrome)
   if(full)b.tube(p(x,.122*(size/.155),a),p(x+s*.004,.122*(size/.155),a),.006,black,S.rubber,5)
   if(j%4===0)b.beam(p(x,.042,a),p(x,size*.654,a+.341),.023,gold,S.paint)
  }
 }
 if(full)for(let i=0;i<24;i++){
  const t=TAU*i/24
  for(const s of sides)b.beam(p(s*W*.06,R-.001,t),p(s*W*.61,R-.011,t+s*.12),.007,0x0f1421,S.rubber)
 }
}
function body(b:Batch,c:Ink,full=true){
 // Belly pan, radiator, sculpted tank and floating seat.
 shell(b,[[-.49,.39,.018,.07],[-.29,.416,.197,.22],[.11,.371,.226,.19],[.34,.41,.141,.12],[.39,.42,.01,.015]],mesh,S.rubber,10,false)
 shell(b,[[-.574,.736,.048,.074],[-.416,.659,.249,.16],[-.137,.576,.284,.341],[.119,.568,.225,.284],[.227,.584,.147,.175],[.31,.555,.012,.015]],ink,S.paint)
 shell(b,[[-.54,.90,.014,.045],[-.388,.92,.191,.116],[-.22,.935,.244,.18],[-.076,.906,.243,.168],[.089,.861,.157,.094],[.151,.834,.025,.026]],c,S.paint,18)
 shell(b,[[.018,.752,.03,.045],[.174,.751,.177,.078],[.424,.779,.196,.107],[.623,.86,.157,.099],[.868,.951,.108,.057],[.913,.97,.018,.022]],c,S.paint,12,false)
 shell(b,[[.012,.831,.014,.01],[.121,.834,.169,.028],[.27,.824,.194,.055],[.432,.852,.177,.062],[.57,.939,.15,.044],[.805,.997,.09,.019],[.819,1,.01,.001]],black,S.rubber,16)
 b.cyl(0,1.105,-.233,.081,.022,ink,S.rubber,16)
 b.cyl(0,1.12,-.233,.063,.015,alu,S.chrome,14)
 b.cyl(0,1.13,-.233,.043,.012,mesh,S.paint,12)
 b.box(0,.592,-.376,.343,.25,.046,black,S.grate)
 for(const s of sides){
  const v=(x:number,y:number,z:number):V=>[s*x,y,z]
  // Perimeter frame and braced swing arm.
  band(b,v(.118,.327,.73),v(.145,.479,.145),.041,alu,S.chrome)
  band(b,v(.116,.34,.732),v(.141,.34,.18),.033,mesh)
  band(b,v(.173,.689,.121),v(.101,.914,.772),.028,mesh)
  band(b,v(.149,.481,.127),v(.155,.783,.46),.027,mesh)
  band(b,v(.183,.379,.166),v(.214,.666,.09),.04,titanium)
  band(b,v(.184,.712,.057),v(.123,.817,-.49),.037,mesh)
  b.tube(v(.129,.489,-.079),v(.27,.489,-.079),.152,mesh,S.paint,16)
  b.tube(v(.27,.489,-.079),v(.282,.489,-.079),.12,titanium,S.chrome,16)
  b.tube(v(.282,.489,-.079),v(.291,.489,-.079),.096,black,S.paint,16)
  b.tube(v(.175,.349,.238),v(.337,.349,.238),.021,titanium,S.chrome,10)
  // Two-tone folded blades continue the top of the lamp fairing into the tank.
  b.quad(v(.211,.878,.033),v(.271,.976,-.418),v(.248,.793,-.405),v(.293,.688,-.095),c,S.paint)
  b.tri(v(.211,.878,.033),v(.293,.688,-.095),v(.213,.643,.11),c,S.paint)
  b.tri(v(.249,.798,-.409),v(.295,.687,-.093),v(.286,.697,-.363),black,S.rubber)
  b.tri(v(.261,.691,-.37),v(.301,.647,-.218),v(.19,.323,-.392),c,S.paint)
  b.tri(v(.274,.975,-.419),v(.253,.84,-.494),v(.248,.795,-.403),c,S.paint)
  b.tri(v(.26,.819,-.045),v(.29,.786,-.307),v(.244,.854,-.344),ink,S.paint)
  b.tri(v(.241,.242,-.204),v(.244,.391,-.329),v(.223,.253,.198),c,S.paint)
  if(full){
   for(let i=0;i<6;i++){
    const a=i*TAU/6
    band(b,v(.269,.49+.133*cos(a),-.079+.133*sin(a)),v(.278,.49+.133*cos(a),-.079+.133*sin(a)),.009,alu,S.chrome)
   }
   for(let i=0;i<3;i++)b.beam(v(.27,.71+i*.028,-.273),v(.301,.722+i*.028,-.163),.013,ink,S.rubber)
  }
  const base=v(.154,.264,.087),end=v(.245,.574,.782)
  if(s===1){
   b.tube(base,end,.066,titanium,S.chrome,12,.097)
   b.tube(between(base,end,.39),between(base,end,.928),.087,black,S.paint,12,.102)
   b.tube(end,add(end,[0,.017,.029]),.089,alu,S.chrome,16,.083)
   b.tube(end,add(end,[0,.026,.039]),.065,ink,S.rubber,16,.062)
  }else{
   for(const f of sides)band(b,v(.121,.338+f*.119,.722),v(.134,.441+f*.07,.128),.012,0x9a8c67,S.chrome)
  }
  b.beam(v(.093,.948,.783),v(.042,.941,.91),.062,red,c===pearl?S.brake:S.rear,.029)
  b.beam(v(.051,.935,.917),v(.003,.915,.937),.031,red,S.rear)
  b.beam(v(.063,.902,.763),v(.168,.874,.874),.018,black,S.rubber)
  b.oval(s*.168,.874,.874,.036,.014,.019,0xfe9818,S.strip,8,4)
 }
 b.beam([0,.9,.747],[0,.769,.935],.046,black,S.rubber)
 b.box(0,.762,.934,.249,.093,.027,ink,S.paint)
 b.label(0,.763,.949,.232,.079,Math.PI,34,false)
 for(let i=0;i<5;i++)b.cyl(0,.57+.031*i,.354,.079,.015,red,S.paint,12)
 b.tube([0,.46,.338],[0,.791,.392],.039,alu,S.chrome,10)
}

// Clip-ons and steering head move together, with the axle tracing an arc.
const stemY=1.064,stemZ=-.499
function forks(b:Batch,c:Ink,full=true){
 for(const s of sides){
  const v=(x:number,y:number,z:number):V=>[s*x,y,z]
  band(b,v(.104,front,-axle),v(.104,1.071,stemZ),.029,alu,S.chrome)
  band(b,v(.104,.629,-.634),v(.104,1.086,stemZ),.037,gold)
  b.cyl(s*.104,1.089,stemZ,.038,.018,titanium,S.chrome,12)
  b.cyl(s*.104,1.103,stemZ,.022,.014,gold,S.paint,10)
  b.oval(s*.107,front+.036,-axle+.13,.035,.082,.046,0xe14123,S.paint)
  b.tube(v(.09,1.042,stemZ),v(.378,1.004,-.419),.021,alu,S.chrome,10)
  band(b,v(.235,1.02,-.471),v(.391,1,-.412),.026,black,S.rubber)
  band(b,v(.187,1.044,-.5),v(.216,1.037,-.484),.046,mesh)
  b.box(.204*s,1.077,-.477,.047,.015,.028,s>0?red:marine,S.strip)
  band(b,v(.176,1.027,-.526),v(.346,1.002,-.481),.009,titanium,S.chrome)
  if(full){
   b.cyl(.151*s,1.097,-.54,.023,.044,titanium,S.chrome,12)
   b.cyl(.151*s,1.124,-.54,.025,.01,mesh,S.rubber,12)
   band(b,v(.224,1.019,-.482),v(.24,.926,-.514),.01,ink,S.rubber)
   band(b,v(.24,.926,-.514),v(.126,.764,-.598),.01,ink,S.rubber)
  }
 }
 // Hugger straddles the front tyre without intersecting it at full lock.
 for(let i=0;i<17;i++){
  const a=.42+2.29*i/17,d=.42+2.29*(i+1)/17
  const point=(s:number,r:number,t:number):V=>[s*.096,front+r*sin(t),-axle+r*cos(t)]
  b.quad(point(-1,.36,a),point(-1,.36,d),point(1,.36,d),point(1,.36,a),c,S.paint)
  for(const s of sides)b.quad(point(s,.336,a),point(s,.36,a),point(s,.36,d),point(s,.336,d),black,S.rubber)
 }
 b.box(0,1.056,-.488,.256,.031,.061,mesh,S.paint)
 b.cyl(0,1.082,-.48,.039,.03,titanium,S.chrome,10)
 b.cyl(0,1.104,-.48,.025,.019,ink,S.rubber,10)
}
function nose(b:Batch,c:Ink){
 shell(b,[[-.987,.857,.016,.012],[-.946,.869,.131,.042],[-.794,.926,.242,.114],[-.61,.951,.24,.119],[-.507,.943,.204,.093],[-.338,.91,.036,.035]],c,S.paint,12,false)
 shell(b,[[-.917,.956,.004,.012],[-.82,1.026,.121,.029],[-.689,1.143,.17,.033],[-.624,1.199,.166,.015]],black,S.window,12)
 b.beam([0,1.165,-.721],[0,1.08,-.658],.225,black,S.rubber,.044)
 for(const s of sides){
  const v=(x:number,y:number,z:number):V=>[s*x,y,z]
  b.tri(v(.011,.873,-.981),v(.236,.944,-.824),v(.145,.826,-.887),ink,S.rubber)
  b.beam(v(.033,.872,-.974),v(.211,.949,-.852),.029,0xe1ffff,S.front,.027)
  b.beam(v(.037,.849,-.965),v(.14,.848,-.906),.018,0xb0e4fa,S.front)
  b.beam(v(.14,.848,-.906),v(.184,.889,-.882),.02,0xffffff,S.front)
  b.tri(v(.071,.854,-.973),v(.238,.934,-.855),v(.291,.994,-.733),c,S.paint)
  b.tri(v(.07,.829,-.939),v(.31,.863,-.797),v(.21,.848,-.677),mesh,S.paint)
  b.quad(v(.195,.883,-.778),v(.269,.975,-.636),v(.258,.777,-.392),v(.196,.748,-.676),c,S.paint)
  band(b,v(.181,1.004,-.71),v(.332,1.209,-.635),.016,black,S.paint)
  b.oval(.378*s,1.228,-.628,.119,.053,.042,ink,S.paint,12)
  b.oval(.378*s,1.232,-.611,.108,.044,.033,0x6bcade,S.window,16)
  b.beam(v(.338,1.212,-.672),v(.441,1.233,-.659),.011,0xff9038,S.strip)
 }
}
const hip:V=[-.113,.952,.219]
function thigh(b:Batch,s:number,rest=0,extend=0){
 const u=extend*.896,r=sin(u),c=cos(u)
 const a:V=[s*.113,1.35+c*(hip[1]-1.35)+r*(hip[2]+.094),-.094-r*(hip[1]-1.35)+c*(hip[2]+.094)]
 const f=between([s*(.256+.126*rest),.417-.321*rest,.299-.225*rest],[s*.267,1.603,1.261],extend)
 const k=between(between([s*.266,.69,-.074],[s*.324,.545,.033],rest),[s*.198,1.253,.872],extend)
 b.tube(a,k,.125,black,S.cloth,12,.092)
 b.oval(...k,.096,.111,.091,black,S.cloth,12)
 b.tube(k,f,.091,0x242e46,S.cloth,10,.057)
 b.oval(k[0]+s*.063,k[1]-.007,k[2]-.009,.044,.059,.084,mesh,S.paint,12)
 b.tube(between(k,f,.58),f,.077,ink,S.rubber,10,.065)
 b.tube(between(k,f,.63),between(k,f,.711),.08,0xfd6348,S.cloth,10,.078)
 b.oval(f[0],f[1]-.018,f[2]-.062,.073,.065,.133,black,S.rubber,12)
 b.oval(f[0],f[1]-.052,f[2]-.065,.073,.033,.133,0xadb3ac,S.rubber,12)
 b.beam(add(a,[s*.10,-.016,-.025]),add(k,[s*.067,.042,.014]),.027,0xeb7145,S.cloth)
}
function rider(b:Batch,c:Ink,full=true){
 // Short armoured jacket, hinged neck shell, lumbar pads and reflective shoulder strip.
 const waist:V=[0,.972,.234],neck:V=[0,1.369,-.115]
 b.oval(0,.971,.244,.209,.145,.192,ink,S.cloth,14)
 b.tube(waist,neck,.18,0x1d2a40,S.cloth,16,.218)
 b.tube(waist,between(waist,neck,.197),.189,0x0d1928,S.rubber,16,.195)
 b.tube(between(waist,neck,.763),between(waist,neck,.921),.222,white,S.cloth,16,.222)
 b.tube(between(waist,neck,.59),between(waist,neck,.756),.224,0xfa5b32,S.cloth,16,.222)
 b.tube([0,1.332,-.089],[0,1.523,-.201],.097,black,S.cloth,12)
 b.oval(0,1.382,-.115,.234,.126,.167,black,S.cloth,14)
 for(const s of sides){
  b.beam([s*.121,1.164,.289],[s*.14,1.325,.134],.023,mesh,S.rubber)
  b.beam([s*.081,1.267,.198],[0,1.198,.268],.021,white,S.strip)
  b.tri([s*.011,1.263,.204],[s*.122,1.389,.071],[s*.065,1.246,.221],white,S.paint)
 }
 const y=1.584,z=-.237
 b.oval(0,y,z,.178,.212,.211,0x171d2b,S.paint,full?26:16,full?16:10)
 b.oval(0,y-.073,z-.062,.181,.124,.208,c,S.paint,18,10)
 b.oval(0,y+.005,z-.104,.185,.106,.175,0x4395b8,S.window,20,10)
 b.oval(0,y-.033,z+.106,.17,.138,.114,c,S.paint,20,10)
 b.beam([-.15,y+.059,z+.159],[.15,y+.059,z+.159],.019,ink,S.paint,.034)
 for(const s of sides){
  b.tube([s*.159,y,z-.031],[s*.193,y,z-.031],.044,mesh,S.paint,14)
  b.tube([s*.191,y,z-.031],[s*.198,y,z-.031],.022,titanium,S.chrome,12)
  b.beam([s*.148,y-.023,z+.165],[s*.018,y-.057,z+.227],.013,white,S.strip)
  if(full)for(let i=0;i<13;i++){
   const a=.18+i*.19,d=a+.19
   const p=(t:number):V=>[s*.058,.205*sin(t)+y,.204*cos(t)+z]
   b.beam(p(a),p(d),.018,white,S.paint)
  }
 }
}
function arms(b:Batch){
 for(const s of sides){
  const shoulder:V=[.225*s,1.35,-.094],elbow:V=[.353*s,1.121,-.162]
  b.oval(...shoulder,.106,.107,.117,0xf06738,S.cloth,12)
  b.tube(shoulder,elbow,.101,0x1e3046,S.cloth,12,.071)
  b.tube(between(shoulder,elbow,.158),between(shoulder,elbow,.4),.104,white,S.cloth,10,.097)
  b.oval(...elbow,.079,.077,.078,0x202432,S.rubber)
  const a:V=[.355*s,1.122,-.159],e:V=[.313*s,1.019,-.437]
  b.tube(a,e,.074,0x1d2a40,S.cloth,12,.051)
  b.tube(between(a,e,.48),between(a,e,.82),.066,black,S.rubber,12,.062)
  b.tube(between(a,e,.597),between(a,e,.699),.069,0xff603d,S.cloth,12,.065)
  b.oval(...e,.068,.068,.077,black,S.rubber,12)
  for(let j=0;j<4;j++){
   const x=s*(.265+j*.025)
   band(b,[x,1.071,-.421],[x,1.055,-.494],.014,mesh,S.rubber)
   band(b,[x,1.055,-.494],[x,.995,-.492],.013,black,S.rubber)
   b.oval(x,1.078,-.45,.013,.009,.015,j===0?white:titanium,S.paint,6,4)
  }
 }
}
export function kiteKit(){
 const frame=new Batch(),fork=new Batch(),f=new Batch(),r=new Batch()
 body(frame,pearl);nose(frame,pearl);forks(fork,pearl)
 wheel(f,true);wheel(r,false)
 return {frame,fork,front:f,back:r,stemY,stemZ}
}
export function streetBike(c:Ink,occupied:boolean){
 const b=new Batch()
 body(b,c,false);forks(b,c,false);nose(b,c)
 b.place(0,front,-axle,0,()=>wheel(b,true,false))
 b.place(0,rear,axle,0,()=>wheel(b,false,false))
 if(occupied){rider(b,c,false);arms(b);for(const s of sides)thigh(b,s)}
 else band(b,[-.125,.362,.197],[-.33,.041,.15],.016,titanium,S.chrome)
 return b
}

// Keep the rear axle at tyre radius while lifting the front. Banking rotates around
// the rounded tyre contact patch rather than the centre of the motorcycle.
export function balance(o:T.Object3D,roll:number,pitch:number,lift:number){
 o.rotation.order='YXZ';o.rotation.z=roll;o.rotation.x=pitch+lift
 o.position.y+=rear*(1-cos(lift))+axle*sin(lift)+.09*(1-cos(roll))
}
export class Motorcycle{
 root=new T.Group()
 private steering=new T.Group()
 private front:T.Mesh
 private rear:T.Mesh
 private torso:T.Mesh
 private pants:T.Mesh
 private gloves:T.Mesh
 private steps:T.BufferGeometry[]=[]
 private air:T.BufferGeometry[]=[]
 private frame:T.Mesh
 private canvas=document.createElement('canvas')
 private gauge:T.CanvasTexture
 private next=-1;private shown=-1
 private mirrors=new T.Group()
 constructor(material:T.Material,rearView:T.Texture){
  function make(draw:(b:Batch)=>void){
   const b=new Batch();draw(b);return b.mesh(material)
  }
  this.frame=make(b=>{body(b,pearl);nose(b,pearl)})
  const fork=make(b=>forks(b,pearl))
  this.front=make(b=>wheel(b,true));this.rear=make(b=>wheel(b,false))
  this.steering.position.set(0,stemY,stemZ)
  this.front.position.set(0,front-stemY,-axle-stemZ)
  this.rear.position.set(0,rear,axle)
  fork.position.set(0,-stemY,-stemZ)
  this.gloves=make(arms);this.gloves.position.copy(fork.position)
  this.steering.add(fork,this.front,this.gloves)
  this.torso=make(b=>rider(b,pearl))
  for(let i=0;i<=8;i++){
   const b=new Batch();thigh(b,1);thigh(b,-1,i/8);this.steps.push(b.geometry(true))
  }
  for(let i=0;i<=16;i++){
   const b=new Batch();for(const s of sides)thigh(b,s,0,i/16);this.air.push(b.geometry(true))
  }
  this.pants=new T.Mesh(this.steps[0],material)
  this.canvas.width=512;this.canvas.height=192
  this.gauge=new T.CanvasTexture(this.canvas);this.gauge.generateMipmaps=false;this.gauge.minFilter=T.LinearFilter
  const screen=new T.Mesh(new T.PlaneGeometry(.207,.078),new T.MeshBasicMaterial({map:this.gauge}))
  screen.position.set(0,1.127,-.648);screen.rotation.x=-.624
  for(const s of sides){
   const surface=new T.CircleGeometry(1,28)
   const uv=surface.getAttribute('uv')
   for(let i=0;i<uv.count;i++)uv.setX(i,.5-.205*s+(.5-uv.getX(i))*.543)
   const glass=new T.Mesh(surface,new T.MeshBasicMaterial({map:rearView,color:0xd9eaf3}))
   glass.scale.set(.101,.041,1);glass.rotation.y=-s*.223;glass.rotation.x=-.164
   glass.position.set(.378*s,1.232,-.567);this.mirrors.add(glass)
  }
  this.root.add(this.frame,this.steering,this.rear,this.torso,this.pants,screen,this.mirrors)
  this.root.traverse(o=>{o.layers.set(PLAYER);o.layers.enable(COACH)})
 }
 update(p:Driver,slope:number,time:number,visor:boolean,empty:boolean){
  const root=this.root
  root.visible=p.bike
  if(!root.visible)return
  root.position.set(p.x,p.y,p.z);root.rotation.y=-p.yaw
  balance(root,p.roll,p.air||p.onRamp?p.pitch:slope+p.pitch*.29,p.wheelie)
  this.front.rotation.x=-p.frontWheel;this.rear.rotation.x=-p.wheel
  this.steering.rotation.y=-p.steering*.404/(1+.112*abs(p.speed))
  this.frame.position.y=sin(.32*p.wheel)*.004*clamp(p.kmh/41)
  this.gloves.visible=!empty
  this.mirrors.visible=visor
  this.torso.visible=this.pants.visible=!visor&&!empty
  const u=p.trick*.896
  this.torso.rotation.z=-p.roll*.042;this.torso.rotation.x=-u
  this.torso.position.set(0,1.35*(1-cos(u))+.094*sin(u),1.35*sin(u)-.094*(1-cos(u)))
  this.pants.geometry=p.trick>.015?this.air[Math.round(16*p.trick)]:this.steps[p.air?0:Math.round(8*(1-smooth(.15,3.21,abs(p.speed))))]
  if(time>=this.next||time+1<this.next||!p.kmh&&this.shown>0){
   this.shown=p.kmh
   this.next=time+.053
   const c=this.canvas.getContext('2d')!
   c.fillStyle='#090f1e';c.fillRect(0,0,512,192)
   const trim=p.boosting?'#68b8ff':p.wheelie>.16?'#ff973f':'#8bf7cd'
   for(let i=0;i<28;i++){
    c.fillStyle=i/28>p.rpm?'#2e3b4c':i>22?'#ff4429':trim
    c.fillRect(13+17.5*i,12,14,32)
   }
   c.textAlign='center';c.fillStyle='#efffff';c.font='italic 800 143px "Barlow Condensed",sans-serif';c.fillText(''+p.kmh,212,169)
   c.fillStyle=trim;c.font='bold 120px "Barlow Condensed",sans-serif';c.fillText(p.gear<0?'R':p.kmh<2?'N':''+p.gear,438,156)
   c.font='bold 34px "Barlow Condensed",sans-serif';c.fillText('KM/H',63,105)
   c.fillRect(14,147,74*p.boost/100,11)
   this.gauge.needsUpdate=true
  }
 }
}
