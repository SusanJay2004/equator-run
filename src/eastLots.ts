import {abs,clamp,cos,dist2,polyLength,sin} from './math'
import type {P} from './math'
import {bicycleCorner,beachVolumes} from './marinePark'
import {greeneryPlan,gardenVolumes} from './eastGroves'
import {withinDeck,surround} from './bathPlan'
import {baths,arcadeShelter,townFootprints,townVolumes} from './townPlan'
import {koonZ,precincts} from './katong'

export type Place=(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void
export type Lot=P&{yaw:number;w:number;d:number}
export const point=(a:Pick<Lot,'x'|'z'|'yaw'>,x:number,z:number):P=>({
 x:a.x+x*cos(a.yaw)-z*sin(a.yaw),
 z:a.z+z*cos(a.yaw)+x*sin(a.yaw)
})
export function volumes(a:Lot,place:Place):Place{
 const swap=abs(sin(a.yaw))>.5
 return (x,z,w,d,h,y)=>{
  const p=point(a,x,z)
  place(p.x,p.z,swap?d:w,swap?w:d,h,y)
 }
}

// Facing the road is local -Z. All thresholds are shared by physics,
// the minimap and the builder that runs in the street workers.
export type Terrace=Lot&{n:number;s:number;col:number;row:number;open:boolean;face:number}
export const gate=7.32,verandah=9.68,threshold=.582,alleyX=1837
export const terraces:Terrace[]=[]
const w=7.25
for(const s of [1,-1])for(let col=0;col<20;col++){
 const n=col*2+(s>0?1:2),row=Number(s<0)*2+Number(col>=10)
 const x=1760+w*(col+.5)+(col>=10?9:0)
 const face=[12.31,12.96,12.77,11.83][row]
 const z=koonZ+s*face
 const open=[6,13,18,23,28,39].includes(n)
 terraces.push({x,z,n,s,col,row,w,d:20.87,yaw:s<0?Math.PI:0,open,face})
}
export const houseAt=(n:number)=>terraces[(n%2?0:20)+Math.floor((n-1)*.5)]
export function terraceAt(p:P){
 const t=abs(p.z-koonZ)
 if(t<gate-.4||t>35||p.x<1760||p.x>1914||abs(p.x-alleyX)<4.5)return
 const s=p.z>koonZ?0:20
 return terraces[s+clamp(Math.floor((p.x-1760-(p.x>alleyX?9:0))/w),0,19)]
}
export type Awning=[number,number,number,number]
export const awnings:Awning[]=[0,1,2,3].map(i=>{
 const house=terraces[i*10]
 const x=house.x-house.w/2
 return [x,koonZ+(house.s>0?9.34:-34),x+10*house.w,koonZ+(house.s>0?34:-9.34)]
})
awnings.push(...arcadeShelter)
awnings.push([bicycleCorner.x-9.934,bicycleCorner.z-2.45,bicycleCorner.x+9.934,bicycleCorner.z+3.648])
for(const q of greeneryPlan)for(const a of q.chairs){
 if(!a.shade)continue
 const w=abs(sin(a.yaw))>.5?.983:1.906,d=w===.983?1.906:.983
 awnings.push([a.x-w,a.z-d,a.x+w,a.z+d])
}
export const underEaves=(p:P,a:Awning)=>p.x>=a[0]&&p.x<=a[2]&&p.z>=a[1]&&p.z<=a[3]
export const gardenTrees=[
 [1755.071,-1,11.35],[1774.533,1,9.748],[1789.215,-1,10.37],[1817.975,1,10.47],
 [1825.464,-1,9.25],[1848.499,1,11.11],[1862.946,-1,10.13],[1884.958,1,10.923],
 [1899.763,-1,9.241],[1917.644,1,10.37]
].map(([x,s,h])=>({x,z:koonZ+s*5.539,h,s}))
export const overnight=[
 [1765.77,-1,2,1],[1783.011,-1,9,1],[1800.234,1,9,2],[1823.352,1,7,3],
 [1854.243,-1,4,6],[1866.016,-1,9,4],[1888.311,1,1,7],[1908.965,-1,9,0]
].map(([x,s,model,color])=>({x,z:koonZ+s*(model===9?3.757:3.188),y:.029,yaw:-s*Math.PI*.5+(model===9?.151:0),model,color}))

const mid=precincts[9]
const laneCentre={x:alleyX,z:koonZ}
const ends=[{x:1740,z:koonZ},{x:1934,z:koonZ},{x:alleyX,z:78},{x:alleyX,z:275}]
export function lanePoint(p:P){
 if(p.x<mid.l||p.x>mid.r||p.z<mid.t||p.z>mid.b)return
 const home=terraceAt(p)
 if(home&&abs(p.z-koonZ)<home.face+(home.open?7.68:.08)){
  return {x:home.x,z:koonZ}
 }
 if(abs(p.z-koonZ)<7.51)return {x:p.x,z:koonZ}
 if(abs(p.x-alleyX)<4.47)return {x:alleyX,z:p.z}
}
function link(a:P,b:P){
 return (a.x===b.x||a.z===b.z)?[a,b]:[a,laneCentre,b]
}
// The residential lane is open to local traffic. The commuter network
// doesn't use it as a rat run. Route a visitor to the door via one of the
// four entrances instead of drawing a shortcut through the house behind it.
export function throughLane(p:P,q:P,route:(p:P,q:P)=>P[]){
 const a=lanePoint(p),b=lanePoint(q)
 if(!a&&!b)return
 const clean=(qs:P[])=>qs.filter((v,i)=>!i||dist2(v,qs[i-1])>1)
 if(a&&b)return clean([p,...link(a,b),q])
 const via=a||b!,origin=a?q:p
 let best=Infinity,points:P[]=[]
 for(const end of ends){
  const road=route(origin,end)
  const tail=link(end,via)
  const cost=polyLength(road)+polyLength(tail)
  if(cost<best){
   best=cost
   points=clean([...road,...tail,a?p:q])
  }
 }
 return a?points.reverse():points
}
export function koonLane(p:P,margin=0){
 if(p.z<mid.t||p.z>mid.b||p.x<mid.l||p.x>mid.r)return false
 return abs(p.z-koonZ)<4.53+margin||abs(p.x-alleyX)<3.41+margin
}
export function eastFloor(p:P){
 if(p.x>2170&&withinDeck(p,baths))return surround
 if(koonLane(p))return .023
 const a=terraceAt(p)
 if(!a)return
 const d=abs(p.z-koonZ)
 if(d>=verandah)return threshold
 if(d>=verandah-.42)return .436
 if(d>=verandah-.84)return .292
}
export function eastShelter(p:P,y=0){
 if(y>4.22||p.x<1500)return false
 return awnings.some(a=>underEaves(p,a))
}
export function streetFootprints(place:Place){
 townFootprints(place)
 for(const a of terraces)volumes(a,place)(0,a.d/2,a.w-.15,a.d,9.63)
}
export function eastVolumes(place:Place){
 townVolumes(place)
 gardenVolumes(place)
 beachVolumes(place)
 for(const q of gardenTrees)place(q.x,q.z,.584,.594,q.h*.43)
 for(const a of terraces){
  const {w,d,face}=a,s=gate-face,q=volumes(a,place)
  // Each front room with a walk-in doorway has a real floor, returns
  // and ceiling. Solid neighbouring houses share the same party wall.
  if(a.open){
   q(0,(d+7.62)*.5,w,d-7.62,9.99)
   q(0,3.81,w,7.62,9.99,3.88)
   for(const j of [-1,1]){
    q((w*.5-.094)*j,3.865,.186,7.75,4.21)
    q((w+1.92)*.25*j,.017,(w-1.92)*.5,.268,4.21)
    q(2.733*j,2.113,1.19,3.23,1.76)
   }
   q(0,6.034,3.262,1.044,1.68)
  }else q(0,d*.5-.066,w,d+.132,9.99)
  q(0,(verandah-face)*.5,w,face-verandah,9.19,3.79)
  for(const k of [-1,1]){
   q(k*(w*.5-.211),verandah-face+.152,.418,.41,3.94)
   q(k*(w+2.19)*.25,s,(w-2.19)*.5,.29,1.432)
   q(k*1.179,s,.312,.38,1.614)
   q(k*(w*.5-.081),s*.5,.152,-s,.914)
  }
  q(-2.68,s+.855,.556,.586,1.136)
  if(a.n%3!==1)q(2.39,s+1.59,.776,.79,1.239)
 }
}
