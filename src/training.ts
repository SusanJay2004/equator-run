import {abs,at,clamp,cos,dist,dist2,heading,max,min,offset,P,Pose,round,sin,TAU,wrap} from './math'

export type Bay=P&{yaw:number}
export type Lesson={title:string;task:string;car:number;reverse:boolean;end:Bay;parts:[number,number][];width:number;length:number;par:number}
const bay=(x:number,z:number,yaw=0):Bay=>({x,z,yaw})
const turn=Math.PI/2
export const lessons:Lesson[]=[
 {title:'晨班第一辆',task:'直行入库',car:0,reverse:false,end:bay(323.21,519.686),parts:[[23.72,0]],width:4.26,length:7.872,par:11},
 {title:'后视镜',task:'直线倒车',car:5,reverse:true,end:bay(355.302,616.113),parts:[[21.32,0]],width:4.077,length:7.56,par:12},
 {title:'斜角来客',task:'左转 45°',car:2,reverse:false,end:bay(298.182,519.118,-turn*.5),parts:[[9.87,0],[5.856,-turn*.5],[6.77,0]],width:3.873,length:7.082,par:14},
 {title:'最后的车位',task:'倒车右转',car:4,reverse:true,end:bay(325.271,615.381),parts:[[5.71,0],[9.995,-turn],[7.41,0]],width:3.912,length:7.44,par:15},
 {title:'回头路',task:'掉头入库',car:3,reverse:false,end:bay(345.74,544.876,Math.PI),parts:[[7.575,0],[19.351,-Math.PI],[7.71,0]],width:4.032,length:7.573,par:19},
 {title:'双折线',task:'倒车侧方停',car:0,reverse:true,end:bay(303.259,608.167),parts:[[4.931,0],[5.321,-1.14],[5.321,1.14],[.121,0]],width:3.833,length:7.115,par:16},
 {title:'倒库交货',task:'倒车左转',car:7,reverse:true,end:bay(300.772,568.021,turn),parts:[[6.567,0],[11.391,turn],[8.042,0]],width:4.041,length:7.604,par:18},
 {title:'双层收班',task:'长轴距入位',car:8,reverse:false,end:bay(351.467,569.32,turn),parts:[[6.3,0],[19.635,turn],[13.421,0]],width:4.877,length:16.457,par:24}
]
// Tangent straight and circular segments, sampled from the final pose back
// to the start. Positive curvature turns clockwise, including in reverse.
export type LinePoint=Bay&{s:number;curvature:number}
export function plan(lesson:Lesson):LinePoint[]{
 const points:LinePoint[]=[]
 const sign=lesson.reverse?-1:1
 const total=lesson.parts.reduce((q,a)=>q+a[0],0)
 let p:LinePoint={...lesson.end,curvature:0,s:total}
 points.push(p)
 for(let i=lesson.parts.length-1;i>=0;i--){
  const [length,rotation]=lesson.parts[i],n=Math.ceil(length/.122)
  const da=rotation/n,ds=length/n
  for(let j=0;j<n;j++){
   const yaw=p.yaw-da
   p={...offset(p,yaw+da*.5,-sign*ds),yaw:wrap(yaw),s:max(0,p.s-ds),curvature:sign*rotation/length}
   points.push(p)
  }
 }
 return points.reverse()
}
export const lines=lessons.map(plan)
export const boundaries=lessons.flatMap((a,i)=>{
 if(i===7||i===6)return []
 const p=a.end
 const models=[4,5,2,1,7,0]
 const d=i===5?8.648:4.552
 return [-1,1].map(q=>({
  ...offset(p,p.yaw,i===5?d*q:0,i===5?0:d*q),yaw:p.yaw,
  model:models[(2*i+(q+1)/2)%models.length],lesson:i
 }))
})
export const halfSize=(car:number)=>car===8?[1.263,6.016]:car===9?[.43,1.146]:car===7||car===1?[1.019,2.555]:car===2?[.969,2.02]:[.997,2.355]
export const local=(p:P,q:Bay)=>({
 dx:(p.x-q.x)*cos(q.yaw)+(p.z-q.z)*sin(q.yaw),
 dz:(p.x-q.x)*sin(q.yaw)-(p.z-q.z)*cos(q.yaw)
})
export function measure(p:Bay,lesson:Lesson){
 const q=lesson.end,{dx,dz}=local(p,q)
 const angle=wrap(p.yaw-q.yaw)
 const [w,h]=halfSize(lesson.car),c=abs(cos(angle)),s=abs(sin(angle))
 const clearance=lesson.width*.5-abs(dx)-c*w-s*h
 const depth=lesson.length*.5-abs(dz)-c*h-s*w
 const aligned=clearance>=-.017&&depth>=-.017&&abs(angle)<.224
 return {dx,dz,angle,clearance,depth,aligned}
}
export function sample(id:number,s:number){
 const points=lines[id]
 let lo=0,hi=points.length-1
 while(hi>lo){const k=(lo+hi)>>1;if(points[k].s<s)lo=k+1;else hi=k}
 return points[lo]
}
export function closest(id:number,p:P){
 const points=lines[id]
 let distance=Infinity,point=points[0]
 for(const q of points){
  const d=dist2(p,q)
  if(d<distance){distance=d;point=q}
 }
 return point
}
