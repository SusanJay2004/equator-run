import type * as T from 'three'
import type {Motor as Driver} from './motion'
export type RaidCamera={yaw:number;pitch:number;walkView:number;lookTime:number}
import type {TideRaid} from './tide'
import {abs,clamp,cos,decay,max,min,offset,sin,smooth,turn} from './math'
import {berth,decks} from './liner'
import {lockers} from './wardens'
import {deckPlayer} from './raidModels'

// Give the camera continuous parallax in each shot, then cut. The harbour,
// ballroom, vinyl and the actual avatar are the ones used during play.
export function raidLens(r:TideRaid,p:Driver,c:T.PerspectiveCamera,cam:RaidCamera,dt:number,shake:boolean){
 const t=r.age,a=r.phase,h=decks[2],x=p.x,y=p.y,z=p.z
 const eye=(x:number,y:number,z:number,b:number,k:number,v:number,fov:number,roll=0)=>{
  c.position.set(x,y,z);c.up.set(0,1,0);c.lookAt(b,k,v)
  if(roll)c.rotateZ(roll)
  c.fov=fov+clamp(1.33-c.aspect)*16
  c.updateProjectionMatrix();c.updateMatrixWorld()
 }
 if(a==='prologue'||a==='invite'){
  if(a==='invite'){
   const v=sin(t*.183)
   eye(-276+v*36,37+v*3,1039,-170,13,945,54);return
  }
  const [from,to]=r.subtitle,u=clamp((t-from)/(to-from))
  if(from===0)eye(-288-54*u,31-11*u,853+12*u,-169,12,947,50-8*u,-.035+.022*u)
  else if(from<4)eye(-209+2.32*u,8.034+.68*u,952.8+.825*u,-200.01,9.1,955.14,34-9*u,.031-.042*u)
  else if(from<8)eye(-177.32+1.55*u,1.291+.24*u,879.37-.85*u,-175,1.573,876.15,39-6*u,.018*u)
  else eye(-185.81+3.22*u,h+1.53+1.34*u,942.56-.49*u,-171.6,h+2.812,948.53,67-9*u,-.02)
  return
 }
 if(a==='groove'){
  const n=cos(t*.9),v=t*.475
  const rad=2.96+.287*cos(1.571*t)
  const yaw=1.571+v
  eye(x+rad*sin(yaw),y+1.37+.457*n,z-rad*cos(yaw),x,y+1.088,z,51.4+2*sin(t*.823),.023*sin(v*2))
  return
 }
 if(a==='tune'){
  const s=sin(t*.36)
  eye(x-1.06,y+2.45+.241*s,z+1.83+.28*s,x+1.23,y+1.21,z+.38,51)
  return
 }
 if(a==='needle'){
  const q=deckPlayer
  if(t<2.9)eye(q.x-.329-t*.077,y+1.77-.066*t,q.z+.381+.039*t,q.x-.052,y+1.246,q.z-.064,42-2.234*t,.121-.08*t)
  else if(t<6.16){
   const v=(t-2.9)/3.26
   eye(x+.64+v*.8,y+1.36+.345*v,z-1.356-v*.46,x+.1,y+1.415,z,39+v*12,.028)
  }else{
   const v=t-6.16
   eye(-89.84+2.27*v,30.66+v*3.13,981.31+v*8.221,-170,15,946,61,.074-.024*v)
  }
  return
 }
 if(a==='choice'){
  eye(-310+8*sin(t*.204),21.37+3.24*cos(t*.276),995.44,-226,13,947,58);return
 }
 if(a==='finale'){
  const air=p.mode==='heli',yaw=p.yaw,v=min(1,t/8.4)
  const angle=yaw-1.98+v*1.46,l=air?20.4+31.8*v:9.34+29.6*v
  const b=offset(p,angle,l)
  eye(b.x,y+(air?7:1.9)+v*v*(air?43:23),b.z,x,y+(air?1.62:2.231),z,47+12*v,-.054+.086*v)
  return
 }
 if(a==='fight'||a==='down'&&r.failure==='fight'){
  const w=r.fight!,u=w.targetUnit,bob=shake?w.kick*.037+w.shock*.148:0
  if(cam.walkView===2){
   if(cam.lookTime<=0){
    cam.yaw=turn(cam.yaw,Math.PI*.5,3.35,dt)
    cam.pitch=decay(cam.pitch,-.117,3.5,dt)
   }
   const line=offset(p,cam.yaw,.166+p.duck*.143)
   const target=offset(line,cam.yaw,10)
   const level=p.y+1.561-.351*p.duck
   eye(line.x,level,line.z,target.x,level-10*Math.tan(cam.pitch-bob*.338),target.z,76)
   return
  }
  const wide=cam.walkView===1
  cam.yaw=Math.PI*.5;cam.pitch=.117;cam.lookTime=0
  const distance=min(x-berth.x-13.996,wide?5.31:3.193)
  const side=.928+.128*sin(w.t*.564)
  const focus=clamp((u?.z??berth.z)-berth.z,-6,6)
  let height=y+(wide?3.626:1.949)-.23*p.duck
  for(const q of lockers)if(x>q.x-.21&&x-distance<q.x+.98&&abs(z+side-q.z)<q.d*.5+.496)height=max(height,h+2.46)
  const compress=a==='down'?1-smooth(0,2,t)*.21:1
  eye(x-distance*compress,height+sin(32.1*t)*bob,z+side,berth.x+33.7,h+2.757,berth.z+focus*.093,wide?64.5:56.7,.37*bob*cos(t*27.2))
 }
}
