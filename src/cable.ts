import {abs,clamp,dist2,lerp,max,min,mod,P,Pose,sin,smooth} from './math'
import {starLand,stationX,summit} from './star'

export const ridge=summit+.14
export const cabins=[
 {name:'港湾城',en:'Harbour',z:874,y:.14,tip:'环岛高架上方，看晚高峰的车灯汇成一条河。'},
 {name:'雨铃山',en:'Rain Bell',z:1331,y:ridge,tip:'下车往东上露台。天气好的时候能看见整个海湾。'},
 {name:'月贝滩',en:'Moon Shell',z:1766,y:.14,tip:'南边就是海。沿着木栈道向东，到水上俱乐部。'}
]
export const cableDoor=(id:number):Pose=>({x:stationX+12.26,z:cabins[id].z,y:cabins[id].y,yaw:-Math.PI/2})
export const cableMap=cabins.map((a,i)=>({...cableDoor(i),name:'云带缆车 · '+a.name}))
export const stationNear=(p:P&{y?:number})=>cableMap.findIndex(v=>dist2(p,v)<22**2&&abs(v.y-(p.y??v.y))<7)
export const ropeWidth=4.6
export const hanger=3.34
// Heights are measured at the cabin floor. The turnarounds are level.
const ports=[
 [[875,.46],[954,42],[1111,73],[1238,78],[1324,ridge+.32]],
 [[1338,ridge+.32],[1403,81],[1576,74],[1675,43],[1765,.46]]
] as const
export const spans=ports.map((row,line)=>row.map(([z,y],i)=>({
 z,y,i,line,x:stationX,base:z<884?.14:z<1206?-1.73:starLand(stationX,z)
})))
export function floorAt(line:number,t:number){
 const chain=spans[line],z=lerp(chain[0].z,chain[4].z,clamp(t))
 let n=0
 while(n<3&&chain[n+1].z<z)n++
 const a=chain[n],b=chain[n+1],d=b.z-a.z,u=(z-a.z)/d
 // Shallow parabolic approximation of a catenary. Wheel housings conceal the change in
 // slope at each pylon. Cabins hang from a vertical pin below this line.
 const sag=.000284*d*d
 return {z,y:lerp(a.y,b.y,u)-4*sag*u*(1-u),pitch:Math.atan((b.y-a.y-4*sag*(1-2*u))/d)}
}
export const waitTime=6.4,travelTime=38.6,halfPeriod=waitTime+travelTime
export const cabinCount=10,interval=halfPeriod*2/cabinCount
function trolley(t:number){
 const k=.091,u=clamp(t)
 return u<k?u*u/(2*k*(1-k)):u>1-k?1-(1-u)**2/(2*k*(1-k)):(u-k*.5)/(1-k)
}
export function gondola(line:number,i:number,clock:number){
 const t=mod(clock+interval*i,halfPeriod*2)
 const to=t<halfPeriod?1:0,dir=to?1:-1,age=mod(t,halfPeriod)
 const u=trolley((age-waitTime)/travelTime)
 const release=smooth(.82,2.31,age)
 const t0=to?u:1-u
 const shift=1-2*release
 const q=floorAt(line,t0)
 const rolling=Math.pow(max(0,sin(Math.PI*u)),.4)
 return {...q,x:stationX+ropeWidth*dir*shift,z:q.z-dir*1.2*sin(Math.PI*release),
  yaw:to?Math.PI:0,dir,u,age,stop:line+to,from:line+1-to,
  roll:sin(i*3.63+clock*1.13)*.043*rolling,
  door:max(1-smooth(.35,.83,age),smooth(halfPeriod-.78,halfPeriod,age),smooth(2.32,3.14,age)*(1-smooth(waitTime-1.39,waitTime-.26,age)))}
}
export function timetable(from:number,to:number,clock:number){
 const line=min(from,to),dir=to>from?1:-1
 let id=0,wait=Infinity
 for(let i=0;i<cabinCount;i++){
  const q=gondola(line,i,clock)
  const elapsed=q.age+(dir===q.dir?0:halfPeriod)
  // Require an open door for at least one second before departure.
  const time=mod(3.717-elapsed,2*halfPeriod)
  if(time<wait){wait=time;id=i}
 }
 return {line,id,wait}
}
export class CableRide{
 line:number;id:number;wait:number
 elapsed=0;view=0;seated=false;progress=0;done=false
 constructor(public from:number,public to:number,public start:number){
  if(from<0||to<0||from>=cabins.length||to>=cabins.length||abs(to-from)!==1)throw new Error('Choose adjacent cable stations')
  const v=timetable(from,to,start)
  this.line=v.line;this.id=v.id;this.wait=v.wait
 }
 get clock(){return this.start+this.elapsed}
 get car(){return gondola(this.line,this.id,this.clock)}
 get target(){return cabins[this.to]}
 get here(){return cabins[this.from]}
 get sign(){return this.to>this.from?1:-1}
 get stop(){return this.wait+halfPeriod-3.717}
 get remaining(){return max(0,this.stop-this.elapsed)}
 get phase(){return !this.seated?'候车':this.remaining<3?'进站':this.progress<.0001?'关门':'运行'}
 // The cabin is selected before the player boards. It stays on the same
 // rope as the rest of the fleet, including when the timetable speeds up.
 step(dt:number){
  if(this.done)return cableDoor(this.to)
  this.elapsed=min(this.stop+.22,this.elapsed+dt)
  const q=this.car
  if(this.elapsed>=this.wait)this.seated=true
  this.progress=this.elapsed>=this.stop?1:this.seated?q.u:0
  if(this.elapsed>=this.stop+.22){
   this.done=true
   return cableDoor(this.to)
  }
  if(!this.seated)return {x:stationX-this.sign*(ropeWidth+2.05),z:spans[this.line][this.sign===1?0:4].z,y:this.here.y,yaw:this.sign*Math.PI/2}
  return {x:q.x,y:q.y+.118,z:q.z,yaw:this.sign>0?Math.PI:0}
 }
}
export type Obstacle=(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void
export function ropeVolumes(add:Obstacle){
 for(const span of spans)for(const a of span.slice(1,-1)){
  add(a.x,a.z,2.98,3.51,a.y+hanger+1.23)
  add(a.x,a.z,12.03,2.11,a.y+hanger+1.33,a.y+hanger-.76)
 }
 for(const [i,s] of cabins.entries()){
  const size=i===1?25.4:15.4
  for(const side of [-1,1]){
   add(stationX+side*11.22,s.z,5.55,size,s.y+6.7,s.y+5.86)
   for(const k of [-1,1])add(stationX+side*9.93,s.z+k*(size*.5-1.12),.61,.74,s.y+6.51)
   add(stationX+side*11.73,s.z+size*.5-2.32,2.61,1.29,s.y+2.53)
  }
  for(const z of i===1?[1324,1338]:[i?1765:875]){
   // Ground separator and suspended machinery are separate. Between them
   // the cabin must pass freely, including at the ends of its rail.
   add(stationX,z,12.421,3.93,s.y+.259)
   add(stationX,z,13.288,.791,s.y+4.454,s.y+3.74)
  }
 }
}
