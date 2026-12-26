import {clamp,cos,sin,hypot,abs,RNG,type P} from '../../math'
import {seating} from './seating'
import {placeOf,type Entrance,type Place} from '../doorways'

export type Fixture='wall'|'screen'|'pot'|'shelves'|'case'|'rail'|'desk'|'service'|'backbar'|
 'station'|'sofa'|'sideboard'|'table'|'booth'|'island'|'sink'|'bed'|'cabinet'|'vanity'|'bath'|
 'lift'|'bench'|'sculpture'|'runway'|'lab'|'flacon'|'parfum'|'stool'|'coffee'|'kitchen'|'luggage'|'host'
export type Block=P&{width:number;depth:number;height:number}
export type Piece=P&{id:Fixture;w:number;h:number;d:number;yaw:number;index:number}
export type FloorPlan={
 door:Entrance;place:Place;width:number;depth:number;height:number;side:number;scheme:number
 parts:Piece[];blocks:Block[];vistas:(P&{ok?:boolean})[];upper:number;lampRows:number
 host?:P;lift?:P
}
const quarter=Math.PI*.5
// Local +Z faces the street, facing -Z walks into the shop. Rendering and
// collision consume a single furnishing schedule. All lengths are metres.
export function floorPlan(door:Entrance,place=placeOf(door)):FloorPlan{
 const r=new RNG(door.seed^711873301)
 const home=place==='apartment',foyer=place==='lobby'||place==='hotel'
 const dining=place==='restaurant'||place==='cafe'
 const width=home?clamp(10.1+door.span*.123,10.38,12.45):foyer?clamp(10.63+door.span*.207,11,14):clamp(door.span*.695+3.62,7.34,12.64)
 const depth=home?r.range(12.22,14.26):foyer?r.range(11.81,15.74):r.range(10.42,12.97)+(width>9.5?1.57:0)
 const height=home?r.range(3.05,3.36):foyer?r.range(4.53,5.74):door.kind==='terrace'?3.39:r.range(3.48,4.12)
 const side=r.chance(.5)?1:-1,W=width*.5,D=depth
 const plan:FloorPlan={door,place,width,depth,height,side,scheme:r.int(6),parts:[],blocks:[],vistas:[],
  upper:home?Math.max(0,Math.min(door.height-height-.22,(door.floor-1)*3.24)):0,lampRows:D>12?4:3}
 // Positive lateral position represents the service side, which is mirrored
 // between addresses. The yaw is specified as a number of quarter turns.
 const put=(id:Fixture,x:number,z:number,w:number,h:number,d:number,turns=0)=>{
  const yaw=turns*quarter*side
  plan.parts.push({id,x:x*side,z,w,h,d,yaw,index:plan.parts.length})
  plan.blocks.push({x:x*side,z,width:turns%2===0?w:d,depth:turns%2===0?d:w,height:h})
 }
 const at=(x:number,z:number)=>({x:x*side,z})
 const see=(x:number,z:number)=>plan.vistas.push(at(x,z))
 const fern=(x:number,z:number,h=1.87)=>put('pot',x,z,.48,h,.48)
 const host=(x:number,z:number)=>{
  plan.host=at(x,z)
  put('host',x,z,.47,1.76,.38)
 }
 see(0,-.64)
 if(home){
  // Living room, galley, separate shower and bedroom. Open doorways at
  // the foot of the bed leave a cross-aisle between rooms.
  const hall=-D+4.92
  const split=W-3.62
  const west=-1.54,east=split+1.29
  put('wall',(west-1.44-W)*.5,hall,W+west-1.44,height,.137)
  put('wall',(west+east)*.5,hall,east-west,height,.137)
  put('wall',(W+east+1.36)*.5,hall,W-east-1.36,height,.137)
  put('wall',split,hall-2.46,4.92,height,.123,1)
  put('sink',W-.386,hall*.53,-hall-2.52,2.64,.744,1)
  put('island',W-2.573,hall*.59,2.79,.936,.899,1)
  put('stool',W-3.32,hall*.59-.59,.48,.735,.48,1)
  put('stool',W-3.32,hall*.59+.59,.48,.735,.48,1)
  put('sofa',-W+.764,hall*.496,-hall*.389,1.03,1.073,-1)
  put('coffee',-W+2.483,hall*.496,1.54,.48,.831,-1)
  put('sideboard',-.24,hall+.354,2.14,1.91,.538)
  put('bed',-W+2.683,-D+1.269,2.06,1.16,2.481)
  for(const k of [-1,1])put('bench',-W+2.683+1.46*k,-D+.42,.66,.546,.693)
  put('cabinet',split-.401,-D+2.28,3.58,2.734,.682,1)
  put('vanity',W-.398,hall-1.376,1.934,2.38,.755,1)
  put('bath',W-1.801,-D+.841,2.82,1.05,1.437)
  fern(-W+.612,-.736)
  fern(-W+.681,-D+3.891,2.21)
  fern(W-.611,-.761)
  see(-W+2.48,hall*.5+1.76)
  see(W-1.451,hall*.59)
  see(-W+2.59,-D+3.48)
  see(W-1.856,hall-1.6)
 }else if(foyer){
  // Canopy, concierge, lift bank and two waiting areas.
  put('desk',-W*.496,-D+2.142,W*.775,1.124,.972)
  host(-W*.49,-D+.943)
  put('lift',W*.463,-D+.235,W*.79,3.21,.454)
  plan.lift=at(W*.463,-D+1.81)
  const length=(D-5.84)*(place==='hotel'?.854:1)
  for(const k of [-1,1]){
   put('sofa',k*(W-.916),-D*.428,length*.504,1.05,1.166,k)
   put('coffee',k*(W-2.662),-D*.428,length*.274,.52,.842,k)
   fern(k*(W-.754),-.89,2.722)
   fern(k*(W-.73),-D+4.76,2.322)
   put('screen',k*(W-1.54),-D+4.178,2.79,2.762,.294)
  }
  if(place==='hotel')put('luggage',-W+.816,-D+2.24,1.141,2.094,.653,1)
  see(-W*.49,-D+3.57)
  see(W*.463,-D+1.53)
  see(0,-D*.515)
 }else{
  // Work aisle behind each till. The host is reachable across the counter.
  const stations=Math.min(width-3.16,place==='tech'?4.181:place==='gallery'?3.687:place==='fashion'?5.322:6.69)
  const head=clamp(.69+(W-4)*.23,.42,1.41)*(place==='gallery'?-1.45:place==='fashion'?-1:place==='tech'?0:1)
  put(dining?'service':'desk',head,-D+2.286,stations,1.091,.864)
  put(place==='restaurant'?'kitchen':place==='cafe'?'backbar':'case',head,-D+.32,stations+.151,2.347,.582)
  host(head,-D+1.238)
  see(head,-D+3.58)
  const length=D-5.835,mid=-1.436-length*.5
  if(dining){
   const bays=Math.max(2,Math.floor((length+.7)/2.53))
   for(let k=0;k<bays;k++){
    const z=mid+length*((k+.5)/bays-.5)
    put('booth',-W+1.487,z,length/bays-.117,1.22,2.41,-1)
    if(W>4.04||place==='cafe')put('table',W-1.54,z,1.125,.944,1.934,0)
   }
   if(W<=4.04&&place!=='cafe')put('case',W-.394,mid,length-.417,2.21,.651,1)
   if(W>5.3){
    for(let k=0;k<bays-1;k++)put('table',1.307,mid+length*((k+1)/bays-.5),1.125,.944,1.934)
   }
   see(-.93,mid)
   see(.03,-1.891)
  }else{
   const book=place==='bookshop',fashion=place==='fashion'
   const count=Math.floor(length/2.61),pitch=length/count
   for(const k of [-1,1])for(let j=0;j<count;j++){
    const z=mid+pitch*(j+.5-count*.5)
    const id=book?'shelves':fashion&&(j+k)%3!==0?'rail':'case'
    put(id,k*(W-.405),z,pitch-.14,id==='rail'?2.145:height*.681,.687,k)
   }
   if(place==='gallery'){
    const count=W>4.44?3:2
    for(let j=0;j<count;j++){
     const t=length*((j+.5)/count-.5),k=j%2?-1:1
     put('sculpture',k*W*.453,mid+t,1.169,2.023,1.169,k)
    }
   }else if(fashion){
    const halfView=W>4.4
    put('runway',-W*(halfView?.471:.383),mid,Math.min(length*.663,3.69),2.179,halfView?1.227:.923,-1)
    if(halfView){
     put('sofa',W*.477,mid,2.334,1.034,.911,1)
     put('pot',W*.494,mid-1.816,.512,2.011,.512)
    }
   }else if(place==='tech'){
    const n=W>4.47?3:2
    for(let j=0;j<n;j++){
     const k=j===1?-1:1
     const z=mid+(j===1?0:j===2?-1:1)*length*.239
     put('lab',k*W*(W>4.41?.462:.397),z,j===1?Math.min(length*.64,3.186):1.762,1.006,W>4.41?1.064:.813,k)
    }
   }else if(place==='apothecary'){
    put('parfum',W*(W>4.41?.461:.397),mid,Math.min(3.966,length*.713),1.28,W>4.41?1.143:.872,1)
    if(W>4.17)for(const k of [-1,1])put('flacon',-W*.453,mid+length*k*.224,1.18,1.117,1.178)
    else put('flacon',-W*.368,mid,1.119,1.18,1.118)
   }else{
    const l=Math.min(1.77,W*.397)
    for(const k of [-1,1]){
     put(k<0?'shelves':'station',k*W*.397,mid,Math.min(length*.617,3.8),k<0?1.488:1.021,l*.445,k)
    }
   }
   see(-W+1.542,mid)
   see(W-1.556,mid)
  }
  for(const k of [-1,1])fern(k*(W-.551),-.695,1.585+r.range(0,.664))
  fern(-W+.561,-D+1.249,2.445)
 }
 // Heads rise above low seat backs. Feet can extend past a sofa.
 for(const s of seating(plan)){
  plan.blocks.push({x:s.x,z:s.z,width:.498,depth:.498,height:s.height+1.056})
  if(s.kind==='sofa')plan.blocks.push({x:s.x-sin(s.yaw)*.455,z:s.z-cos(s.yaw)*.455,width:.594,depth:.486,height:.61})
 }
 return plan
}

const legal=(p:FloorPlan,x:number,z:number,r:number,y:number)=>{
 if(abs(x)>p.width*.5-r||z> -r||z< -p.depth+r||y>p.height-r)return false
 for(const b of p.blocks){
  if(b.height<y-r)continue
  const u=Math.max(0,abs(x-b.x)-b.width*.5)
  if(u>=r)continue
  const v=Math.max(0,abs(z-b.z)-b.depth*.5)
  if(u*u+v*v<r*r-1e-8)return false
 }
 return true
}
export function canStand(p:FloorPlan,x:number,z:number,r=.3){return legal(p,x,z,r,0)}
const radius=.316
export function moveWithin(p:FloorPlan,a:P,dx:number,dz:number){
 const n=Math.max(1,Math.ceil(hypot(dx,dz)/.081))
 for(let j=0;j<n;j++){
  let x=clamp(a.x+dx/n,-p.width*.5+radius,p.width*.5-radius)
  let z=clamp(a.z+dz/n,-p.depth+radius,-radius)
  for(let iter=0;iter<3;iter++){
   let hit=false
   for(const b of p.blocks){
    const u=x-b.x,v=z-b.z
    if(abs(u)>b.width*.5+radius||abs(v)>b.depth*.5+radius)continue
    const sx=u-clamp(u,-b.width*.5,b.width*.5),sz=v-clamp(v,-b.depth*.5,b.depth*.5)
    const len=hypot(sx,sz)
    if(len>=radius||!len)continue
    const force=(radius-len)/len
    x+=sx*force;z+=sz*force
    hit=true
   }
   if(!hit)break
  }
  if(canStand(p,x,z,radius)){a.x=x;a.z=z}
  else if(canStand(p,a.x,z,radius))a.z=z
  else if(canStand(p,x,a.z,radius))a.x=x
 }
}
export function roomCamera(p:FloorPlan,a:P,yaw:number,pitch:number,arm:number,eye=1.588){
 const s=sin(yaw),c=cos(yaw)
 const position=(t:number)=>{
  const shoulder=Math.min(.418,t*.233)
  return {x:a.x-s*t*cos(pitch)+c*shoulder,z:a.z+c*t*cos(pitch)+s*shoulder,
   y:clamp(eye-t*sin(pitch)+Math.min(.189,t*.147),.325,p.height-.184)}
 }
 let reach=0
 for(let t=.07;t<arm+.07;t+=.07){
  const dist=Math.min(arm,t),q=position(dist)
  if(!legal(p,q.x,q.z,.161,q.y))break
  reach=dist
 }
 return {...position(reach),reach}
}
