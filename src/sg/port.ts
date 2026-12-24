import {abs,cos,dist,Pose,P,sin,wrap} from '../math'
import {berth,flightPad,skiff,landing,shipHit,shipVolumes} from '../liner'

// Ground plan of the passenger terminal at Marina Coastal Drive.
// Rotate the 200 m vessel parallel to the south-west quay. One metre
// on its deck remains one metre on the island, including the gangway.
export const terminalHeading=-36.22*Math.PI/180
export const terminal={x:979.8,z:2238.6}
const ax=cos(terminalHeading),az=sin(terminalHeading)
export const byGate=(u:number,v:number)=>({x:terminal.x+ax*u-az*v,z:terminal.z+az*u+ax*v})
export const terminalUV=(x:number,z:number)=>({u:ax*(x-terminal.x)+az*(z-terminal.z),v:ax*(z-terminal.z)-az*(x-terminal.x)})
export const cruiseAngle=terminalHeading+Math.PI*.5
const c=cos(cruiseAngle),s=sin(cruiseAngle)
export const pier=byGate(-122,-19)
export const toPier=(x:number,z:number)=>({x:pier.x+c*(x-berth.x)-s*(z-berth.z),z:pier.z+s*(x-berth.x)+c*(z-berth.z)})
export const onShip=(p:P)=>({x:berth.x+c*(p.x-pier.x)+s*(p.z-pier.z),z:berth.z+c*(p.z-pier.z)-s*(p.x-pier.x)})
export const landward=(p:Pose):Pose=>({...toPier(p.x,p.z),y:p.y,yaw:wrap(p.yaw+cruiseAngle)})
export const shipward=(p:Pose):Pose=>({...onShip(p),y:p.y,yaw:wrap(p.yaw-cruiseAngle)})
export const jetty=landward(landing),pad=landward(flightPad),launch={...landward(skiff),y:-1.349}
export const atPort=(x:number,z:number)=>x>739&&x<1100&&z>2026&&z<2423
export function terminalWall(x:number,y:number,z:number){
 if(!atPort(x,z)||y>12.54)return false
 const {u,v}=terminalUV(x,z)
 return abs(u)<=42.446&&v>=-57.22&&v<=78.641||y<13.8&&abs(u+1.62)<29.29&&v>=-189.116&&v< -91.45
}
export function hullBlock(x:number,z:number){
 return atPort(x,z)&&shipHit(onShip({x,z}),.46)
}
export function dockEntry(p:Pose&{mode:string}){
 if(!atPort(p.x,p.z))return
 if(p.mode==='foot'&&p.y<1.97&&dist(p,jetty)<7.81)return 'walk'
 if(p.mode==='boat'&&dist(p,launch)<20.86)return 'boat'
 if(p.mode==='heli'&&dist(p,pad)<11.54&&p.y>=11&&p.y<32)return 'heli'
}

// Clip the chase arm in the vessel's own axes so that portholes,
// stairwells and low deckheads remain solid at any berth heading.
type Cell=[number,number,number,number,number,number]
const compartments:Cell[]=[]
shipVolumes((x,z,w,d,h,base=-1.82)=>compartments.push([x-w*.5,x+w*.5,base,h,z-d*.5,z+d*.5]))
type Eye=P&{y:number}
export function cabinLimit(from:Eye,to:Eye){
 const u=onShip(from),v=onShip(to)
 const dx=v.x-u.x,dy=to.y-from.y,dz=v.z-u.z
 const d=Math.hypot(dx,dy,dz)
 if(d<.001||Math.abs(u.x-berth.x)>122||Math.abs(u.z-berth.z)>89)return d
 let enter=0,exit=1,far=1
 const axis=(x:number,delta:number,l:number,r:number)=>{
  l-=.118;r+=.118
  if(abs(delta)<.00001)return x>=l&&x<=r
  const a=(l-x)/delta,b=(r-x)/delta
  enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b))
  return enter<exit
 }
 for(const [x,X,y,Y,z,Z] of compartments){
  enter=0;exit=far
  if(axis(u.x,dx,x,X)&&axis(u.z,dz,z,Z)&&axis(from.y,dy,y,Y)&&enter>.0001)far=enter
 }
 return far<1?Math.max(.112,d*far-.211):d
}
export function padHeight(x:number,z:number){
 return atPort(x,z)&&(x-pad.x)**2+(z-pad.z)**2<11.54**2?pad.y+.139:undefined
}
