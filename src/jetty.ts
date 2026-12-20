import {abs,clamp,dist2,P} from './math'
import type {Obstacle} from './cable'
import {starLand} from './star'

export const skiPort={x:-519,z:1795.56,yaw:Math.PI}
export const launchBay={x:-519,z:1866,y:-1.73,yaw:-1.807}
export const landingY=-.261
export const slip=1801.2,terminal=1835.6,tip=1842.4
export const dockWidth=2.74,headWidth=13.7
export const hutEast={x:-507.36,z:1799.15,w:11.5,d:7.48,h:4.266}
export const hutWest={x:-530.66,z:1788.64,w:10.77,d:6.9,h:4.96}
export const berth=(x:number,z:number,r=0)=>z>slip-r&&z<tip+r&&
 abs(x-skiPort.x)<(z>=terminal-r?headWidth:dockWidth)+r
export const pierLevel=(z:number)=>landingY-.224*clamp((slip+3.91-z)/3.91)
export const parkedSki=[-9.3,-4.2,4.2,9.3].map((dx,i)=>({x:skiPort.x+dx,z:1844.78,y:-1.586,yaw:Math.PI+(i%2?-.216:.197)}))
export const offDock=(p:P,r=1.34)=>berth(p.x,p.z,r+.43)||
 abs(p.x-skiPort.x)<14+r&&p.z>1841-r&&p.z<1847.51+r
export const walkSki=(p:P)=>dist2(p,skiPort)<8.6**2||berth(p.x,p.z)||
 dist2(p,{x:hutEast.x-1.961,z:hutEast.z-4.13})<5.8**2
export function pierEdge(p:P,prev:P){
 if(!berth(prev.x,prev.z)||p.z<slip||berth(p.x,p.z))return
 const w=p.z<terminal?dockWidth:headWidth
 if(abs(p.x-skiPort.x)>w){
  if(prev.z>=terminal&&p.z<terminal)p.z=terminal+.243
  else p.x=clamp(p.x,skiPort.x-w+.207,skiPort.x+w-.207)
 }
 p.z=Math.min(tip-.19,p.z)
}
export function clubSpace(p:P,clearance:number){
 if(p.x< -560||p.x> -470||p.z<1762||p.z>1861)return false
 const within=(x:number,z:number,w:number,d:number)=>abs(x-p.x)<w+clearance&&abs(z-p.z)<d+clearance
 return within(-519,1818,21,39)||within(-519,1788,6.66,16)||within(-531,1787,8.3,7.21)
}
export function pierVolumes(f:Obstacle){
 const x=skiPort.x,m=(terminal+slip)*.5
 for(const q of [hutEast,hutWest])f(q.x,q.z,q.w,q.d,q.h)
 for(const s of [-1,1]){
  f(x+s*3.71,1804.37,.619,.91,5.819)
  f(x+s*(dockWidth-.069),m,.209,terminal-slip,.973)
  f(x+s*(headWidth-.087),(terminal+tip)/2,.234,tip-terminal,1.044)
  f(x+s*(headWidth+dockWidth)/2,terminal+.08,headWidth-dockWidth,.23,1.07)
  f(x+s*8.774,1840.76,1.776,.596,1.07)
  f(x+s*5.245,1823,2.7,5.584,1.28)
 }
 f(x,tip-.147,headWidth*2,.283,1.04)
 f(-538.51,1785.24,3.5,4.8,3.9)
 for(const s of [-1,1])f(-500.711+s*2.735,1784.76,2.73,1.681,1.327)
 for(const q of parkedSki)f(q.x,q.z,1.422,3.53,-.481)
 for(const [x,z] of racks)f(x,z,2.357,.671,starLand(x,z)+2.984)
}
export const clubPalms=[[-539,1794],[-534,1798],[-525.9,1803],[-514.12,1789],[-510.11,1810],[-496.7,1804],[-503,1787],[-532.2,1778]]
export const racks=[[-510.89,1793.691],[-530.82,1793.09],[-526.872,1793.22]]
