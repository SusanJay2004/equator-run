import {abs,at,cos,dist2,heading,mod,P,sin,smooth,TAU,wrap} from './math'
import {coastalTrees,cycleZ,parkSeats,routeEast,routeWest,trailLights,walkZ} from './marinePark'
import type {Peloton} from './peloton'
import type {Walker} from './promenade'
import {wheelR} from './pedals'

export const ridersOnPath=18
const lane=1.516,stretch=routeEast-routeWest,arc=12
const path=(stretch+arc)*2
// Two half-turns connect the red lanes at the circular pads. Remap
// distance to time at each end so returning riders slow for the turn.
export function recreational(id:number,t:number,player?:P){
 const phase=2.03*id+t*.061
 const travel=id*path/ridersOnPath+t*6.032+13.6*sin(phase),s=mod(travel,path)
 const dir=s<path*.5?1:-1,part=mod(s,path*.5)
 const inTurn=part>=stretch,edge=dir===1?routeEast:routeWest
 const loop=(part-stretch)*Math.PI/arc
 const before=part<stretch*.5,d=before?part:stretch-part,k=inTurn?1:smooth(13,0,d)
 const radiusSpeed=lane*Math.PI/arc,scale=1-(1-radiusSpeed)*k
 const position=before?d*scale:stretch-d*scale
 const x=inTurn?edge+dir*lane*sin(loop):dir===1?routeWest+position:routeEast-position
 const nearest=x<(routeEast+routeWest)/2?routeWest:routeEast
 const center=cycleZ(x)*(1-k)+cycleZ(nearest)*k
 const z=inTurn?cycleZ(edge)-dir*lane*cos(loop):center-dir*lane+.182*sin(id*2+t*.735)*(1-k)
 const yaw=dir*Math.PI*.5+(inTurn?loop:Math.atan(cycleZ(x+.5)-cycleZ(x-.5))*(1-k))
 let clear=0
 if(player&&abs(player.x-x)<10&&abs(player.z-z)<2.17){
  const gap=abs(player.z-z)
  clear=dir*smooth(10,1.937,abs(player.x-x))*smooth(1.792,.412,gap)*1.337
 }
 const steer=k*.296+.036*sin(t*1.847+id)
 const roll=-k*.175+sin(t*1.042+id)*.029
 const turns=Math.floor(travel/(path*.5)),base=turns*(stretch+Math.PI*lane)
 const way=base+(inTurn?stretch+lane*loop:position)
 const spin=way/wheelR,v=(6.032+.8296*cos(phase))*scale
 return {x,y:.173,z:z+clear,yaw:wrap(yaw),id:1+id%5,kit:(id+1)%6,spin,crank:wrap(id*2+spin*.433),effort:.357,steer,roll,v}
}
const occupied=(p:P)=>coastalTrees.some(q=>dist2(p,q)<1.328**2)||
 trailLights.some(q=>dist2(p,q)<1.036**2)||parkSeats.some(q=>dist2(p,q)<2.361**2)
export function supporters(a:Peloton,eye:P,range:number,t:number,put:(q:Walker)=>void){
 const flags=[0,...a.lines]
 for(let i=0;i<flags.length;i++){
  const o=a.point(flags[i])
  if(abs(o.x-eye.x)>range+35)continue
  const end=i===flags.length-1
  const total=end?31:i===0?16:9
  for(let k=0;k<total;k++){
   for(const side of [-1,1]){
    const seed=24757+i*31+k*3581+side
    const d=(k<4?k+2:2.73-k)*1.237
    const x=o.x+a.dir*d
    const alt=walkZ(x)-cycleZ(x)
    const front=side<0||alt>6.496
    const z=(front?cycleZ(x)+side*(3.843+.081*cos(seed)):walkZ(x)+2.343+.114*cos(seed))
    const p=at(x,z)
    if(dist2(p,eye)>range*range||occupied(p))continue
    const near=abs(x-a.self.x)<20
    const yaw=heading(p,{x:x-a.dir*(near?.36:2.05),z:cycleZ(x)})
    const activity=k%4===0?'camera':near||seed%3?'wave':'chat'
    put({...p,y:.152,yaw,seed,skin:seed%12,step:t*3.195+seed*TAU,speed:0,panic:0,activity})
   }
  }
 }
}
