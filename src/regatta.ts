import {at,clamp,cos,dist,dist2,heading,lerp,max,min,mix,mod,P,sin,wrap} from './math'
import {first,last,north,south} from './star'
import {spans} from './cable'
import {touchesSailboat} from './roadstead'

import {offDock} from './jetty'
export {skiPort,launchBay,walkSki} from './jetty'
export const courseNames=['月贝冲浪杯','帆影追逐','环岛长航','空中花式','自由玩水']
export const skiNames=['蓝火','日食','薄荷','金枪鱼']
export const pilotNames=['林岚','泽宇','美琪','鲁本']
export const waters=(hash:string)=>{
 const m=/^#wake(?:=([0-4]))?$/.exec(hash)
 return !m?-1:Number(m[1]||0)
}
// Leave the swimmers' yellow buoys on the landward side and a strip of
// open water outside their sector. The launch basin is west of the nets.
export function skiWater(p:P,r=1.34){
 const x=p.x,z=p.z
 if(z<949+r||z>2382-r||x< -1203+r||x>1504-r)return false
 if(x>=first-r&&x<=last+r&&z>north(x)-r&&z<south(x)+r)return false
 if(x> -433-r&&x<784+r&&z>1780&&z<south(x)+111+r)return false
 if(offDock(p,r)||touchesSailboat(p,r))return false
 for(const m of spans[0])if(m.base<0&&dist2(p,m)<(2.34+r)**2)return false
 return true
}
type Knot=[number,number]
type Def={loop:Knot[];count:number;ramps:number[];laps:number;radius:number;hint:string}
export const circuits:Def[]=[
 {loop:[
   [-254,2092],[-126,2051],[48,2140],[204,2099],[324,2178],[351,2250],[277,2314],[83,2325],
   [-15,2255],[-165,2287],[-308,2254],[-376,2166],[-348,2123]
  ],count:13,ramps:[1,4,8,11],laps:2,radius:23.6,hint:'顺着蓝旗绕两圈。起跳后按住花式键，落水前松开。'},
 {loop:[
   [1065,1871],[1089,1748],[1132,1655],[1236,1594],[1376,1605],[1429,1702],[1352,1792],
   [1276,1754],[1250,1679],[1208,1635],[1144,1682],[1113,1753],[1195,1856],[1270,1900],[1220,1977],[1101,1980]
  ],count:19,ramps:[1,5,14],laps:2,radius:14.42,hint:'双桅船之间有两道急弯。提前松油门，轻按刹车收紧转向。'},
 {loop:[
   [-550,1977],[-338,2146],[-82,2111],[124,2202],[287,2184],[482,2266],[706,2154],
   [988,1954],[1066,1750],[1082,1548],[982,1343],[771,1193],[606,1175],[377,1117],
   [195,1139],[13,1042],[-186,1128],[-392,1054],[-567,1141],[-713,1320],[-805,1509],
   [-757,1695],[-625,1838]
  ],count:43,ramps:[1,4,7,11,15,20,25,30,35,40],laps:1,radius:29.293,hint:'从南岸出发，绕东岬、穿过桥洞和缆车，回到出发点。'}
]
export type RaceGate=P & {yaw:number;r:number;s:number}
export type RailPoint=P&{s:number;yaw:number}
export type Kicker=P & {yaw:number;span:number;run:number;rise:number;launch:number;id:number}
const tangent=(a:P,b:P,c:P)=>{
 const leading=dist(a,b),trailing=dist(b,c)
 const scale=.956/(leading+trailing)
 return at(((b.x-a.x)/leading*trailing+(c.x-b.x)/trailing*leading)*scale,
  ((b.z-a.z)/leading*trailing+(c.z-b.z)/trailing*leading)*scale)
}
function section(a:P,b:P,c:P,d:P,x:number){
 const l=dist(b,c),u=tangent(a,b,c),v=tangent(b,c,d)
 const k=x*x*(3-2*x),m=x*(x-1)*(x-1)*l,n=x*x*(x-1)*l
 return at(lerp(b.x,c.x,k)+u.x*m+v.x*n,lerp(b.z,c.z,k)+u.z*m+v.z*n)
}
export function makeKicker(p:P,yaw:number,id:number,high=false):Kicker{
 return {...p,yaw,span:high?15.143:13.243,run:high?19:14.3,rise:high?5.224:2.54,launch:high?9.62:6.76,id}
}
export const forward=(a:P&{yaw:number},p:P)=>(p.x-a.x)*sin(a.yaw)-(p.z-a.z)*cos(a.yaw)
export const rightOf=(a:P&{yaw:number},p:P)=>(p.x-a.x)*cos(a.yaw)+(p.z-a.z)*sin(a.yaw)
export class Course{
 line:RailPoint[]=[]
 gates:RaceGate[]=[]
 jumps:Kicker[]=[]
 length=0
 step=2
 def:Def
 constructor(public id:number,def=circuits[id]){
  const v=def.loop.map(([x,z])=>at(x,z))
  this.def=def
  const dense=[{...v[0],s:0}]
  const point=(j:number)=>v[mod(j,v.length)]
  for(let i=0;i<v.length;i++){
   const a=point(i-1),b=point(i),c=point(i+1),d=point(i+2)
   const steps=Math.ceil(dist(b,c)/1.31)
   for(let j=1;j<=steps;j++){
    const q=section(a,b,c,d,j/steps)
    this.length+=dist(dense[dense.length-1],q)
    dense.push({...q,s:this.length})
   }
  }
  const count=Math.ceil(this.length/1.64)
  this.step=this.length/count
  for(let j=0,i=0;j<count;j++){
   const s=j*this.step
   while(dense[i+1].s<s)i++
   const p=dense[i],q=dense[i+1]
   this.line.push({...mix(p,q,(s-p.s)/(q.s-p.s)),s,yaw:0})
  }
  this.line.forEach((q,i)=>q.yaw=heading(this.line[mod(i-1,count)],this.line[(i+1)%count]))
  for(let j=0;j<def.count;j++){
   const s=(j+1)*this.length/def.count
   this.gates.push({...this.at(s),r:def.radius,s})
  }
  for(const n of def.ramps){
   const mark=(n-.547)*this.length/def.count
   const a=this.at(mark)
   this.jumps.push(makeKicker(a,a.yaw,n))
  }
 }
 get total(){return this.def.laps*this.length}
 at(s:number,right=0):RailPoint{
  const u=mod(s,this.length)/this.step,i=Math.floor(u)%this.line.length
  const p=this.line[i],q=this.line[(i+1)%this.line.length]
  const h=u-Math.floor(u),yaw=p.yaw+wrap(q.yaw-p.yaw)*h
  return {x:lerp(p.x,q.x,h)+cos(yaw)*right,z:lerp(p.z,q.z,h)+sin(yaw)*right,yaw,s}
 }
 // Search a short interval in arclength, never the whole lake. Parallel
 // strands and a close return behind the start cannot earn extra progress.
 follow(p:P,prior:number,range=24){
  const j=Math.round(prior/this.step),n=Math.ceil(range/this.step),len=this.line.length
  let d=Infinity,best=j
  for(let k=j-n;k<=j+n;k++){
   const q=this.line[mod(k,len)],gap=dist2(p,q)
   if(gap<d){d=gap;best=k}
  }
  const i=mod(best,len),q=this.line[i],du=forward(q,p)
  return this.step*best+clamp(du,-this.step,this.step)
 }
}
export const courses=circuits.map((_,i)=>new Course(i))
export const stuntBowl={x:-924,z:1707}
// The outer eight ramps form a training loop. Two crossing kickers are
// only accessible to riders who cut through the centre of the bowl.
export const stuntLoop=new Course(3,{
 loop:Array.from({length:12},(_,i)=>[stuntBowl.x+151*cos(i*Math.PI/6),stuntBowl.z-153*sin(i*Math.PI/6)]),
 count:8,ramps:[1,2,3,4,5,6,7,8],laps:0,radius:32,hint:''
})
export const circus:Kicker[]=[
 ...stuntLoop.jumps.map((r,i)=>makeKicker(r,r.yaw,i,true)),
 makeKicker({x:-934,z:1679},.393,8,true),
 makeKicker({x:-905,z:1768},-2.748,9,true)
]
export const loopStart={...stuntLoop.at(-15),y:-1.73}
export const allJumps=[...circus,...courses.flatMap(c=>c.jumps)]
