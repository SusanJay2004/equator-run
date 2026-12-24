import type {Profile} from '../save'
import {stalls} from '../food'
import {dist2,offset,type P} from '../math'
import type {Waypoint} from './places'

export const bazaar={x:-3817,z:3926.5}
export const parcel={x:-3817,z:3908.4}
const route=[
 ['港湾码头','HarbourFront',-3739.8,2397.4,78,'VivoCity 旁，望向跨海缆车。'],
 ['英比奥山','Imbiah Ridge',-3908,3447,141,'步行往南，两条缆车线之间的观景台。'],
 ['西乐索角','Siloso Point',-4529,3213,23,'从树林穿过制高点，沿坡道走回沙滩。'],
 ['巴拉湾','Palawan Beach',-3336,4125,203,'过吊桥去看海，傍晚前可以赶上日落。'],
 ['海星街市','Central Beach Bazaar',parcel.x,parcel.z,150,'面朝海滩站，沿着小吃铺走到星形喷泉。'],
 ['空中花园','Village Sky Court',-3570,3797,-69,'去屋顶露台，眺望南部岛屿。'],
 ['南端双塔','Southern Lookout',-3391.6,4221,-38,'看海峡上缓缓转向的双桅木船。'],
 ['影城门前','Universal Studios Singapore',-3440,3216,165,'喷泉中央有一颗转动的蓝色星球。'],
 ['丹戎湾','Tanjong Beach',-2743,4721,184,'沿着弧形海岸，走到潮水退去的礁石旁。']
] as const
export const postcards=route.map(([name,en,x,z,h,tip],index)=>{
 const yaw=h*Math.PI/180
 const id='post='+(index+1)
 const spot:Waypoint={id,title:name+' · 邮戳',en,mode:'foot',group:'海岛',x,z,yaw,tilt:.02}
 return {index,name,en,point:offset(spot,yaw,2.423),spot,tip}
})
export const islandStart:Waypoint={
 id:'island',title:'圣淘沙旅行手册',en:'Sentosa · Island Guide',x:-3817,z:3917.3,yaw:Math.PI,tilt:.051,group:'海岛',mode:'foot'
}
const names=['美玲叻沙','煎饼工坊','海湾茶室','白沙鸡饭','春来煎蕊','炭火沙爹','香兰饭铺','盐花面包房']
const hues=[0xc9512a,0xcf8424,0x246658,0x375f95,0xa8374c,0x892438,0x17674f,0xaa5231]
export const bazaarMenus=names.map((name,index)=>{
 const {dish,english,price}=index<6?stalls[index]:index===6?
  {dish:'香兰椰浆饭',english:'NASI LEMAK',price:8}:{dish:'海盐咖椰包',english:'SEA SALT BUN',price:3}
 const side=index<4?-1:1
 const x=bazaar.x+14.414*side,z=bazaar.z+(index%4-1.5)*7.521
 const yaw=side*Math.PI/2
 const spot:Waypoint={...offset({x,z},yaw,-5.683),yaw,mode:'foot',group:'海岛',title:name,en:english,id:'taste='+(index+1),tilt:.218}
 return {x,z,yaw:yaw+Math.PI,index,name,dish,english,price,hue:hues[index],spot}
})
export function travelLink(id:string){
 return bazaarMenus.find(t=>t.spot.id===id)?.spot
}
export function nearMarket(p:P&{y:number}){
 if(Math.abs(p.y)>.929||Math.abs(p.x-bazaar.x)>18)return
 return bazaarMenus.find(t=>dist2(t.spot,p)<2.798**2)
}
export function mailStop(p:P&{y:number},elevation:(x:number,z:number)=>number){
 if(p.x< -4550||p.x> -2723||p.z<2377||p.z>4739)return
 return postcards.find(v=>dist2(v.point,p)<4.058**2&&Math.abs(p.y-elevation(v.point.x,v.point.z))<2.2)
}
type Card=Pick<Profile,'money'|'flavors'|'passport'>
export function imprint(v:Card,i:number){
 if(!Number.isInteger(i)||!postcards[i]||v.passport&(1<<i))return 0
 v.passport|=1<<i
 const cash=v.passport===511?1280:90
 v.money+=cash
 return cash
}
export function supper(v:Card,i:number){
 const t=bazaarMenus[i]
 if(!Number.isInteger(i)||!t||v.money<t.price)return
 const first=!(v.flavors&(1<<i))
 v.flavors|=1<<i
 const reward=first&&v.flavors===255?760:0
 v.money+=reward-t.price
 return {t,reward}
}
export const filled=(n:number)=>n.toString(2).replaceAll('0','').length
