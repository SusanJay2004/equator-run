import * as T from 'three'
import {V,Batch,tone} from '../geometry'
import {P,cos,sin,RNG,TAU,hypot,clamp,offset} from '../math'
import {underRoof} from './servicePads'
import {atPlatform,platforms} from './busLine'
import {Atlas,Street,cellId,cellSide,unitHash,entropy} from './atlas'
import {L} from './optics'
import {F,Fabric} from './fabric'
import {Roadbed,motorway} from './roadbed'
import {onLane,postStreet,stopPlan,axisSignal,signalized} from './avenues'
import {approaches,plateAt} from './junctions'
import {signalHead,pedestrianConsole,curbStrip,plateFrame,mastSensor} from './beacons'
import {underBlade,agency,gallery} from './robinsonPlan'
import {garden,streetPosts} from './trees'
import {Lettering} from './wordmarks'
import {Streams,Sector,Chunk} from './stream'
import {StreetLights} from './lights'
import type {VergeAnchor} from './tilePackets'

export const Trim={Bench:0,Bin:1,High:2,Low:3,Reed:4,Canna:5,ShortLamp:6,TallLamp:7,Post:8,Crossing:9,Stop:10,Shelter:11} as const
type Detailer=(chunk:Chunk,anchor:VergeAnchor)=>void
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
  b.box(0,h+.014,0,length-.183,.064,.747,0x503e2b,F.mulch)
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
function signal(b:Batch,t:Batch,word:Lettering,x:number,y:number,z:number,yaw:number,side:number,main:boolean,walk:boolean,key:string){
 const ns=axisSignal(yaw),v=side
 // Local -Z faces traffic approaching the pole. Local X points left
 // across the road from that traffic's perspective.
 const draw=()=>{
  post(b,main?6.47:4.11)
  signalHead(b,0,3.516,-.135,ns)
  if(walk)pedestrianConsole(b,ns,v)
  if(main){
   b.beam([0,5.343,0],[1.025*v,6.236,0],.118,gun,F.silver)
   b.beam([0,6.245,0],[4.651*v,6.245,0],.155,gun,F.silver,.192)
   b.box(v*2.19,6.265,-.088,4.245,.031,.032,0xffe5ab,F.whitebar)
   b.box(v*4.568,6.123,0,.236,.459,.24,iron,F.silver)
   signalHead(b,4.58*v,5.648,-.12,ns,1.07)
   mastSensor(b,v)
   if(key){
    plateFrame(b,2.111*v,5.774,-.043,3.248,.579,.231)
    word.road(t,key,2.111*v,5.774,-.106,3.18,.523)
   }
  }else if(key&&side<0){
   b.cyl(0,4.491,0,.102,1.016,gun,F.silver,8,.088)
   b.box(1.16*v,4.965,0,2.534,.096,.093,gun,F.silver)
   plateFrame(b,1.16*v,4.588,0,2.54,.421,.228)
   word.road(t,key,1.16*v,4.588,-.062,2.488,.377)
  }
 }
 b.place(x,y,z,yaw+PI,()=>t.place(x,y,z,yaw+PI,draw))
}
function boardingPole(b:Batch,t:Batch,w:Lettering,x:number,y:number,z:number,yaw:number,name:string){
 b.place(x,y,z,yaw,()=>t.place(x,y,z,yaw,()=>{
  b.cyl(0,.1,0,.194,.24,iron,F.steel,10)
  b.cyl(0,1.536,0,.069,3.07,alloy,F.silver,9)
  b.box(0,2.532,0,.79,.956,.148,0x185a43,F.paint)
  b.box(0,2.335,0,.73,.465,.173,0x0a181b,F.darkGlass)
  b.box(0,2.983,0,.811,.048,.165,0x70ff95,F.led)
  for(const side of [-1,1]){
   const q=side<0?0:PI
   w.name(t,'BUS',0,2.768,side*.083,.622,.229,q)
   w.road(t,name,0,2.357,side*.094,.659,.167,q)
  }
  b.box(0,1.363,0,.394,.623,.175,iron,F.silver)
  for(let j=0;j<9;j++)b.box(0,1.542-j*.051,-.092,j===0?.284:.217,j? .008:.034,.011,j?cream:aqua,j?F.paint:F.led)
 }))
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
// Cantilever, rain screen, priority seats and green roof follow LTA's
// upgraded shelter concept. The light rails and stop pylons are our 2070 layer.
function canopy(b:Batch,text:Batch,plants:Batch,w:Lettering,s:typeof platforms[number]){
 const {centre:p,yaw:y,code,number:n}=s
 const label=['Orchard Stn','Bef Cairnhill Rd','Concorde Hotel','Dhoby Ghaut Stn','Bencoolen Stn','Aft Bras Basah Stn','Raffles Hotel','Suntec Convention'][n]
 const rng=new RNG(3772+n)
 const station=()=>{
  b.box(0,-.042,.216,14.83,.386,3.588,0xa3a59b,F.tiles)
  b.box(0,.125,-1.57,14.84,.095,.083,0xe0e0c6,F.stone)
  if(s.setback){
   b.box(0,-.021,-5.573,14.83,.307,3.173,0xa3a59b,F.tiles)
   for(let j=-6;j<=6;j++)b.box(j,.139,-2.896,.58,.008,3.016,0xb4bcc0,F.paint)
   b.cyl(-6.37,1.438,-5.278,.061,2.847,gun,F.steel,9)
   b.box(-6.37,2.507,-5.278,.103,1.157,.875,0x182528,F.silver)
   b.box(-6.37,3.108,-5.278,.111,.053,.855,0xabfd51,F.led)
   w.name(text,'BUS',-6.309,2.786,-5.278,.65,.235,PI*.5,0x99ed5b)
   w.name(text,code,-6.309,2.401,-5.278,.736,.272,PI*.5)
  }
  // Tactile yellow tiles return to the boarding point and run along the kerb.
  b.box(0,.158,-1.174-s.setback+.136,14.52,.018,.365,0xe69a16,F.paint)
  for(const i of [0,1,2])b.box(0,.169,-1.194-s.setback+i*.141,14.52,.017,.038,0xffc542,F.grate)
  for(const x of [-4.89,-.94,4.81]){
   b.box(x,.156,-.546-s.setback,.631,.021,.69,0xf6a417,F.grate)
   for(const u of [-1,1])b.box(x+u*.435,.164,-.547-s.setback,.042,.022,.997,0xe4dfb9,F.paint)
  }
  // Tapered offset ribs give the front edge of the roof a clear sight line.
  for(const i of [-5.55,-2.899,0,2.899,5.55]){
   b.box(i,1.53,.886,.132,3.12,.226,0x76888a,F.silver)
   b.beam([i,.25,1.012],[i,2.796,1.43],.106,alloy,F.steel)
   b.beam([i,2.538,.89],[i,3.166,-1.379],.127,alloy,F.silver)
   b.box(i,1.394,.739,.061,1.849,.041,0x95fff8,F.led)
   b.box(i,.26,.894,.227,.182,.36,gun,F.silver)
  }
  for(const i of [-1,1]){
   b.box(i*2.751,1.62,1.043,5.43,2.244,.08,0x244047,F.darkGlass)
   b.box(i*2.751,1.414,.999,5.432,.181,.032,0x79d651,F.paint)
   b.box(i*2.751,.625,.994,5.424,.045,.029,alloy,F.steel)
   bench(b,i*2.82,.165,.388,3.564,0)
   for(let j=-2;j<=2;j++)b.box(i*2.82+j*.711,.788,.406,.06,.071,.51,alloy,F.silver)
   b.box(i*2.82,.66,.093,3.52,.045,.056,i===1?0xe57a20:0x94d930,F.paint)
   b.box(i*5.63,1.614,.341,.096,2.71,1.314,0x18212e,F.darkGlass)
   w.billboard(text,(n+(i>0?0:3))%8,i*5.7,1.645,.342,1.244,2.325,i*PI*.5,false)
   w.billboard(text,(n+(i>0?1:2))%8,i*5.566,1.645,.342,1.23,2.3,-i*PI*.5,false)
   b.box(i*5.632,1.646,-.352,.121,2.78,.087,0x657278,F.silver)
  }
  b.box(0,3.245,-.008,12.452,.183,3.481,0x343d47,F.silver)
  b.box(0,3.363,.009,12.221,.074,3.324,0x627459,F.lawn)
  b.box(0,3.161,-1.729,12.52,.397,.127,0x112126,F.dark)
  b.box(0,3.381,-1.768,12.52,.085,.082,0xb5fd51,F.led)
  b.box(0,3.174,1.711,12.52,.245,.087,0x17212c,F.silver)
  b.box(0,3.078,-.758,10.311,.034,.127,0xfdfbeb,F.bulb)
  for(const i of [-1,1]){
   b.box(i*6.23,3.246,0,.144,.234,3.533,0x202a31,F.silver)
   b.box(i*6.25,3.38,0,.103,.061,3.526,0xaafa41,F.led)
  }
  w.name(text,label,-.47,3.162,-1.797,4.863,.323)
  w.name(text,'36   •   SUNTEC CITY',4.216,3.162,-1.797,3.337,.235,0,0xffc443)
  w.name(text,code,-4.596,3.162,-1.797,1.217,.301,0,0xbafa50)
  // Readable from the driver's side as well as the footway.
  const x=-6.37
  b.cyl(x,1.759,-.549,.073,3.371,0x34434d,F.steel,9)
  b.box(x,2.556,-.549,.143,1.697,.911,0x12202f,F.silver)
  for(const u of [-1,1]){
   const face=PI*.5*u
   b.panel(x+.079*u,2.958,-.55,.804,.429,face,0xa9df4f,F.paint)
   w.name(text,'BUS',x+.084*u,2.953,-.55,.624,.315,face,0x122127)
   w.name(text,code,x+.081*u,2.509,-.55,.732,.266,face)
   w.name(text,'36',x+.081*u,2.063,-.55,.435,.328,face,0xbee363)
  }
  b.box(x,2.987,-1.013,.155,.944,.049,0xa9e44b,F.led)
  b.box(x,1.447,-.551,.119,.581,.817,0x516168,F.grate)
  b.box(1.164,2.616,.273,2.315,.601,.191,0x0e181a,F.silver)
  w.name(text,'36   >   SUNTEC',1.168,2.624,.166,1.828,.391,0,0xfda734)
 }
 b.place(p.x,s.y,p.z,y+PI/2,()=>text.place(p.x,s.y,p.z,y+PI/2,station))
 for(let j=0;j<123;j++){
  const k=offset(p,y,rng.range(-6,6),rng.range(-1.512,1.512))
  garden(plants,k.x,s.y+3.382,k.z,rng.range(.177,.491),rng,11)
 }
}
function streetFittings(s:Sector,r:Roadbed,chunk:Chunk,m:Fabric,w:Lettering,l:StreetLights,greens:T.ShaderMaterial,detail?:Detailer){
 const b=new Batch(),t=new Batch(),plants=new Batch(),used:P[]=[]
 const fit=(kind:number,x:number,y:number,z:number,yaw:number,height=1)=>detail?.(chunk,{kind,x,y,z,yaw,height})
 const a=r.a
 for(const p of platforms)if(p.tile===cellId(s.x,s.z)){
  canopy(b,t,plants,w,p)
  l.put(chunk,p.centre.x,p.y+3,p.centre.z,10,0xbaffe4,1.13)
 }
 const marked:P[]=[]
 const features=[...a.cell(s.x,s.z).furniture].sort((a,b)=>b.kind-a.kind)
 for(const f of features){
  if(f.kind!==1&&f.kind!==5&&f.kind!==2||f.kind===2&&(atPlatform(f.x,f.z,5.826)||underRoof(f.x,f.z,2.87)))continue
  const j=postStreet(r,f.x,f.z,f.kind)
  if(!j||motorway(j.road)||f.kind===1&&j.road.kind>2)continue
  const {x,y,z,road,yaw:q}=j
  const w2=road.width*.5
  const axis=axisSignal(q)
  if(signalized(f.kind,road)&&j.d<=1.84&&road.width>=3.3&&!marked.some(p=>(p.x-x)**2+(p.z-z)**2<3.45**2)){
   marked.push(j)
   for(const sign of [-1,1]){
    const u=x+cos(q)*sign*(w2+.713),v=z+sin(q)*sign*(w2+.713)
    if(onLane(r,u,v,.1,road))continue
    const level=y-r.a.height.y(x,z)
    const start=r.a.height.y(u-1.652*sin(q),v+1.652*cos(q))+level
    const end=r.a.height.y(u+1.652*sin(q),v-1.652*cos(q))+level
    t.place(u,0,v,q,()=>curbStrip(t,axis,sign,start,end))
   }
  }
  if(f.kind===2){
   const site=stopPlan(r,f,j)
   if(!site)continue
   const {x:u,z:v,yaw,compact}=site
   const ground=a.height.y(u,v)+r.level(road)+.065
   fit(compact?Trim.Stop:Trim.Shelter,u,ground,v,yaw)
   if(!compact)for(const side of [-1,1])
    fit(Trim.Bench,u+side*1.919*cos(yaw)-.167*sin(yaw),ground+.181,v+side*1.919*sin(yaw)+.167*cos(yaw),yaw,2.823/2.642)
   if(compact)boardingPole(b,t,w,u,ground,v,yaw,road.name)
   else shelter(b,t,w,u,ground,v,yaw,road.name,road.index%8)
   l.put(chunk,u,ground+2.9,v,compact?3:9,0xa7f4ff,compact?.218:.77)
   continue
  }
 }
 for(const j of approaches(r,s)){
  const key=j.rank?plateAt(r,j,w.streets):''
  for(const p of j.poles){
   const floor=r.a.height.y(p.x,p.z)+r.level(j.road)+.108
   if(j.rank){
    fit(Trim.Crossing,p.x,floor,p.z,p.yaw+PI)
    signal(b,t,w,p.x,floor,p.z,p.yaw,p.side,p.long,true,key)
    l.put(chunk,p.x,floor+3.5,p.z,4,0xffc57d,.223)
   }else{
    b.cyl(p.x,floor+1.214,p.z,.059,2.44,iron,F.steel,7)
    b.oval(p.x,floor+2.544,p.z,.155,.159,.155,0xffbe31,F.bulb,9,5)
   }
   used.push(p)
  }
 }
 streetPosts(r,s,(way,x,y,z,dir,side,seed)=>{
  const colour=seed%3===1?0xffcd8e:0xfff5dd,height=y+r.level(way)+.109
  const tall=way.kind<=2
  const tx=x-2.43*side*cos(dir),tz=z-2.43*side*sin(dir)
  if(used.some(p=>hypot(x-p.x,z-p.z)<3.87))return
  const shade=way.name==='Robinson Road'?underBlade(x,z):0
  // Use the soffit for downlights where a pole would grow straight
  // through a shop canopy or the illuminated street numbers.
  if(shade){
   if(shade!==agency){
    const top=y+gallery-.608
    b.place(x,top,z,dir,()=>{
     b.box(0,0,0,.436,.197,2.238,gun,F.silver)
     b.tile(0,-.124,0,.288,2.066,colour,F.whitebar)
    })
    l.put(chunk,x,top-.122,z,17.61,colour,1.624)
   }
   return
  }
  fit(tall?Trim.TallLamp:Trim.ShortLamp,x,height,z,dir+(side<0?PI:0))
  b.place(x,height,z,dir,()=>lamp(b,dir,side,tall,colour))
  l.put(chunk,tx,height+(tall?9:6),tz,tall?21:15,colour,tall?1.532:.964)
 },'lamp')
 streetPosts(r,s,(way,x,y,z,dir,side,seed)=>{
  if(way.kind<1||way.kind>4||seed%6===4)return
  const k=dir-side*PI*.5,v=y+r.level(way)+.07
  const rng=new RNG(seed)
  if(seed%7===0){
   bench(b,x,v,z,2.642,k)
   fit(Trim.Bench,x,v,z,k)
  }else if(seed%7===5){
   fit(Trim.Bin,x,v,z,k)
   b.cyl(x,v+.51,z,.291,1.057,iron,F.silver,9,.36)
   b.cyl(x,v+1.01,z,.346,.133,0x202329,F.grate,9)
   b.cyl(x,v+.82,z,.368,.044,0x02cfab,F.led,9)
  }else{
   const length=rng.range(1.55,4.77)
   const low=seed%2===1
   const kind=low?(seed%4===1?Trim.Low:Trim.Canna):(seed%4===0?Trim.High:Trim.Reed)
   fit(kind,x,v,z,k,length/3)
   planter(b,plants,x,v,z,k,length,rng,low)
  }
  if(seed%3===0){
   for(let d=-3;d<=3;d+=1.53){
    const q=x+d*sin(dir)-side*1.414*cos(dir),u=z-d*cos(dir)-side*1.414*sin(dir)
    if(!onLane(r,q,u,.212)){
     fit(Trim.Post,q,v,u,k)
     bollard(b,q,v,u,seed%2===1)
    }
   }
  }
 },'bench')
 chunk.district(b,m.standard,L.small)
 chunk.static(t,m.standard,L.glass)
 chunk.static(plants,greens,L.garden,3)
}
export function fixtures(stream:Streams,r:Roadbed,f:Fabric,words:Lettering,lights:StreetLights,greens:T.ShaderMaterial,detail?:Detailer){
 stream.layer(cellSide,[99,149,205,282],(chunk,s)=>streetFittings(s,r,chunk,f,words,lights,greens,detail),1.09,'street')
}
