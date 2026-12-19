import {P,Pose,abs,at,clamp,cos,dist2,min,mod,offset,sin} from './math'

export const lineNumber=36,coachModel=8
export const bodyOffsets=[-4.63,-2.37,0,2.37,4.63]
export const wheelRadius=.483
// The lane of travel lies on the left of the clockwise loop. Four quarter
// circles retain arc length and heading through the intersections.
const r=23.8,half=Math.PI/2
const x0=-907.44,x1=1027.44,z0=-472.44,z1=-102.56
const w=x1-x0-2*r,h=z1-z0-2*r,bend=r*half
const east=w+bend,south=east+h+bend,west=south+w+bend
export const lapLength=west+h+bend
type Piece=Pose&{s:number;length:number;curve:boolean}
const leg=(s:number,length:number,x:number,z:number,yaw:number,curve=false):Piece=>({s,length,x,z,y:0,yaw,curve})
export const pieces=[
 leg(0,w,x0+r,z0,half),
 leg(w,bend,x1-r,z0,half,true),
 leg(east,h,x1,z0+r,Math.PI),
 leg(east+h,bend,x1,z1-r,Math.PI,true),
 leg(south,w,x1-r,z1,-half),
 leg(south+w,bend,x0+r,z1,-half,true),
 leg(west,h,x0,z1-r,0),
 leg(west+h,bend,x0,z0+r,0,true)
]
export function linePose(s:number):Pose{
 const d=mod(s,lapLength),p=pieces.find(a=>a.s+a.length>d)||pieces[0]
 const u=d-p.s
 if(!p.curve)return {...offset(p,p.yaw,u),yaw:p.yaw,y:0}
 const yaw=p.yaw+u/r
 return {...offset(p,p.yaw,r*sin(u/r),r*(1-cos(u/r))),yaw,y:0}
}
export const toProgress=(p:P,i:number)=>{
 const a=pieces[i],dx=p.x-a.x,dz=p.z-a.z
 return a.s+clamp(sin(a.yaw)*dx-cos(a.yaw)*dz,0,a.length)
}
export function onLine(p:P,margin=3.4){
 if(p.x<x0-margin||p.z<z0-margin||p.x>x1+margin||p.z>z1+margin)return false
 return (p.x<x0+r&&p.z<z0+r||p.x>x1-r&&p.z<z0+r||p.x<x0+r&&p.z>z1-r||p.x>x1-r&&p.z>z1-r)
  ||min(abs(p.x-x0),abs(p.x-x1),abs(p.z-z0),abs(p.z-z1))<margin
}
function stop(leg:number,x:number,z:number,name:string,label:string,plate:number){
 const s=toProgress(at(x,z),leg),q=linePose(s)
 const platform=offset(q,q.yaw,0,-5.653),wait=offset(q,q.yaw,4.16,-4.312)
 return {...q,s,name,label,plate,platform,wait}
}
export const stops=[
 stop(0,-838,0,'乌节西','ORCHARD WEST',0),
 stop(0,-609,0,'史各士路口','SCOTTS RD',12),
 stop(0,-279,0,'乌节商廊','ORCHARD GALLERIA',0),
 stop(0,92,0,'小印度','LITTLE INDIA',1),
 stop(0,506,0,'惹兰勿刹','JALAN BESAR',22),
 stop(0,741,0,'樟宜穹顶','CHANGI DOME',8),
 stop(2,0,-191,'花园市集','BAY GARDENS',17),
 stop(4,699,0,'擎天树','SUPERTREE WALK',17),
 stop(4,326,0,'海湾舫','BAYFRONT',4),
 stop(4,-84,0,'滨海艺术区','ESPLANADE',4),
 stop(4,-435,0,'牛车水','CHINATOWN',13),
 stop(4,-807,0,'克拉码头','CLARKE QUAY',13)
]
export type BusStop=typeof stops[number]
export const stopNear=(p:P,r=7.91)=>stops.findIndex(a=>dist2(p,a.wait)<r*r)
export function atPlatform(p:P,margin=0){
 return stops.some(a=>{
  if(dist2(p,a.platform)>(10+margin)**2)return false
  const x=p.x-a.platform.x,z=p.z-a.platform.z
  return abs(x*sin(a.yaw)-z*cos(a.yaw))<7.55+margin&&abs(x*cos(a.yaw)+z*sin(a.yaw))<2.17+margin
 })
}
export function platformVolumes(put:(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void){
 for(const stop of stops){
  const {platform:q,yaw}=stop,side=abs(cos(yaw))<.5
  const piece=(f:number,l:number,w:number,d:number,height:number,clearance?:number)=>{
   const p=offset(q,yaw,f,-l)
   put(p.x,p.z,side?w:d,side?d:w,height,clearance)
  }
  piece(0,0,12.51,3.63,3.79,3.06)
  piece(0,1.24,11.62,.13,3.3)
  piece(-4.61,.31,.32,2.19,3.24)
  piece(-.31,.558,4.88,.59,1.12)
  piece(5.42,-.733,.214,.216,3.19)
 }
}
export const linePoints=Array.from({length:Math.ceil(lapLength/5)+1},(_,i)=>linePose(min(lapLength,i*5)))

export function approachPath(p:P,a:BusStop){
 let d=31**2,best=-1,end=Math.floor(a.s/5)
 for(let i=Math.max(0,end-123);i<=end;i++){
  const v=dist2(p,linePoints[i])
  if(v<d){best=i;d=v}
 }
 if(best<0)return null
 const route:P[]=[at(p.x,p.z)]
 for(let i=best+2;i<end;i+=2)route.push(linePoints[i])
 route.push(a)
 return route
}
