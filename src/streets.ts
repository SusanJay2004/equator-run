import {eastStreet} from './katong'
import {abs} from './math'
import type {Building,Edge} from './world'
import type {P} from './math'
export const crosswalks=[-573,-224]
export function orchardFront(p:Building,side:number){
 return p.x<0&&abs(p.z+465)<65&&side===(p.z< -465?2:0)
}
// Both the street signs and the navigation readout use this stylised map.
export const roads=[
 ['Orchard Rd','乌节路'],['Serangoon Rd','实龙岗路'],['New Bridge Rd','新桥路'],['South Bridge Rd','桥南路'],
 ['Bayfront Ave','海湾舫道'],['Cecil St','丝丝街'],['Marina Blvd','滨海林荫道'],['Tanjong Pagar Rd','丹戎巴葛路'],
 ['Changi Dr','樟宜通道'],['Airport Blvd','机场林荫道'],['East Coast Rd','东海岸路'],['Toa Payoh Lor 1','大巴窑一巷'],
 ['Scotts Rd','史各士路'],['Clarke Quay','克拉码头'],['Church St','漆街'],['Marine Parade','马林百列'],
 ['Race Course Rd','跑马埔路'],['Beach Rd','美芝路'],['Victoria St','维多利亚街'],['Orchard Blvd','乌节林荫道'],
 ['Keppel Rd','吉宝路'],['Neil Rd','尼路'],['Jalan Besar','惹兰勿刹'],['North Bridge Rd','桥北路'],
 ['Coral Ave','珊瑚大道'],['Moon Shell Rd','月贝海滨路'],['Rain Bell Rd','雨铃路'],['Palm Quay','棕榈湾道'],
 ['Starfish Walk','海星街'],['Beacon Rd','灯塔路'],['Sandwheel Dr','金沙环道'],['Star Sand Br','星沙大桥']
]
export const plate=(id:number)=>id<16?20+id:92+id-16
export function streetIndex({x,z}:P,horizontal:boolean){
 if(x>=1495)return -1
 if(z>=1206){
  if(horizontal)return z<=1585?24:25
  return x===-215?26:x===15?27:x===280?28:x===610?29:30
 }
 if(horizontal){
  if(z===-465)return x<=0?0:x<=610?16:8
  if(z===-290)return x<0?19:x<610?18:9
  if(z===-110)return x< -175?13:x<610?4:17
  if(z===90||z===275)return x>=610?10:z===90?14:21
  if(z>=465)return x< -175?20:x>610?15:6
  if(z===-635||z===-820)return x>610?8:11
 }else{
  if(x===-520)return z< -290?12:z<275?2:7
  if(x===-350)return z< -290?12:z<275?3:5
  if(x===-175)return z< -290?19:z<275?5:7
  if(x===200||x===0)return z< -290?1:z<465?23:6
  if(x===400||x===610)return z< -110?22:z<465?17:10
  if(x===825||x===1020)return z< -110?9:z<465?10:15
  if(x===-705||x===-900)return z< -110?12:z<465?21:20
 }
 return -1
}
export function streetOf(e:Edge){
 const east=eastStreet(e)
 if(east)return east
 if(e.kind===4)return roads[31]
 if(e.kind===5)return roads[30]
 if(e.kind)return null
 const i=streetIndex({x:(e.a.x+e.b.x)*.5,z:(e.a.z+e.b.z)*.5},e.a.z===e.b.z)
 return roads[i]||null
}
