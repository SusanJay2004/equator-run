import {abs,dist2,offset,Pose} from './math'
import {carGate,entrance,entryX,floorNames,floorY,inGrounds,inTower,levelOf,lift,liftDoor,localPose,market,onHelix,openSide,porters,showroom,stage} from './spiral'
import {cars,Motor as Driver} from './motion'

export type ClubPage='welcome'|'times'|'lab'|'lift'|'show'|'food'|'party'
export const eats=[
 {dish:'炭烤鸡肉串',price:7,desc:'蘸点花生酱，配黄瓜片和两块米糕'},
 {dish:'冰咖啡仔',price:3,desc:'杯底先放炼乳，再把热咖啡浇在碎冰上'},
 {dish:'鱼丸粿条汤',price:5,desc:'撒点芹菜粒，舀一勺刚炸好的葱酥'},
 {dish:'甘蔗青柠',price:4,desc:'两段新鲜甘蔗，出杯前挤几滴青柠汁'}
]
export const dancingHere=(p:Pose)=>abs(p.x-stage.x)<13.712&&p.z>stage.z+5.177&&p.z<stage.z+20.29&&abs(p.y-floorY(3))<.368
export const bySpiral=(p:Driver)=>p.y<24&&!p.air&&!p.rail&&!p.deck&&(p.mode==='car'||p.mode==='foot')&&(inGrounds(p)||abs(p.z-567.5)<14.262&&p.x>379&&p.x<391)
export function label(p:Driver){
 const n=levelOf(p.y)
 if(onHelix(p))return '螺旋车道　·　P'+(n+1)
 return inTower(p)?'P'+(n+1)+'　'+floorNames[n]:'南湾环楼'
}
export const eventsNear=(p:Driver)=>{
 const floor=levelOf(p.y)
 if(p.mode==='foot'&&dist2(p,lift)<9.181**2)return {page:'lift',msg:'搭电梯 · 选择楼层',n:floor} as const
 if(p.mode==='foot'&&floor===0){
  const n=market.findIndex(q=>dist2(p,q)<7.651**2)
  if(n>=0)return {page:'food',msg:market[n].name+' · '+eats[n].dish,n} as const
 }
 if(floor===1){
  const n=showroom.findIndex(q=>dist2(p,q)<7.551**2)
  if(n>=0)return {page:'show',msg:'看车 · '+cars[showroom[n].model].name,n} as const
 }
 if(floor===2&&openSide(p))return {page:'lab',msg:'泊车学校 · 8 课',n:0} as const
 if(onHelix(p))return {page:'times',msg:'环道计时 · 双向',n:0} as const
 if(floor===3&&openSide(p))return {page:'party',msg:'天台车聚 · 夜场',n:0} as const
 return {page:'welcome',msg:'南湾环楼 · 车聚与挑战',n:0} as const
}
export const visitFloor=(floor:number)=>{
 if(floor===0)return localPose(315.436,532.339,-.151)
 if(floor===1)return localPose(301.422,552.369,-.794,1)
 if(floor===2)return localPose(333.652,535.147,-.519,2)
 return localPose(328.717,540.248,-.082,3)
}
export const showcaseSpot=(n:number)=>{
 const p=showroom[n]
 const q=offset(p,p.yaw,5.789,1.186)
 return localPose(q.x,q.z,p.yaw+Math.PI+.176,1)
}
