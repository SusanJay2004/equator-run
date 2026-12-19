import {abs,at,clamp,cos,dist,dist2,heading,lerp,mix,offset,P,Pose,sin,wrap} from './math'
import type {World} from './world'

export type Viewpoint=P & {name:string,subtitle:string,subject:P & {y:number},radius:number}
export const murals=[
 {name:'乘潮',subtitle:'牛车水 · 金龙鱼',road:-520,z:-81,s:1},
 {name:'长长一杯',subtitle:'桥头 · 咖啡师',road:-175,z:-139,s:1},
 {name:'孔雀开屏',subtitle:'小印度 · 花街',road:400,z:-436,s:-1},
 {name:'林间客',subtitle:'实龙岗 · 犀鸟',road:610,z:-606,s:1},
].map(a=>({...a,x:a.road-18.91*a.s,y:5.07,yaw:a.s*Math.PI/2}))

export const views:Viewpoint[]=[
 ...murals.map(q=>({x:q.road,z:q.z,name:q.name,subtitle:q.subtitle,subject:q,radius:25})),
 {x:342,z:465,name:'云端之舟',subtitle:'南岸 · 滨海湾',subject:{x:356,y:110,z:-192},radius:64},
 {x:610,z:260,name:'摩天轮的信号',subtitle:'海堤 · 观景轮',subject:{x:724,y:80,z:4},radius:56},
 {x:610,z:-182,name:'夜光森林',subtitle:'滨海花园 · 超级树',subject:{x:692,y:30,z:-185},radius:28},
 {x:-175,z:244,name:'跨湾双拱',subtitle:'海湾 · 晚霞大桥',subject:{x:-71,y:21,z:169},radius:28}
]
export function viewNear(p:P){
 let best=-1,score=Infinity
 for(const [i,q] of views.entries()){
  const d=dist2(p,q)
  if(d<q.radius*q.radius&&d<score){score=d;best=i}
 }
 return best
}
// Testing the sight line against the same world volumes used by the
// vehicle stops a picture of the back of a wall from claiming a stamp.
export function inFrame(w:World,id:number,eye:P & {y:number},dir:P & {y:number},fov:number,aspect:number){
 const q=views[id]
 if(!q)return false
 const b=q.subject,dx=b.x-eye.x,dy=b.y-eye.y,dz=b.z-eye.z
 const d=Math.hypot(dx,dy,dz)
 if(d<5||eye.y>58)return false
 const dot=(dx*dir.x+dy*dir.y+dz*dir.z)/d
 const half=fov*Math.PI/360,limit=Math.atan(Math.tan(half)*Math.min(aspect,1)*.83)
 if(dot<cos(limit))return false
 if(id<murals.length&&cos(heading(b,eye)-murals[id].yaw)<.42)return false
 const stop=d-(id<murals.length?1:id===4?52:24)
 for(let a=1;a<stop;a+=Math.max(1.25,d/80)){
  const f=a/d
  if(w.inside(mix(eye,b,f),.01,lerp(eye.y,b.y,f)))return false
 }
 return true
}
export function readPictures(input:unknown){
 return views.map((_,i)=>{
  const s=Array.isArray(input)?input[i]:null
  return typeof s==='string'&&s.length<=160000&&/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(s)?s:''
 })
}
