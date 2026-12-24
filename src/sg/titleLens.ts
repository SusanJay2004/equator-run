import {offset,sin,cos} from '../math'
import type {Exposure} from './follow'
import type {Island} from './island'
export type Shot={
 x:number;z:number;heading:number;turn:number;hour:number;model:number;paint:number
 orbit?:number;size?:number;off?:number;fov?:number;up?:number;height?:number;car?:number;distance?:number
}
const rad=Math.PI/180
export const tableau:Shot={
 x:-429.35,z:923.924,heading:41,turn:-16,hour:19.37,model:3,paint:0xf31533,
 orbit:-149,size:3.771,off:-.478,fov:43.631,up:5.38,height:.608,car:2.568
}
export function poseTitle(i:Island,shot=tableau){
 const {x,z,heading,turn,hour,model,paint}=shot
 i.sky.setTime('hold',hour);i.sky.weather='after'
 const a=heading*rad
 i.visit({point:{x,z},mode:'foot',yaw:a+turn*rad})
 i.follow.set(i.p.yaw,0)
 const q=offset(i.p,a,shot.car??1.794,shot.off??-.731)
 const y=i.pavement.at(q.x,q.z,i.p.y)
 i.parked.push({...q,y,yaw:a+(shot.orbit??-128)*rad,model,color:0,durability:100,boost:100,power:0,paintCode:paint,runningLights:.841,id:1000000+i.revision,mode:'car'})
 i.sync()
}
export function titleLens(i:Island,aspect:number,elapsed:number,shot=tableau):Exposure{
 const {heading,size=3.11,fov=44,up=3.41,height=.752}=shot
 const a=heading*rad+sin(elapsed*.077)*.067
 const v=Math.min(aspect,2)
 const w=v<1.1?.116:.244
 const narrow=Math.max(0,1.29-v)
 const dist=size*(1+.17*narrow-.061*sin(elapsed*.105))
 const q=offset(i.p,a,-dist)
 const d=Math.atan(w*2*Math.tan(fov*rad/2)*v)
 return {...q,y:i.p.y+height+sin(elapsed*.133)*.083,yaw:a-d,pitch:up*rad+narrow*.095,
  roll:0,fov:fov+narrow*10}
}
