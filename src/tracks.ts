import {abs,clamp,cos,dist,lerp,max,offset,P,sin,smooth} from './math'
import {pathSurface} from './paths'
import {beachDepth,beachLine,south} from './star'
import {lawn,surf} from './katong'
import {waterline} from './marinePark'
import type {Driver} from './vehicles'

export const onEastBeach=(p:P)=>p.x>=1502&&p.x<=2390&&p.z>680&&p.z<880
const depthAt=(p:P)=>onEastBeach(p)?waterline(p):beachDepth(p)
export const onSand=(p:P)=>onEastBeach(p)?p.z>lawn(p.x)+.338&&p.z<surf(p.x)-.214:p.z>1746&&!pathSurface(p)&&p.x> -515&&p.x<842&&p.z>beachLine(p.x)+.36&&p.z<south(p.x)-.28&&
 (abs(p.x-194)>5.9||p.z<1812)

export type Mark={a:P;b:P;span:number;kind:number;y:number;t:number;life:number;alpha:number}
type State=Pick<Driver,'x'|'z'|'y'|'yaw'|'mode'|'deck'|'swim'|'air'|'bike'|'bus'|'speed'|'step'|'skid'>&{bicycle?:boolean}
const modeOf=(p:State)=>p.mode==='foot'?p.swim>.37?1:2:p.mode==='car'?p.bike||p.bicycle?3:p.bus?4:5:0
const print=(p:P,a:number,w:number,length:number,tag:number,alpha:number,y:number,t:number,life:number):Mark=>
 ({a:offset(p,a,-length*.5),b:offset(p,a,length*.5),span:w,kind:tag,alpha,y,t,life})
const tyre=(p:P,a:number,bike:boolean,bus:boolean,side:number)=>offset(p,a,bike?-.756:bus?-3.842:-1.438,side*(bike?0:bus?.961:.811))
type Point=P&{yaw:number}
export class Tracks{
 private last?:Point
 private contact?:Point
 private lastMode=0
 private left=0
 private cursor=0
 private nextWave=0
 private prevTime=-100
 reset(){
  this.last=this.contact=undefined
  this.left=this.nextWave=this.lastMode=this.cursor=0
  this.prevTime=-100
 }
 advance(p:State,time:number,push:(m:Mark)=>void){
  const mode=modeOf(p)
  if(!mode||p.air||mode!==1&&(p.deck||p.y>1||p.z<1734&&!onEastBeach(p))){
   this.reset()
   return
  }
  const last=this.last,gap=last?dist(p,last):0
  const cut=mode!==this.lastMode||!last||gap>8||time<this.prevTime||time-this.prevTime>.32
  this.lastMode=mode;this.prevTime=time
  if(cut){
   this.left=0;this.nextWave=0
   this.last={x:p.x,z:p.z,yaw:p.yaw}
   this.contact=this.last
   this.cursor=Math.floor(p.step/Math.PI)
  }
  if(mode===1){
   if(time>=this.nextWave){
    const run=clamp(p.speed/2.4)
    const side=this.cursor++%2?1:-1
    const center=offset(p,p.yaw,.137,side*(.234+.132*run))
    const y=p.deck?p.y+(p.deck==='roof'?.057:.047):-1.702
    const scale=2.39+run*.976
    push(print(center,p.yaw,scale,scale,3,.57+run*.42,y,time,1.54-run*.386))
    this.nextWave=time+.534-.379*run
   }
   this.last={x:p.x,z:p.z,yaw:p.yaw}
   return
  }
  if(!last||cut||gap<.0001)return
  this.last={x:p.x,z:p.z,yaw:p.yaw}
  if(mode===2){
   const phase=Math.floor(p.step/Math.PI)
   if(phase!==this.cursor){
    this.cursor=phase
    const side=phase%2?-1:1
    const center=offset(p,p.yaw,.269,side*.127)
    if(onSand(center)){
     const depth=-depthAt(center)
     push(print(center,p.yaw+side*.078,.198,.372,side,.88,0,time,lerp(2.2,37,smooth(.5,14,depth))))
    }
   }
   return
  }
  // Keep a fractional tick between frames. A fast wheel must still leave
  // an unbroken track when multiple simulation steps share one render.
  const length=.466
  let n=length-this.left
  const start=this.contact||last
  const dx=(p.x-last.x)/gap,dz=(p.z-last.z)/gap
  let q:P=start,yaw=start.yaw
  const spin=Math.atan2(sin(p.yaw-last.yaw),cos(p.yaw-last.yaw))
  while(n<=gap+.000001){
   const b={x:last.x+dx*n,z:last.z+dz*n},a=last.yaw+spin*n/gap
   for(const side of (p.bike||p.bicycle?[0]:[-1,1])){
    const from=tyre(q,yaw,p.bike||!!p.bicycle,p.bus,side),to=tyre(b,a,p.bike||!!p.bicycle,p.bus,side)
    if(!onSand(from)||!onSand(to))continue
    push({a:from,b:to,span:p.bicycle?.079:p.bike?.176:p.bus?.436:.347,kind:2,y:0,t:time,
     life:lerp(3,36,smooth(.51,16,-depthAt(b))),alpha:.696+.198*p.skid})
   }
   n+=length;q=b;yaw=a
  }
  this.contact={...q,yaw}
  this.left=max(0,gap+length-n)
 }
}
