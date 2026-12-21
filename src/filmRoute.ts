import {abs,at,clamp,cos,dist,dist2,heading,lerp,max,min,mix,offset,P,Pose,project} from './math'
import {signal,World} from './world'

type Spot={name:string;line:string;x:number;z:number;subject:{x:number;y:number;z:number};angle:number}
type Guide=[number,number]|[number,number,number]
type TripCard={name:string;en:string;hour:number;wet:number;copy:string;start:number;points:(Guide|Spot)[]}
const shutter=(x:number,z:number,name:string,line:string,u:number,y:number,v:number,angle:number):Spot=>({x,z,name,line,subject:{x:u,y,z:v},angle})
// Camera points use the same coordinate system as the city. The riders can
// move around a stop, so the optics are solved from the actual seat position.
export const outings:TripCard[]=[
 {name:'写给老街',en:'POSTMARKS',hour:16.24,wet:.132,start:660,
 copy:'从东岸车房出发，拐进坤成路，替阿嬷找回搬家前的那一排彩窗。',
 points:[
  [1731.72,327],[1731.72,228],
  shutter(1731.72,193,'老戏院','她说，沿着那个竖招牌一直走，转角有她爱看的电影。',1714.2,8.16,174.9,68),
  [1731.72,175.339,10.49],
  shutter(1766.4,175.339,'门楣上的花','那片蓝，比我手里这张旧相片还要亮。',1781.339,3.292,164.33,39),
  shutter(1802.61,175.339,'南洋午后','别忘了马路对面的风景。看，木百叶还开着。',1811,3.348,189.36,43),
  shutter(1900,175.339,'南屏雅苑','门口的那对红灯笼，还跟她小时候一样。',1959.68,5.294,176.5,24)
 ]},
 {name:'霓虹放映',en:'AFTER HOURS',hour:19.424,wet:.924,start:870,
 copy:'夜市的烟火气、如切的灯牌和最后一场电影。雨后反光是最好的布景。',
 points:[
  [1562.314,-80.21],
  shutter(1562.314,-42.21,'红灯笼','铁皮屋顶下面，天还没黑就有人排队了。',1590.72,4.065,-24.18,42),
  [1562.314,69.6,6.3],
  shutter(1662,69.6,'蓝色的黄昏','小店最后一盏灯亮起来了，往东看。',1680,5.3,42,50),
  [1748.334,69.6,14.8],
  shutter(1748.334,175.842,'街口','他们说这里的颜色，倒映在积水里才算完整。',1798.5,4.39,181.55,36),
  shutter(1748.334,197.25,'一张夜场票','看啊，招牌上还有光。给我拍一张横的。',1719.24,7.492,178.819,48)
 ]},
 {name:'跨海来信',en:'TWO BRIDGES',hour:18.511,wet:.467,start:1270,
 copy:'往西穿过芽笼桥，从海岸高架绕回东岸。让天际线在一卷底片里一点点变暗。',
 points:[
  [1518,-106.02],
  shutter(1349.44,-106.02,'向西','我第一次过这座桥，才知道这座城有多少种蓝。',714,62,57,36),
  shutter(1054.7,-106.02,'岛上的灯','再近一点。让屋顶和远处的大厦叠起来。',830,45,116,45),
  [1028.098,-106.02,12.663],
  shutter(1028.098,188.146,'水道','等一等，让水面和天空各占一半。',1438,9.47,202,59),
  [1028.098,270.988,9.821],
  shutter(1368.671,270.988,'回到东岸','朝前看，这次我们把东岸的夜色也带回去。',1830,33.75,298,29)
 ]}
]
export type OutingLog={paint:number;best:number[];runs:number[];good:number[]}
export const scooterPaint=[0,1,2,7,8,9]
const number=(v:unknown,hi:number)=>Number.isInteger(v)?clamp(v as number,0,hi):0
export function readOutings(o?:Partial<OutingLog>|null):OutingLog{
 const scores=(a:unknown,hi:number)=>outings.map((_,i)=>number(Array.isArray(a)?a[i]:0,hi))
 return {paint:scooterPaint.includes(o?.paint??-1)?o!.paint!:0,best:scores(o?.best,400),runs:scores(o?.runs,99999),good:scores(o?.good,4)}
}
export type Mark=Spot&{s:number;yaw:number}
type Bend={start:number;end:number;speed:number}
type Light={s:number;x:number;z:number;vertical:boolean}
export class StreetCurve{
 points:P[]=[]
 along:number[]=[]
 stops:Mark[]=[]
 slow:Bend[]=[]
 get end(){return this.along.at(-1)!}
 constructor(waypoints:(Spot|Guide)[]){
  const corners=waypoints.map(q=>Array.isArray(q)?at(q[0],q[1]):at(q.x,q.z))
  const add=(p:P)=>{
   const n=this.points.length
   if(n&&dist2(p,this.points[n-1])<1e-7)return
   this.along.push(n?this.end+dist(this.points[n-1],p):0)
   this.points.push(p)
  }
  for(let i=0;i<corners.length;i++){
   const q=waypoints[i],p=corners[i],last=corners[i-1]
   const r=Array.isArray(q)?q[2]:0
   if(!r){
    add(p)
    if(!Array.isArray(q))this.stops.push({...q,s:this.end,yaw:heading(last,p)})
    continue
   }
   const a=offset(p,heading(p,last),r),b=offset(p,heading(p,corners[i+1]),r)
   add(a)
   const start=this.end
   // A cubic circular arc keeps curvature continuous through the mid-turn.
   const v=mix(a,p,.55228475),u=mix(b,p,.55228475)
   for(let j=1;j<=20;j++){
    const k=j/20
    add(mix(mix(mix(a,v,k),mix(v,u,k),k),mix(mix(v,u,k),mix(u,b,k),k),k))
   }
   this.slow.push({start,end:this.end,speed:Math.sqrt(4.86*r)})
  }
 }
 point(d:number){
  const a=this.points,s=this.along
  let j=1
  while(j<s.length-1&&s[j]<d)j++
  const q=a[j-1],p=a[j]
  return {...mix(q,p,clamp((d-s[j-1])/(s[j]-s[j-1]))),yaw:heading(q,p)}
 }
 project(p:P,low=0,high=this.end){
  let d=Infinity,s=low
  for(let i=1;i<this.points.length;i++){
   if(this.along[i-1]>high||this.along[i]<low)continue
   const a=this.points[i-1],b=this.points[i]
   const u=project(p,a,b),c=mix(a,b,u)
   const dd=dist2(c,p)
   if(dd>=d)continue
   d=dd;s=lerp(this.along[i-1],this.along[i],u)
  }
  return {s:clamp(s,low,high),d:Math.sqrt(d)}
 }
 pose(w:World,s:number):Pose{
  const q=this.point(s)
  return {...q,y:w.ground(q)}
 }
}

export class FilmRoute extends StreetCurve{
 lights:Light[]=[]
 constructor(public trip:TripCard,w:World){
  super(trip.points)
  for(const n of w.road.nodes){
   if(n.x<987||!n.signal)continue
   const near=this.project(n)
   if(near.d>18.91||near.s>this.end-3||near.s<15)continue
   const q=this.point(max(0,near.s-21))
   this.lights.push({s:near.s-19.639,x:n.x,z:n.z,vertical:abs(cos(q.yaw))>.693})
  }
  this.lights.sort((a,b)=>a.s-b.s)
 }
 speed(at:number){
  let v=this.trip===outings[2]?20.12:13.21
  for(const a of this.slow)if(at<a.end+1)v=min(v,Math.sqrt(a.speed*a.speed+7.2*max(0,a.start-at-3.35)))
  if(this.trip===outings[0]&&at>155)v=min(v,8.07)
  return v
 }
 halt(at:number,t:number,v:number){
  for(const a of this.lights){
   const d=a.s-at
   if(d<0||d>92)continue
   const arrival=t+d/max(1.77,v)
   const amber=(u:number)=>{
    const phase=signal(a.x,a.z,u)
    return a.vertical?phase>9.36:phase<11||phase>20.42
   }
   // Keep braking all the way to the line. Using current distance to
   // re-evaluate whether to brake lets the controller release too early.
   if(amber(t)||amber(t+min(2.84,arrival-t))||amber(arrival)&&v>1.73)return d
  }
  return Infinity
 }
}
