import {clamp,lerp,sin,cos,smooth} from '../math'
import {dwell,halfGauge,railOrder,stations,type Direction,type RailService} from '../rail'

// Proposed 2070 express alignments, in metres on the island plane. Station
// positions use the nearest viable straight section over each district.
// A control point can lock the level, designate a stop or limit turn lead-in.
type Point=[number,number,number?,number?,number?]
const lines:Point[][]=[
 [
  [-1103.2,374,33],
  [-889.4636,115.81688,33,0],
  [-591.79722,-243.74954,42,6],
  [-435.12658,-433],
  [-199,-345],
  [-455,-100],
  [-666,256,61],
  [-220,514],
  [188,774,48],
  [338,950],
  [331,1136,37,1],
  [326.71,1250],
  [621,1381],
  [1260,1113,31],
  [1765,764,26,7],
  [2255,425.36634],
  [2730,-291],
  [3180,-744,38],
  [4440,-1037],
  [5563,-1250],
  [7810,-1900],
  [10060,-2410,26],
  [11950,-3320],
  [13487,-4144,22],
  [14230,-5530,19],
  [14862,-7141,28],
  [15184,-7908,28,2],
  [15251.17,-8068,28]
 ],[
  [-3637,1905.5,74],
  [-3468,1935,74,4],
  [-3130,1994,74],
  [-2847,1988],
  [-2148,1514,41],
  [-1411,1487],
  [-1005,1471,60],
  [-997,1272],
  [-970,1054,60,undefined,73],
  [-708,1035,60,3],
  [-539,1022.744],
  [-234,1211],
  [-100,979,58,8],
  [20.138,771],
  [369,904,57],
  [873,1111],
  [1562,823,52],
  [2189,-457],
  [2604,-1064,39],
  [4445,-1037,51],
  [5077,-1238,47],
  [5500,-1576.18,47],
  [6061,-1948,47,9],
  [6457,-2210.5],
  [6542,-1778,34],
  [6780,-1728,31],
  [9567,-2490,31,5],
  [9754,-2541.13,31]
 ]
]
type Arc={s:number,x:number,z:number,r:number,angle:number}
export class Alignment{
 readonly arcs:Arc[]=[]
 readonly heights:{s:number,y:number}[]=[]
 readonly stops:number[]=[]
 length=0
 constructor(line:Point[]){
  let x=line[0][0],z=line[0][1]
  const straight=(a:number,b:number)=>{
   const span=Math.hypot(a-x,b-z)
   if(span>1e-6)this.arcs.push({x,z,s:this.length,r:0,angle:Math.atan2(b-z,a-x)})
   this.length+=span
   x=a;z=b
  }
  for(let i=0;i<line.length;i++){
   const [u,v,h,id,limit]=line[i]
   let s:number
   if(!i||i===line.length-1||id!==undefined){
    straight(u,v)
    s=this.length
    if(id!==undefined)this.stops[id]=s
   }else{
    const [ax,az]=line[i-1],[bx,bz]=line[i+1]
    const a=Math.atan2(v-az,u-ax),b=Math.atan2(bz-v,bx-u)
    const turn=Math.atan2(sin(b-a),cos(b-a)),slope=Math.tan(turn*.5)
    const l=Math.hypot(u-ax,v-az),r=Math.hypot(bx-u,bz-v)
    const lead=Math.min(.485*l,.485*r,limit??Infinity,Math.abs(slope)*(l+r<800?350:760))
    straight(u-lead*cos(a),v-lead*sin(a))
    s=this.length
    if(lead>1e-6){
     const radius=lead/slope,span=radius*turn
     this.arcs.push({x,z,s,r:radius,angle:a})
     this.length+=span;s+=span/2
     x=u+lead*cos(b);z=v+lead*sin(b)
    }
   }
   if(h!==undefined){
    if(id!==undefined)this.heights.push({s:s-46,y:h})
    this.heights.push({s:id===undefined?s:s+46,y:h})
   }
  }
 }
 at(s:number,lateral=0){
  const arcs=this.arcs,heights=this.heights
  let j=0,k=arcs.length
  while(j+1<k){
   const i=(j+k)>>1
   if(arcs[i].s>s)k=i
   else j=i
  }
  const a=arcs[j],d=s-a.s,r=a.r,angle=a.angle+(r?d/r:0)
  const x=a.x+(r?r*(sin(angle)-sin(a.angle)):d*cos(angle))-lateral*sin(angle)
  const z=a.z+(r?r*(cos(a.angle)-cos(angle)):d*sin(angle))+lateral*cos(angle)
  let i=1
  while(i<heights.length-1&&s>heights[i].s)i++
  const start=heights[i-1],end=heights[i]
  const y=lerp(start.y,end.y,smooth(start.s,end.s,s))
  return {x,y,z,angle,r}
 }
}
export const alignments=lines.map(v=>new Alignment(v))
// Test a pier against the lower guideway, including curved sections and
// the 12 m running envelope at platforms. All arcs subtend less than pi.
// Project onto each primitive analytically to keep the check independent
// of tessellation and of the order in which terrain tiles stream in.
export function pierClear(path:Alignment,p:{x:number,y:number,z:number},extra=0){
 for(const line of alignments){
  if(line===path)continue
  for(let j=0;j<line.arcs.length;j++){
   const {x,z,r,s,angle}=line.arcs[j],len=(line.arcs[j+1]?.s??line.length)-s
   const dx=p.x-x,dz=p.z-z
   if(Math.abs(dx)>len+15+extra||Math.abs(dz)>len+15+extra)continue
   const f=dx*cos(angle)+dz*sin(angle),t=dz*cos(angle)-dx*sin(angle)
   let u=r?r*Math.atan2(f/r,1-t/r):f
   if(u<0||u>len){
    const e=line.at(s+len)
    u=dx*dx+dz*dz<(e.x-p.x)**2+(e.z-p.z)**2?0:len
   }
   const b=line.at(s+u),safety=(line.stops.some(v=>Math.abs(v-s-u)<43)?14:6.45)+extra
   if(b.y<p.y&&Math.abs(b.x-p.x)**2+Math.abs(b.z-p.z)**2<safety**2)return false
  }
 }
 return true
}
export const stops=stations.map(station=>{
 const line=alignments[station.line],s=line.stops[station.id]
 return {...station,s,...line.at(s)}
})
// Bound lateral acceleration in the tight river bends. Solve speed in two
// passes so a train starts braking *before* entering the turn. Integrate
// constant acceleration on each interval to avoid speed steps at the joins.
function trajectory(path:Alignment,a:number,b:number){
 const d=Math.abs(b-a),n=Math.ceil(d/7),ds=d/n,dir=Math.sign(b-a)
 const speed=new Float64Array(n+1),time=new Float64Array(n+1)
 const accel=2.21,step=2*accel*ds
 for(let i=1;i<n;i++){
  const {r}=path.at(a+dir*i*ds)
  speed[i]=Math.min(speed[i-1]+step,r?2.63*Math.abs(r):85**2)
 }
 for(let i=n-1;i>0;i--)speed[i]=Math.min(speed[i],speed[i+1]+step)
 let peak=0
 for(let i=1;i<=n;i++){
  speed[i]=Math.sqrt(speed[i])
  peak=Math.max(peak,speed[i])
  time[i]=time[i-1]+2*ds/(speed[i-1]+speed[i])
 }
 function motion(t:number){
  let j=0,k=n
  while(j+1<k){
   const i=(j+k)>>1
   if(time[i]>t)k=i
   else j=i
  }
  const dt=t-time[j],v=lerp(speed[j],speed[k],clamp(dt/(time[k]-time[j])))
  return {x:a+dir*(ds*j+.5*(speed[j]+v)*dt),speed:v}
 }
 return {duration:time[n],motion,accel,peak,ramp:peak/accel}
}
export const serviceList:RailService[]=[0,1,2,3].map(id=>{
 const line=id>>1,dir:Direction=id%2?-1:1,path=alignments[line]
 const order=railOrder[line].slice()
 const xs=[36,...order.map(i=>path.stops[i]),path.length-36]
 if(dir<0){xs.reverse();order.reverse()}
 let start=0
 const legs=xs.slice(1).map((b,i)=>{
  const a=xs[i],{duration,...profile}=trajectory(path,a,b)
  const arrive=start+duration
  const leg={...profile,a,b,start,arrive}
  start=arrive+dwell
  return leg
 })
 return {id,dir,line,phase:[3,11,17,6][id],order,legs,end:legs.at(-1)!.arrive,z:-dir*halfGauge}
})
export const nightCentre=stops[5].s-1330

// Offsets along and across the station. Shafts land in public plazas or
// on road verges. The player's return point is in front of the lift.
const accesses=[
 [23.5,23],[23.5,17],[23.5,-26],[-23.5,38],[-23.5,-44],
 [-23.5,17],[-23.5,-17.75],[-23.5,23],[-23.5,-17],[-23.5,-14]
]
export const trainOrder=railOrder.flat()
export const trainDoors=stops.map(({angle,s,line,id,name,english,code})=>{
 const [dx,dz]=accesses[id],axis=alignments[line]
 const foot=axis.at(s+dx,dz),sign=Math.sign(dx)
 const {x,z}=axis.at(s+dx-5.4*sign,dz)
 const yaw=angle+sign*Math.PI/2
 const spot={x,z,id:'train='+(1+trainOrder.indexOf(id)),title:code+' · '+name,en:english+' · '+(line?'Coast':'Equator')+' Express',
  yaw,tilt:.165,mode:'foot' as const,group:'高架'}
 return {dx,dz,foot,spot}
})
export const trainStops=trainOrder.map(id=>trainDoors[id].spot)
export const railSigns=[
 ...stops.map(s=>s.code+'  '+s.english.toUpperCase()),
 ...stops.map(s=>s.name),
 'CHINATOWN    •    CHANGI','FABER    •    EAST COAST',
 'CHANGI','CHINATOWN','EAST COAST','MT  FABER','EXIT','MRT','BOARDING','PLATFORM','E / R','TICKETS',
 'EXPRESS','2070','EQUATOR','COAST','赤 道 线','海 岸 线','上 行','下 行','出口  EXIT','MRT   ↑', ...stops.flatMap(s=>[s.code,s.english.toUpperCase()])
]
