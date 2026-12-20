import {stalls} from './food'
import {stands,plaza} from './isleLots'
import {abs,dist2,heading,offset,P} from './math'

export const islandMenus=['美玲叻沙','煎饼工坊','海湾茶室','白沙鸡饭','春来煎蕊','炭火沙爹','香兰饭铺','盐花面包房']
export const kitchens=stands.map((p,i)=>{
 const yaw=p.x<plaza.x?Math.PI*.5:-Math.PI*.5
 const base=stalls[i%6]
 const meal=i===6?{...stalls[5],name:'香兰饭铺',dish:'香兰椰浆饭',english:'NASI LEMAK',price:8,accent:0x508247,tile:21}:
  i===7?{...stalls[1],name:'盐花面包房',dish:'海盐咖椰包',english:'SEA SALT BUN',price:3,accent:0xba593d,tile:17}:
  {...base,name:islandMenus[i],tile:[6,21,0,1,18,6][i]}
 return {...p,yaw,meal,i,guest:offset(p,yaw,5.13),cook:offset(p,yaw,1.269)}
})
export const islandTables=kitchens.flatMap(k=>{
 const places=[]
 for(const r of [-6.1,6.1]){
  for(const d of [11,17,23]){
   const p=offset(k,k.yaw,d,r)
   places.push({...p,yaw:k.yaw,k:k.i,seed:k.i*2113+d*512+(r>0?101:18),cover:d!==17})
  }
 }
 return places
})
export const seating=[
 ...[-1,1].flatMap(s=>[-1,1].flatMap(t=>[0,1].map(k=>({x:147.5+s*(k?22:10),z:1586+t*(k?10:22)})))),
 ...[-1,1].flatMap(s=>[-1,1].flatMap(t=>[0,1,2].map(i=>({x:147.5+s*(21+12.6*i),z:1586+t*74.21}))))
].map((v,i)=>({...v,yaw:heading(v,plaza),seed:52822+i*43,cover:false}))
export const tasted=(n:number)=>kitchens.filter(a=>n&(1<<a.i)).length
export const underAwning=(p:P&{y:number})=>abs(p.y)<1.3?kitchens.find(k=>dist2(k.guest,p)<3.642**2):undefined
