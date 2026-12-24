import {abs,clamp,dist,heading,lerp,min,mix,offset,P,Pose,smooth,wrap} from './math'
import {eastSpan,koonZ} from './katong'
import {rivoli} from './townPlan'

// The picture cars follow an agreed line through a closed set. The stunt
// driver still controls speed, lateral position, slides and launch timing.
// Distances and curvature are sampled in metres, never in render frames.
export type StripPoint=Pose&{s:number;t:number;v:number;width:number}
export type ShotPoint=StripPoint&{tangent:number;turn:number}
type Bend={s:number;sign:number;t:number;arc:number}
const at=(x:number,z:number)=>({x,z})
const dock=(p:P)=>p.x<1554&&abs(p.z+110)<26?eastSpan((p.x-1020)/534,true):0
export const terrace=(p:P)=>p.x>=1738&&p.x<=1936&&abs(p.z-koonZ)<7
function laneWidth(p:P){
 const width=6.41-4.27*(1-smooth(0,37,Math.max(0,1740-p.x,p.x-1934,abs(p.z-koonZ)-6)))
 return min(width,2.51+3.87*smooth(0,25,Math.abs(p.x-1740)+Math.abs(p.z-183)))
}
const interpolate=(a:StripPoint,b:StripPoint,u:number):StripPoint=>({
 x:lerp(a.x,b.x,u),z:lerp(a.z,b.z,u),y:lerp(a.y,b.y,u),
 yaw:a.yaw+wrap(b.yaw-a.yaw)*u,s:lerp(a.s,b.s,u),t:lerp(a.t,b.t,u),
 v:lerp(a.v,b.v,u),width:lerp(a.width,b.width,u)
})
export class Strip{
 points:StripPoint[]=[]
 bends:Bend[]=[]
 length=0
 duration=0
 constructor(public sea:boolean,readonly location?:{points:StripPoint[];bends:Bend[]}){
  if(location){
   this.points=location.points;this.bends=location.bends
   this.duration=this.points.at(-1)!.t;this.length=this.points.at(-1)!.s
   return
  }
  if(sea)this.launch()
  else this.street()
  const p=this.points
  for(let i=0;i<p.length;i++){
   const q=p[i],before=p[Math.max(0,i-2)],after=p[min(p.length-1,i+2)]
   q.yaw=heading(before,after)
   if(!sea)for(const b of this.bends){
    const d=Math.max(0,abs(q.s-b.s)-b.arc*.5)
    q.v=min(q.v,Math.sqrt((b.arc<22?11.7:15.3)**2+2*(q.s<b.s?10.93:8.71)*d))
    q.width=min(q.width,1.94+4.42*smooth(3,38,d))
   }
   if(!sea)q.v=min(q.v,Math.sqrt(7.4**2+18*(this.length-q.s)))
   if(i)this.duration+=2*(q.s-p[i-1].s)/(q.v+p[i-1].v)
   q.t=this.duration
  }
  for(const b of this.bends)b.t=this.sample(b.s,'s').t
 }
 private append(q:P){
  const p=this.points.at(-1)
  if(p){
   const n=dist(p,q)
   if(n<1e-6)return
   this.length+=n
  }
  const y=this.sea?-1.636:dock(q)+(terrace(q)?.023:0)
  this.points.push({...q,y,yaw:0,s:this.length,t:0,v:this.sea?29.7:38.7,width:this.sea?11.5:laneWidth(q)})
 }
 private line(q:P){
  const p=this.points.at(-1)
  if(!p){this.append(q);return}
  const n=Math.ceil(dist(p,q)/.84)
  for(let i=1;i<=n;i++)this.append(mix(p,q,i/n))
 }
 private street(){
  const v=[
   at(1058,-110),at(1554,-110),at(1554,78),at(1740,78),at(1740,koonZ),
   at(1934,koonZ),at(1934,461),at(1740,461),at(1740,185.6)
  ]
  this.line(v[0])
  for(let i=1;i<v.length-1;i++){
   const p=v[i],yaw=heading(v[i-1],p),turn=wrap(heading(p,v[i+1])-yaw)
   const sign=Math.sign(turn),radius=p.z===koonZ?12.96:17.984
   const entry=offset(p,yaw,-radius),centre=offset(entry,yaw,0,radius*sign)
   this.line(entry)
   const start=this.length
   for(let j=1;j<=72;j++)this.append(offset(centre,yaw+turn*j/72,0,-sign*radius))
   this.bends.push({s:(start+this.length)*.5,t:0,sign,arc:this.length-start})
  }
  this.line(v.at(-1)!)
 }
 private launch(){
  // Open strait, then through the centre spans of both East Coast bridges.
  let a=at(2090,907)
  this.append(a)
  const curve=(b:P,c:P,d:P)=>{
   const n=Math.ceil((dist(a,b)+dist(b,c)+dist(c,d))/.93)
   for(let j=1;j<=n;j++){
    const u=j/n,ab=mix(a,b,u),bc=mix(b,c,u),cd=mix(c,d,u)
    this.append(mix(mix(ab,bc,u),mix(bc,cd,u),u))
   }
   a=d
  }
  curve(at(1912,862),at(1752,935),at(1534,827))
  curve(at(1372,746),at(1285,673),at(1321,538))
  curve(at(1357,403),at(1350,372),at(1324,275))
  curve(at(1298,178),at(1186,149),at(1218,36))
  curve(at(1250,-77),at(1356,-161),at(1241,-230))
  curve(at(1195,-257.6),at(1159,-263),at(1089,-278))
 }
 private sample(n:number,key:'s'|'t'){
  const path=this.points
  let l=0,h=path.length-1
  while(l+1<h){
   const j=(l+h)>>1
   if(path[j][key]>n)h=j
   else l=j
  }
  const a=path[l],b=path[h]
  return interpolate(a,b,clamp((n-a[key])/(b[key]-a[key])))
 }
 at(t:number,bias=0):ShotPoint{
  const p=this.sample(t,'t'),a=this.sample(p.s-5,'s'),b=this.sample(p.s+5,'s')
  const turn=wrap(b.yaw-a.yaw),q=offset(p,p.yaw,0,p.width*bias)
  return {...p,...q,y:this.location||this.sea?p.y:dock(q)+(terrace(q)?.023:0),tangent:p.yaw,turn}
 }
}
// Keep pedestrians on the five-foot ways during a closed road take.
export function inPictureLane(p:P){
 const {x,z}=p
 if(x<1050||x>1942||z< -119||z>469)return false
 return z< -102&&x<1562||abs(x-1554)<7.822&&z<85||
  abs(z-78)<7.841&&x>1547&&x<1747||abs(x-1740)<7.785&&z>71||
  abs(z-koonZ)<3.444&&x>1737&&x<1938||abs(x-1934)<7.844&&z>169||
  abs(z-461)<7.765&&x>1734
}
export const roofPoint:Pose={x:rivoli.x-5.744,y:18.825,z:rivoli.z,yaw:2.618}
let sea:Strip|undefined,street:Strip|undefined
export const studioTrack=(id:number)=>id===0?(sea??=new Strip(true)):(street??=new Strip(false))
