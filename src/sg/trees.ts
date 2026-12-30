import {fieldReserve} from './cape'
import * as T from 'three'
import {bazaar,postcards} from './islandGuide'
import {openApproach} from './airspace'
import {trainDoors} from './expressLine'
import {clearRopeway} from './lineRide'
import {V,UV,Batch,unit,cross,add,scale,tone,sub,between} from '../geometry'
import {RNG,TAU,cos,sin,lerp,clamp,P} from '../math'
import {Atlas,inShape,cellId,cellSide,unitHash,entropy,Street} from './atlas'
import {underPorch} from './goldenMile'
import {riady} from './townPlan'
import {onPlinth} from './baySpace'
import {onApron} from './incidentSites'
import {underRoof} from './servicePads'
import {atPlatform} from './busLine'
import {inSector,nearby,onLane} from './avenues'
import {Roadbed,motorway} from './roadbed'
import {L,Optics} from './optics'
import {Fabric,F} from './fabric'
import {ladderSites} from './gelamCourse'
import {crownFrag,crownDepth} from './foliage'
import {TreeBatch,type PlantCell} from './plantBatches'
import {treeSeed,mainStem} from './stems'
import {allees,onPromontory} from './quayGarden'
import {DistantGreen} from './distantGreen'
import {Streams,Chunk,Sector} from './stream'
import {college} from './mapInk'
const PI=Math.PI
function atlas(id:number,flip=false,flipy=false):UV{
 const n=id<6?3:4,j=id<6?id:id-6
 const k=id<6?.006:.011
 const u0=j%n/n+k,u1=u0+1/n-2*k
 const v0=Math.floor(j/n)===0?.506:.009,v1=v0+.482
 return [flip?u1:u0,flipy?v1:v0,flip?u0:u1,flipy?v0:v1]
}
const p=(origin:V,dir:number,d:number,h:number):V=>[origin[0]+d*cos(dir),origin[1]+h,origin[2]+d*sin(dir)]
// Convex branch cards have a bent midrib, sides and leaf tips facing
// different directions. The inner branch tips remain volumetric in motion.
export function spray(g:Batch,start:V,yaw:number,width:number,rise:number,reach:number,id:number,c:number,flip:boolean,bend=false){
 const uv=atlas(id,flip),code=id>=6?1:0
 const [u,v,h,k]=uv
 const normal=unit([cos(yaw)*.827,.722,sin(yaw)*.827])
 const lateral=yaw+PI*.5
 const a=p(start,lateral,-width*.5,0),b=p(start,lateral,width*.5,0)
 const end=p(start,yaw,reach,rise)
 const d=p(end,lateral,-width*.5,0),e=p(end,lateral,width*.5,0)
 if(!bend)g.quad(a,b,e,d,c,code,uv,normal)
 else{
  const high:V=[0,1,0],m=p(end,yaw,width*.13,width*.156)
  const left=unit(add(normal,[.68*sin(yaw),.14,-.68*cos(yaw)]))
  const right=unit(add(normal,[-.68*sin(yaw),.14,.68*cos(yaw)]))
  g.quad(a,start,m,d,c,code,[u,v,(u+h)*.5,k],[left,normal,high,left])
  g.quad(start,b,e,m,c,code,[(u+h)*.5,v,h,k],[normal,right,right,high])
 }
}
type Bough=(b:Batch,a:V,side:V,tip:V,tint:number,id:number)=>void
export function tree(g:Batch,b:Batch,kind:number,r:RNG,level:number,crownSeed=0,sculpted=false,scaffold?:Bough){
 const close=level===0
 const old=kind===0
 const span=old?5.64:kind===2?3.22:4.84
 const length=old?4.27:3.53
 const wood=old?0x60554a:0x716259
 const [[root,foot,r0,r1],[,joint,r2,r3]]=mainStem(kind,r,level)
 if(crownSeed)r=new RNG(crownSeed)
 if(level>=2){
  b.cyl(0,length*.776,0,.322,length*1.64,wood,F.bark,4,.147,false)
  for(let i=0;i<3;i++)spray(g,[0,length-.46,0],PI*i/3,span*2.49,old?8.1:6.99,.7,kind===2?2:6+r.int(4),0xcbd8d0,r.chance(.5))
  return
 }
 if(!sculpted){
  b.tube(root,foot,r0,wood,F.bark,close?9:5,r1,false)
  b.tube(foot,joint,r2,tone(wood,1.11),F.bark,close?8:5,r3,false)
 }
 if(close){
  for(let i=0;i<7;i++){
   const angle=i*.897
   const landing=p(root,angle,r.range(.46,.87),.251)
   if(!sculpted)b.tube(landing,p(foot,angle,.113,-.941),.05,wood,F.bark,5,.189,false)
  }
 }
 const count=old?6:5
 for(let i=0;i<count;i++){
  const yaw=(i+.726*r.next())*TAU/count
  const side=p(joint,yaw,span*r.range(.278,.46),r.range(.724,2.276))
  const tip=p(joint,yaw,span*r.range(.67,.91),r.range(2.1,3.72))
  const blend=between(foot,joint,r.range(.84,1.001))
  if(scaffold)scaffold(b,blend,side,tip,wood,i)
  else{
   b.tube(blend,side,.184,wood,F.bark,close?6:3,.109,false)
   b.tube(side,tip,.129,wood,F.bark,close?5:3,.049,false)
  }
  const n=kind===2&&r.chance(.66)?2:r.int(2)
  const hue=kind===2?0xfff6ef:r.pick([0xc7d4b4,0xc1d6bc,0xc1d7d0,0xe1e1d8])
  const pad=span*r.range(.84,1.176)
  if(kind!==2||i%3===0){
   const begin=between(side,tip,.193)
   spray(g,begin,yaw,pad*1.15,pad*.957,span*.348,r.int(4)+6,tone(hue,.86),r.chance(.5),true)
   spray(g,begin,yaw+1.217,pad*1.363,pad*.866,span*.164,r.int(4)+6,tone(hue,.811),r.chance(.5))
  }
  for(let k=0;k<(close?5:2);k++){
   const D=yaw+(k/4-.5)*2.92
   const branch=p(tip,D,r.range(.43,1.546),r.range(-.51,1.3))
   if(close)b.tube(tip,branch,.068,wood,F.bark,4,.023,false)
   const kind2=kind===2&&r.chance(.781)?2:n
   const s=pad*r.range(.51,.976)
   const leaf=r.chance(.54)?tone(hue,.94):hue
   spray(g,branch,D,s,s*r.range(.49,.782),r.range(.187,2.2),kind2,leaf,r.chance(.5),true)
   if(close){
    spray(g,p(branch,D,.27,.48),D+.886,s*.72,s*.63,r.range(.13,.64),kind2,leaf,r.chance(.5),false)
    spray(g,between(side,tip,r.range(.17,.78)),D+1.196,s*.87,s*r.range(.574,1.),r.range(-.3,.46),kind===2?2:r.int(2),tone(leaf,.798),false)
   }
  }
 }
 for(let i=0;i<4;i++)spray(g,p(joint,i*1.57,.34,2.33),i*1.57,span*1.12,r.range(4.77,6.17),span*.71,kind===2?2:6+r.int(4),0xcddec5,r.chance(.5),true)
}
// Coconut crowns at eye level: the primary ribs bow under their own
// weight, and the two sides of the pinnae droop independently.
export function coconut(g:Batch,b:Batch,start:V,h:number,rng:RNG,tall:boolean){
 const random=new RNG((rng.seed^0x44233351)|1)
 const lean=rng.range(-.139,.139)*h
 // Retain the deterministic random stream of the surrounding planting.
 for(let i=0;i<16;i++)rng.next()
 const thickness=clamp(h*.016,.113,.213),n=tall?9:4
 const position=(t:number):V=>[start[0]+lean*t*t,start[1]+t*h,start[2]+lean*.683*t]
 for(let i=0;i<n;i++){
  const t=i/n,v=(i+1)/n
  const a=position(t),d=position(v)
  const radius=thickness*(1-.43*t+.319*Number(!i))
  b.tube(a,d,radius,0x927964,F.bark,tall?8:5,thickness*(1.017-.43*v),false)
  if(tall&&i)b.tube(a,between(a,d,.033),radius*1.044,0x67574a,F.dark,7,radius,false)
 }
 const head=position(1),shift=random.range(0,TAU)
 const length=clamp(.438*h,2.29,5.61)
 const count=tall?19:12
 b.tube(head,add(head,[0,length*.172,0]),thickness*.816,0x788331,F.bark,7,.62*thickness,false)
 for(let j=0;j<count;j++){
  const angle=j*2.3998+shift+random.range(-.119,.137)
  const t=j/count,L=length*random.range(.815,1.071)
  const yaw=angle+PI*.5
  const u=L*(1.026-.775*t**2.236)
  const m=L*(.571+1.002*t)
  const sag=L*(1.129-.415*t+random.range(-.073,.159))
  const root=add(head,[0,t*.08*length,0])
  const curl=random.range(-.25,.29)
  const point=(f:number)=>p(root,angle+curl*f,u*f,m*f-sag*f*f)
  const colour=random.pick([0xbccca9,0xcbcead,0xc7d8cb,0xe1e5c3,0xb6c297])
  const steps=tall?6:4
  const [left,top,right,base]=atlas(3,j%2===0,true)
  for(let i=0;i<steps;i++){
   const u0=i/steps,u1=(i+1)/steps
   const mid=point(u0),tip=point(u1)
   const w=L*.224
   const along=unit(sub(tip,mid))
   const up=unit(cross([cos(yaw),.0,sin(yaw)],along))
   for(const k of [-1,1]){
    const edge=(start:V,t:number)=>p(start,yaw+curl*t,k*w*(.43+.648*sin(PI*t)**.62),-w*(.296+.39*t+.166*k*sin(t*4)))
    const n=unit(add(up,scale([cos(yaw),0,sin(yaw)],.42*k)))
    g.quad(mid,edge(mid,u0),edge(tip,u1),tip,colour,0,[(left+right)*.5,lerp(top,base,u0),k>0?right:left,lerp(top,base,u1)],[up,n,n,up])
   }
   if(tall&&i<3)b.tube(mid,tip,.03*(1-u0),0x677d3f,F.dark,3,.03*(1-u1),false)
  }
 }
 if(tall){
  for(let j=0;j<7;j++){
   const pos=p(head,j*2.4,.174,random.range(-.219,.121))
   b.oval(...pos,.139,.175,.132,random.pick([0x89721d,0x696c2f,0x858836]),F.dark,6,4)
  }
 }
}
export function palm(g:Batch,b:Batch,r:RNG,level:number){
 const trunk=mainStem(3,r,level)
 for(const [a,z,ra,rb] of trunk)b.tube(a,z,ra,0x887667,F.bark,level===0?9:5,rb,false)
 const t=trunk.at(-1)![1]
 b.tube(t,add(t,[0,.84,0]),.19,0x687031,F.bark,6,.237,false)
 const count=[18,12,8][level],steps=[5,3,2][level]
 for(let i=0;i<count;i++){
  const angle=i*2.39996
  const u=clamp((i+.51)/count)
  const L=r.range(3.21,4.72)
  const root=add(t,[0,.382+.63*u,0])
  const hue=r.pick([0xacc5ac,0xbdc9b2,0xd8ddb5,0xced7c3])
  const mid=(t:number)=>p(root,angle,L*t*(1.03-u**3*.691),L*t*(.491+1.09*u-t*(1.03-u*.47)))
  const [a,c,d,e]=atlas(3,r.chance(.5),true)
  for(let j=0;j<steps;j++){
   const f=j/steps,k=(j+1)/steps
   const s=mid(f),z=mid(k),w=L*.198
   const n=unit([cos(angle)*(f-.21),.763,sin(angle)*(f-.21)])
   const q=(s:V,h:number)=>p(s,angle+1.571,h*w,0)
   g.quad(q(s,-1),q(s,1),q(z,1),q(z,-1),hue,0,[a,lerp(c,e,f),d,lerp(c,e,k)],n)
   if(level===0)b.tube(s,z,.024*(1-f),0x81964c,F.dark,3,.024*(1-k),false)
  }
 }
 if(level!==2)for(let j=0;j<8;j++)b.oval(t[0]+cos(j*2.4)*.231,8.74+r.next()*.49,sin(j*2.4)*.23,.123,.238,.127,0x827b3d,F.dark,5,3)
}
export function garden(g:Batch,x:number,y:number,z:number,scale:number,r:RNG,type=-1){
 const v=type<0?r.pick([4,11,12,13,10]):type
 const h=scale*(v===12?.813:1.1)
 for(let j=0;j<3;j++)spray(g,[x,y,z],(j+.5)*1.06,scale*1.432,h,scale*.46,v,r.pick([0xc9d6c6,0xdfedd8,0xf6f4d9]),r.chance(.5),j===0)
}
type Spot=P&{kind:number,height:number,yaw:number,y:number}
function vacant(r:Roadbed,x:number,z:number,d:number){
 const a=r.a
 if(onLane(r,x,z,d)||a.water(x,z)||onApron(x,z)||onPlinth(x,z))return false
 for(const t of a.cell(x,z).towers)if(t.base<5.1&&inShape(x,z,t))return false
 return true
}
export function streetPosts(r:Roadbed,tile:Sector,each:(street:Street,x:number,y:number,z:number,dir:number,side:number,seed:number)=>void,type:'tree'|'lamp'|'bench'){
 nearby(r.a,tile,s=>{
  if(s.kind>4||s.flags&112||s.width<3.97)return
  const highway=motorway(s)
  const length=r.length(s),id=type==='tree'?11:type==='lamp'?503:2110
  const base=entropy(s.index^id)
  const stride=type==='lamp'?(highway?38:28.7):type==='tree'?(highway?24.7:s.kind<3?16.66:15.28):52.91
  if(length<stride*.497)return
  const count=Math.max(1,Math.round(length/stride))
  for(let i=0;i<count;i++)for(const side of [-1,1]){
   if(type==='lamp'&&s.width<16&&side===(i%2?1:-1))continue
   const seed=entropy(base+i*551+side*47)
   if(type==='tree'&&unitHash(seed)>(s.kind>3?.52:highway?.69:.848))continue
   const k=(i+.5+.36*(unitHash(seed+3)-.5))/count
   const d=side*(s.width*.5+(type==='tree'?highway?4.72:1.37+unitHash(seed)*1.862:type==='lamp'?.438:1.83))
   const q=r.at(s,k*length,d)
   if(!inSector(tile,q.x,q.z)||underPorch(q.x,q.z)||atPlatform(q.x,q.z,.7)||underRoof(q.x,q.z,.65)||!vacant(r,q.x,q.z,type==='lamp'?.293:.822))continue
   const y=r.a.height.y(q.x,q.z)
   each(s,q.x,y,q.z,q.yaw,side,seed)
  }
 })
}
export function trees(r:Roadbed,tile:Sector,places:Spot[],budget=320){
 const a=r.a
 const addTree=(x:number,z:number,kind:number,height:number,seed:number,distance=6.68,placed=false)=>{
  if(!placed&&onPromontory(x,z))return
  if(onApron(x,z)||onPlinth(x,z)||fieldReserve(x,z))return
  if(x< -8750&&x> -8940&&z> -2143&&z< -1975&&inShape(x,z,riady))return
  if(x>826&&x<921&&z< -1543&&z> -1631&&ladderSites.some(p=>(p.x-x)**2+(p.z-z)**2<7.28**2))return
  if(x>2905&&x<2960&&Math.hypot(x-2933,z+877)<26)return
  if(underPorch(x,z)||atPlatform(x,z,1.09)||underRoof(x,z,1.034))return
  if(x< -18100&&Math.hypot(x+18829,z+6308)<19.63||x< -18450&&Math.hypot(x+18698,z+6366)<31.6||x< -8680&&x> -8851&&z> -2146&&z< -2059&&Math.hypot((x+8795)*.862,z+2104)<45.81)return
  if(x>802&&x<869&&z< -1708&&z> -1786&&Math.abs((x-814)*.809-(z+1772)*.589)<8.732)return
  if(x>313&&x<508&&z< -249&&z> -365&&Math.abs((x-395)*.651-(z+350)*.759)<31)return
  if(x< -18770&&x> -18804&&z> -6304&&z< -6284)return
  if(x< -18660&&x> -18718&&z> -6997&&z< -6957)return
  if(places.length>=budget||x< -3400&&Math.hypot(x+3427,z-3246)<23.312||x>235&&x<298&&z< -54&&z> -125||Math.abs(x-1328)<43&&Math.hypot(x-1328,z-449)<42.79)return
  if(x< -3461&&x> -3537&&z>3154&&z<3277)return
  if(x< -3184&&x> -3456&&z>3045&&z<3238||x< -3443&&x> -3511&&z>3075&&z<3175)return
  if(z>2534&&z<3058&&x< -3154&&x> -3215)return
  if(z>3280&&x< -2130&&x> -4896){
   if(Math.abs(x+4095)<25&&z>3674&&z<3772)return
   const beach=a.cell(x,z).areas.some(o=>o.kind===4&&inShape(x,z,o))
   const skerry=x< -4013&&z>3391&&a.cell(x,z).areas.some(t=>t.kind===0&&t.right-t.left<152&&inShape(x,z,t))
   if(skerry){
    if(seed%9<2)return
    const h=unitHash(seed+6157)
    kind=h>.526?3:seed%3===1?2:1
    height=.385+.731*unitHash(seed+771)
    distance=5.76
   }else if(beach){
    if(seed%7!==2)return
    kind=3;distance=13.21
   }
  }
  if((x> -2506&&x< -2474&&z< -16437&&z> -16466)||(x> -2885&&x< -2859&&z>104&&z<134)||(x>6284&&x<6315&&z> -1864&&z< -1832))return // badminton courts
  if(x>3762&&x<3874&&z> -1771&&z< -1707)return // Katong Swimming Complex
  if(x>9448&&x<9508&&z> -2453&&z< -2390)return // Angsana Green
  if(z>3900&&x< -2810&&x> -4475){
   if(z>4150&&x< -3350&&x> -3460)return
  }
  for(const t of places)if((t.x-x)**2+(t.z-z)**2<distance**2)return
  const y=a.height.y(x,z)
  if(x< -2675&&x> -4605&&z>2300&&z<4798){
   if(Math.abs(x-bazaar.x)<20.4&&Math.abs(z-bazaar.z)<21.9||postcards.some(t=>(t.point.x-x)**2+(t.point.z-z)**2<5.611**2))return
  }
  if(x> -3520&&x<15260&&z> -8000&&z<1980)for(const {spot,foot} of trainDoors){
   if(Math.abs(x-foot.x)<12&&((x-foot.x)**2+(z-foot.z)**2<5.56**2||(x-spot.x)**2+(z-spot.z)**2<4.58**2))return
  }
  if(!clearRopeway(x,z,y)||!openApproach(x,z,y))return
  // Keep the crossing garden clear of the two street crowns bordering
  // its approach. Retain the real planting positions and canopy cover.
  if(seed===3881196710){kind=1;height=.738}
  if(seed===152426182)height=Math.min(height,.833)
  places.push({x,z,yaw:TAU*unitHash(seed*3),kind,y,height})
 }
 if(tile.x>=0&&tile.x<580&&tile.z>=230&&tile.z<710)for(let i=0;i<allees.length;i++){
  const {x,z,family}=allees[i]
  if(inSector(tile,x,z)&&vacant(r,x,z,.61))addTree(x,z,family,.814+.296*unitHash(37+i),entropy(1718+i),4.077,true)
 }
 const area=a.cell(tile.x,tile.z)
 for(const p of area.furniture)if(p.kind===4&&vacant(r,p.x,p.z,.36)){
  const k=entropy(Math.round(p.x*4.4+p.z))
  addTree(p.x,p.z,k%7===3?3:k%2,.759+unitHash(k)*.742,k,4.183)
 }
 streetPosts(r,tile,(s,x,y,z,dir,side,seed)=>{
  const boulevard=s.name.includes('Orchard')||s.name.includes('Raffles')||s.name==='East Coast Parkway'
  const tourist=x>186&&x<1600&&z> -850&&z<1140||x> -5011&&x< -1550&&z>2469
  const palm=tourist&&seed%4!==1||s.name.includes('Boulevard')&&seed%3!==1
  const kind=palm?3:seed%9===4?2:boulevard?0:seed%2
  addTree(x,z,kind,(boulevard?1.083:.807)*(.91+.505*unitHash(seed/3)),seed)
 },'tree')
 const rng=new RNG(entropy(cellId(tile.x,tile.z)+3497))
 if(college(tile.x+96,tile.z+96)){
  const moss=new RNG(entropy(828+cellId(tile.x,tile.z)))
  for(let j=0;j<181;j++){
   const x=tile.x+tile.side*moss.next(),z=tile.z+tile.side*moss.next()
   if(!vacant(r,x,z,2.42)||a.distanceToStreet(x,z,4.27,s=>s.kind<=8).road)continue
   if(a.cell(x,z).areas.some(q=>(q.kind===5||q.kind===9||q.kind===7)&&inShape(x,z,q)))continue
   addTree(x,z,moss.pick([0,0,0,1,1,2,3]),moss.range(.757,1.227),moss.seed,8.939)
  }
 }
 if(tile.x> -5100&&tile.x< -2080&&tile.z>2580&&tile.z<4740){
  const moss=new RNG(entropy(432+cellId(tile.x,tile.z)))
  for(let j=0;j<172;j++){
   const x=tile.x+tile.side*moss.next(),z=tile.z+tile.side*moss.next()
   if(z>3851||x< -3900&&z<3590||x> -3435&&x< -3200&&z<3295||x< -3310&&x> -3476&&z>3210&&z<3360&&Math.abs((x+3427)*.744-(z-3246)*.667)<27)continue
   if(!vacant(r,x,z,1.4)||a.distanceToStreet(x,z,3.5,s=>s.kind<=8).road)continue
   addTree(x,z,moss.pick([0,0,0,1,1,2,3,3,3]),moss.range(.641,1.394),moss.seed,6.666)
  }
 }
 const cover=area.areas.filter(q=>q.kind>=2&&q.kind<=4)
 for(const t of cover){
  const dense=t.kind===2
  const ornamental=tile.x>849&&tile.x<1860&&tile.z> -141&&tile.z<808
  const step=dense?10.571:t.kind===4?15.3:ornamental?8.3:12.45
  const limit=tile.side
  for(let tx=step*.43;tx<limit;tx+=step)for(let tz=step*.43;tz<limit;tz+=step){
   if(places.length>=budget)break
   const x=tile.x+tx+step*rng.range(-.42,.42),z=tile.z+tz+step*rng.range(-.42,.42)
   if(!inShape(x,z,t)||(!dense&&rng.chance(ornamental?.129:.427)))continue
   if(a.cell(x,z).areas.some(s=>(s.kind===5||s.kind===9)&&inShape(x,z,s)))continue
   if(!vacant(r,x,z,1.78))continue
   if(!dense&&a.distanceToStreet(x,z,3.8,s=>s.kind>=6&&s.kind<=8&&!(s.flags&16)).road)continue
   const family=t.kind===4?3:dense?rng.int(2):rng.pick([1,1,1,2,0,0,3])
   addTree(x,z,family,rng.range(.69,dense?1.92:1.336),rng.seed)
  }
 }
 // Infills classified canopy in places with no park polygon. The
 // metre-resolution vector corridors take precedence over satellite pixels.
 const land=a.vegetation
 if(land&&places.length<budget){
  const scatter=new RNG(entropy(cellId(tile.x,tile.z)+73113))
  const width=tile.side/14
  for(let j=0;j<14;j++)for(let k=0;k<14;k++){
   const x=tile.x+(k+scatter.range(.18,.82))*width
   const z=tile.z+(j+scatter.range(.18,.82))*width
   const canopy=land.vegetation(x,z)
   if(canopy<4||scatter.next()>[0,0,0,0,.079,.314,.847,.998][canopy])continue
   if(!vacant(r,x,z,2.21)||a.distanceToStreet(x,z,3.81,s=>s.kind>=6&&!(s.flags&32)).road)continue
   if(area.areas.some(s=>(s.kind===5||s.kind===7||s.kind===8||s.kind===9||s.kind===10)&&inShape(x,z,s)))continue
   if(x>15196&&x<15450&&z> -8304&&z< -8111||x< -568&&x> -904&&z> -597&&z< -260)continue
   addTree(x,z,scatter.pick([0,1,0,1,2]),scatter.range(.854,canopy>5?1.638:1.131),scatter.seed,8.562)
  }
 }
}
export function plantMaterials(f:Fabric){
 f.d.canopyDepth=f.make(crownDepth,{SWAY:1})
 f.d.canopyDepth.colorWrite=false
 return f.make(crownFrag,{SWAY:1})
}
type Template={g:T.BufferGeometry,b:T.BufferGeometry}
export function flora(stream:Streams,r:Roadbed,f:Fabric,material:T.ShaderMaterial){
 const band=new DistantGreen(f.d,r.a,stream)
 const library=new Map<number,Template>()
 const treeAt=(kind:number,level:number)=>{
  const id=kind*10+level
  let sample=library.get(id)
  if(!sample){
   const g=new Batch(),b=new Batch(),random=treeSeed(kind)
   if(kind===3)palm(g,b,random,level)
   else tree(g,b,kind,random,level)
   sample={g:g.geometry(true),b:b.geometry(true)}
   library.set(id,sample)
  }
  return sample
 }
 const place=new T.Object3D()
 const groups=new Map<number,Map<number,Spot[]>>()
 function positions(s:Sector){
  const id=cellId(s.x,s.z)
  const cached=groups.get(id)
  if(cached)return cached
  const samples:Spot[]=[]
  trees(r,s,samples)
  const region=new Map<number,Spot[]>()
  for(const u of samples){
   if(!region.has(u.kind))region.set(u.kind,[])
   region.get(u.kind)!.push(u)
  }
  if(groups.size>719)groups.delete(groups.keys().next().value!)
  groups.set(id,region)
  return region
 }
 // Keep instanced and non-instanced variants on distinct materials.
 // The renderer otherwise revalidates the program on every transition.
 const bark=f.make(f.standard.fragmentShader),leaf=f.make(crownFrag,{SWAY:1})
 const batches=new Map<number,TreeBatch>()
 const bucket=(kind:number,level:number)=>{
  const key=kind*10+level
  let set=batches.get(key)
  if(!set){
   const {b,g}=treeAt(kind,level)
   batches.set(key,set=new TreeBatch(f.d,level,b,g,bark,leaf))
  }
  return set
 }
 // Trunk, leaf and shadow draws share the very same matrices. The stream
 // owns the placements, while the batches compact only visible sectors.
 const live=new Set<{tile:Sector,level:number,draw:(depth:number)=>void}>()
 stream.layer(cellSide,[286,422,632,817],(chunk,s)=>{
  const samples=positions(s)
  if(!samples.size)return
  const grove:{kind:number,cell:PlantCell,set?:TreeBatch}[]=[]
  const field={tile:s,level:-1,draw(depth:number){
   field.level=depth
   for(const item of grove){
    item.set?.remove(item.cell)
    item.set=bucket(item.kind,depth)
    item.set.add(item.cell)
   }
  }}
  for(const [kind,units] of samples){
   if(f.d.pavement)chunk.cleanup(f.d.pavement.vegetation(units))
   const data=new Float32Array(units.length*16)
   const box=new T.Box3(),point=new T.Vector3()
   for(let i=0;i<units.length;i++){
    const q=units[i],r=q.height*14
    place.position.set(q.x,q.y-.04,q.z);place.rotation.set(0,-q.yaw,0);place.scale.setScalar(q.height)
    place.updateMatrix();place.matrix.toArray(data,i*16)
    box.expandByPoint(point.set(q.x-r,q.y-1,q.z-r))
    box.expandByPoint(point.set(q.x+r,q.y+q.height*30,q.z+r))
   }
   grove.push({kind,cell:{box,count:units.length,data}})
  }
  live.add(field)
  chunk.cleanup(()=>{
   for(const item of grove)item.set?.remove(item.cell)
   live.delete(field)
  })
 },1.13)
 return {update(p:P){
  band.update()
  const q=f.d.quality
  for(const field of live){
   const {x,z,side}=field.tile
   const delta=Math.hypot(Math.max(0,Math.abs(p.x-x-side*.5)-side*.5),Math.max(0,Math.abs(p.z-z-side*.5)-side*.5))
   const level=delta>[116,194,282,375][q]?2:delta>[.0,27,48,92][q]?1:0
   if(level!==field.level)field.draw(level)
  }
 },dispose(){band.dispose();bark.dispose();leaf.dispose();for(const family of batches.values())family.close();batches.clear();for(const {b,g} of library.values()){b.dispose();g.dispose()}live.clear();library.clear()}}
}
