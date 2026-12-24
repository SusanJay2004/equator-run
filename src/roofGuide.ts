import {lotBounds,lots} from './gelam'
import {at,abs,dist2,max,P} from './math'
import {roofNetwork} from './roofNetwork'
export type {Stop} from './roofNetwork'
import {boards,cables,ridges,roofCards,stairs} from './roofs'

// Topology follows the individual runs of terraced shops. A road at ground
// level, a cable over the square and a jump are three different connections.
const zones=lots.map(l=>({...lotBounds(l),zone:l.row+(l.z> -345?12:0)}))
export function roofZone(p:P){
 let zone=0,best=Infinity
 for(const {x,z,w,d,zone:i} of zones){
  const a=max(0,abs(p.x-x)-w/2),b=max(0,abs(p.z-z)-d/2),k=a*a+b*b
  if(k<best){best=k;zone=i}
  if(!k)break
 }
 return zone
}
const {join,roofPath}=roofNetwork(roofZone)
export {roofPath}
for(const {a,b} of cables)join(a,b,'滑索')
for(const b of boards)if(!b.launch&&b.y!==b.y1&&b.length>9)join(b,at(b.x1,b.z1),'栈桥')
const ridge=(i:number,z:number)=>at(ridges[i],z)
for(const i of [0,1,4,5,6,7])join(ridge(i,-337.4),ridge(i,-352.8),'跳板')
for(const i of [0,1]){
 join(ridge(i,-314.31),ridge(i+2,-314.31),'屋脊')
 join(ridge(i,-362.51),ridge(i+2,-362.51),'屋脊')
 join(ridge(i+2,-362.51),ridge(i+4,-362.51),'跳板')
 join(ridge(i+6,-372.7),ridge(i+10,-395.16),'跳板')
}
export function nearestExit(p:P){
 let n=0
 for(let i=1;i<stairs.length;i++)if(dist2(p,stairs[i].landing)<dist2(p,stairs[n].landing))n=i
 return stairs[n].landing
}
export function cardGoal(p:P,card:number){
 return roofCards[card]||nearestExit(p)
}
