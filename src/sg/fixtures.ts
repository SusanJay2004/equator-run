import * as T from 'three'
import {V,Batch,tone} from '../geometry'
import {P,cos,sin,RNG,TAU,hypot,clamp,offset} from '../math'
import {Atlas,Street,cellSide,unitHash,entropy} from './atlas'
import {L} from './optics'
import {F,Fabric} from './fabric'
import {Roadbed,avenue,arterial,motorway} from './roadbed'
import {onLane,postStreet,axisSignal} from './avenues'
import {garden,streetPosts} from './trees'
import {Lettering} from './wordmarks'
import {Streams,Sector,Chunk} from './stream'
import {StreetLights} from './lights'
const iron=0x303438,alloy=0xbfc8c6,gun=0x414847,black=0x14181b,cream=0xffe4aa,aqua=0x64efff
const PI=Math.PI
const around=(x:number,y:number,z:number,r:number):V=>[x,y,z]
export function bollard(b:Batch,x:number,y:number,z:number,lit=true){
 b.cyl(x,y+.437,z,.091,.874,iron,F.silver,7,.076)
 b.cyl(x,y+.082,z,.123,.153,black,F.dark,8)
 b.cyl(x,y+.877,z,.087,.082,0x77848b,F.steel,8)
 b.cyl(x,y+.765,z,.082,.078,lit?0xc3eeff:cream,lit?F.led:F.paint,8)
}
export function bench(b:Batch,x:number,y:number,z:number,width:number,yaw:number){
 b.place(x,y,z,yaw,()=>{
  for(const side of [-1,1]){
   b.box(side*width*.393,.249,0,.16,.439,.48,iron,F.silver)
   b.box(side*width*.393,.082,0,.233,.069,.68,0x545755,F.steel)
   b.panel(side*width*.393,.329,-.244,.082,.057,0,cream,F.led)
  }
  for(let j=0;j<6;j++)b.box(0,.465,(j-2.5)*.094,width,.081,.087,0xba845d,F.wood)
  b.box(0,.729,.266,width,.371,.095,0x555753,F.silver)
  b.box(0,.942,.266,width+.05,.074,.126,0xaeb6ae,F.steel)
 })
}
export function planter(b:Batch,leaves:Batch,x:number,y:number,z:number,yaw:number,length:number,rng:RNG,low=false){
 const stone=rng.pick([0x66685d,0x3a3a39,0xa29d95,0x62695e]),h=low?.313:.593
 b.place(x,y,z,yaw,()=>{
  b.box(0,h*.49,0,length,h,.93,stone,F.stone,0,false)
  b.box(0,h+.014,0,length-.183,.064,.747,0x32312b,F.dark)
  b.box(0,h-.092,0,length+.028,.058,.985,0x8a8f88,F.silver)
  if(!low)b.panel(0,h*.33,-.476,length*.98,.021,0,rng.pick([cream,aqua]),F.led)
 })
 for(let i=-length*.425;i<length*.44;i+=rng.range(.385,.76)){
  const u=x+cos(yaw)*i,v=z+sin(yaw)*i
  garden(leaves,u,y+h-.021,v,rng.range(.428,.937),rng,rng.pick([4,11,11,12,13]))
 }
}
function post(b:Batch,height:number){
 b.cyl(0,.094,0,.245,.177,0x585f60,F.silver,8,.213)
 b.cyl(0,.354,0,.177,.41,0x272b2b,F.steel,8,.146)
 b.cyl(0,(height+.41)*.5,0,.111,height-.41,gun,F.silver,9,.065)
 b.cyl(0,.568,0,.126,.085,0x9ba4a5,F.steel,8)
 b.cyl(0,.71,0,.112,.042,cream,F.whitebar,8)
}
function lamp(b:Batch,dir:number,side:number,artery:boolean,accent:number){
 const h=artery?9.45:6.4,v=side
 b.cyl(0,h*.488,0,.118,h,iron,F.silver,6,.06)
 b.cyl(0,.251,0,.189,.502,gun,F.steel,6,.143)
 b.cyl(0,.472,0,.147,.074,aqua,F.led,6)
 b.cyl(0,h-.621,0,.087,1.132,0x626664,F.silver,6)
 b.beam([0,h-1.232,0],[-v*1.16,h-.143,0],.124,gun,F.steel)
 b.beam([0,h-.026,0],[-v*2.841,h-.148,0],.118,iron,F.silver,.147)
 b.box(-2.576*v,h-.126,0,1.974,.156,.443,0x49504d,F.steel)
 b.tile(-2.59*v,h-.211,0,1.864,.368,accent,F.bulb)
 b.beam([v*.063,h-.62,0],[v*.074,h+1.096,0],.043,aqua,F.led,.074)
 if(artery){
  b.box(0,h+.266,0,.188,.711,.194,0x242d31,F.silver)
  b.box(-2.45*v,h+.007,0,1.973,.058,.557,0x112b38,F.darkGlass)
  b.cyl(0,2.853,0,.12,.33,0x161f29,F.steel,7)
  b.box(-.191*v,2.937,0,.223,.172,.255,0x3b4446,F.silver)
 }
}
function signalHead(b:Batch,x:number,y:number,z:number,ns:boolean,scale=1){
 b.place(x,y,z,0,()=>{
  const r=scale
  b.box(0,0,0,.561*r,1.415*r,.257*r,0x666c66,F.steel)
  b.box(0,0,-.032*r,.512*r,1.363*r,.32*r,0x101419,F.dark)
  b.box(.282*r,0,0,.036*r,1.11*r,.098*r,0xffffff,ns?F.ringA:F.ringB)
  b.box(-.282*r,0,0,.036*r,1.11*r,.098*r,0xffffff,ns?F.ringA:F.ringB)
  for(const k of [-1,0,1]){
   const p=k*.431*r
   b.tube([0,p,-.178*r],[0,p,-.217*r],.197*r,0x343535,F.silver,12)
   b.tube([0,p,-.222*r],[0,p,-.238*r],.157*r,k===1?0xff0000:k?0x000000:0x800000,ns?F.signalA:F.signalB,16)
   b.box(0,p+.192*r,-.275*r,.378*r,.027*r,.201*r,black,F.silver)
  }
 })
}
function signal(b:Batch,t:Batch,word:Lettering,x:number,y:number,z:number,yaw:number,side:number,main:boolean,walk:boolean,key:string){
 const ns=axisSignal(yaw),v=side
 // Local -Z faces traffic approaching the pole. Local X points left
 // across the road from that traffic's perspective.
 const draw=()=>{
  post(b,main?6.47:4.11)
  signalHead(b,0,3.516,-.135,ns)
  b.box(0,1.469,-.121,.244,.626,.163,iron,F.silver)
  b.box(0,1.497,-.213,.181,.478,.024,black,F.darkGlass)
  b.oval(0,1.343,-.244,.052,.052,.026,0xffcc5c,F.led,8,3)
  b.box(0,1.565,-.232,.122,.044,.031,aqua,F.whitebar)
  if(walk){
   const dir=v*PI*.5
   b.place(.188*v,2.318,0,dir,()=>{
    b.box(0,0,0,.468,.674,.225,0x11181b,F.dark)
    b.box(0,.29,-.186,.494,.038,.195,gun,F.silver)
    const code=ns?F.walkA:F.walkB
    b.oval(0,.163,-.127,.052,.052,.014,0xffffff,code,7,4)
    b.box(0,.014,-.136,.067,.168,.022,0xffffff,code)
    for(const s of [-1,1]){
     b.beam([0,-.046,-.138],[s*.074,-.221,-.138],.046,0xffffff,code)
     b.beam([s*.021,.077,-.14],[s*.111,-.01,-.14],.039,0xffffff,code)
    }
   })
  }
  if(main){
   b.beam([0,5.343,0],[1.025*v,6.236,0],.118,gun,F.silver)
   b.beam([0,6.245,0],[4.651*v,6.245,0],.155,gun,F.silver,.192)
   b.box(v*2.19,6.265,-.088,4.245,.031,.032,0xffe5ab,F.whitebar)
   b.box(v*4.568,6.123,0,.236,.459,.24,iron,F.silver)
   signalHead(b,4.58*v,5.648,-.12,ns,1.07)
   b.cyl(0,6.621,0,.089,.383,0xb5b8b0,F.silver,7)
   if(key){
    b.box(2.111*v,5.774,-.043,3.248,.579,.114,0xe0e5db,F.paint)
    word.road(t,key,2.111*v,5.774,-.106,3.18,.523)
   }
  }else if(key&&side<0){
   b.box(1.16*v,4.442,0,2.54,.421,.089,0xc7d4cf,F.silver)
   word.road(t,key,1.16*v,4.442,-.049,2.5,.388)
  }
 }
 b.place(x,y,z,yaw+PI,()=>t.place(x,y,z,yaw+PI,draw))
}
function shelter(b:Batch,txt:Batch,word:Lettering,x:number,y:number,z:number,yaw:number,name:string,v:number){
 b.place(x,y,z,yaw,()=>txt.place(x,y,z,yaw,()=>{
  b.box(0,.09,0,8.459,.181,2.18,0x9d9992,F.stone)
  b.box(0,3.23,0,8.77,.19,2.939,0x313938,F.silver)
  b.box(0,3.039,-1.398,8.732,.293,.111,0x242629,F.dark)
  b.box(0,3.216,-1.488,8.726,.064,.057,0x72ddc4,F.led)
  b.box(.71,3.111,-.43,6.58,.074,.148,0xd9f7f5,F.bulb)
  b.box(0,3.352,-.13,8.495,.073,1.985,0x193044,F.darkGlass)
  for(const i of [-1,0,1]){
   b.box(i*3.952,1.66,.826,.148,3.07,.192,iron,F.silver)
   b.box(i*3.952,2.842,.686,.24,.52,.371,alloy,F.steel)
  }
  for(const i of [-1,1]){
   b.box(i*2.014,1.6,.847,3.84,2.12,.046,0x243d40,F.darkGlass)
   bench(b,i*1.919,.181,.167,2.823,0)
  }
  b.box(-3.947,1.58,-.114,.16,2.36,1.737,0x111818,F.silver)
  word.billboard(txt,v,-4.036,1.58,-.114,1.679,2.18,-PI*.5,false)
  word.billboard(txt,(v+2)%8,-3.859,1.58,-.114,1.679,2.18,PI*.5,false)
  b.box(3.936,1.06,-.248,.287,2.11,.333,0x222a2f,F.silver)
  b.box(3.934,2.445,-.244,.672,.787,.186,0x26775c,F.paint)
  word.name(txt,'BUS',3.933,2.496,-.342,.502,.25)
  word.name(txt,'BUS  STOP',-3.114,3.036,-1.457,1.87,.228)
  word.road(txt,name,1.015,3.038,-1.46,3.816,.237)
 }))
}
function streetFittings(s:Sector,r:Roadbed,chunk:Chunk,m:Fabric,w:Lettering,l:StreetLights,greens:T.ShaderMaterial){
 const b=new Batch(),t=new Batch(),plants=new Batch(),used:P[]=[],placed:P[]=[]
 const a=r.a
 const features=[...a.cell(s.x,s.z).furniture].sort((a,b)=>b.kind-a.kind)
 for(const f of features){
  if(f.kind>2&&f.kind!==5)continue
  const j=postStreet(r,f.x,f.z,f.kind)
  if(!j||motorway(j.road)||f.kind===1&&j.road.kind>2)continue
  const {x,y,z,road,yaw:q}=j
  const w2=road.width*.5
  const axis=axisSignal(q)
  if(f.kind===2){
   const side=cos(q)*(f.x-x)+sin(q)*(f.z-z)<0?-1:1
   const k=side*(w2+2.243),u=x+cos(q)*k,v=z+sin(q)*k
   if(onLane(r,u,v,1.26,road))continue
   const ground=a.height.y(u,v)+r.level(road)+.065
   shelter(b,t,w,u,ground,v,q-side*PI*.5,road.name,road.index%8)
   l.put(chunk,u,ground+2.9,v,9,0xa7f4ff,.77)
   continue
  }
  if(used.some(pt=>(x-pt.x)**2+(z-pt.z)**2<14.6**2))continue
  const offset=(sign:number,delta:number,side:number)=>{
   const e=q+sign*PI,c=cos(e),u=sin(e),k=side*(w2+.629)
   return {x:x+c*k+u*delta,z:z+u*k-c*delta,e}
  }
  const one=!!(road.flags&8)
  const signalized=f.kind===0||f.kind===5||road.width>10.16
  const key=a.distanceToStreet(x,z,23,h=>avenue(h)&&h.name!==road.name&&!!h.name&&!(h.flags&64)).road?.name||road.name
  let made=false
  for(const sx of [-1,1]){
   const flip=!one&&sx===1?1:0,side=flip?-1:sx
   const long=sx===-1&&road.kind<4&&signalized
   const across=f.kind===0
   for(const step of (across?[-9.67,-13.77,-5.17,-1.22,5.93]:[-2.14,-3.13,2.37,-6.42])){
    const a=offset(flip,step,side)
    if(onLane(r,a.x,a.z,.312,road))continue
    if(placed.some(p=>hypot(p.x-a.x,p.z-a.z)<5.26))break
    placed.push(a)
    const floor=r.a.height.y(a.x,a.z)+r.level(road)+.108
    if(signalized){
     signal(b,t,w,a.x,floor,a.z,a.e,side,long,true,w.streets.has(key)?key:'')
     l.put(chunk,a.x,floor+3.5,a.z,4,0xffc57d,.223)
    }else{
     b.cyl(a.x,floor+1.214,a.z,.059,2.44,iron,F.steel,7)
     b.oval(a.x,floor+2.544,a.z,.155,.159,.155,0xffbe31,F.bulb,9,5)
    }
    made=true
    break
   }
  }
  if(made)used.push(j)
 }
 streetPosts(r,s,(way,x,y,z,dir,side,seed)=>{
  const colour=seed%3===1?0xffcd8e:0xfff5dd,height=y+r.level(way)+.109
  const tall=way.kind<=2
  const tx=x-2.43*side*cos(dir),tz=z-2.43*side*sin(dir)
  if(used.some(p=>hypot(x-p.x,z-p.z)<3.87))return
  b.place(x,height,z,dir,()=>lamp(b,dir,side,tall,colour))
  l.put(chunk,tx,height+(tall?9:6),tz,tall?21:15,colour,tall?1.532:.964)
 },'lamp')
 streetPosts(r,s,(way,x,y,z,dir,side,seed)=>{
  if(way.kind<1||way.kind>4||seed%6===4)return
  const k=dir-side*PI*.5,v=y+r.level(way)+.07
  const rng=new RNG(seed)
  if(seed%7===0)bench(b,x,v,z,2.642,k)
  else if(seed%7===5){
   b.cyl(x,v+.51,z,.291,1.057,iron,F.silver,9,.36)
   b.cyl(x,v+1.01,z,.346,.133,0x202329,F.grate,9)
   b.cyl(x,v+.82,z,.368,.044,0x02cfab,F.led,9)
  }else{
   const length=rng.range(1.55,4.77)
   planter(b,plants,x,v,z,k,length,rng,seed%2===1)
  }
  if(seed%3===0){
   for(let d=-3;d<=3;d+=1.53){
    const q=x+d*sin(dir)-side*1.414*cos(dir),u=z-d*cos(dir)-side*1.414*sin(dir)
    if(!onLane(r,q,u,.212))bollard(b,q,v,u,seed%2===1)
   }
  }
 },'bench')
 chunk.static(b,m.standard,L.small)
 chunk.static(t,m.standard,L.glass)
 chunk.static(plants,greens,L.garden,3)
}
export function fixtures(stream:Streams,r:Roadbed,f:Fabric,words:Lettering,lights:StreetLights,greens:T.ShaderMaterial){
 stream.layer(cellSide,[99,149,205,282],(chunk,s)=>streetFittings(s,r,chunk,f,words,lights,greens),1.09)
}
