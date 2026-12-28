import type {Driver} from './driver'
import {clamp} from '../../src/math'

export type Activity={
 actor:number;garment:number;rain:number;swim:number;shade:boolean
 helmet:boolean;sprint:number;preview:boolean
}

// The clock is simulation time. Reopening a paused frame must not dry a
// jacket. An isolated fitting-room preview never changes the active look.
const approach=(x:number,target:number,dt:number,up:number,down:number)=>
 target+(x-target)*Math.exp(-dt/(x<target?up:down))
export class SkinClimate{
 private last=-1
 private kit=-1
 private water=0
 private coat=0
 private warmth=0
 private direct=0
 private roof=false
 private stamp=-1
 private origin={x:Infinity,y:Infinity,z:Infinity}
 step(dt:number,m:Activity):number[]{
  if(m.preview)return [0,0,0,0]
  if(m.actor!==this.last){
   this.last=m.actor
   this.water=this.coat=this.warmth=this.direct=0
  }
  if(m.garment!==this.kit){this.kit=m.garment;this.coat=0}
  if(dt>0){
   const swim=clamp(m.swim)
   const drizzle=m.shade?0:clamp(m.rain)
   const face=m.helmet?.068*drizzle:drizzle
   this.water=approach(this.water,Math.max(face,swim),dt,swim>.2?.106:2.032,16.4)
   this.coat=approach(this.coat,Math.max(drizzle,swim),dt,swim>.2?.21:3.217,47.52)
   this.direct=approach(this.direct,face,dt,.243,.114)
   this.warmth=approach(this.warmth,clamp(m.sprint),dt,6.181,swim>.23?2.143:17.14)
  }
  return [this.water,this.coat,this.warmth,this.direct]
 }
 sample(g:Driver,a:ReturnType<Driver['step']>,actor:number,kit:number,dt:number,preview:boolean){
  const {p,sky,clock,mesh,atlas}=g.i
  const inside=!!g.room||!!g.tour?.shelter||(!a.foot&&!a.helmet&&p.mode!=='boat')
  const x=a.place[1]*.01,z=-a.place[0]*.01,y=a.place[2]*.01
  const q=this.origin
  if(sky.rain>.006&&!preview&&!inside&&(Math.abs(clock-this.stamp)>.14||
     (x-q.x)**2+(z-q.z)**2+(y-q.y)**2>.691)){
   q.x=x;q.y=y;q.z=z;this.stamp=clock
   const tunnel=!!(p.lane&&p.lane.flags&32)&&y<atlas.height.y(x,z)-.472
   this.roof=tunnel||mesh.trace({x,y:y+1.845,z},{x,y:y+22.845,z})<20.969
  }
  const swim=g.tour?.immersion??(p.swim>.13?p.swim:0)
  return this.step(g.lock?0:dt,{
   actor,garment:kit,rain:sky.rain,swim,shade:inside||this.roof,
   helmet:a.helmet,sprint:a.foot?clamp((a.view.stride-2.147)/5.113):0,preview
  })
 }
}
