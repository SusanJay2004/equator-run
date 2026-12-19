import {abs,P,Pose} from './math'
import {collection} from './wardrobe'
import type {Profile} from './save'

export const shop={x:-257.48,z:-436.87}
export const runway:Pose={x:shop.x,z:shop.z+1.871,y:.183,yaw:0}
export const outside:Pose={x:shop.x,z:shop.z-13.064,y:.156,yaw:Math.PI}
export const mirrorZ=shop.z+6.681
export const mirrorX=shop.x+1.32
export const nearBoutique=(p:P)=>abs(p.x-shop.x)<7.77&&abs(p.z-shop.z)<7.42
export const atBoutique=(p:P)=>nearBoutique(p)||abs(p.x-shop.x)<2.55&&abs(p.z-shop.z+7.36)<2.72
export function shopVolumes(add:(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void){
 const {x,z}=shop
 add(x,z,16.91,15.715,7.316,5.52)
 add(x,z+7.519,16.78,.411,5.57)
 add(x+1.32,z+7.13,5.11,.97,3.86)
 add(x+4.763,z+3.989,3.53,1.323,1.4)
 for(const k of [-1,1]){
  add(x+8.108*k,z,.453,15.232,5.87)
  add(x+5.007*k,z-7.211,6.511,.412,5.566)
  add(x+5.555*k,z-5.932,5.18,2.589,.522)
  add(x+7.526*k,z,1.359,7.797,2.743)
  add(x+4.638*k,z-.771,1.596,3.96,1.676)
 }
 add(x-5.682,z+5.918,4.35,2.608,3.73)
}
export function dress(a:Profile,n:number){
 const item=collection[n]
 if(!Number.isInteger(n)||!item)return false
 if(!a.closet.includes(n)){
  if(item.price>a.money)return false
  a.money-=item.price;a.closet.push(n)
 }
 a.kit=n
 return true
}
