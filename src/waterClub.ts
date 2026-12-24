import * as T from 'three'
import {Batch,S,tone,UV,V} from './geometry'
import {cos,lerp,RNG,sin,TAU} from './math'
import {SMALL,DETAIL,FINE} from './layers'
import type {Scenery} from './roads'
import {board,pennant,umbrella} from './shorefront'
import {racerHull} from './racer'
import {starLand} from './star'
import {dockWidth,headWidth,hutEast,hutWest,landingY,parkedSki,pierLevel,racks,skiPort,slip,terminal,tip} from './jetty'

const navy=0x0b243e,jet=0x030e19,blue=0x045bd4,red=0xf13112,yellow=0xffb922
const sea=0x14ccc4,salt=0xfff4d8,cedar=0x965635,teak=0xc3814d,steel=0x668898,glass=0x67ffee
const X=skiPort.x,pi=Math.PI

export function regattaBoards(shore='S T A R   S A N D'){
 const c=document.createElement('canvas')
 c.width=2048;c.height=1024
 const ctx=c.getContext('2d')!
 const titles=[
  ['WAKELINE','破  浪  俱  乐  部     /     '+shore,'#09214c','#ffecbe'],
  ['JET   HIRE','摩 托 租 赁    /    W E T   G E A R','#cf3819','#fff2d3'],
  ['TIDE  FM','海 峡 之 声    /    1 0 0 . 1','#124a6d','#56ffda'],
  ['07　/　SKI','登 艇 口　→　L A U N C H','#ffd835','#071f49'],
  ['JUICE & ICE','椰 子 水     /    C O C O N U T','#086966','#ffe9b2'],
  ['PADDOCK','赛 前 检 录    /    P I T   L A N E','#174db4','#f6ffff'],
  ['WASH • RINSE','冲 淋    /    S H O W E R S','#062d36','#ffffff'],
  ['SUNSET CUP','日 落 赛   /   F R I　1 7 : 3 0','#ff6d31','#091c42']
 ]
 for(const [i,[en,cn,bg,fg]] of titles.entries()){
  ctx.save();ctx.translate(i%2*1024,Math.floor(i/2)*256)
  ctx.fillStyle=bg;ctx.fillRect(0,0,1024,256)
  const paint=(color:string,x:number,y:number,w:number,h:number)=>{
   ctx.fillStyle=color;ctx.fillRect(x,y,w,h)
  }
  for(let j=0;j<4;j++)for(let k=0;k<2;k++){
   paint((j+k)%2?fg:bg,14+k*30,12+j*57,30,57)
   paint((j+k)%2?fg:bg,950+k*30,12+j*57,30,57)
  }
  ctx.save();ctx.translate(512,98);ctx.transform(1,0,-.166,1,0,0)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='900 167px "Arial Black",Arial,sans-serif'
  ctx.fillStyle=i===0?'#f9541f':'#10192491'
  ctx.fillText(en,4,9,796)
  ctx.fillStyle=fg;ctx.fillText(en,0,0,796);ctx.restore()
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 42px "Microsoft YaHei",Arial,sans-serif'
  ctx.fillText(cn,512,204,787)
  ctx.restore()
 }
 const tex=new T.CanvasTexture(c);tex.anisotropy=8
 return new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})
}
const uv=(i:number):UV=>[(i%2)*.5+.003,.752-Math.floor(i/2)*.25,i%2*.5+.497,.998-Math.floor(i/2)*.25]
function word(b:Batch,id:number,x:number,y:number,z:number,w:number,yaw=0){
 b.panel(x,y,z,w,w*.25,yaw,salt,S.matte,uv(id))
}
function rescueRing(b:Batch,x:number,y:number,z:number){
 const p=(a:number):V=>[x+.337*cos(a),y+.337*sin(a),z]
 for(let i=0;i<24;i++){
  b.tube(p(i*TAU/24),p((i+1)*TAU/24),.083,i%6<2?salt:red,S.enamel,7,.083,false)
  b.tube([x+.444*cos(i*TAU/24),y+.444*sin(i*TAU/24),z],
   [x+.444*cos((i+1)*TAU/24),y+.444*sin((i+1)*TAU/24),z],.013,salt,S.cloth,4,.013,false)
 }
}
function rail(b:Batch,v:Batch,x1:number,z1:number,x2:number,z2:number,units:number){
 const q=(t:number,h:number):V=>[lerp(x1,x2,t),pierLevel(lerp(z1,z2,t))+h,lerp(z1,z2,t)]
 for(let i=0;i<=units;i++){
  const t=i/units,p=q(t,0)
  b.cyl(p[0],p[1]-.439,p[2],.116,3.211,cedar,S.teak,8)
  b.cyl(p[0],p[1]+1.204,p[2],.129,.121,i%2?salt:steel,i%2?S.lamp:S.chrome,8)
  if(i===0)continue
  const a=(i-1)/units
  b.beam(q(a,1.033),q(t,1.033),.118,teak,S.teak)
  for(const h of [.35,.707])for(let k=0;k<3;k++){
   const corner=(u:number)=>q(lerp(a,t,u),h-.081*sin(pi*u))
   v.tube(corner(k/3),corner((k+1)/3),.021,salt,S.cloth,5,.022,false)
  }
 }
}
function gantry(b:Batch,m:Batch,f:Batch,sign:Batch){
 for(const s of [-1,1]){
  const x=X+s*3.71
  b.box(x,1.919,1804.37,.612,6.278,.933,blue,S.paint)
  b.box(x,.248,1804.37,.886,1.416,1.108,navy,S.rubber)
  for(let j=0;j<3;j++){
   b.beam([x-.301*s,1.834+j*.327,1803.87],[x+.301*s,2.133+j*.327,1803.87],.128,j===1?yellow:salt,S.strip)
  }
  b.box(x,4.89,1804.37,.779,.736,1.197,red,S.paint)
  b.beam([x,3.116,1804.37],[x-s*1.617,4.67,1804.37],.261,red,S.paint,.318)
  b.cyl(x,6.598,1804.37,.057,3.109,steel,S.chrome)
  b.oval(x,8.174,1804.37,.113,.164,.113,yellow,S.neon)
  m.place(x,7.614,1804.37,s>0?0:pi,()=>pennant(m,2.51,1.174,yellow,red))
  for(let z=0;z<3;z++)m.box(x,3.064+z*.198,1803.831,.414,.106,.123,z===2?glass:yellow,S.lamp)
  rescueRing(f,x,.718,1803.749)
  m.box(x-s*.269,1.762,1803.833,.041,1.56,.047,glass,S.strip)
 }
 b.box(X,4.753,1804.37,7.738,1.898,1.172,navy,S.paint)
 b.box(X,5.713,1804.37,8.453,.18,1.57,red,S.paint)
 b.box(X,3.811,1804.37,7.642,.121,1.292,yellow,S.strip)
 word(sign,0,X,4.734,1803.767,7.063)
 word(sign,7,X,4.734,1804.974,7.063,pi)
 for(const s of [-1,1]){
  for(let j=0;j<9;j++){
   const x=X+s*(4.076+j*.419)
   b.box(x,4.97-j*.068,1804.37,.391,1.083-.084*j,.248,j%2?salt:blue,S.paint)
   b.box(x,5.296-j*.095,1804.221,.342,.057,.069,glass,S.led)
  }
 }
}
function jetty(b:Batch,m:Batch,f:Batch,sign:Batch){
 const n=79,rng=new RNG(47231),len=terminal-slip
 for(let i=0;i<n;i++){
  const z=slip+len*(i+.5)/n
  b.box(X,pierLevel(z)-.095,z,2*dockWidth,.191,len/n-.012,tone(teak,rng.range(.712,1.17)),S.teak)
  if(i<67)for(const s of [-1,1]){
   f.cyl(X+s*2.334,pierLevel(z)+.006,z,.026,.012,jet,S.chrome,6)
   if(i%5===0)m.box(X+s*1.286,pierLevel(z)+.024,z,.048,.021,.384,salt,S.enamel)
  }
 }
 for(let j=0;j<8;j++){
  const z=slip+3.476+j*4.12
  for(const s of [-1,1])m.beam([X+s*.411,pierLevel(z)+.036,z],[X,pierLevel(z)+.046,z+.419],.108,yellow,S.enamel,.02)
 }
 const dz=tip-terminal
 b.box(X,landingY-.139,(tip+terminal)*.5,headWidth*2,.271,dz,cedar,S.teak)
 for(let i=0;i<60;i++){
  const x=X-headWidth+(i+.5)*headWidth/30
  b.box(x,landingY-.023,(tip+terminal)*.5,headWidth/30-.013,.048,dz,tone(teak,rng.range(.75,1.146)),S.teak)
 }
 for(let j=0;j<5;j++){
  const x=X+(j-2)*5.579
  b.box(x,landingY-.347,(tip+terminal)*.5,.204,.484,dz+.118,navy)
  m.box(x,landingY-.283,tip+.177,.442,.292,.247,yellow,S.enamel)
  m.oval(x,landingY-.562,tip+.202,.479,.754,.234,jet,S.rubber,10,7)
  m.box(x,landingY-.096,tip+.251,.419,.102,.154,salt,S.strip)
 }
 for(const s of [-1,1]){
  const x=X+s*(dockWidth-.069)
  b.box(x,landingY-.34,slip+len*.5,.29,.373,len,cedar,S.teak)
  rail(m,f,x,slip,x,terminal,14)
  rail(m,f,x,terminal+.08,X+s*(headWidth-.087),terminal+.08,5)
  rail(m,f,X+s*(headWidth-.087),terminal+.08,X+s*(headWidth-.087),tip-.147,3)
  for(let i=0;i<5;i++){
   const z=1806.21+i*6.039
   if(i%2===0)f.place(x-.174*s,.341,z,pi*.5,()=>rescueRing(f,0,0,0))
   b.cyl(x+.18*s,1.421,z,.051,5.16,steel,S.chrome,7)
   m.place(x+.18*s,3.563,z,s>0?.14:pi-.14,()=>pennant(m,1.462,.667,i%2?yellow:blue,i%2?red:salt))
  }
  const y=landingY+.05
  const u=X+s*8.774
  b.box(u,y+.363,1840.76,1.767,.11,.629,salt,S.enamel)
  for(const k of [-1,1])b.box(u+k*.677,y+.159,1840.76,.131,.369,.557,blue,S.enamel)
  b.box(u,y+.679,1841.04,1.86,.427,.123,blue,S.enamel)
  b.box(u,y+.88,1841.04,1.88,.068,.134,yellow,S.strip)
  for(const dx of [-.653,.653]){
   const z=1823+rng.range(-.823,.823)
   // The delivery pontoons are tied to the main pier on two lines.
   const px=X+5.245*s
   b.box(px+dx,-1.565,z,.837,.528,5.593,navy,S.rubber)
   m.tube([px+dx,-1.454,z+2.711],[px+dx,-1.546,z+3.288],.397,red,S.enamel,10,.063)
   m.tube([x,.36,z+1.782],[px+dx,-1.221,z+1.482],.027,salt,S.cloth,5)
  }
  b.box(X+5.245*s,-1.231,1823,2.431,.213,4.677,teak,S.teak)
  m.box(X+5.245*s,-.939,1823,1.211,.443,1.182,red,S.enamel)
  m.box(X+5.245*s,-.703,1823,1.238,.113,1.202,salt,S.enamel)
 }
 rail(m,f,X-headWidth,tip-.147,X+headWidth,tip-.147,14)
 for(let j=0;j<4;j++){
  const x=parkedSki[j].x
  m.box(x,1.09,tip-.223,1.794,.473,.145,navy,S.paint)
  word(sign,3,x,1.09,tip-.31,1.761)
  for(const s of [-1,1])m.tube([x+s*.745,.96,tip-.21],[x+s*.742,.167,tip-.21],.025,steel,S.chrome,5)
 }
 for(const s of [-1,1])rescueRing(f,X+s*1.619,.292,tip-.417)
}
function lineOfFlags(b:Batch,a:V,c:V,n:number){
 const point=(i:number):V=>{
  const t=i/n
  return [lerp(a[0],c[0],t),lerp(a[1],c[1],t)-sin(pi*t)*1.034,lerp(a[2],c[2],t)]
 }
 for(let j=0;j<n;j++){
  const p=point(j),q=point(j+1),t=point(j+.5)
  b.beam(p,q,.026,navy)
  b.tri(p,q,[t[0]+.124,t[1]-.426-(j%2)*.125,t[2]+.087],[salt,red,yellow,sea,blue][j%5],S.cloth)
 }
}
function kiosk(b:Batch,m:Batch,f:Batch,s:Batch,west=false,elevation=starLand){
 const h=west?hutWest:hutEast
 const w=h.w*.5,d=h.d*.5,spot=elevation(h.x,h.z)
 const color=west?red:blue,trim=west?blue:red,base=spot+.611
 const yaw=west?pi:0
 const at=(q:Batch,fn:()=>void)=>q.place(h.x,base,h.z,yaw,fn)
 at(b,()=>{
  b.box(0,-.91,0,2*w,1.82,2*d,navy,S.enamel)
  b.box(0,1.431,.631,2*w,2.874,2*d-1.263,color,S.enamel)
  b.box(0,.46,-d+.588,w*2,.947,1.179,trim,S.enamel)
  b.box(0,1.017,-d+.147,w*2+.241,.142,1.067,salt,S.enamel)
  b.box(0,1.937,-d+1.245,2*w,.188,.237,navy)
  b.box(0,1.914,-d+1.21,2*w-.047,1.747,.161,navy,S.window)
  for(let j=0;j<=6;j++){
   b.box(w*(j/3-1),1.84,-d+.258,.108,1.721,.148,yellow,S.enamel)
   b.box(w*(j/3-1),2.374,-d+.019,.06,.062,1.756,steel,S.chrome)
  }
  b.box(0,2.77,0,2*w+.84,.28,2*d+.43,navy,S.enamel)
  b.box(0,3.338,-d+.161,2*w+.467,1.175,.342,trim,S.enamel)
  b.box(0,3.861,-d+.161,2*w+.653,.11,.486,yellow,S.strip)
  for(const side of [-1,1]){
   b.box(w*side,1.425,.022,.241,2.903,h.d+.071,color,S.enamel)
   b.box(w*side,3.245,0,.251,.998,h.d+.337,salt,S.paint)
   b.box(w*side,3.808,0,.293,.131,h.d+.32,color,S.strip)
   b.box((w+.13)*side,2.055,.255,.257,1.711,6.399,navy)
   b.box(w*side,2.571,-d,.191,1.836,.293,salt,S.enamel)
  }
 })
 at(m,()=>{
  const span=2*w+.818
  for(let j=0;j<18;j++){
   const x=-span*.5+j*span/18
   const x1=x+span/18,c=j%2?salt:color
   m.quad([x,2.934,-d],[x1,2.934,-d],[x1,2.518,-d-1.626],[x,2.518,-d-1.626],c,S.cloth)
   m.box((x+x1)*.5,2.443,-d-1.626,span/18,.15,.059,c,S.cloth)
   m.tri([x,2.373,-d-1.637],[x1,2.373,-d-1.637],[(x+x1)*.5,2.245,-d-1.637],c,S.cloth)
  }
  for(const i of [-1,1]){
   m.box(w*.548*i,3.349,-d-.087,4.064,.942,.213,navy)
   m.box(w*.361*i,2.44,-d+.841,2.7,.033,.078,salt,S.lamp)
   for(let j=0;j<4;j++){
    const x=(w-.349)*i
    m.box(x,.16+j*.732,d-.173,.223,.056,.47,navy)
    m.box(x,.42+j*.732,d-.166,.219,.481,.251,salt)
   }
   for(const z of [-d+.6,d-.7]){
    m.cyl(w*i,.7,z,.118,5.963,cedar,S.teak,8)
   }
  }
  m.box(0,1.129,-d+.082,.726,.094,.616,navy)
  m.box(0,1.337,-d+.117,.598,.372,.085,steel,S.chrome)
  m.box(0,1.364,-d+.057,.538,.266,.036,0x085077,S.led)
  for(const side of [-1,1])for(let j=0;j<5;j++){
   const x=side*(2.113+.276*j)
   m.cyl(x,1.278,-d+.246,.093,.365,[sea,red,yellow,salt,blue][j],S.paint,8,.076)
   m.cyl(x,1.499,-d+.246,.054,.096,salt,S.enamel,7)
  }
  if(west){
   m.box(0,3.314,d*.77,6.87,1.33,1.1,navy,S.enamel)
   for(const x of [-3.09,2.78]){
    m.cyl(x,5.33,d*.763,.071,4.827,salt,S.chrome)
    m.tube([x-.861,7.382,d*.763],[x+.861,7.382,d*.763],.031,steel,S.chrome)
    m.cyl(x,7.84,d*.763,.083,.192,red,S.rear)
    for(let j=0;j<5;j++)m.tube([x,6.119+j*.257,d*.763],[x+.487,6.287+j*.257,d*.763],.025,steel,S.chrome)
   }
  }
 })
 at(f,()=>{
  for(let j=0;j<4;j++){
   for(let k=0;k<8;k++)f.box(-.211+.061*k,1.282+j*.05,-d+.035,.044,.019,.021,k<2?glass:yellow,S.strip)
  }
  for(const x of [-w+.517,w-.559])rescueRing(f,x,.536,-d-.061)
  for(let j=-3;j<=3;j++){
   const x=(j+.0)*.434
   f.oval(x,1.199,-d+.231,.178,.079,.138,j<0?red:blue,S.cloth,8,4)
   f.box(x,1.144,-d+.052,.193,.027,.126,j<0?salt:yellow)
  }
 })
 at(s,()=>{
  for(const i of [-1,1]){
   word(s,i===1?west?2:5:west?4:1,w*.548*i,3.349,-d-.205,3.546)
   word(s,west?2:0,(w+.277)*i,2.055,.255,6.263,i*pi/2)
  }
  if(west)word(s,2,0,3.314,d*.77+.573,5.144,pi)
 })
}
function pitLane(b:Batch,m:Batch,f:Batch,sign:Batch,elevation=starLand){
 for(const [i,[x,z]] of racks.entries()){
  const y=elevation(x,z),yaw=i?pi:0
  for(const s of [-1,1]){
   b.cyl(x+s*1.123,y+.472,z,.073,1.647,cedar,S.teak)
   b.box(x,y+.717,z+.142*s,2.49,.137,.107,salt,S.enamel)
  }
  for(let k=0;k<3;k++){
   const shade=[red,sea,yellow,blue][(k+i)%4]
   const p=x+(k-1)*.717
   m.place(p,y+.11,z,yaw,()=>f.place(p,y+.11,z,yaw,()=>board(m,f,shade)))
  }
 }
 lineOfFlags(m,[-533.82,4.572,1792.333],[-523.13,5.128,1804.321],19)
 lineOfFlags(m,[-515.092,5.241,1804.443],[-503.34,4.228,1795.688],21)
 lineOfFlags(m,[-526.373,4.33,1785.77],[-511.628,4.516,1796.192],25)
 // Shower screens and valves, colour coded to the race livery.
 const x=-538.51,z=1785.24,y=elevation(x,z)
 b.box(x,y+.179,z,3.446,.428,4.812,navy)
 b.box(x,y+.413,z,3.57,.131,4.82,salt)
 b.box(x-1.667,y+1.85,z,.194,3,4.82,sea,S.enamel)
 for(let j=0;j<3;j++){
  const a=z+(j-1)*1.47
  m.tube([x-1.54,y+.67,a],[x-1.54,y+2.912,a],.041,steel,S.chrome)
  m.tube([x-1.54,y+2.912,a],[x-.684,y+2.912,a],.041,steel,S.chrome)
  m.cyl(x-.684,y+2.866,a,.159,.079,salt,S.chrome,12,.086)
  for(const s of [-1,1])m.tube([x-1.561,y+1.467,a+s*.141],[x-1.464,y+1.467,a+s*.141],.084,s>0?red:blue,S.paint)
 }
 b.box(x-1.561,y+3.688,z,.318,.984,4.27,navy)
 word(sign,6,x-1.391,y+3.688,z,3.874,pi/2)
 for(let j=0;j<2;j++){
  const x=-500.711+(j*2-1)*2.735,z=1784.76,y=elevation(x,z)
  b.place(x,y,z,0,()=>m.place(x,y,z,0,()=>f.place(x,y,z,0,()=>umbrella(b,m,f,j?blue:red,1))))
  m.cyl(x,y+.74,z,.671,.11,teak,S.teak,12)
  for(const s of [-1,1]){
   b.box(x+s*1.071,y+.438,z,.576,.113,1.679,navy,S.enamel)
   for(const q of [-1,1])b.cyl(x+s*1.071,y+.106,z+.58*q,.041,.588,steel,S.chrome,6)
   f.cyl(x+s*.441,y+.916,z,.089,.248,red,S.enamel,12,.118)
   f.cyl(x+s*.441,y+1.043,z,.122,.019,salt,S.enamel,12)
   f.cyl(x+s*.441,y+1.132,z,.012,.164,sea,S.enamel,6)
  }
 }
}
export function dockyard(b:Batch,m:Batch,f:Batch,sign:Batch,elevation=starLand){
 jetty(b,m,f,sign);gantry(b,m,f,sign)
 for(const side of [true,false])kiosk(b,m,f,sign,side,elevation)
 pitLane(b,m,f,sign,elevation)
}
export function waterClub(sc:Scenery){
 const b=new Batch(),m=new Batch(),f=new Batch(),sign=new Batch()
 dockyard(b,m,f,sign)
 for(const q of [hutEast,hutWest]){
  sc.shade(q,q.w+3,q.d+2,.781)
  sc.glow({x:q.x,z:q.z+(q===hutEast?-3.7:3.4)},15,0xff993d,.911)
 }
 for(const z of [1804,1813,1822,1831,1840]){
  sc.shade({x:X,z},6.44,9.16,.717)
  sc.glow({x:X,z},10.446,z===1804?yellow:0xa2f4ff,.823)
 }
 sc.attach(b,SMALL,978,X,1811)
 sc.attach(m,DETAIL,415,X,1811)
 sc.attach(f,FINE,128,X,1811)
 const signs=sc.attach(sign,DETAIL,312,X,1812)
 if(signs)signs.material=regattaBoards()
 for(let i=0;i<parkedSki.length;i++){
  const p=parkedSki[i]
  const ski=sc.attach(racerHull(i),DETAIL,246,p.x,p.z)
  if(!ski)continue
  ski.position.set(p.x,p.y,p.z);ski.rotation.set(.073,-p.yaw,.037*sin(i),'YXZ');ski.updateMatrix()
  const s=sc.sectors[sc.sectors.length-1]
  s.box.applyMatrix4(ski.matrix)
 }
}
