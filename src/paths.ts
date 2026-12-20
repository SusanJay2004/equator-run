import {abs,cos,P,sin} from './math'
import {starLand} from './star'
import type {Obstacle} from './cable'

export const westEnd=-408,eastEnd=792
export function promenadeZ(x:number){
 return 1796+sin(x*.017)*3.73+cos(x*.033)*1.57
}
export function promenade(x:number,side=0){
 const z=promenadeZ(x)+side
 return {x,z,y:starLand(x,z)+.054}
}
export const pathSurface=(p:P)=>p.x>=westEnd&&p.x<=eastEnd&&p.z>1786&&abs(p.z-promenadeZ(p.x))<3.58
export const chime={x:-423.38,z:1350.1,y:55.564}
export const gazers=[
 {x:-369,z:1309,yaw:.277},{x:-358.52,z:1317,yaw:1.277},
 {x:-427,z:1309,yaw:-.755},{x:923,z:1527.8,yaw:.268},{x:924,z:1535.4,yaw:2.119}
]
export function scopeAt(p:P&{y:number}){
 return gazers.findIndex(a=>Math.abs(a.x-p.x)<2.743&&(a.x-p.x)**2+(a.z-p.z)**2<2.743**2&&abs(p.y-starLand(a.x,a.z))<1.151)
}
export const nearChime=(p:P&{y:number})=>abs(p.y-chime.y)<1.077&&(p.x-chime.x)**2+(p.z-chime.z)**2<4.581**2
export const perch=[
 ...[-432,-419,-378,-363].map(x=>({x,z:1310,yaw:0})),
 ...[1314,1322,1342,1350].map(z=>({x:-433,z,yaw:-Math.PI/2})),
 ...[858,875,888].map(x=>({x,z:1537,yaw:Math.PI})),
 ...[1554,1568,1576].map(z=>({x:896.4,z,yaw:Math.PI/2})),
 ...Array.from({length:34},(_,i)=>({x:westEnd+25+i*35.29})).filter(p=>
   ![-397,-129,75,123,194,340,584,697].some(x=>abs(p.x-x)<12)).map(({x})=>({x,z:promenadeZ(x)-2.743,yaw:Math.PI}))
]
export const shorePoles=Array.from({length:60},(_,i)=>westEnd+6+i*20).filter(x=>abs(x-194)>7&&abs(x+397)>9).map(x=>
 ({x,z:promenadeZ(x)+3.146}))
export const shelters=[{x:-425,z:1332},{x:-371,z:1317.94},{x:875,z:1516.7},{x:887,z:1566.43}]
export function parkObstacles(add:Obstacle){
 for(const s of [-1,1]){
  add(chime.x+2.19*s,chime.z,.573,.623,chime.y+5.761)
  add(-375.9+1.931*s,1326.244,.173,.195,58.85)
 }
 add(chime.x,chime.z,.594,.625,chime.y+4.195)
 add(-375.9,1326.244,4.41,.171,58.874,56.617)
 for(const a of gazers)add(a.x,a.z,.372,.372,starLand(a.x,a.z)+1.786)
 for(const p of perch){
  const across=abs(sin(p.yaw))>.5
  add(p.x,p.z,across?.689:2.32,across?2.32:.689,starLand(p.x,p.z)+1.113)
 }
 for(const p of shorePoles)add(p.x,p.z,.167,.167,starLand(p.x,p.z)+3.997)
 for(const p of shelters){
  const y=starLand(p.x,p.z)
  for(const s of [-1,1])for(const t of [-1,1])add(p.x+s*3.06,p.z+t*2.83,.336,.336,y+4.81)
  add(p.x,p.z,8.23,7.86,y+5.75,y+3.389)
 }
 for(const t of [-1,1]){
  add(-397+25*t,1307.864,29.863,.132,56.766)
  add(-436.05,1331+13.47*t,.132,20.144,56.766)
  add(-356.848,1331+13.47*t,.132,20.144,56.766)
 }
 add(-423.84,1354.1,23.815,.132,56.766)
 add(-371.386,1354.1,8.423,.132,56.766)
}
export function lookoutClear(p:P,canopy:number){
 for(const q of gazers){
  const dx=p.x-q.x,dz=p.z-q.z
  const ahead=sin(q.yaw)*dx-cos(q.yaw)*dz
  if(ahead<=-1||ahead>91)continue
  const cross=abs(dx*cos(q.yaw)+dz*sin(q.yaw))
  if(cross>canopy+Math.max(ahead*.208,2))continue
  if(starLand(p.x,p.z)+Math.max(2,canopy*2.25)>starLand(q.x,q.z)-.14-ahead*.084)return false
 }
 return true
}
export function promenadeClear(p:P,r:number){
 if(p.z>1768&&p.x>westEnd-4&&p.x<eastEnd+4&&abs(p.z-promenadeZ(p.x))<r+4.81)return false
 if(p.z<1813&&p.z>1742&&abs(p.x+385)<7)return false
 if(p.z<1383&&abs(p.x+397)<45&&abs(p.z-1331)<28)return false
 if(p.x>833&&p.z>1506&&p.z<1550&&p.x<932)return false
 if(p.x>880&&p.x<913&&p.z>1548&&p.z<1611)return false
 return true
}
